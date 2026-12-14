import json
import os
import tempfile

os.environ["REACHIQ_DATA_DIR"] = tempfile.mkdtemp()
os.environ["REACHIQ_ROLES"] = json.dumps({"lead@x": "sales_lead", "head@x": "business_head", "ops@x": "adops", "client@x": "client:Apex Motors"})
os.environ["DRY_RUN"] = "1"
os.environ["DATABASE_URL"] = "sqlite:///" + os.path.join(os.environ["REACHIQ_DATA_DIR"], "connector.db")

from fastapi.testclient import TestClient  # noqa: E402

from reachiq.app import app  # noqa: E402

FX = json.load(open(os.path.join(os.path.dirname(__file__), "fixtures.json")))
H = lambda e: {"X-Goog-Authenticated-User-Email": f"accounts.google.com:{e}"}


def test_flow():
    with TestClient(app) as c:
        assert c.post("/api/forecast", json={"draft": FX[0]["draft"]}).status_code == 401           # no login
        r = c.post("/api/forecast", json={"draft": FX[0]["draft"]}, headers=H("rep@x")).json()
        assert abs(r["forecast"]["reach"] - FX[0]["out"]["reach"]) < 1 and r["checks"] == []
        assert c.get("/api/ratecard", headers=H("rep@x")).status_code == 403                         # sales can't see media cost
        # proposal: below floor blocked, 20% under recommended → rate approval
        d = FX[0]["draft"]
        assert c.post("/api/proposals", json={"client": "Apex", "draft": d, "negotiated": {"youtube": 50}}, headers=H("rep@x")).status_code == 422
        p = c.post("/api/proposals", json={"client": "Apex", "draft": d, "negotiated": {"youtube": 200}}, headers=H("rep@x")).json()
        assert p["status"] == "rate_approval"
        assert c.post(f"/api/proposals/{p['id']}/approve-rate", headers=H("lead@x")).status_code == 403
        assert c.post(f"/api/proposals/{p['id']}/approve-rate", headers=H("head@x")).json()["status"] == "draft"
        # campaign: consent required, over-supply blocked
        body = {"advertiser": "Apex Motors", "name": "Terrain launch", "draft": d, "consent": {}}
        assert c.post("/api/campaigns", json=body, headers=H("rep@x")).status_code == 422
        over = dict(FX[10]["draft"]); body_over = {**body, "draft": over, "consent": {"assets": True}}
        assert c.post("/api/campaigns", json=body_over, headers=H("rep@x")).json()["detail"]["code"] == "checks_failed"
        cid = c.post("/api/campaigns", json={**body, "consent": {"assets": True}}, headers=H("rep@x")).json()["id"]
        # approvals in order, by role
        assert c.post(f"/api/campaigns/{cid}/approve", headers=H("ops@x")).status_code == 403
        assert c.post(f"/api/campaigns/{cid}/launch", headers=H("ops@x")).status_code == 409
        for who in ("lead@x", "head@x", "ops@x"):
            assert c.post(f"/api/campaigns/{cid}/approve", headers=H(who)).status_code == 200
        res = c.post(f"/api/campaigns/{cid}/launch", headers=H("ops@x")).json()
        assert res["dryRun"] and set(res["platforms"]) == {"youtube", "meta"}
        # client sees only own campaigns
        assert all(x["advertiser"] == "Apex Motors" for x in c.get("/api/campaigns", headers=H("client@x")).json())
        ch = c.post(f"/api/campaigns/{cid}/change", json={"what": "budget split"}, headers=H("ops@x")).json()
        assert ch["changesUsed"] == 1 and ch["fee"] == 0
        assert len(c.get("/api/audit", headers=H("ops@x")).json()) >= 6
