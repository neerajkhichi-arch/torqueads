"""BigQuery route: build ReachIQ cohorts straight from the GA4 → BigQuery export.

Why: GA4 audiences reach anonymous visitors but each property holds a limited number
(the CarDekho property is full). BigQuery has no such limit, so every custom cohort sales
builds can become its own Google Ads customer list and Meta custom audience.

What it can't do: anonymous visitors can't be uploaded. Only users we can identify
(logged-in / lead / app → hashed email or phone) AND who gave off-site consent are sent.
Customer lists take 6–48 h to fill after each upload, so refresh is daily, not real-time.

    python bq_cohorts.py sql   car.suv.10_20l.any.60d     # print the SQL
    python bq_cohorts.py size  car.suv.10_20l.any.60d     # visitors vs identifiable vs consented
    python bq_cohorts.py build car.suv.10_20l.any.60d     # (re)create reachiq_audiences.<cohort> table
    python bq_cohorts.py pull  car.suv.10_20l.any.60d     # load members into cohort_membership → audience_sync.py

Two ways to get a built table into Google Ads:
  A. No-code: in Google Ads › Audience manager › Customer list › Connect data source › BigQuery,
     point at reachiq_audiences.<cohort> and set a daily schedule (Google Ads Data Manager).
  B. Code: `pull`, then audience_sync.py uploads adds/removes through the Data Manager API
     (also sends the same members to Meta).
"""
import re
import sys
from datetime import datetime

import cohorts
import db
from config import (BQ_CONSENT_TABLE, BQ_FLAT_DATASET, BQ_FLAT_DATE_COL, BQ_FLAT_PROJECT, BQ_FLAT_TABLES,
                    BQ_GA4_DATASETS, BQ_IDENTITY_TABLE, BQ_LOCATION, BQ_OUT_DATASET, BQ_PROJECT, BQ_RAW_PROJECT,
                    BQ_SOURCE, DRY_RUN)


# GA4 event parameter -> column in the flat (bronze) tables. Reading a column is far cheaper than
# UNNEST(event_params), and the flat tables are clustered so the scan stays small.
FLAT_COLS = {"vehicleSegment": "vehicle_segment", "vehiclePrice": "vehicle_price", "fuelType": "fuel_type",
             "pageTemplates": "page_template", "page_location": "page_location",
             "oemName": "oem_name", "modelName": "model_name"}
_FLAT = False   # set per site while building SQL


def _p(key: str) -> str:
    """A string event parameter, lowercased: a flat-table column when there is one, else from event_params."""
    if _FLAT and key in FLAT_COLS:
        return f"LOWER(IFNULL({FLAT_COLS[key]}, ''))"
    return f"LOWER(IFNULL((SELECT value.string_value FROM UNNEST(event_params) WHERE key = '{key}'), ''))"


def _any(expr: str, needles) -> str:
    pat = "|".join(re.escape(n.lower()) for n in needles)
    return f"REGEXP_CONTAINS({expr}, r'{pat}')"


def _site_where(site: str, c: dict) -> str | None:
    rules = cohorts.SITE_RULES[site]
    conds = []
    cat = rules["category"].get(c["category"])
    if not cat:
        return None                                    # this site doesn't carry the category
    conds.append(_any(_p(cat[0]), cat[1]))
    if c["band"] != "any":
        param, bands = rules["price"]
        vals = bands.get(c["band"])
        if vals:
            conds.append(_any(_p(param), vals))
        else:                                          # no price parameter for this band: fall back to model pages
            models = cohorts.MODELS_BY_BAND.get((c["category"], c["band"]))
            if not models:
                return None
            conds.append(_any(_p("page_location"), models))
    intent = cohorts.INTENTS[c["intent"]]
    if intent and "level" in intent:
        conds.append("event_name = 'page_view'")          # level is applied per user in cohort_sql
    elif intent and "event" in intent:
        conds.append(f"event_name IN ({', '.join(repr(e) for e in intent['event'])})")
    elif intent:
        param, vals = rules["intent"]
        v = vals.get(c["intent"])
        conds.append(_any(_p(param), v) if v else _any(_p("page_location"), intent["url"]))
        conds.append("event_name = 'page_view'")
    else:
        conds.append("event_name = 'page_view'")
    return " AND ".join(conds)


HIGH_RX = r"pricetab|onroad|emi|loan|finance|dealer|showroom|compare"


def _level_clause(table: str, level: str, days: int) -> str:
    """Users at an intent level (definition shown on the app's ⓘ icons)."""
    d = lambda n: f"event_date >= DATE_SUB(CURRENT_DATE('Asia/Kolkata'), INTERVAL {n} DAY)"
    high = (f"SELECT user_pseudo_id FROM {table} WHERE {d(14)} "
            f"AND (REGEXP_CONTAINS(LOWER(IFNULL(page_template, '')), r'{HIGH_RX}') OR lead_type IS NOT NULL)")
    if level == "high":
        return f"user_pseudo_id IN ({high})"
    medium = (f"SELECT user_pseudo_id FROM {table} WHERE {d(days)} AND event_name = 'page_view' "
              f"AND REGEXP_CONTAINS(LOWER(IFNULL(page_template, '')), r'model|variant') "
              f"GROUP BY 1 HAVING COUNT(DISTINCT event_date) >= 2 OR COUNT(*) >= 3")
    return f"user_pseudo_id IN ({medium}) AND user_pseudo_id NOT IN ({high})"


def cohort_sql(key: str) -> str:
    """Users in the cohort over its lookback, across every site that has a GA4 export."""
    global _FLAT
    c = cohorts.parse(key)
    parts = []
    for site in cohorts.VERTICALS[c["vertical"]]:
        flat = BQ_FLAT_TABLES.get(site) if BQ_SOURCE == "flat" else None
        _FLAT = bool(flat)
        where = _site_where(site, c)
        _FLAT = False
        if not where:
            continue
        level = (cohorts.INTENTS[c["intent"]] or {}).get("level")
        if level and not flat:
            continue                                      # intent levels need the flat tables
        if level:
            where += " AND " + _level_clause(f"`{BQ_FLAT_PROJECT}.{BQ_FLAT_DATASET}.{flat}`", level, c["days"])
        if flat:   # flat tables: event_date is a DATE partition column, so filter it directly (keeps pruning)
            # The flat tables carry no user_id column yet; logged-in matching needs the raw export or an identity view.
            parts.append(f"""  SELECT user_pseudo_id, CAST(NULL AS STRING) AS user_id, MAX(TIMESTAMP_MICROS(event_timestamp)) AS last_seen, '{site}' AS site
  FROM `{BQ_FLAT_PROJECT}.{BQ_FLAT_DATASET}.{flat}`
  WHERE {BQ_FLAT_DATE_COL} >= DATE_SUB(CURRENT_DATE('Asia/Kolkata'), INTERVAL {c['days']} DAY)
    AND {where}
  GROUP BY 1, 2""")
            continue
        ds = BQ_GA4_DATASETS.get(site)
        if not ds:
            continue
        parts.append(f"""  SELECT user_pseudo_id, user_id, MAX(TIMESTAMP_MICROS(event_timestamp)) AS last_seen, '{site}' AS site
  FROM `{BQ_RAW_PROJECT}.{ds}.events_*`
  WHERE _TABLE_SUFFIX BETWEEN FORMAT_DATE('%Y%m%d', DATE_SUB(CURRENT_DATE('Asia/Kolkata'), INTERVAL {c['days']} DAY))
                          AND FORMAT_DATE('%Y%m%d', CURRENT_DATE('Asia/Kolkata'))
    AND {where}
  GROUP BY 1, 2""")
    if not parts:
        raise SystemExit(f"No site with a BigQuery export carries {key}")
    return "WITH visitors AS (\n" + "\n  UNION ALL\n".join(parts) + "\n)"


def members_sql(key: str) -> str:
    """Identifiable, consented members only — the rows that may leave CarDekho (hashed)."""
    return cohort_sql(key) + f"""
SELECT i.email_sha256, i.phone_sha256, i.phone_meta_sha256, v.user_id AS ga4_user_id, MAX(v.last_seen) AS last_seen
FROM visitors v
JOIN `{BQ_PROJECT or 'PROJECT'}.{BQ_IDENTITY_TABLE}` i ON i.ga4_user_id = v.user_id
JOIN `{BQ_PROJECT or 'PROJECT'}.{BQ_CONSENT_TABLE}`  c ON c.ga4_user_id = v.user_id AND c.offsite_personalisation
WHERE v.user_id IS NOT NULL AND (i.email_sha256 IS NOT NULL OR i.phone_sha256 IS NOT NULL)
GROUP BY 1, 2, 3, 4"""


def size_sql(key: str) -> str:
    return cohort_sql(key) + f"""
SELECT
  COUNT(DISTINCT v.user_pseudo_id)                                              AS visitors,
  COUNT(DISTINCT v.user_id)                                                     AS logged_in,
  COUNT(DISTINCT IF(i.email_sha256 IS NOT NULL OR i.phone_sha256 IS NOT NULL, v.user_id, NULL)) AS identifiable,
  COUNT(DISTINCT IF((i.email_sha256 IS NOT NULL OR i.phone_sha256 IS NOT NULL) AND c.offsite_personalisation, v.user_id, NULL)) AS activatable
FROM visitors v
LEFT JOIN `{BQ_PROJECT or 'PROJECT'}.{BQ_IDENTITY_TABLE}` i ON i.ga4_user_id = v.user_id
LEFT JOIN `{BQ_PROJECT or 'PROJECT'}.{BQ_CONSENT_TABLE}`  c ON c.ga4_user_id = v.user_id"""


def table_name(key: str) -> str:
    return "c_" + re.sub(r"[^a-z0-9]+", "_", cohorts.parse(key)["key"])


def _client():
    from google.cloud import bigquery          # pip install google-cloud-bigquery
    return bigquery.Client(project=BQ_PROJECT, location=BQ_LOCATION)


def _run(sql: str):
    if DRY_RUN:
        print("── DRY_RUN: BigQuery SQL ──\n" + sql + "\n")
        return []
    return [dict(r) for r in _client().query(sql).result()]


def size(key: str):
    rows = _run(size_sql(key))
    if rows:
        r = rows[0]
        share = r["activatable"] / r["visitors"] if r["visitors"] else 0
        print(f"{key}: {r['visitors']:,} visitors · {r['logged_in']:,} logged in · {r['identifiable']:,} with email/phone · "
              f"{r['activatable']:,} consented ({share:.1%} of visitors can go to a customer list)")
    return rows


def build(key: str):
    """(Re)create the cohort table that Google Ads Data Manager / Meta read."""
    t = f"`{BQ_PROJECT or 'PROJECT'}.{BQ_OUT_DATASET}.{table_name(key)}`"
    sql = (f"CREATE OR REPLACE TABLE {t}\nOPTIONS (description = 'ReachIQ cohort {key}; hashed, consented; "
           f"rebuilt daily', expiration_timestamp = TIMESTAMP_ADD(CURRENT_TIMESTAMP(), INTERVAL 3 DAY)) AS\n"
           + members_sql(key))
    _run(sql)
    print(f"built {t}")
    return t


def pull(key: str):
    """Load members into cohort_membership/identity so audience_sync.py can upload the diff."""
    rows = _run(members_sql(key))
    conn = db.connect(); db.init(conn)
    cid = cohorts.parse(key)["key"]
    now = datetime.utcnow().isoformat(" ")
    for r in rows:
        uid = "ga4:" + str(r["ga4_user_id"])
        conn.execute("""INSERT INTO identity (user_id, email_sha256, phone_sha256, phone_meta_sha256, source, updated_at)
                        VALUES (?,?,?,?, 'bigquery', ?) ON CONFLICT(user_id) DO UPDATE SET email_sha256=excluded.email_sha256,
                        phone_sha256=excluded.phone_sha256, phone_meta_sha256=excluded.phone_meta_sha256, updated_at=excluded.updated_at""",
                     (uid, r["email_sha256"], r["phone_sha256"], r["phone_meta_sha256"], now))
        conn.execute("""INSERT INTO consent (user_id, onsite_personalisation, offsite_personalisation, updated_at)
                        VALUES (?, 1, 1, ?) ON CONFLICT(user_id) DO UPDATE SET offsite_personalisation=1, updated_at=excluded.updated_at""",
                     (uid, now))
        conn.execute("""INSERT INTO cohort_membership (cohort_id, user_id, last_seen) VALUES (?,?,?)
                        ON CONFLICT(cohort_id, user_id) DO UPDATE SET last_seen=excluded.last_seen""",
                     (cid, uid, str(r["last_seen"])))
    conn.commit()
    print(f"{cid}: {len(rows):,} consented, identifiable members loaded — run audience_sync.py {cid}")
    return len(rows)


if __name__ == "__main__":
    if len(sys.argv) < 3 or sys.argv[1] not in ("sql", "size", "build", "pull"):
        raise SystemExit(__doc__)
    cmd, key = sys.argv[1], sys.argv[2]
    if cmd == "sql":
        print(members_sql(key))
    else:
        {"size": size, "build": build, "pull": pull}[cmd](key)
