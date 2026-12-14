# ReachIQ: API + UI + connector in one Cloud Run service (behind IAP for Google sign-in)
FROM python:3.12-slim
WORKDIR /app
COPY server/requirements.txt /app/server/requirements.txt
RUN pip install --no-cache-dir -r /app/server/requirements.txt
COPY server /app/server
COPY connector /app/connector
COPY public /app/public
ENV PYTHONPATH=/app/server REACHIQ_UI_DIR=/app/public REACHIQ_CONNECTOR_DIR=/app/connector DRY_RUN=1
WORKDIR /app/server
CMD exec uvicorn reachiq.app:app --host 0.0.0.0 --port ${PORT:-8080}
