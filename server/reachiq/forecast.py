"""ReachIQ reach model — ONE model for every screen, proposal and the launch check:
CarDekho cohort → matched audience per platform → reach at the chosen budget.
Port of the prototype's reachModel (src/12_reach.js + 13_seq.js); tests/test_parity.py keeps them identical."""
import copy
import math
from datetime import date

from .pricing import floor_cpm, price_quote
from .sizes import ModelSizes
from .taxonomy import (GEO_SHARE, GEOS, LIVE_CH, META_C100, OFFSITE, REACHABLE, RQ_SUPPLY, SKIP_LEN, SPREAD, TEMP, YT_FMT)


def _skip(len_):
    return next((x for x in SKIP_LEN if x[0] == len_), SKIP_LEN[1])


def skip_c100(len_):
    return _skip(len_)[2]


def skip_cpm(len_):
    return _skip(len_)[3]


def quartiles(c):
    return [c ** 0.35, c ** 0.65, c ** 0.85, c]


def normalise(d):
    d = copy.deepcopy(d)
    d["channels"] = [c for c in (d.get("channels") or []) if c in LIVE_CH] or list(LIVE_CH)
    d.setdefault("split", {})
    for ch in d["channels"]:
        if not (float(d["split"].get(ch) or 0) > 0):
            d["split"][ch] = 20
    d.setdefault("yt", {"formats": ["instream"]})
    d.setdefault("meta", {"platforms": ["fb", "ig"], "placements": ["feed"]})
    d["ytLen"] = int(d.get("ytLen") or 15)
    d["budget"] = float(d.get("budget") or 0)
    raw = [max(0.0, float(d["split"].get(ch) or 0)) for ch in d["channels"]]
    tot = sum(raw)
    d["_split"] = {ch: (raw[i] / tot if tot else 1 / len(d["channels"])) for i, ch in enumerate(d["channels"])}
    return d


def flight_days(d):
    return max(1, (date.fromisoformat(d["end"]) - date.fromisoformat(d["start"])).days + 1)


def geo_share(d):
    g = d.get("geos") or []
    return min(1.0, sum(GEO_SHARE[GEOS.index(x)] if x in GEOS else 0 for x in g)) if g else 1.0


def temp_size(d):
    return TEMP.get(d.get("temp") or "warm", TEMP["warm"])["size"]


def yt_mix(d):
    ks = (d.get("yt") or {}).get("formats") or ["instream"]
    L = int(d.get("ytLen") or 15)
    items = []
    for k in ks:
        b = YT_FMT.get(k, YT_FMT["instream"])
        items.append((b["cpm"] * skip_cpm(L), skip_c100(L)) if k == "instream" else (b["cpm"], b["c100"]))
    return {"cpm": sum(x[0] for x in items) / len(items), "c100": sum(x[1] for x in items) / len(items), "len": L}


def vtr_of(d):
    L = int(d.get("ytLen") or 15)
    return 0.30 if L > 30 else skip_c100(L)


def can_cpv(d):
    return "youtube" in d["channels"] and "instream" in ((d.get("yt") or {}).get("formats") or [])


def freq_cap_total(d):
    f = d.get("freq") or {}
    n, days = float(f.get("n") or 3), flight_days(d)
    return n * math.ceil(days / 7) if f.get("per") == "week" else n * days


def cpv_quote(d, q=None):
    q = q or price_quote(d)
    v = vtr_of(d)
    r = q["cpm"]["youtube"] * yt_mix(d)["cpm"] / 1000 / v
    fl = floor_cpm("youtube") / 1000 / v
    return {"rec": math.floor(r * 100 + 0.5) / 100, "range": [max(fl, r * 0.92), r * 1.08], "floor": fl}


def reach_model(draft, sizes=None):
    sizes = sizes or ModelSizes()
    d = normalise(draft)
    days, geo = flight_days(d), geo_share(d)
    pool = sizes.cohort(d)
    cohort = pool * geo * temp_size(d)
    q = price_quote(d)
    mix, cap = yt_mix(d), freq_cap_total(d)
    target = float(d.get("freqTarget") or 9) if d.get("freqMode") == "target" else 0
    neg = d.get("negCpm") or {}
    rows = []
    for ch in d["channels"]:
        budget = d["budget"] * d["_split"][ch]
        matched = min(cohort, sizes.matched(ch, d, pool) * geo * temp_size(d))
        reachable = matched * REACHABLE
        per_person = min(cap, RQ_SUPPLY.get(ch, 10) * days / 30 * 0.6)
        max_imps = reachable * per_person
        cpm = float(neg.get(ch) or 0) or q["cpm"][ch] * (mix["cpm"] if ch == "youtube" else 1)
        cpv, c100 = None, (mix["c100"] if ch == "youtube" else META_C100)
        want = budget / cpm * 1000
        if ch == "youtube" and d.get("ytBuy") == "CPV" and can_cpv(d):
            cpv = float(d.get("negCpv") or 0) or cpv_quote(d, q)["rec"]
            v = vtr_of(d)
            want = budget / cpv / v
            cpm = cpv * v * 1000
        imps = min(want, max_imps)
        spread = min(SPREAD, max(1.1, cap * 0.45))
        reach = min(reachable, imps / target) if target else reachable * (1 - math.exp(-imps / (max(1, reachable) * spread)))
        rows.append({"ch": ch, "budget": budget, "matched": matched, "reachable": reachable, "maxImps": max_imps, "imps": imps,
                     "reach": reach, "freq": imps / max(1, reach), "cpm": cpm, "cpv": cpv, "c100": c100, "quart": quartiles(c100),
                     "views": imps * (0.30 if (ch == "youtube" and mix["len"] > 30) else c100 if ch == "youtube" else META_C100),
                     "spend": imps * cpm / 1000, "overSupply": want > max_imps * 1.02, "maxSpend": max_imps * cpm / 1000,
                     "ok": matched >= OFFSITE["minList"].get(ch, 1000), "perPerson": per_person})
    yt = next((r for r in rows if r["ch"] == "youtube"), None)
    seq = d.get("seq") or {}
    if yt and seq.get("on"):
        _sequence(d, yt, q)
    return _totals(d, rows, cohort, days, geo, target, q)


def _sequence(d, r, q):
    s = d["seq"]
    main_len, share = int(s.get("mainLen") or 120), float(s.get("mainShare") or 60) / 100
    qy = q["cpm"]["youtube"]
    main_cpm, cut_cpm = qy * 1.2, qy * skip_cpm(45)
    c100m = skip_c100(180 if main_len > 150 else 120)
    qm = quartiles(c100m)
    main_imps = min(r["budget"] * share / main_cpm * 1000, r["reachable"] * r["perPerson"] * 0.5)
    main_reach = r["reachable"] * (1 - math.exp(-main_imps / (max(1, r["reachable"]) * SPREAD)))
    w50 = main_reach * qm[1]
    cut_want = r["budget"] * (1 - share) / cut_cpm * 1000
    cut_cap = w50 * min(r["perPerson"], float(s.get("cutFreq") or 6))
    cut = min(cut_want, cut_cap)
    imps = main_imps + cut
    r.update({"imps": imps, "reach": main_reach, "freq": imps / max(1, main_reach), "cpm": (main_imps * main_cpm + cut * cut_cpm) / max(1, imps),
              "spend": (main_imps * main_cpm + cut * cut_cpm) / 1000, "c100": c100m, "quart": qm, "views": main_imps * 0.30 + cut * skip_c100(45),
              "overSupply": r["overSupply"] or cut_want > cut_cap * 1.02, "maxSpend": (r["reachable"] * r["perPerson"] * 0.5 * main_cpm + cut_cap * cut_cpm) / 1000,
              "seq": {"mainLen": main_len, "mainImps": main_imps, "mainReach": main_reach, "watched50": w50, "cutImps": cut,
                      "cutFreq": cut / max(1, w50), "cutWant": cut_want, "cutCap": cut_cap}})


def _totals(d, rows, cohort, days, geo, target, q):
    keep = 1.0
    for r in rows:
        keep *= 1 - min(1, r["reach"] / max(1, cohort))
    reach = cohort * (1 - keep)
    imps, spend = sum(r["imps"] for r in rows), sum(r["spend"] for r in rows)
    daily = float(d.get("daily") or 0)
    return {"days": days, "geo": geo, "cohort": cohort, "rows": rows, "reach": reach, "imps": imps, "spend": spend, "budget": d["budget"],
            "views": sum(r["views"] for r in rows), "freq": imps / max(1, reach), "cpp": spend / max(1, reach), "cpm": spend / max(1, imps) * 1000,
            "overSupply": any(r["overSupply"] for r in rows), "billable": spend, "dailyShort": daily > 0 and daily * days < d["budget"] * 0.98,
            "target": target, "quote": q}
