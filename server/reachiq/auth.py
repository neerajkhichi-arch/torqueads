"""Who is calling. On Cloud Run behind Identity-Aware Proxy (Google SSO) the user's email arrives in
X-Goog-Authenticated-User-Email. Roles come from REACHIQ_ROLES (JSON {email: role}) or the DB later.
Roles: sales, sales_lead, business_head, adops, admin, client:<advertiser> (read-only)."""
import json
import os

from fastapi import Header, HTTPException

ROLES = json.loads(os.getenv("REACHIQ_ROLES", "{}"))
DEFAULT_ROLE = os.getenv("REACHIQ_DEFAULT_ROLE", "sales")
DEV_USER = os.getenv("REACHIQ_DEV_USER")            # local only; never set on Cloud Run


class User(dict):
    @property
    def email(self): return self["email"]

    @property
    def role(self): return self["role"]

    def can(self, *roles): return self.role in roles or self.role == "admin"


def current_user(x_goog_authenticated_user_email: str | None = Header(default=None)) -> User:
    email = (x_goog_authenticated_user_email or "").split(":")[-1] or DEV_USER
    if not email:
        raise HTTPException(401, "Sign in through Google (IAP)")
    return User(email=email, role=ROLES.get(email, DEFAULT_ROLE))


def require(user: User, *roles):
    if not user.can(*roles):
        raise HTTPException(403, f"Needs role: {' or '.join(roles)}")
