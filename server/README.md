# ReachIQ backend

One service on Google Cloud Run that serves the UI, the API and runs the connector.

* `reachiq/forecast.py` — the reach model (cohort → matched → reach). `tests/test_parity.py` proves it
  returns the same numbers as the UI for 13 scenarios; the UI computes live while typing, the API is the
  authority at save, submit and launch.
* `reachiq/pricing.py` — rate card (cost × markup × tier × temperature × festive, floor). Ad Ops edit it via
  `PUT /api/ratecard`; stored in the DB and audited.
* `reachiq/sizes.py` — cohort/matched sizes: `REACHIQ_SIZES=model` (today) or `bigquery`
  (reads `reachiq_audiences.cohort_sizes`, written nightly by `connector/bq_cohorts.py`).
* `reachiq/app.py` — API. Enforced server-side: login (IAP), roles, OEM consent, minimum order, over-supply,
  floor price, rate approvals, 3-step campaign approval, change policy, client read-only scope, audit log.
* `reachiq/connector_bridge.py` — an approved campaign becomes PAUSED Demand Gen / Meta campaigns through
  `connector/launcher.py`. `DRY_RUN=1` (default) prints the platform calls; going live needs `DRY_RUN=0`
  and the platform credentials, and is a separate explicit step.

## Run locally
```
pip install -r server/requirements.txt
cd server && REACHIQ_DEV_USER=you@girnarsoft.com uvicorn reachiq.app:app --reload
python -m pytest -q tests
```

## Deploy (Google Cloud)
```
gcloud run deploy reachiq --source . --region asia-south1 --no-allow-unauthenticated \
  --set-env-vars REACHIQ_DATABASE_URL=postgresql+psycopg://…,REACHIQ_ROLES='{"…":"adops"}',REACHIQ_SIZES=model
```
Put the service behind a load balancer with **Identity-Aware Proxy** (Google sign-in, girnarsoft.com only) and map
the ReachIQ domain to it. Use Cloud SQL (Postgres) for `REACHIQ_DATABASE_URL`, Secret Manager for platform keys,
and Cloud Scheduler for the nightly `bq_cohorts.py` / `audience_sync.py` and hourly `monitor.py` jobs.

## Roles
`sales`, `sales_lead`, `business_head`, `adops`, `admin`, `client:<Advertiser>` (read-only, own campaigns, no cost).
