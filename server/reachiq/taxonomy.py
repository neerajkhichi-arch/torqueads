"""Audience taxonomy and rate-card defaults, exported from the prototype (data/taxonomy.json)
so the backend and the UI compute identical numbers. In production, rate-card values are
overridden from the database (Ad Ops edits) and cohort sizes come from BigQuery."""
import json
import math
from pathlib import Path

T = json.loads((Path(__file__).parent / "data" / "taxonomy.json").read_text())
SITES, DIMS, OFFSITE, PRICING = T["SITES"], T["DIMS"], T["OFFSITE"], T["PRICING"]
TIERS, TEMP, SKIP_LEN, YT_FMT = T["TIERS"], T["TEMP"], T["SKIP_LEN"], T["YT_FMT"]
SEG_DIMS, INT_DIMS, PRE_DIMS = set(T["SEG_DIMS"]), set(T["INT_DIMS"]), set(T["PRE_DIMS"])
GEOS, GEO_SHARE = T["GEOS"], T["GEO_SHARE"]
LIVE_CH, GA4_READY = T["LIVE_CH"], set(T["GA4_READY"])
META_C100, REACHABLE, SPREAD, RQ_SUPPLY, BQ_MATCH_YT = T["META_C100"], T["REACHABLE"], T["SPREAD"], T["RQ_SUPPLY"], T["BQ_MATCH_YT"]
PPD_REACH = T.get("PPD_REACH", 1)   # visitors (devices) → people, applied before platform matching
PACKAGES = {p["id"]: p for p in T["PACKAGES"]}
AUDIENCES = {a["id"]: a for a in T["AUDIENCES"]}


def clamp(v, lo, hi):
    return max(lo, min(hi, v))


def js_round(v):            # JavaScript Math.round (half up), not Python's banker's rounding
    return math.floor(v + 0.5)
