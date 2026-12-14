"""Persistence. Postgres (Cloud SQL) in production via DATABASE_URL; SQLite locally."""
import os
from datetime import datetime

from sqlalchemy import JSON, Column, DateTime, Integer, String, Text, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

URL = os.getenv("REACHIQ_DATABASE_URL", "sqlite:///" + os.path.join(os.getenv("REACHIQ_DATA_DIR", "/tmp"), "reachiq.db"))
engine = create_engine(URL, connect_args={"check_same_thread": False} if URL.startswith("sqlite") else {})
Session = sessionmaker(bind=engine, expire_on_commit=False)
Base = declarative_base()
now = datetime.utcnow


class Proposal(Base):
    __tablename__ = "proposal"
    id = Column(String, primary_key=True)
    client = Column(String, nullable=False)
    brand = Column(String)
    objective = Column(String)
    draft = Column(JSON, nullable=False)
    forecast = Column(JSON)
    rates = Column(JSON)                       # per channel: recommended, negotiated, floor, status
    status = Column(String, default="draft")   # draft | rate_approval | sent | accepted | lost
    created_by = Column(String)
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now, onupdate=now)


class Campaign(Base):
    __tablename__ = "campaign"
    id = Column(String, primary_key=True)
    advertiser = Column(String, nullable=False)
    name = Column(String, nullable=False)
    proposal_id = Column(String)
    draft = Column(JSON, nullable=False)
    cpm_lock = Column(JSON, nullable=False)    # price locked at submission, held for the flight
    forecast = Column(JSON)
    consent = Column(JSON, nullable=False)     # {"assets": true, "caseStudy": false, "by": ..., "at": ...}
    status = Column(String, default="pending_approval")  # pending_approval | sent_back | approved | launched | live | paused | done
    approval_step = Column(Integer, default=0)
    changes_used = Column(Integer, default=0)
    platform_ids = Column(JSON)
    created_by = Column(String)
    created_at = Column(DateTime, default=now)
    updated_at = Column(DateTime, default=now, onupdate=now)


class Setting(Base):
    __tablename__ = "setting"
    key = Column(String, primary_key=True)     # ratecard | approval_steps | change_policy
    value = Column(JSON, nullable=False)
    updated_by = Column(String)
    updated_at = Column(DateTime, default=now, onupdate=now)


class Audit(Base):
    __tablename__ = "audit"
    id = Column(Integer, primary_key=True, autoincrement=True)
    at = Column(DateTime, default=now)
    actor = Column(String)
    role = Column(String)
    action = Column(String)
    detail = Column(Text)


def init():
    Base.metadata.create_all(engine)
