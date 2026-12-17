"""Where cohort and matched-audience sizes come from.

ModelSizes   — the prototype's estimates (used until BigQuery is connected).
BigQuerySizes — real counts from reachiq_audiences.cohort_sizes, written nightly by
                connector/bq_cohorts.py; falls back to the model for cohorts not yet sized.
"""
import os

from .audience import estimate_audience, ga4_ready
from .taxonomy import BQ_MATCH_YT, OFFSITE, PPD_REACH


class ModelSizes:
    source = "model"

    def cohort(self, d):
        return estimate_audience(d.get("audience"), ["cd", "bd", "zw"])

    def matched(self, ch, d, pool):
        pool = pool * PPD_REACH          # cohort is in visitors; platforms match people
        if ch == "meta":
            return pool * OFFSITE["consent"] * OFFSITE["identifiable"] * OFFSITE["match"]["meta"]
        bq = pool * OFFSITE["consent"] * OFFSITE["identifiable"] * BQ_MATCH_YT          # BigQuery customer list
        ga4 = pool * OFFSITE["consent"] * OFFSITE["googleMatch"]                         # GA4 audience (anonymous too)
        return max(ga4, bq) if ga4_ready(d) else bq


class BigQuerySizes(ModelSizes):
    """Reads sizes the nightly job stored: cohort_key, visitors, matched_youtube, matched_meta."""
    source = "bigquery"

    def __init__(self, table=None):
        self.table = table or os.getenv("REACHIQ_SIZES_TABLE", "product-dashboard-487908.reachiq_audiences.cohort_sizes")
        self._cache = {}

    def _row(self, d):
        key = d.get("cohortKey")
        if not key:
            return None
        if key not in self._cache:
            from google.cloud import bigquery
            q = f"SELECT visitors, matched_youtube, matched_meta FROM `{self.table}` WHERE cohort_key=@k ORDER BY sized_at DESC LIMIT 1"
            job = bigquery.Client().query(q, job_config=bigquery.QueryJobConfig(query_parameters=[bigquery.ScalarQueryParameter("k", "STRING", key)]))
            rows = list(job.result())
            self._cache[key] = dict(rows[0]) if rows else None
        return self._cache[key]

    def cohort(self, d):
        r = self._row(d)
        return r["visitors"] if r else super().cohort(d)

    def matched(self, ch, d, pool):
        r = self._row(d)
        return r[f"matched_{ch}"] if r and r.get(f"matched_{ch}") else super().matched(ch, d, pool)


def provider():
    return BigQuerySizes() if os.getenv("REACHIQ_SIZES", "model") == "bigquery" else ModelSizes()
