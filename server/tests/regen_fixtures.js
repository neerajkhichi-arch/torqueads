// After a data refresh: recompute the parity fixtures from the built app (public/app/index.html).
// Needs Node + Playwright (npm i -D playwright && npx playwright install chromium). Run: node server/tests/regen_fixtures.js
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const root = path.resolve(__dirname, '..', '..'); const fxPath = path.join(__dirname, 'fixtures.json');
  const fx = JSON.parse(fs.readFileSync(fxPath, 'utf8'));
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.join(root, 'public', 'app', 'index.html')); await p.waitForTimeout(1000);
  const out = await p.evaluate(fx => fx.map(f => { const m = reachModel(f.draft);
    return { cohort: m.cohort, reach: m.reach, imps: m.imps, spend: m.spend, freq: m.freq, over: m.overSupply, daily: m.dailyShort,
      cpm: priceQuote(f.draft.audience, f.draft.geos, f.draft).cpm,
      rows: m.rows.map(r => ({ ch: r.ch, matched: r.matched, reach: r.reach, imps: r.imps, cpm: r.cpm, cpv: r.cpv ?? null, over: !!r.over })) }; }), fx);
  fx.forEach((f, i) => f.out = out[i]);
  fs.writeFileSync(fxPath, JSON.stringify(fx, null, 1)); console.log(`Updated ${fx.length} fixtures`); await b.close();
})();
