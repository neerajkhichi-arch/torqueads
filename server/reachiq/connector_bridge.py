"""Hands an approved campaign to the connector (../connector): one line item per channel,
created PAUSED. DRY_RUN=1 (default) prints the platform calls instead of sending them."""
import os
import re
import sys
from pathlib import Path

CONNECTOR = Path(os.getenv("REACHIQ_CONNECTOR_DIR", Path(__file__).resolve().parents[2] / "connector"))


def _slug(s):
    return re.sub(r"[^a-z0-9]+", "_", (s or "").lower()).strip("_")


# UI packages → connector cohort keys (vertical.category.band.intent.<days>d); custom cohorts carry draft.cohortKey
PACKAGE_COHORT = {"SUV Audience": "car.suv.any.any.60d", "EV Audience": "car.ev.any.any.60d", "Luxury Audience": "car.luxury.any.any.60d",
                  "Premium Bike Audience": "bike.sports.any.any.60d"}


def launch(campaign):
    sys.path.insert(0, str(CONNECTOR))
    import db as cdb          # connector modules
    import launcher
    conn = cdb.connect(); cdb.init(conn)
    d = campaign.draft
    cohort = d.get("cohortKey") or PACKAGE_COHORT.get(d.get("audienceName")) or _slug(d.get("audienceName"))
    out = {}
    for ch in [c for c in d.get("channels", []) if c in ("youtube", "meta")]:
        li = f"{campaign.id}-{ch}"
        budget = d["budget"] * campaign.forecast["split"][ch]
        cr = d.get("creative") or {}
        conn.execute("""INSERT OR REPLACE INTO line_item (line_item_id, campaign_id, channel, cohort_id, name, objective, budget_total,
                        start_date, end_date, geo, landing_url, headline, description, cta, youtube_video_id, image_url, status)
                        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'draft')""",
                     (li, campaign.id, ch, cohort, f"ReachIQ | {campaign.advertiser} | {campaign.name} | {ch}", "awareness", budget,
                      d["start"], d["end"], "IN", cr.get("url", ""), cr.get("headline"), cr.get("sub"), cr.get("cta"),
                      (d.get("assets") or {}).get("youtube_video_id"), (d.get("assets") or {}).get("image_url")))
        conn.commit()
        try:
            out[ch] = {"ok": True, "ids": launcher.launch(conn, li, activate=False)}
        except SystemExit as e:          # e.g. audience not synced yet, video not on YouTube
            out[ch] = {"ok": False, "reason": str(e)}
        except (ValueError, KeyError) as e:   # cohort not in the connector catalog yet
            out[ch] = {"ok": False, "reason": f"Cohort {cohort!r} can't be activated yet: {e}"}
    return out
