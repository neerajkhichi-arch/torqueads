"""Assemble src/ parts into torque_prototype.html. Run: python3 build.py"""
from pathlib import Path
src = Path(__file__).parent / "src"
parts = ["02_engine.js", "17_live.js", "03_ui.js", "shell_render.js", "04_adv.js", "05_admin.js", "06_channels.js", "07_publisher.js", "09_pricing.js", "10_ops.js", "11_beta.js", "12_reach.js", "13_seq.js", "15_cards.js", "18_intent.js", "16_api.js", "22_measure.js", "19_sample.js", "08_polish.js", "14_enterprise.js", "20_theme.js", "21_help.js"]
import json
live = "const LIVE_DATA = " + json.dumps(json.loads((src / "live_data.json").read_text()), ensure_ascii=False) + ";\n"
import base64, mimetypes
logos = {}
for f in sorted((src / "brand").glob("*")) if (src / "brand").exists() else []:
    if f.suffix.lower() in (".svg", ".png", ".webp"):
        mt = "image/svg+xml" if f.suffix.lower() == ".svg" else mimetypes.guess_type(f.name)[0]
        logos[f.stem.lower()] = f"data:{mt};base64," + base64.b64encode(f.read_bytes()).decode()
live += "const BRAND_LOGOS = " + json.dumps(logos) + ";\n"
html = (src / "01_head.html").read_text() + "<script>\n" + live + "\n".join((src / p).read_text() for p in parts) + "\n</script>\n"
out = Path(__file__).parent / "torque_prototype.html"
out.write_text(html)
site = Path(__file__).parent / "public"          # what Vercel serves (index.html at the site root)
site.mkdir(exist_ok=True)
(site / "index.html").write_text(html)
print(f"Wrote {out} ({len(html):,} bytes)")

# ---- Public landing page (site root) + app under /app/ ----
d = json.loads((src / "live_data.json").read_text())
ppd, dev, sh = d["people_per_device_by_window"], d["devices_by_window"], d["shares"]
ppl = lambda w, s: (dev[w][s]["web"] + dev[w][s]["app"]) * ppd[w]
cd, bd = ppl("60", "cd"), ppl("60", "bd")
pool = cd + bd
lv = {"high": 0.1195, "medium": 0.1277, "low": 0.7528}
def M(n): return (f"{n/1e6:.0f}M" if n >= 1e7 else f"{n/1e6:.1f}M") + "+"
pc = sh["price_car"]
aud = {
  "_lv": lv,
  "suv":   {"n": cd * sh["body_car"]["SUV"], "label": "SUV shoppers"},
  "hatch": {"n": cd * sh["body_car"]["Hatchback"], "label": "Hatchback shoppers"},
  "ev":    {"n": pool * sh["fuel"]["EV"], "label": "EV shoppers, cars and bikes"},
  "bike":  {"n": bd, "label": "Two-wheeler shoppers"},
  "lux":   {"n": cd * (1 - (1 - pc["30-50"]) * (1 - pc["50+"])), "label": "Cars priced ₹30 lakh and above"},
}
tier = sh["tier"]
vals = {
  "BRAND": "Torque Ads", "ASOF": d["asOf"],
  "MONTHLY": M(ppl("30", "cd") + ppl("30", "bd")),
  "HIGH": M(pool * lv["high"]),
  "NONMETRO": f"{round((1 - tier['metro']) * 100)}%",
  "SUV": f"{round(sh['body_car']['SUV'] * 100)}%",
  "PH": M(pool * lv["high"]).rstrip("+"), "PM": M(pool * lv["medium"]).rstrip("+"), "PL": M(pool * lv["low"]).rstrip("+"),
  "AUD": json.dumps(aud, ensure_ascii=False),
}
sd = Path(__file__).parent / "site"
photo = next((f for f in [sd / "hero.jpg", sd / "hero.jpeg", sd / "hero.webp", sd / "hero.png"] if f.exists()), None)
if photo:
    mt = mimetypes.guess_type(photo.name)[0]
    vals["HERO_MEDIA"] = f'<img alt="" src="data:{mt};base64,' + base64.b64encode(photo.read_bytes()).decode() + '">'
else:
    vals["HERO_MEDIA"] = (sd / "hero_scene.svg").read_text()
landing = (sd / "landing.html").read_text()
for k, v in vals.items():
    landing = landing.replace("{{" + k + "}}", v)
(site / "app").mkdir(exist_ok=True)
(site / "app" / "index.html").write_text(html)
(site / "index.html").write_text(landing)
print("Wrote public/index.html (landing) and public/app/index.html (app)")
