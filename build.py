import re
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
# All audience sizes on the site are VISITORS (GA4 devices, 60 days) — same basis as our UU reports
visw = lambda w, s: d["devices_by_window"][w][s]["web"] + d["devices_by_window"][w][s]["app"]
cd, bd = visw("60", "cd"), visw("60", "bd")
pool = cd + bd
lv = {"high": 0.1195, "medium": 0.1277, "low": 0.7528}
def M(n):  # round down, so a "+" figure is never overstated
    import math
    return (f"{math.floor(n/1e6)}M" if n >= 1e7 else f"{math.floor(n/1e5)/10:.1f}M") + "+"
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
vis60 = sum(d["devices_by_window"]["60"][s]["web"] + d["devices_by_window"]["60"][s]["app"] for s in ("cd", "bd"))
# ZigWheels has no BigQuery table yet: its 30-day sample (9.2M) scaled by CarDekho+BikeDekho's measured 60d/30d visitor ratio
vis30 = sum(d["devices_by_window"]["30"][s]["web"] + d["devices_by_window"]["30"][s]["app"] for s in ("cd", "bd"))
zw_vis60 = 9.2e6 / ppd["30"] * (vis60 / vis30)
vals = {
  "BRAND": "ReachIQ", "ASOF": d["asOf"],
  "MONTHLY": M(vis60),
  "HIGH": M(vis60 * lv["high"]),
  "ZWVIS": M(zw_vis60).rstrip("+"),
  "VIS": f"{vis60/1e6:.1f}M",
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

names = {"RE":"Royal Enfield","OlaE":"Ola Electric","LandRover":"Land Rover","Suzuki2W":"Suzuki (2W)","MG":"MG"}
bodyic = {"SUV":"directions_car","Hatchback":"directions_car","Sedan":"directions_car","MUV":"airport_shuttle","Luxury":"diamond","Pickup":"local_shipping",
          "Scooter":"moped","Commuter":"two_wheeler","Sports":"sports_motorsports","Premium":"workspace_premium","Cruiser":"motorcycle","Adventure":"landscape"}
def plab(k, unit):
    return {"u5":"<5L","50+":"50L+","u1":"<1L","5+":"5L+"}.get(k, k.replace("-", "–") + "L")
ordered = lambda dct: sorted(dct.items(), key=lambda kv: -kv[1])
expl = {"pool": pool, "vis": vis60, "base": {"cd": cd, "bd": bd, "all": pool}, "dims": {
  "body": {"items": [{"id":k,"n":k,"s":v,"b":"cd","ic":bodyic.get(k,"directions_car")} for k,v in ordered(sh["body_car"]) if k!="Pickup"] +
                    [{"id":k,"n":k,"s":v,"b":"bd","ic":bodyic.get(k,"two_wheeler")} for k,v in ordered(sh["body_bike"])]},
  "price": {"items": [{"id":"c"+k,"n":"₹"+plab(k,"car"),"s":v,"b":"cd"} for k,v in sh["price_car"].items()] +
                     [{"id":"b"+k,"n":"₹"+plab(k,"bike"),"s":v,"b":"bd"} for k,v in sh["price_bike"].items()]},
  "fuel": {"items": [{"id":k,"n":("Electric" if k=="EV" else k),"s":v,"b":"all"} for k,v in sh["fuel"].items()]},
  "brand": {"items": [{"id":k,"n":names.get(k,k),"s":v,"b":"all"} for k,v in ordered(sh["brand"]) if k not in ("JSW",)][:18]},
  "tier": {"excl": True, "items": [{"id":"metro","n":"Metros","s":tier["metro"],"b":"all","d":"Delhi NCR, Mumbai, Bengaluru…"},
                                   {"id":"tier1","n":"Tier 1 cities","s":tier["tier1"],"b":"all","d":"Jaipur, Lucknow, Indore…"},
                                   {"id":"tier2","n":"Tier 2 & beyond","s":tier["tier2"],"b":"all","d":"Smaller cities and towns"}]},
  "intent": {"excl": True, "items": [{"id":"high","n":"High intent","s":lv["high"],"b":"all","d":"Last 14 days: on-road price, EMI or finance, dealers, comparisons"},
                                     {"id":"medium","n":"Medium intent","s":lv["medium"],"b":"all","d":"Model or variant pages on 2+ days, or 3+ models"},
                                     {"id":"low","n":"Low intent","s":lv["low"],"b":"all","d":"Browsing the category in the last 60 days"}]},
}}
vals["EXPL"] = json.dumps(expl, ensure_ascii=False)
landing = (sd / "landing.html").read_text()
for k, v in vals.items():
    landing = landing.replace("{{" + k + "}}", v)
(site / "app").mkdir(exist_ok=True)
(site / "app" / "index.html").write_text(html)
# Official channel logos (src/brand): full logos on the landing page
yt_full, meta_full = logos.get("youtube_full"), logos.get("meta")
if yt_full and meta_full:
    landing = landing.replace('<span class="mono yt">YT</span><span class="mono mt">M</span>Delivered on YouTube and Meta',
        f'Delivered on <img class="lk-yt" src="{yt_full}" alt="YouTube"><img class="lk-mt" src="{meta_full}" alt="Meta">')
    landing = landing.replace('<div class="chc"><span class="mono yt">YT</span><div><h3>YouTube</h3>',
        f'<div class="chc"><div><img class="lk-big" src="{yt_full}" alt="YouTube"><h3 class="vh">YouTube</h3>')
    landing = landing.replace('<div class="chc"><span class="mono mt">M</span><div><h3>Meta</h3>',
        f'<div class="chc"><div><img class="lk-big" src="{meta_full}" alt="Meta"><h3 class="vh">Meta</h3>')
(site / "index.html").write_text(landing)
print("Wrote public/index.html (landing) and public/app/index.html (app)")
