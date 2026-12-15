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
print(f"Wrote {out} and public/index.html ({len(html):,} bytes)")
