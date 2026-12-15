"""Cohort sizing. `estimate_audience` mirrors the prototype's model; in production a
SizeProvider replaces it with BigQuery counts (see sizes.py)."""
import re

from .taxonomy import DIMS, GA4_READY, INT_DIMS, PRE_DIMS, SEG_DIMS, SITES, TIERS, clamp


def site_pool(sites, scope):
    t = sum(SITES[s]["uv"] * (SITES[s]["car"] if scope == "car" else SITES[s]["bike"] if scope == "bike" else 1) for s in sites)
    return t * (0.82 if len(sites) > 1 else 1)


def group_scope(g):
    sc = "any"
    for r in g["rules"]:
        if r.get("neg"):
            continue
        d = DIMS.get(r["dim"])
        if not d:
            continue
        if d["scope"] != "any":
            sc = d["scope"]
        if r["dim"] == "vehicle" and len(r["vals"]) == 1:
            sc = r["vals"][0]
    return sc


def rule_share(r):
    d = DIMS.get(r["dim"])
    if not d or not r["vals"]:
        return 1
    ss = [(d["vals"].get(v) or [None, 0])[1] for v in r["vals"]]
    if d.get("live"):            # measured shares overlap (one visitor, several bands): union, not sum
        u = 1.0
        for x in ss:
            u *= 1 - x
        s = clamp(1 - u, 0, 1)
    else:
        s = clamp(sum(ss), 0, 1)
    return 1 - s if r.get("neg") else s


def estimate_audience(aud, sites=("cd", "bd", "zw")):
    sites = list(sites) or ["cd", "bd", "zw"]
    all_ = site_pool(sites, "any")
    groups = [g for g in (aud or {}).get("groups", []) if any(r["vals"] for r in g["rules"])]
    if not groups:
        return all_
    not_reached = 1.0
    for g in groups:
        pool = site_pool(sites, group_scope(g))
        rules = [r for r in g["rules"] if r["vals"] and not (r["dim"] == "vehicle" and not r.get("neg"))]
        shares = [rule_share(r) for r in rules]
        p = 1.0
        for s in shares:
            p *= s
        if len(shares) > 1:
            k = 1.13 if all(DIMS.get(r["dim"], {}).get("live") for r in rules) else 1.45   # measured co-occurrence
            p = min(p * k ** (len(shares) - 1), min(shares))
        not_reached *= 1 - clamp(pool * p / all_, 0, 1)
    return all_ * (1 - not_reached)


def tier_of(aud):
    used = {r["dim"] for g in (aud or {}).get("groups", []) for r in g["rules"]
            if not r.get("neg") and r["vals"] and r["dim"] != "vehicle"}
    k = 4 if used & PRE_DIMS else 3 if used & INT_DIMS else 2 if used & SEG_DIMS else 1
    if len(used) >= 4:
        k = min(4, k + 1)
    return dict(TIERS[k - 1], layers=len(used))


def ga4_key(name):
    return "Torque | " + re.sub(r"^-|-$", "", re.sub(r"[^a-z0-9₹]+", "-", (name or "").lower()))


def ga4_ready(d):
    custom = d.get("audienceName") == "Custom audience" or d.get("audSrc") == "custom"
    return (not custom) and ga4_key(d.get("audienceName")) in GA4_READY
