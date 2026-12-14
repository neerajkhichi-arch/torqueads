"""Rate card: sell CPM = learned media cost × markup × targeting-tier uplift × temperature × festive,
capped, never below the floor (cost + min margin). Mirrors the prototype exactly."""
from datetime import date, timedelta

from .audience import tier_of
from .taxonomy import LIVE_CH, PRICING, TEMP, js_round


def base(ch, rc=PRICING):
    return rc["cost"][ch] * rc["markup"]


def r5(v, rc=PRICING):
    return js_round(v / rc["step"]) * rc["step"]


def floor_cpm(ch, rc=PRICING):
    return r5(rc["cost"][ch] * (1 + rc["minMargin"]) + 2, rc)


def festive_share(start, end):
    if not start or not end:
        return 0.0
    a, b = date.fromisoformat(start), date.fromisoformat(end)
    n = f = 0
    t = a
    while t <= b and n < 400:
        n += 1
        if t.month in (10, 11):
            f += 1
        t += timedelta(days=1)
    return f / n if n else 0.0


def price_factors(aud, temp="warm"):
    out = []
    t = tier_of(aud)
    if t["up"] > 1:
        out.append({"l": f"Targeting depth: {t['name']}", "m": t["up"], "why": f"Tier {t['k']} of 4 · {t['desc']}"})
    tp = TEMP.get(temp or "warm", TEMP["warm"])
    if tp["price"] != 1:
        out.append({"l": f"Audience: {tp['label']}", "m": tp["price"], "why": tp["desc"]})
    return out


def price_quote(d, rc=PRICING):
    if d.get("cpmLock"):
        return d["cpmLock"]
    f = price_factors(d.get("audience"), d.get("temp"))
    fs = festive_share(d.get("start"), d.get("end"))
    if fs > 0.01:
        f.append({"l": "Festive season", "m": 1 + rc["festive"] * fs, "why": f"{round(fs*100)}% of the flight is in Oct–Nov"})
    raw = 1.0
    for x in f:
        raw *= x["m"]
    mult = min(raw, rc["cap"])
    cpm = {ch: max(r5(base(ch, rc) * mult, rc), floor_cpm(ch, rc)) for ch in LIVE_CH}
    cpm = {ch: max(floor_cpm(ch, rc), v) for ch, v in cpm.items()}
    return {"factors": f, "mult": mult, "capped": raw > rc["cap"], "cpm": cpm}


def mov_check(d, rc=PRICING):
    chs = [c for c in d.get("channels", []) if c in LIVE_CH]
    low = [c for c in chs if d["budget"] * d["_split"][c] < rc["movCh"]] if len(chs) > 1 else []
    return {"ok": d["budget"] >= rc["mov"] and not low, "total": d["budget"] < rc["mov"], "low": low}
