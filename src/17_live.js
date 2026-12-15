/* ---------- Live audience calibration (BigQuery, GA4 flat tables) ----------
   Replaces the sample audience sizes with measured ones. Source: product-dashboard-487908.ga4_raw_data
   (cardekho_events_flat, bikedekho_events_flat + *_app_events_flat), page_view, 30 days to 13 Dec 2026.
   Counts are GA4 device IDs; PEOPLE_PER_DEVICE converts them to people (multi-browser / cookie churn).
   Shares are "share of that site's 30-day users who viewed pages with this value"; a user can carry
   several values (e.g. several price bands), so shares in one dimension can add up to more than 1.
   ZigWheels has no flat table yet, so it keeps the sample size. Refresh: connector/calibration_*.md */
const LIVE = {
  asOf: '13 Dec 2026', window: 30, PEOPLE_PER_DEVICE: 0.75,
  devices: { cd: { web: 20028376, app: 759975 }, bd: { web: 8396099, app: 257773 } },
};
(function applyLive(){
  const ppl = s => Math.round((LIVE.devices[s].web + LIVE.devices[s].app) * LIVE.PEOPLE_PER_DEVICE);
  SITES.cd.uv = ppl('cd');            // ≈15.6M people / 30 days (sample was 28M)
  SITES.bd.uv = ppl('bd');            // ≈6.5M (sample was 6.4M)
  const set = (dim, obj) => { for (const [k, v] of Object.entries(obj)) if (DIMS[dim].vals[k]) DIMS[dim].vals[k][1] = v; DIMS[dim].live = true; };
  // car dims: CarDekho web, base 20.03M devices
  set('body_car',  { SUV:.591, Hatchback:.182, Sedan:.140, MUV:.127, Luxury:.019, Pickup:.015 });
  set('price_car', { 'u5':.101, '5-10':.415, '10-15':.468, '15-20':.388, '20-30':.278, '30-50':.078, '50+':.092 });
  // bike dims: BikeDekho web, base 8.40M devices
  set('body_bike', { Commuter:.133, Scooter:.193, Sports:.280, Cruiser:.061, Adventure:.044, Premium:.194 });
  set('price_bike',{ 'u1':.254, '1-2':.317, '2-3':.199, '3-5':.134, '5+':.060 });
  // any-scope dims: CarDekho + BikeDekho, weighted by users (28.4M devices)
  set('vehicle',   { car:.70, bike:.30 });
  set('fuel',      { EV:.125, Petrol:.626, Diesel:.257, CNG:.214 });          // Hybrid: not tagged on the sites, sample kept
  set('market',    { new:.915, used:.085 });
  set('intent',    { onroad:.293, compare:.065, emi:.025, offers:.0065, dealer:.0106, reviews:.015 });   // test drive / lead: sample kept
  set('visitor',   { repeat:.407, new:.593 });
  set('recency',   { '7d':.288, '14d':.525, '30d':1 });
  // brand / model: share of all CarDekho + BikeDekho users (28.4M devices) who viewed that brand's or model's pages
  set('brand', { Maruti:.156, Hyundai:.088, Tata:.140, Mahindra:.136, Kia:.053, Toyota:.090, Honda:.070, MG:.029,
                 Skoda:.053, BMW:.021, Mercedes:.0147, Hero:.041, TVS:.045, Bajaj:.040, RE:.034, Ather:.0068, OlaE:.0046, KTM:.0145 });
  Object.assign(DIMS.brand.vals, { Yamaha:['Yamaha',.026], Renault:['Renault',.022], JSW:['JSW MG',.022],
                 Nissan:['Nissan',.017], LandRover:['Land Rover',.015], Suzuki2W:['Suzuki (two-wheeler)',.014] });
  set('model', { Creta:.0198, Nexon:.0198, XUV700:.0132, ScorpioN:.021, Seltos:.0185, Brezza:.0277, Swift:.0209,
                 GrandVitara:.0115, Fortuner:.0114, Classic350:.0068, Apache:.0063, Activa:.0064 });   // City, Rizta: below top-45, sample kept
  DIMS.model.vals.XUV700[0] = 'Mahindra XUV 7XO';
  Object.assign(DIMS.model.vals, { Hycross:['Toyota Innova Hycross',.0257], Punch:['Tata Punch',.0249], Thar:['Mahindra Thar',.0237],
                 Sierra:['Tata Sierra',.0229], Fronx:['Maruti Fronx',.0221], Venue:['Hyundai Venue',.0166], Sonet:['Kia Sonet',.0135],
                 Kylaq:['Skoda Kylaq',.0138], Splendor:['Hero Splendor Plus',.0139], Hunter350:['RE Hunter 350',.0083] });
  // city tier + geo split: each user's most frequent GA4 city, CarDekho + BikeDekho (27.0M devices with a known city)
  set('tier', { metro:.370, tier1:.383, tier2:.247 });   // metro = 8 largest metros; tier 1 = 46 named cities
  [.0861,.0382,.0597,.0429,.0444,.0448,.0215,.0326,.0368,.0360,.0084,.5486].forEach((v, i) => GEO_SHARE[i] = v);   // order = GEOS
  // intent level (definition in INTENT_DEF below), CarDekho + BikeDekho, 28.5M devices, 30 days
  set('intent_lvl', { high:.232, medium:.248, low:.521 });
})();

/* Combining rules with live shares.
   1) Several values in one live dimension overlap (one visitor browses several price bands),
      so their share is a union, 1 − ∏(1 − s), not a sum.
   2) Signals co-occur: measured SUV × ₹10–20L is ~1.13× what independence predicts (the sample model used 1.45). */
LIVE.BOOST = 1.13; LIVE.BOOST_SAMPLE = 1.45;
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
  high: 'High intent: in the last 14 days did at least one of these: checked on-road price, used EMI / loan pages, looked up a dealer or showroom, compared vehicles, or started a lead or test drive. ~23% of monthly users.',
  medium: 'Medium intent: no high-intent action, but researched specific models in the last 30 days — model or variant pages on 2+ days, or 3+ model pages. ~25% of monthly users.',
  low: 'Low intent: everyone else in the last 30 days — news, homepages, listings, or a single model page. ~52% of monthly users.',
};
