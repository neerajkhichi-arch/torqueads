"""ReachIQ API. Every number shown in the UI, a proposal or at launch comes from forecast.reach_model,
and every rule (floor, minimum order, over-supply, consent, approvals) is enforced here, not only in the browser."""
import math
import os
import uuid
from datetime import datetime
from typing import Any

from fastapi import Depends, FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from . import connector_bridge
from .auth import User, current_user, require
from .db import Audit, Campaign, Proposal, Session, Setting, init
from .forecast import flight_days, normalise, reach_model
from .pricing import floor_cpm, mov_check
from .sizes import provider
from .taxonomy import PRICING

app = FastAPI(title="ReachIQ API", version="0.1")
APPROVAL_STEPS = [("Sales lead", "sales_lead"), ("Business head", "business_head"), ("Ad ops QA", "adops")]
SIZES = provider()


@app.on_event("startup")
def _startup():
    init()
    with Session() as s:
        rc = s.get(Setting, "ratecard")
        if rc:
            PRICING.update(rc.value)


def audit(s, user, action, detail):
    s.add(Audit(actor=user.email, role=user.role, action=action, detail=detail))


def summary(m, d):
    """What screens and proposals show; rounded, no internal cost."""
    band = lambda v, cap=math.inf: [v * 0.9, min(v * 1.1, cap)]
    return {"days": m["days"], "cohort": m["cohort"], "reach": m["reach"], "reachBand": band(m["reach"], m["cohort"]),
            "reachPct": m["reach"] / max(1, m["cohort"]), "freq": m["freq"], "imps": m["imps"], "impsBand": band(m["imps"]),
            "cpm": m["cpm"], "costPerPersonReached": m["cpp"], "views": m["views"], "budget": m["budget"], "billable": m["billable"],
            "overSupply": m["overSupply"], "dailyShort": m["dailyShort"], "split": d["_split"], "sizesSource": SIZES.source,
            "channels": [{k: r[k] for k in ("ch", "budget", "matched", "reach", "freq", "imps", "cpm", "cpv", "quart", "views", "overSupply", "maxSpend", "ok")}
                         | ({"seq": r["seq"]} if "seq" in r else {}) for r in m["rows"]],
            "quote": {"cpm": m["quote"]["cpm"], "factors": [{"label": f["l"], "why": f["why"]} for f in m["quote"]["factors"]]}}


def checks(m, d):
    mv = mov_check(d)
    out = []
    if not mv["ok"]:
        out.append({"code": "min_order", "msg": f"Minimum order ₹{PRICING['mov']:,} per campaign" + (f" and ₹{PRICING['movCh']:,} per channel" if len(d['channels']) > 1 else "")})
    if m["overSupply"]:
        out.append({"code": "over_supply", "msg": "Budget is more than this audience can absorb", "maxSpend": {r["ch"]: r["maxSpend"] for r in m["rows"]}})
    if m["dailyShort"]:
        out.append({"code": "daily_cap", "msg": "Daily cap × days is below the total budget", "suggestedDaily": math.ceil(d["budget"] / m["days"] / 100) * 100})
    if any(not r["ok"] for r in m["rows"]):
        out.append({"code": "audience_too_small", "msg": "Matched audience below the platform minimum on a channel"})
    return out


class Draft(BaseModel):
    draft: dict[str, Any]


@app.get("/api/health")
def health():
    return {"ok": True, "sizes": SIZES.source, "time": datetime.utcnow().isoformat()}


@app.get("/api/me")
def me(user: User = Depends(current_user)):
    return user


@app.post("/api/forecast")
def forecast(body: Draft, user: User = Depends(current_user)):
    d = normalise(body.draft)
    m = reach_model(d, SIZES)
    return {"forecast": summary(m, d), "checks": checks(m, d)}


# ---------- rate card ----------
@app.get("/api/ratecard")
def get_ratecard(user: User = Depends(current_user)):
    require(user, "adops", "business_head", "sales_lead")       # internal: includes media cost
    return PRICING


@app.put("/api/ratecard")
def put_ratecard(body: dict[str, Any], user: User = Depends(current_user)):
    require(user, "adops")
    allowed = {k: v for k, v in body.items() if k in ("cost", "markup", "minMargin", "cap", "festive", "mov", "movCh", "changes")}
    PRICING.update(allowed)
    with Session() as s:
        s.merge(Setting(key="ratecard", value=PRICING, updated_by=user.email))
        audit(s, user, "Changed rate card", str(allowed))
        s.commit()
    return PRICING


# ---------- proposals ----------
class ProposalIn(BaseModel):
    client: str
    brand: str | None = None
    objective: str = "Awareness"
    draft: dict[str, Any]
    negotiated: dict[str, float] = {}


def rate_status(ch, rec, neg):
    fl = floor_cpm(ch)
    if not neg:
        return {"recommended": rec, "floor": fl, "status": "recommended"}
    if neg < fl:
        return {"recommended": rec, "floor": fl, "negotiated": neg, "status": "below_floor"}
    return {"recommended": rec, "floor": fl, "negotiated": neg, "status": "needs_approval" if neg < rec * 0.9 else "ok"}


@app.post("/api/proposals")
def create_proposal(p: ProposalIn, user: User = Depends(current_user)):
    require(user, "sales", "sales_lead", "business_head", "adops")
    d = normalise(p.draft)
    base_q = reach_model(d, SIZES)["quote"]["cpm"]
    rates = {ch: rate_status(ch, base_q[ch], p.negotiated.get(ch)) for ch in d["channels"]}
    if any(r["status"] == "below_floor" for r in rates.values()):
        raise HTTPException(422, {"code": "below_floor", "rates": rates})
    d["negCpm"] = {ch: r["negotiated"] for ch, r in rates.items() if r.get("negotiated")}
    m = reach_model(d, SIZES)
    status = "rate_approval" if any(r["status"] == "needs_approval" for r in rates.values()) else "draft"
    with Session() as s:
        pid = "P-" + uuid.uuid4().hex[:6].upper()
        s.add(Proposal(id=pid, client=p.client, brand=p.brand, objective=p.objective, draft=d, forecast=summary(m, d), rates=rates, status=status, created_by=user.email))
        audit(s, user, "Created proposal", f"{pid} · {p.client} · ₹{d['budget']:,.0f} · {status}")
        s.commit()
    return {"id": pid, "status": status, "rates": rates, "forecast": summary(m, d), "checks": checks(m, d)}


@app.get("/api/proposals")
def list_proposals(user: User = Depends(current_user)):
    require(user, "sales", "sales_lead", "business_head", "adops")
    with Session() as s:
        return [{"id": x.id, "client": x.client, "brand": x.brand, "status": x.status, "budget": x.draft["budget"], "by": x.created_by,
                 "at": x.created_at.isoformat()} for x in s.query(Proposal).order_by(Proposal.created_at.desc()).limit(200)]


@app.post("/api/proposals/{pid}/approve-rate")
def approve_rate(pid: str, user: User = Depends(current_user)):
    require(user, "business_head")
    with Session() as s:
        p = s.get(Proposal, pid)
        if not p:
            raise HTTPException(404)
        p.status = "draft"
        audit(s, user, "Approved proposal rate", pid)
        s.commit()
    return {"id": pid, "status": "draft"}


# ---------- campaigns ----------
class CampaignIn(BaseModel):
    advertiser: str
    name: str
    draft: dict[str, Any]
    consent: dict[str, Any]
    proposalId: str | None = None


@app.post("/api/campaigns")
def create_campaign(c: CampaignIn, user: User = Depends(current_user)):
    require(user, "sales", "sales_lead", "adops")
    if not c.consent.get("assets"):
        raise HTTPException(422, {"code": "consent", "msg": "OEM consent to run with their assets is required"})
    d = normalise(c.draft)
    m = reach_model(d, SIZES)
    blocking = [x for x in checks(m, d) if x["code"] in ("min_order", "over_supply", "audience_too_small")]
    if blocking:
        raise HTTPException(422, {"code": "checks_failed", "checks": blocking})
    d["cpmLock"] = m["quote"]             # price held for the flight
    with Session() as s:
        cid = "C-" + uuid.uuid4().hex[:6].upper()
        s.add(Campaign(id=cid, advertiser=c.advertiser, name=c.name, proposal_id=c.proposalId, draft=d, cpm_lock=m["quote"], forecast=summary(m, d),
                       consent=c.consent | {"by": user.email, "at": datetime.utcnow().isoformat()}, created_by=user.email))
        audit(s, user, "Submitted campaign", f"{cid} · {c.advertiser} · ₹{d['budget']:,.0f}")
        s.commit()
    return {"id": cid, "status": "pending_approval", "next": APPROVAL_STEPS[0][0], "forecast": summary(m, d)}


@app.get("/api/campaigns")
def list_campaigns(user: User = Depends(current_user)):
    with Session() as s:
        q = s.query(Campaign)
        if user.role.startswith("client:"):                      # clients: read-only, own campaigns, no cost
            q = q.filter(Campaign.advertiser == user.role.split(":", 1)[1])
        return [{"id": x.id, "advertiser": x.advertiser, "name": x.name, "status": x.status, "step": x.approval_step,
                 "budget": x.draft["budget"], "forecast": x.forecast, "changesUsed": x.changes_used} for x in q.order_by(Campaign.created_at.desc()).limit(500)]


def _get(s, cid):
    c = s.get(Campaign, cid)
    if not c:
        raise HTTPException(404)
    return c


@app.post("/api/campaigns/{cid}/approve")
def approve(cid: str, user: User = Depends(current_user)):
    with Session() as s:
        c = _get(s, cid)
        if c.status not in ("pending_approval", "sent_back"):
            raise HTTPException(409, f"Campaign is {c.status}")
        label, role = APPROVAL_STEPS[c.approval_step]
        require(user, role)
        c.approval_step += 1
        c.status = "approved" if c.approval_step >= len(APPROVAL_STEPS) else "pending_approval"
        audit(s, user, "Approved campaign", f"{cid} · {label}")
        s.commit()
        return {"id": cid, "status": c.status, "next": None if c.status == "approved" else APPROVAL_STEPS[c.approval_step][0]}


@app.post("/api/campaigns/{cid}/send-back")
def send_back(cid: str, body: dict[str, Any] = {}, user: User = Depends(current_user)):
    with Session() as s:
        c = _get(s, cid)
        require(user, APPROVAL_STEPS[min(c.approval_step, 2)][1])
        c.status = "sent_back"
        audit(s, user, "Sent campaign back", f"{cid} · {body.get('reason', '')}")
        s.commit()
        return {"id": cid, "status": c.status}


@app.post("/api/campaigns/{cid}/launch")
def launch(cid: str, user: User = Depends(current_user)):
    """Creates the platform campaigns PAUSED through the connector. Going live is a separate, explicit step."""
    require(user, "adops")
    with Session() as s:
        c = _get(s, cid)
        if c.status != "approved":
            raise HTTPException(409, "Only approved campaigns can be launched")
        res = connector_bridge.launch(c)
        c.platform_ids = res
        c.status = "launched" if all(r["ok"] for r in res.values()) else c.status
        audit(s, user, "Launched campaign (paused)", f"{cid} · {res}")
        s.commit()
        return {"id": cid, "status": c.status, "platforms": res, "dryRun": os.getenv("DRY_RUN", "1") != "0"}


@app.post("/api/campaigns/{cid}/change")
def record_change(cid: str, body: dict[str, Any], user: User = Depends(current_user)):
    with Session() as s:
        c = _get(s, cid)
        days = flight_days(c.draft)
        allowed = math.ceil(max(1, math.ceil(days / 30)) / PRICING["changes"]["months"]) * PRICING["changes"]["included"]
        c.changes_used += 1
        fee = PRICING["changes"]["fee"] if c.changes_used > allowed else 0
        audit(s, user, "Campaign change", f"{cid} · {body.get('what', '')} · {c.changes_used}/{allowed} · fee ₹{fee}")
        s.commit()
        return {"changesUsed": c.changes_used, "allowed": allowed, "fee": fee}


@app.get("/api/audit")
def get_audit(user: User = Depends(current_user)):
    require(user, "adops", "business_head")
    with Session() as s:
        return [{"at": a.at.isoformat(), "actor": a.actor, "role": a.role, "action": a.action, "detail": a.detail}
                for a in s.query(Audit).order_by(Audit.id.desc()).limit(500)]


# the UI (prototype build) is served from the same origin
UI = os.getenv("REACHIQ_UI_DIR", os.path.join(os.path.dirname(__file__), "..", "..", "public"))
if os.path.isdir(UI):
    app.mount("/", StaticFiles(directory=UI, html=True), name="ui")
