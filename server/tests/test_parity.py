"""The backend forecast must match the prototype screen-for-screen (fixtures exported from the UI)."""
import json
import math
from pathlib import Path

from reachiq.forecast import reach_model

FX = json.loads((Path(__file__).parent / "fixtures.json").read_text())


def close(a, b, tol=1e-6):
    return math.isclose(a, b, rel_tol=tol, abs_tol=1e-6)


def test_parity():
    bad = []
    for i, f in enumerate(FX):
        m, o = reach_model(f["draft"]), f["out"]
        for k in ("cohort", "reach", "imps", "spend", "freq"):
            if not close(m[k], o[k]):
                bad.append((i, k, m[k], o[k]))
        if m["overSupply"] != o["over"] or m["dailyShort"] != o["daily"]:
            bad.append((i, "flags", (m["overSupply"], m["dailyShort"]), (o["over"], o["daily"])))
        for ch, v in o["cpm"].items():
            if m["quote"]["cpm"][ch] != v:
                bad.append((i, f"quote.{ch}", m["quote"]["cpm"][ch], v))
        for r, x in zip(m["rows"], o["rows"]):
            for k in ("matched", "reach", "imps", "cpm"):
                if not close(r[k], x[k]):
                    bad.append((i, f"{r['ch']}.{k}", r[k], x[k]))
    assert not bad, "\n".join(map(str, bad[:20]))
