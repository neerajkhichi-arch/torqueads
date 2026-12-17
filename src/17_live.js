/* ---------- Live audience calibration (BigQuery, GA4 flat tables) ----------
   Replaces the sample audience sizes with measured ones. Source: product-dashboard-487908.ga4_raw_data
   (cardekho_events_flat, bikedekho_events_flat + *_app_events_flat), page_view, 30 days to 13 Dec 2026.
   Counts are GA4 device IDs; PEOPLE_PER_DEVICE converts them to people (multi-browser / cookie churn).
   Shares are "share of that site's 30-day users who viewed pages with this value"; a user can carry
   several values (e.g. several price bands), so shares in one dimension can add up to more than 1.
   ZigWheels has no flat table yet, so it keeps the sample size. Refresh: connector/bq_calibrate.py */
/* Numbers live in src/live_data.json (injected by build.py as LIVE_DATA); refresh with connector/bq_calibrate.py. */
const LIVE = { asOf: LIVE_DATA.asOf, window: LIVE_DATA.window, PEOPLE_PER_DEVICE: LIVE_DATA.people_per_device, devices: LIVE_DATA.devices };
(function applyLive(){
  const ppl = s => Math.round((LIVE.devices[s].web + LIVE.devices[s].app) * LIVE.PEOPLE_PER_DEVICE);
  // base pool = the Warm window (60 days); ZigWheels has no flat table yet: its sample monthly size is scaled by
  // the window ratio measured on CarDekho + BikeDekho, and stays marked as an estimate
  const W = LIVE_DATA.devices_by_window, P = LIVE_DATA.people_per_device_by_window || {};
  // Audience sizes are VISITORS (GA4 devices), the same basis as the website headline and our UU reports.
  // Off-site reach converts visitors to people with PPD_REACH (see chAudience), because platforms reach people.
  const vis = s => Math.round(LIVE.devices[s].web + LIVE.devices[s].app);
  const vw = w => W && W[w] ? ['cd','bd'].reduce((a, s) => a + W[w][s].web + W[w][s].app, 0) : 0;
  const zwScale = vw('30') ? vw(String(LIVE.window)) / vw('30') : 1;   // ZigWheels sample is a 30-day figure
  LIVE.PPD_REACH = P[String(LIVE.window)] || LIVE.PEOPLE_PER_DEVICE;
  SITES.cd.uv = vis('cd'); SITES.bd.uv = vis('bd');
  SITES.zw.uv = Math.round(SITES.zw.uv / (P['30'] || LIVE.PEOPLE_PER_DEVICE) * zwScale); SITES.zw.estimate = true;   // sample is people → visitors
  for (const [dim, vals] of Object.entries(LIVE_DATA.shares)) { const d = DIMS[dim]; if (!d) continue;
    for (const [k, v] of Object.entries(vals)) { if (d.vals[k]) d.vals[k][1] = v; else d.vals[k] = [LIVE_DATA.labels?.[dim]?.[k] || k, v]; }
    d.live = true; }
  for (const [dim, lbls] of Object.entries(LIVE_DATA.labels || {})) for (const [k, l] of Object.entries(lbls)) if (DIMS[dim]?.vals[k]) DIMS[dim].vals[k][0] = l;
  LIVE_DATA.geo_share.forEach((v, i) => GEO_SHARE[i] = v);     // order = GEOS
})();

/* Combining rules with live shares.
   1) Several values in one live dimension overlap (one visitor browses several price bands),
      so their share is a union, 1 − ∏(1 − s), not a sum.
   2) Signals co-occur: measured SUV × ₹10–20L is ~1.13× what independence predicts (the sample model used 1.45). */
LIVE.BOOST = LIVE_DATA.boost || 1.13; LIVE.BOOST_SAMPLE = 1.45;
ruleShare = function(r){ const d = DIMS[r.dim]; if (!d || !r.vals.length) return 1;
  const ss = r.vals.map(v => d.vals[v]?.[1] || 0);
  const s = clamp(d.live ? 1 - ss.reduce((a, x) => a * (1 - x), 1) : sum(ss), 0, 1);
  return r.neg ? 1 - s : s; };
estimateAudience = function(aud, sites){
  sites = sites?.length ? sites : ['cd','bd','zw'];
  const all = sitePool(sites, 'any');
  const groups = (aud?.groups||[]).filter(g => g.rules.some(r => r.vals.length));
  if (!groups.length) return { users: all, share: 1, all };
  let notReached = 1;
  for (const g of groups){
    const pool = sitePool(sites, groupScope(g));
    const rules = g.rules.filter(r => r.vals.length && !(r.dim==='vehicle' && !r.neg));
    const shares = rules.map(ruleShare);
    let p = shares.reduce((a, b) => a * b, 1);
    if (shares.length > 1){ const k = rules.every(r => DIMS[r.dim]?.live) ? LIVE.BOOST : LIVE.BOOST_SAMPLE;
      p = Math.min(p * Math.pow(k, shares.length - 1), Math.min(...shares)); }
    notReached *= 1 - clamp(pool * p / all, 0, 1);
  }
  const users = all * (1 - notReached);
  return { users, share: users / all, all };
};

/* Intent level definitions, shown on the ⓘ icons (builder chips, Auto Intent package, temperature cards). */
const INTENT_DEF = {
  high: `High intent: in the last 14 days did at least one of these: checked on-road price, used EMI / loan pages, looked up a dealer or showroom, compared vehicles, or started a lead or test drive. ~${Math.round(LIVE_DATA.shares.intent_lvl.high*100)}% of the 60-day audience.`,
  medium: `Medium intent: no high-intent action, but researched specific models in the last 30 days — model or variant pages on 2+ days, or 3+ model pages. ~${Math.round(LIVE_DATA.shares.intent_lvl.medium*100)}% of the 60-day audience.`,
  low: `Low intent: everyone else in the last 60 days — news, homepages, listings, or a single model page. ~${Math.round(LIVE_DATA.shares.intent_lvl.low*100)}% of the 60-day audience.`,
};
