"""Monthly refresh of ReachIQ's audience shares from the GA4 flat tables in BigQuery.

    python bq_calibrate.py --estimate     # dry run: prints GB each query would scan (free)
    python bq_calibrate.py                # runs the queries (~370 GB, ≈ ₹200), writes src/live_data.json
                                          # and server/reachiq/data/taxonomy.json, prints old → new
Then: python3 build.py, regenerate the backend fixtures (node server/tests/regen_fixtures.js), run pytest, push.

Definitions match the app (src/17_live.js, src/18_intent.js) and connector/calibration_2026-12-15.md.
Counts are GA4 device IDs over the last WINDOW days; people = devices × people_per_device.
"""
import argparse
import json
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LIVE_JSON = ROOT / "src" / "live_data.json"
TAXONOMY = ROOT / "server" / "reachiq" / "data" / "taxonomy.json"
PROJECT, DATASET, LOCATION = "product-dashboard-487908", "ga4_raw_data", "asia-south1"
WINDOW = 30
MAX_GB = 400                       # hard cap per query (maximum_bytes_billed)
T = lambda site: f"`{PROJECT}.{DATASET}.{site}_events_flat`"
SINCE = lambda n: f"event_date >= DATE_SUB(CURRENT_DATE('Asia/Kolkata'), INTERVAL {n} DAY)"


def rx(col, pat):
    return f"REGEXP_CONTAINS(LOWER({col}), r'{pat}')"


def band(vals):
    v = ",".join("'" + x.lower() + "'" for x in vals)
    return (f"(ARRAY_LENGTH(SPLIT(vehicle_price, ','))<=4 AND EXISTS(SELECT 1 FROM UNNEST(SPLIT(LOWER(vehicle_price), ',')) x "
            f"WHERE TRIM(x) IN ({v})))")


def listed(col, names):           # oem_name / model_name hold up to 3 comma-separated values on a page
    v = ",".join("'" + x + "'" for x in names)
    return (f"(ARRAY_LENGTH(SPLIT({col}, ','))<=3 AND EXISTS(SELECT 1 FROM UNNEST(SPLIT(LOWER({col}), ',')) x WHERE TRIM(x) IN ({v})))")


# ---- dimension values → SQL conditions (one per app value) ----------------------------------------
CAR = {
    "body_car": {"SUV": rx("vehicle_segment", "suv|sport utilities"), "Hatchback": rx("vehicle_segment", "hatchback"),
                 "Sedan": rx("vehicle_segment", "sedan"), "MUV": rx("vehicle_segment", "muv|mpv|minivan"),
                 "Luxury": rx("vehicle_segment", "luxury|coupe|convertible"), "Pickup": rx("vehicle_segment", "pickup")},
    "price_car": {"u5": band(["1lakh-5lakh", "2lakh-5lakh"]), "5-10": band(["5lakh-10lakh", "5lakh-8lakh", "8lakh-10lakh"]),
                  "10-15": band(["10lakh-15lakh"]), "15-20": band(["15lakh-20lakh"]), "20-30": band(["20lakh-35lakh", "20lakh-50lakh"]),
                  "30-50": band(["35lakh-50lakh"]), "50+": band(["50lakh-1crore", "above1crore"])},
}
BIKE = {
    "body_bike": {"Commuter": rx("vehicle_segment", "commuter"), "Scooter": rx("vehicle_segment", "scooter|moped"),
                  "Sports": rx("vehicle_segment", "sports|roadster|naked|super"), "Cruiser": rx("vehicle_segment", "cruiser"),
                  "Adventure": rx("vehicle_segment", "adventure|off-road|scrambler"),
                  "Premium": band(["3L - 4L", "4L - 5L", "200000-rs-500000", "5L - 10L", "10L - 15L", "15L - 20L", "Above 20L", "above-500000"])},
    "price_bike": {"u1": band(["Below 15K", "Below 30K", "30K - 50K", "50K - 80K", "80K - 1.2L", "50000-rs-70000", "70000-rs-100000", "below-50000"]),
                   "1-2": band(["1.2L - 1.5L", "1.5L - 2L", "100000-rs-200000"]), "2-3": band(["2L - 3L", "200000-rs-500000"]),
                   "3-5": band(["3L - 4L", "4L - 5L", "200000-rs-500000"]),
                   "5+": band(["5L - 10L", "10L - 15L", "15L - 20L", "Above 20L", "above-500000"])},
}
ANY = {
    "fuel": {"EV": f"({rx('fuel_type', 'electric|इलेक्ट्रिक')} OR {rx('vehicle_segment', 'electric')})", "Petrol": rx("fuel_type", "petrol|पेट्रोल"),
             "Diesel": rx("fuel_type", "diesel|डीजल"), "CNG": rx("fuel_type", "cng|सीएनजी")},
    "market": {"used": rx("page_template", "used")},
    "intent": {"onroad": rx("page_template", "pricetab|onroad"), "compare": rx("page_template", "compare"),
               "emi": rx("page_template", "emi|loan|finance"), "offers": rx("page_template", "offer"),
               "dealer": rx("page_template", "dealer|showroom"), "reviews": rx("page_template", "review")},
    "visitor": {"repeat": "ga_session_number > 1"},
    "recency": {"7d": SINCE(7), "14d": SINCE(14)},
    "brand": {k: listed("oem_name", v) for k, v in {
        "Maruti": ["maruti"], "Hyundai": ["hyundai"], "Tata": ["tata"], "Mahindra": ["mahindra"], "Kia": ["kia"], "Toyota": ["toyota"],
        "Honda": ["honda"], "MG": ["mg"], "Skoda": ["skoda", "volkswagen"], "BMW": ["bmw"], "Mercedes": ["mercedes-benz"], "Hero": ["hero", "हीरो"],
        "TVS": ["tvs"], "Bajaj": ["bajaj"], "RE": ["royal enfield"], "Ather": ["ather"], "OlaE": ["ola electric"], "KTM": ["ktm"],
        "Yamaha": ["yamaha"], "Renault": ["renault"], "JSW": ["jsw"], "Nissan": ["nissan"], "LandRover": ["land rover"], "Suzuki2W": ["suzuki"]}.items()},
    "model": {k: listed("model_name", v) for k, v in {
        "Creta": ["hyundai creta"], "Nexon": ["tata nexon"], "XUV700": ["mahindra xuv 7xo", "mahindra xuv700"], "ScorpioN": ["mahindra scorpio n"],
        "Seltos": ["kia seltos"], "Brezza": ["maruti brezza"], "Swift": ["maruti swift"], "GrandVitara": ["maruti grand vitara"],
        "City": ["honda city"], "Fortuner": ["toyota fortuner"], "Classic350": ["royal enfield classic 350"],
        "Apache": ["tvs apache rtr 160", "tvs apache rtr 160 4v"], "Activa": ["honda activa"], "Rizta": ["ather rizta"],
        "Hycross": ["toyota innova hycross"], "Punch": ["tata punch"], "Thar": ["mahindra thar"], "Sierra": ["tata sierra"],
        "Fronx": ["maruti fronx"], "Venue": ["hyundai venue"], "Sonet": ["kia sonet"], "Kylaq": ["skoda kylaq"],
        "Splendor": ["hero splendor plus"], "Hunter350": ["royal enfield hunter 350"]}.items()},
}
GEOS = ["Delhi NCR", "Mumbai", "Bengaluru", "Chennai", "Hyderabad", "Pune", "Kolkata", "Ahmedabad", "Jaipur", "Lucknow", "Chandigarh", "Rest of India"]
GEO_CASE = """CASE
 WHEN c IN ('delhi','new delhi','gurugram','gurgaon','noida','ghaziabad','faridabad','greater noida') THEN 'Delhi NCR'
 WHEN c IN ('mumbai','thane','navi mumbai','kalyan','vasai-virar','mira bhayandar','bhiwandi') THEN 'Mumbai'
 WHEN c IN ('bengaluru','bangalore') THEN 'Bengaluru' WHEN c='chennai' THEN 'Chennai'
 WHEN c IN ('hyderabad','secunderabad') THEN 'Hyderabad' WHEN c IN ('pune','pimpri-chinchwad') THEN 'Pune'
 WHEN c IN ('kolkata','howrah') THEN 'Kolkata' WHEN c='ahmedabad' THEN 'Ahmedabad' WHEN c='jaipur' THEN 'Jaipur'
 WHEN c='lucknow' THEN 'Lucknow' WHEN c IN ('chandigarh','mohali','panchkula','zirakpur') THEN 'Chandigarh'
 ELSE 'Rest of India' END"""
METROS = GEOS[:8]
TIER1 = ("surat indore bhopal nagpur kochi coimbatore patna vadodara visakhapatnam ludhiana kanpur agra nashik bhubaneswar dehradun "
         "guwahati raipur ranchi mysuru madurai thiruvananthapuram rajkot varanasi amritsar jodhpur jaipur lucknow chandigarh mohali "
         "panchkula vijayawada aurangabad meerut jalandhar gwalior jabalpur prayagraj udaipur kozhikode thrissur tiruchirappalli hubli "
         "mangaluru belagavi srinagar jammu").split()
HIGH_RX = "pricetab|onroad|emi|loan|finance|dealer|showroom|compare"


def alias(d, k):                 # BigQuery column names: letters, digits, underscores only
    return f"{d}__" + k.replace("-", "_to_").replace("+", "_plus")


def flags_sql(site, dims):
    conds = {alias(d, k): c for d, vals in dims.items() for k, c in vals.items()}
    sel = ", ".join(f"LOGICAL_OR(IFNULL({c}, FALSE)) AS {n}" for n, c in conds.items())
    cnt = ", ".join(f"COUNTIF({n}) AS {n}" for n in conds)
    return (f"WITH u AS (SELECT user_pseudo_id, {sel} FROM {T(site)} WHERE {SINCE(WINDOW)} AND event_name='page_view' GROUP BY 1)\n"
            f"SELECT COUNT(*) AS all_users, {cnt}, "
            f"(SELECT COUNT(DISTINCT user_pseudo_id) FROM `{PROJECT}.{DATASET}.{site}_app_events_flat` WHERE {SINCE(WINDOW)}) AS app_users FROM u")


def geo_sql():
    per = lambda s: (f"SELECT '{s}' s, LOWER(city) c, user_pseudo_id FROM {T(s)} WHERE {SINCE(WINDOW)} AND event_name='page_view' "
                     f"AND city IS NOT NULL AND city NOT IN ('(not set)','')")
    t1 = ",".join(f"'{c}'" for c in TIER1)
    metro = ",".join(f"'{g}'" for g in METROS)
    return (f"WITH ev AS ({per('cardekho')} UNION ALL {per('bikedekho')}),\n"
            f"u AS (SELECT user_pseudo_id, APPROX_TOP_COUNT(c,1)[OFFSET(0)].value c FROM ev GROUP BY 1, s)\n"
            f"SELECT {GEO_CASE} geo, CASE WHEN {GEO_CASE} IN ({metro}) THEN 'metro' WHEN c IN ({t1}) THEN 'tier1' ELSE 'tier2' END tier, "
            f"COUNT(*) u FROM u GROUP BY 1, 2")


def intent_sql():
    per = lambda s: (f"SELECT user_pseudo_id, LOGICAL_OR({SINCE(14)} AND (REGEXP_CONTAINS(LOWER(IFNULL(page_template,'')), r'{HIGH_RX}') "
                     f"OR lead_type IS NOT NULL)) hi, COUNT(DISTINCT IF(REGEXP_CONTAINS(LOWER(IFNULL(page_template,'')), r'model|variant') "
                     f"AND event_name='page_view', event_date, NULL)) mdays, COUNTIF(REGEXP_CONTAINS(LOWER(IFNULL(page_template,'')), "
                     f"r'model|variant') AND event_name='page_view') mpv FROM {T(s)} WHERE {SINCE(WINDOW)} GROUP BY 1")
    return (f"WITH u AS ({per('cardekho')} UNION ALL {per('bikedekho')})\n"
            f"SELECT COUNT(*) all_u, COUNTIF(hi) high, COUNTIF(NOT hi AND (mdays>=2 OR mpv>=3)) medium FROM u")


def windows_sql():
    """Distinct device IDs over 30 / 60 / 180 days, web and app (Warm = 60 days, Warm + Cool = 180 days)."""
    one = lambda t, pv: (f"SELECT '{t}' t, COUNT(DISTINCT IF({SINCE(30)}, user_pseudo_id, NULL)) d30, "
                         f"COUNT(DISTINCT IF({SINCE(60)}, user_pseudo_id, NULL)) d60, COUNT(DISTINCT user_pseudo_id) d180 "
                         f"FROM `{PROJECT}.{DATASET}.{t}` WHERE {SINCE(180)}{pv}")
    pv = " AND event_name='page_view'"
    return " UNION ALL ".join([one("cardekho_events_flat", pv), one("bikedekho_events_flat", pv),
                               one("cardekho_app_events_flat", ""), one("bikedekho_app_events_flat", "")])


def queries():
    return {"cd": flags_sql("cardekho", {**CAR, **ANY}), "bd": flags_sql("bikedekho", {**BIKE, **ANY}),
            "geo": geo_sql(), "intent": intent_sql(), "windows": windows_sql()}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--estimate", action="store_true", help="dry run only: GB per query")
    ap.add_argument("--print-sql", action="store_true")
    a = ap.parse_args()
    qs = queries()
    if a.print_sql:
        for k, q in qs.items():
            print(f"-- {k}\n{q};\n")
        return
    from google.cloud import bigquery
    client = bigquery.Client(project=PROJECT, location=LOCATION)
    if a.estimate:
        tot = 0
        for k, q in qs.items():
            j = client.query(q, job_config=bigquery.QueryJobConfig(dry_run=True, use_query_cache=False))
            gb = j.total_bytes_processed / 1e9; tot += gb
            print(f"{k:7s} {gb:8.1f} GB")
        print(f"total   {tot:8.1f} GB  ≈ ₹{tot / 1000 * 6.25 * 84:.0f} at on-demand rates")
        return
    cfg = bigquery.QueryJobConfig(maximum_bytes_billed=int(MAX_GB * 1e9))
    run = lambda q: [dict(r) for r in client.query(q, job_config=cfg).result()]
    cd, bd = run(qs["cd"])[0], run(qs["bd"])[0]
    geo, lvl = run(qs["geo"]), run(qs["intent"])[0]
    win = {r["t"]: r for r in run(qs["windows"])}

    r4 = lambda x: round(x, 4)
    n_cd, n_bd = cd["all_users"], bd["all_users"]; n = n_cd + n_bd
    shares = {}
    for dims, row, base in ((CAR, cd, n_cd), (BIKE, bd, n_bd)):
        for d, vals in dims.items():
            shares[d] = {k: r4(row[alias(d, k)] / base) for k in vals}
    for d, vals in ANY.items():
        shares[d] = {k: r4((cd[alias(d, k)] + bd[alias(d, k)]) / n) for k in vals}
    shares["market"]["new"] = r4(1 - shares["market"]["used"])
    shares["visitor"]["new"] = r4(1 - shares["visitor"]["repeat"])
    # base pool = 60 days (Warm); 30-day shares are scaled to it
    r = (win["cardekho_events_flat"]["d30"] + win["bikedekho_events_flat"]["d30"]) / (win["cardekho_events_flat"]["d60"] + win["bikedekho_events_flat"]["d60"])
    shares["recency"] = {"7d": r4(shares["recency"]["7d"] * r), "14d": r4(shares["recency"]["14d"] * r), "30d": r4(r), "60d": 1}
    shares["vehicle"] = {"car": r4(n_cd / n), "bike": r4(n_bd / n)}
    # brand/model values with almost no traffic keep the sample share (not measurable)
    for d in ("brand", "model"):
        shares[d] = {k: v for k, v in shares[d].items() if v >= 0.002}
    g_tot = sum(r["u"] for r in geo)
    shares["tier"] = {t: r4(sum(r["u"] for r in geo if r["tier"] == t) / g_tot) for t in ("metro", "tier1", "tier2")}
    geo_share = [r4(sum(r["u"] for r in geo if r["geo"] == g) / g_tot) for g in GEOS]
    hi, med = lvl["high"] / lvl["all_u"], lvl["medium"] / lvl["all_u"]
    hi, med = hi * r, med * r          # as a share of the 60-day pool
    shares["intent_lvl"] = {"high": r4(hi), "medium": r4(med), "low": r4(1 - hi - med)}

    old = json.loads(LIVE_JSON.read_text())
    dw = {w: {"cd": {"web": win["cardekho_events_flat"][f"d{w}"], "app": win["cardekho_app_events_flat"][f"d{w}"]},
              "bd": {"web": win["bikedekho_events_flat"][f"d{w}"], "app": win["bikedekho_app_events_flat"][f"d{w}"]}} for w in ("30", "60", "180")}
    ppdw = old.get("people_per_device_by_window", {"30": 0.75, "60": 0.70, "180": 0.60})
    ppl = lambda w: sum((dw[w][s]["web"] + dw[w][s]["app"]) * ppdw[w] for s in ("cd", "bd"))
    new = {**old, "asOf": (date.today() - timedelta(days=2)).strftime("%-d %b %Y"), "window": 60, "people_per_device": ppdw["60"],
           "people_per_device_by_window": ppdw, "devices": dw["60"], "devices_by_window": dw,
           "shares": shares, "geo_share": geo_share, "temp": {"hot": r4(hi), "mix": round(ppl("180") / ppl("60"), 2)}}
    print(f"{'value':28s} {'old':>8s} {'new':>8s}")
    for d, vals in shares.items():
        for k, v in vals.items():
            o = old["shares"].get(d, {}).get(k)
            if o is None or abs(o - v) > 0.005:
                print(f"{d + '.' + k:28s} {o if o is not None else '–':>8} {v:>8}")
    LIVE_JSON.write_text(json.dumps(new, ensure_ascii=False, indent=1))

    # backend copy
    t = json.loads(TAXONOMY.read_text())
    # audience sizes are visitors (GA4 devices), same basis as the app and the website
    for s in ("cd", "bd"):
        t["SITES"][s]["uv"] = round(new["devices"][s]["web"] + new["devices"][s]["app"])
    t["PPD_REACH"] = new["people_per_device"]
    for d, vals in shares.items():
        if d not in t["DIMS"]:
            continue
        for k, v in vals.items():
            if k in t["DIMS"][d]["vals"]:
                t["DIMS"][d]["vals"][k][1] = v
            else:
                t["DIMS"][d]["vals"][k] = [new.get("labels", {}).get(d, {}).get(k, k), v]
        t["DIMS"][d]["live"] = True
    t["GEO_SHARE"] = geo_share
    t["TEMP"]["hot"]["size"] = new["temp"]["hot"]
    t["TEMP"]["mix"]["size"] = new["temp"]["mix"]
    TAXONOMY.write_text(json.dumps(t, ensure_ascii=False))
    print(f"\nWrote {LIVE_JSON.relative_to(ROOT)} and {TAXONOMY.relative_to(ROOT)} (as of {new['asOf']}).")
    print("Next: python3 build.py && node server/tests/regen_fixtures.js && (cd server && pytest -q)")


if __name__ == "__main__":
    main()
