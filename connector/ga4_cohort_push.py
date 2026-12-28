"""Script 2: BigQuery cohorts → GA4 (Measurement Protocol) → GA4 audiences → Google Ads / YouTube.

Reaches every visitor in a cohort, anonymous ones included: no email, phone or device ID needed.
BigQuery already knows each visitor's GA4 ID (user_pseudo_id = the GA4 client ID on the website).
We send that visitor one small `reachiq_cohort` event per cohort they join. A GA4 audience
("event reachiq_cohort, cohort = c03") then fills, and flows to Google Ads through the existing link.

    python ga4_cohort_push.py codes                      # cohort → short code table (stable, used in GA4)
    python ga4_cohort_push.py build  [cohort ...]        # today's membership table in BigQuery
    python ga4_cohort_push.py diff                       # who joined since the last push (counts only)
    python ga4_cohort_push.py push   [--limit N] [--validate]   # send joins to GA4 (DRY_RUN=1 prints instead)
    python ga4_cohort_push.py audiences                  # GA4 audience definitions to create (one per cohort × site)

Safety
  DRY_RUN=1 (default): queries are printed, nothing is sent.
  --validate: sends to GA4's debug endpoint, which checks payloads and records nothing.
  --limit N: push only the first N visitors (for a one-cohort test).
  Only joins are sent (never the full list again), one event per visitor per cohort.
  Events carry no engagement time so they should not count as active users; confirm on the test.
  Consent is NOT invented: we send no consent override, GA4 applies what the site tag collected.

Env (no secrets in code)
  BQ_PROJECT=product-dashboard-487908 · GOOGLE_APPLICATION_CREDENTIALS=~/.config/reachiq/key.json
  GA4_MID_CARDEKHO=G-…   GA4_SECRET_CARDEKHO=…     (web stream measurement ID + Measurement Protocol API secret)
  GA4_MID_BIKEDEKHO=G-…  GA4_SECRET_BIKEDEKHO=…
"""
import argparse
import json
import os
import sys
import time
import urllib.request
from collections import defaultdict
from datetime import date

import bq_cohorts as bqc
import cohorts
from config import BQ_LOCATION, BQ_OUT_DATASET, DRY_RUN

PROJECT = os.getenv("BQ_PROJECT", "product-dashboard-487908")
OUT = f"`{PROJECT}.{BQ_OUT_DATASET}"
EVENT = "reachiq_cohort"
SITES = {   # web streams; app streams can be added with firebase_app_id + app secret
    "cardekho":  {"mid": os.getenv("GA4_MID_CARDEKHO", "G-ZSZQ04WHM3"),  "secret": os.getenv("GA4_SECRET_CARDEKHO", "")},
    "bikedekho": {"mid": os.getenv("GA4_MID_BIKEDEKHO", "G-7E99GHYDBR"), "secret": os.getenv("GA4_SECRET_BIKEDEKHO", "")},
}
MP_URL = "https://www.google-analytics.com/{dbg}mp/collect?measurement_id={mid}&api_secret={secret}"
BACKDATE_HOURS = int(os.getenv("MP_BACKDATE_HOURS", "70"))   # GA4 accepts events up to 72h in the past
MAX_EVENTS_PER_REQUEST = 25          # Measurement Protocol limit
PAUSE = float(os.getenv("MP_PAUSE", "0.002"))   # gentle pacing between requests


# ---------- cohort codes: short, stable labels GA4 audiences filter on ----------
def cohort_list(args_cohorts):
    keys = args_cohorts or list(cohorts.PREBUILD)
    return [cohorts.parse(k)["key"] for k in keys]


def codes(keys):
    """Stable code per cohort, e.g. c03. Order = PREBUILD order, extras appended alphabetically."""
    base = [cohorts.parse(k)["key"] for k in cohorts.PREBUILD]
    extra = sorted(set(keys) - set(base))
    return {k: f"c{i + 1:02d}" for i, k in enumerate(base + extra)}


# ---------- BigQuery ----------
def _client():
    from google.cloud import bigquery
    return bigquery.Client(project=PROJECT, location=BQ_LOCATION)


def _run(sql, label):
    if DRY_RUN:
        print(f"── DRY_RUN · {label} ──\n{sql}\n")
        return None
    job = _client().query(sql)
    rows = job.result()
    gb = (job.total_bytes_processed or 0) / 1e9
    print(f"{label}: {gb:,.1f} GB processed")
    return rows


def build_sql(keys):
    cmap = codes(keys)
    parts = []
    for k in keys:
        body = bqc.cohort_sql(k)                         # "WITH visitors AS (...)" over the flat tables
        parts.append(f"""(
{body}
SELECT site, user_pseudo_id, MAX(last_seen) AS last_seen, '{cmap[k]}' AS code, '{k}' AS cohort_key FROM visitors GROUP BY 1, 2
)""")
    day = date.today().strftime("%Y%m%d")
    return day, (f"CREATE OR REPLACE TABLE {OUT}.cohort_members_{day}`\n"
                 f"OPTIONS (description='ReachIQ cohort membership (GA4 IDs) {day}', "
                 f"expiration_timestamp=TIMESTAMP_ADD(CURRENT_TIMESTAMP(), INTERVAL 10 DAY)) AS\n"
                 + "\nUNION DISTINCT\n".join(parts))


def joins_sql(limit=None):
    """Today's members minus what we already sent (pushed log). First run = everyone in today's table."""
    day = date.today().strftime("%Y%m%d")
    lim = f"\nLIMIT {int(limit)}" if limit else ""
    return f"""CREATE TABLE IF NOT EXISTS {OUT}.cohort_pushed` (site STRING, user_pseudo_id STRING, code STRING, pushed_on DATE);
SELECT m.site, m.user_pseudo_id, UNIX_MICROS(MAX(m.last_seen)) AS ts, ARRAY_AGG(DISTINCT m.code) AS codes
FROM {OUT}.cohort_members_{day}` m
LEFT JOIN {OUT}.cohort_pushed` p USING (site, user_pseudo_id, code)
WHERE p.user_pseudo_id IS NULL
  AND m.last_seen >= TIMESTAMP_SUB(CURRENT_TIMESTAMP(), INTERVAL {BACKDATE_HOURS} HOUR)   -- only visitors seen recently (GA4 backdating limit)
  AND REGEXP_CONTAINS(m.user_pseudo_id, r'^[0-9]+\\.[0-9]+$')                             -- real web client IDs only
GROUP BY 1, 2{lim}"""


def log_sql(rows_table):
    return f"""INSERT INTO {OUT}.cohort_pushed` (site, user_pseudo_id, code, pushed_on)
SELECT site, user_pseudo_id, code, CURRENT_DATE('Asia/Kolkata') FROM {rows_table}"""


# ---------- Measurement Protocol ----------
def payload(client_id, code_list, ts=None):
    # No session_id and no engagement_time_msec: the event stays outside sessions and engagement.
    # timestamp_micros = the visitor's own last real visit, so they are counted only on a day they actually came.
    events = [{"name": EVENT, "params": {"cohort": c, "source": "reachiq"}} for c in code_list[:MAX_EVENTS_PER_REQUEST]]
    body = {"client_id": client_id, "events": events}
    if ts: body["timestamp_micros"] = int(ts)
    return body   # no consent / personalisation override: GA4 uses what the site tag collected


def send(site, body, validate=False):
    s = SITES[site]
    if not s["mid"] or not s["secret"]:
        raise SystemExit(f"Set GA4_MID_{site.upper()} and GA4_SECRET_{site.upper()} (measurement ID + API secret)")
    url = MP_URL.format(dbg="debug/" if validate else "", mid=s["mid"], secret=s["secret"])
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=20) as r:
        out = r.read().decode() or "{}"
    return json.loads(out) if validate else r.status


def push(limit=None, validate=False):
    sql = joins_sql(limit)
    if DRY_RUN:
        print(f"── DRY_RUN · joins to send ──\n{sql}\n")
        print("── DRY_RUN · sample Measurement Protocol request ──")
        print(json.dumps(payload("1234567890.1702400000", ["c01", "c05"], 1798400000000000), indent=1))
        return
    rows = list(_client().query(sql).result())
    by_site = defaultdict(int); sent = []; errors = 0
    for i, r in enumerate(rows):
        body = payload(r["user_pseudo_id"], list(r["codes"]), r["ts"])
        try:
            res = send(r["site"], body, validate)
            if validate:
                msgs = res.get("validationMessages", [])
                if msgs:
                    print("validation:", json.dumps(msgs)[:400]); errors += 1
                if i >= 20: break                       # the debug endpoint is for checking, not bulk
            else:
                by_site[r["site"]] += 1
                sent += [(r["site"], r["user_pseudo_id"], c) for c in r["codes"]]
        except Exception as e:                            # keep going; report at the end
            errors += 1
            if errors <= 5: print("send error:", e)
        if PAUSE: time.sleep(PAUSE)
        if i and i % 50000 == 0: print(f"  {i:,} visitors sent…")
    if validate:
        print(f"validated {min(len(rows), 21)} requests · {errors} with messages"); return
    if sent:   # record what went out, so tomorrow only sends new joins
        from google.cloud import bigquery
        tmp = f"{PROJECT}.{BQ_OUT_DATASET}._pushed_tmp"
        _client().load_table_from_json([{"site": s, "user_pseudo_id": u, "code": c} for s, u, c in sent], tmp,
                                       job_config=bigquery.LoadJobConfig(write_disposition="WRITE_TRUNCATE")).result()
        _client().query(log_sql(f"`{tmp}`")).result()
    print("sent:", dict(by_site), f"· {len(sent):,} cohort events · {errors} errors")


# ---------- GA4 audiences to create ----------
def audiences(keys):
    cmap = codes(keys)
    for k in keys:
        for site in [s for s in cohorts.sites_for(cohorts.parse(k)) if s in SITES]:
            body = {
                "displayName": f"ReachIQ | {cmap[k]} | {cohorts.label(cohorts.parse(k))}"[:100],
                "description": f"ReachIQ cohort {k} (BigQuery → Measurement Protocol)",
                "membershipDurationDays": 60,
                "filterClauses": [{"clauseType": "INCLUDE", "simpleFilter": {"scope": "AUDIENCE_FILTER_SCOPE_ACROSS_ALL_SESSIONS",
                    "filterExpression": {"andGroup": {"filterExpressions": [{"orGroup": {"filterExpressions": [{"eventFilter": {
                        "eventName": EVENT, "eventParameterFilterExpression": {"andGroup": {"filterExpressions": [{"orGroup": {"filterExpressions": [
                            {"dimensionOrMetricFilter": {"fieldName": "cohort", "stringFilter": {"matchType": "EXACT", "value": cmap[k]}}}]}}]}}}}]}}]}}}}],
            }
            print(f"\n# {site} · property {cohorts.SITE_RULES[site]['property_id']}\n" + json.dumps(body, indent=1))


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("cmd", choices=["codes", "build", "diff", "push", "audiences"])
    ap.add_argument("cohorts", nargs="*")
    ap.add_argument("--limit", type=int)
    ap.add_argument("--validate", action="store_true")
    a = ap.parse_args()
    keys = cohort_list(a.cohorts)
    if a.cmd == "codes":
        for k, c in codes(keys).items(): print(f"{c}  {k}  ·  {cohorts.label(cohorts.parse(k))}")
    elif a.cmd == "build":
        day, sql = build_sql(keys); _run(sql, f"build cohort_members_{day}")
    elif a.cmd == "diff":
        day = date.today().strftime("%Y%m%d")
        _run(f"""CREATE TABLE IF NOT EXISTS {OUT}.cohort_pushed` (site STRING, user_pseudo_id STRING, code STRING, pushed_on DATE);
SELECT code, COUNT(*) AS joins FROM {OUT}.cohort_members_{day}` m
LEFT JOIN {OUT}.cohort_pushed` p USING (site, user_pseudo_id, code) WHERE p.user_pseudo_id IS NULL GROUP BY 1 ORDER BY 1""", "joins by cohort")
    elif a.cmd == "push":
        push(a.limit, a.validate)
    elif a.cmd == "audiences":
        audiences(keys)


if __name__ == "__main__":
    main()
