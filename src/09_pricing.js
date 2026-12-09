/* =====================================================================
   Audience pricing engine — Torque sets the CPM, the advertiser can't edit it.
   CPM = channel base rate × audience premium (price segment, intent, recency,
   model/brand conquest, location, scarcity), capped, and never below the
   margin floor over expected media cost. Locked on the campaign at launch.
   ===================================================================== */
const PRICING = {
  // Learned from 2026 Media Sales campaigns (1 Jan – 8 Dec): 75th-percentile buying CPM
  // YouTube / Demand Gen: MS-Cars-2026 DG P50 ₹61 · P75 ₹86 (167M impr); Audience-Layering DG ₹20, Video P75 ₹42
  // Meta: Media Sales -AUTO ₹36 avg on 1.83B impr (top campaigns ₹17–42)
  cost:{youtube:80, meta:40},       // expected media buy CPM (internal)
  markup:2.5,                       // sell base = cost × markup
  festive:.15,                      // Oct–Nov uplift (buying CPMs rise)
  minMargin:.40,                    // sell CPM never below cost × (1 + minMargin)
  cap:2.6,                          // max audience premium
  step:5,                           // round to ₹5
};
PRICING.base = {youtube: PRICING.cost.youtube*PRICING.markup, meta: PRICING.cost.meta*PRICING.markup};
const PX = {
  price_car:{'u5':1,'5-10':1,'10-15':1.08,'15-20':1.15,'20-30':1.25,'30-50':1.4,'50+':1.6},
  price_bike:{'u1':.95,'1-2':1,'2-3':1.1,'3-5':1.2,'5+':1.35},
  body_car:{Luxury:1.3,SUV:1.05},
  body_bike:{Premium:1.2,Adventure:1.15},
  fuel:{EV:1.12,Hybrid:1.08},
  intent_lvl:{high:1.35,medium:1.12},
  intent:{lead:1.3,testdrive:1.3,dealer:1.25,offers:1.2,emi:1.2,onroad:1.18,compare:1.08,reviews:1.05},
  recency:{'7d':1.2,'14d':1.1},
  tier:{metro:1.1,tier1:1.04},
};
const PX_LABEL = {price_car:'Car price segment',price_bike:'Bike price segment',body_car:'Body type',body_bike:'Bike category',fuel:'Powertrain',intent_lvl:'Intent level',intent:'Research activity',recency:'Recency',tier:'City tier'};
const METROS = ['Delhi NCR','Mumbai','Bengaluru','Chennai','Hyderabad','Kolkata','Pune'];

// Premium drivers for an audience: one factor per dimension (share-weighted across selected values, highest across OR groups)
function priceFactors(aud, geos){
  const best = {};
  for (const g of (aud?.groups||[])) for (const r of g.rules){
    if (r.neg || !r.vals.length) continue;
    let m = 1, lab = '';
    if (r.dim==='model'){ m = r.vals.length<=2 ? 1.22 : 1.15; lab = 'Model conquest'; }
    else if (r.dim==='brand'){ m = 1.1; lab = 'Brand intenders'; }
    else if (PX[r.dim]){ const vs = DIMS[r.dim].vals; let w=0, t=0;
      r.vals.forEach(v=>{ const s = vs[v]?.[1]||.01; w += s; t += s*(PX[r.dim][v]||1); });
      m = w ? t/w : 1; if (r.dim==='intent') m = Math.max(...r.vals.map(v=>PX.intent[v]||1));   // any strong signal counts
      lab = PX_LABEL[r.dim]; }
    if (m>1.001 && (!best[lab] || best[lab].m < m)) best[lab] = {m, why: r.vals.map(v=>dimLabel(r.dim,v)).slice(0,3).join(', ')+(r.vals.length>3?'…':'')};
  }
  const out = Object.entries(best).map(([l,o])=>({l, m:o.m, why:o.why}));
  if (geos?.length && !geos.includes('Rest of India') && geos.every(g=>METROS.includes(g))) out.push({l:'Metro-only targeting', m:1.1, why:geos.slice(0,3).join(', ')+(geos.length>3?'…':'')});
  const share = estimateAudience(aud, ['cd','bd','zw']).share;
  const sc = share<.02 ? 1.2 : share<.05 ? 1.12 : share<.15 ? 1.05 : 1;
  if (sc>1) out.push({l:'Niche audience', m:sc, why:`${pct(share, share<.1?1:0)} of all visitors`});
  return out.sort((a,b)=>b.m-a.m);
}
const r5 = v => Math.round(v/PRICING.step)*PRICING.step;
// share of the flight that falls in the festive window (1 Oct – 30 Nov)
function festiveShare(start, end){ if (!start||!end) return 0; const a=new Date(start), b=new Date(end); let n=0, f=0;
  for (let t=new Date(a); t<=b && n<400; t.setDate(t.getDate()+1)){ n++; if ([9,10].includes(t.getMonth())) f++; } return n? f/n : 0; }
function priceQuote(aud, geos, dates){
  const f = priceFactors(aud, geos);
  const fs = festiveShare(dates?.start, dates?.end); if (fs>0.01) f.push({l:'Festive season', m:1+PRICING.festive*fs, why:`${Math.round(fs*100)}% of the flight is in Oct–Nov`}); const raw = f.reduce((a,x)=>a*x.m, 1); const mult = Math.min(raw, PRICING.cap);
  const cpm = {}; LIVE_CH.forEach(ch=>{ cpm[ch] = Math.max(r5(PRICING.base[ch]*mult), r5(PRICING.cost[ch]*(1+PRICING.minMargin)+2)); });
  return {factors:f, mult, capped: raw>PRICING.cap, cpm};
}
// what the advertiser pays: locked price on a launched campaign, live quote on a draft
const quoteFor = d => d.cpmLock || priceQuote(d.audience, d.geos, d);
const blendedCpm = d => { const q = quoteFor(d); const sp = effSplit(d); const chs = (d.channels||LIVE_CH).filter(c=>q.cpm[c]);
  const imps = sum(chs.map(c=>d.budget*sp[c]/q.cpm[c])); return imps ? d.budget/imps : 0; };

const _chCpm = chCpm;
chCpm = (ch, d) => (ch==='youtube'||ch==='meta') ? (quoteFor(d).cpm[ch] || _chCpm(ch,d)) : _chCpm(ch,d);

// ----- advertiser UI: locked price card -----
const LOCK = '<span class="msi s20" aria-hidden="true">sell</span>';
let priceCard = function(d, {compact=false}={}){
  const q = quoteFor(d); const chs = (d.channels||LIVE_CH).filter(c=>q.cpm[c]);
  const drivers = q.factors.length ? q.factors.map(x=>`<span class="pdrv" title="${esc(x.why)}">${esc(x.l)} <b>+${Math.round((x.m-1)*100)}%</b></span>`).join('') : '<span class="pdrv">Broad in-market audience · base rate</span>';
  if (compact) return `<div class="pcard sm"><div class="pc-h">${LOCK}<span>Your CPM</span><span class="pc-fix">Audience rate</span></div>
    <div class="pc-rows">${chs.map(c=>`<div><span class="msi s20" style="color:${CH[c].color}">${CH[c].icon}</span>${CH[c].name}<b>₹${q.cpm[c]}</b></div>`).join('')}</div>
    <div class="pc-drv">${drivers}</div></div>`;
  return `<div class="pcard"><div class="pc-h">${LOCK}<span>Your CPM for this audience</span><span class="pc-fix">Rate guaranteed for your flight</span></div>
    <div class="pc-big">${chs.map(c=>`<div class="pc-ch"><span class="muted"><span class="msi s20" style="color:${CH[c].color}">${CH[c].icon}</span>${CH[c].name}</span><b>₹${q.cpm[c]}</b><small>per 1,000 impressions</small></div>`).join('')}
      ${chs.length>1?`<div class="pc-ch blend"><span class="muted">Blended at your split</span><b>₹${Math.round(blendedCpm(d))}</b><small>${fmtN(d.budget/blendedCpm(d)*1000)} impressions</small></div>`:''}</div>
    <div class="pc-why"><span class="eyebrow">Why this price</span><div class="pc-drv">${drivers}</div>
      <p class="muted">${q.factors.length?`Audience premium ×${q.mult.toFixed(2)}${q.capped?' (capped)':''} on the base rate. The narrower and higher-intent the audience, the higher the CPM — broaden it to lower the price.`:'You are on the base rate. Narrowing by price segment, intent or recency adds a premium.'} Once you launch, this rate is guaranteed for the whole flight — it won't rise with auction prices.</p></div></div>`;
};

// Budget step: price card on top, split table shows the locked CPM (no cost breakdown)
const _bud4 = WIZ_STEPS[4];
WIZ_STEPS[4] = d => priceCard(d) + _bud4(d)
  .replace('<th class="n">Buying CPM</th>','<th class="n">Your CPM</th>')
  .replace(/Off-site CPM = platform media[^.]*\./, 'CPMs are set by the audience you choose.');

// Forecast side panel: live CPM while the audience is narrowed
const _fp = forecastPanel;
forecastPanel = function(){ const d=S.draft; const h=_fp(); if (!d || S.wiz===4) return h;
  return h.replace('<div class="funnel">', estCard(d,{compact:true}) + '<div class="funnel">'); };

// Review step: show the price
const _rev7 = WIZ_STEPS[7];
WIZ_STEPS[7] = d => { const q = quoteFor(d); return _rev7(d).replace(' · bought on CPM', ` · CPM ${(d.channels||LIVE_CH).filter(c=>q.cpm[c]).map(c=>`${CH[c].name} ₹${q.cpm[c]}`)
.join(' · ')} (audience rate)`); };

// Launch: lock the price on the campaign
const _launch = ACT.launch;
ACT.launch = () => { const d=S.draft; if (d && !d.cpmLock){ const q=priceQuote(d.audience,d.geos,d); d.cpmLock = {cpm:q.cpm, mult:q.mult, factors:q.factors, capped:q.capped, at:new Date().toISOString()}; d.bid = Math.round(blendedCpm(d)); } _launch(); };

// Packages: price comes from the engine too
const pkgRange = p => { const q = priceQuote(p.aud, []); const v = LIVE_CH.map(c=>q.cpm[c]); return Math.min(...v)===Math.max(...v) ? `₹${v[0]}` : `₹${Math.min(...v)}–${Math.max(...v)}`; };
PACKAGES.forEach(p=>{ Object.defineProperty(p, 'cpm', {get(){ return pkgRange(p).replace(/^₹/,''); }, set(){}, configurable:true}); });

// ----- admin: rate card & pricing engine -----
VIEWS.pricing = () => `<p class="muted" style="margin:0;max-width:80ch">Advertisers never set a price. Torque quotes a fixed CPM from the audience they build: channel base rate × audience premium, never below the margin floor. The quote is locked on the campaign at launch.</p>
  ${panel('Learned buying cost — 2026 campaigns', `<div class="tbl-wrap"><table><thead><tr><th>Source (1 Jan – 8 Dec 2026)</th><th class="n">Impressions</th><th class="n">Spend</th><th class="n">Avg CPM</th><th class="n">Median</th><th class="n">75th pct</th></tr></thead><tbody>
    ${[['Google · MS-Cars-2026 · Demand Gen','167M','₹88L','₹53','₹61','₹86'],['Google · Audience-Layering · Demand Gen','58M','₹11.8L','₹20','₹22','₹28'],['Google · Audience-Layering · YouTube Video','6.4M','₹4.0L','₹63','₹40','₹42'],['Meta · Media Sales -AUTO (all objectives)','1.83B','₹6.69 Cr','₹36','—','—']].map(r=>`<tr><td>${r[0]}</td>${r.slice(1).map(v=>`<td class="n">${v}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <p class="muted" style="margin:10px 16px 14px;font-size:12.5px">Expected cost is set near the 75th percentile so most campaigns land under it. Luxury brands bought at ~1.2–1.5× mass brands (BMW ₹82, Citroen ₹91 vs Tata ₹47, Honda ₹53), so most of the audience premium is margin. Refresh weekly from live Torque delivery.</p>`, {pad:false, sub:'Feeds expected media cost below'})}
  ${panel('Base rates and margin floor', `<div class="tbl-wrap"><table><thead><tr><th>Channel</th><th class="n">Base sell CPM (₹)</th><th class="n">Expected media cost</th><th class="n">Floor (cost + ${pct(PRICING.minMargin,0)})</th><th class="n">Margin at base</th></tr></thead><tbody>
    ${LIVE_CH.map(c=>`<tr><td>${chTag(c)}</td><td class="n"><input type="number" min="1" id="pb-${c}" aria-label="${CH[c].name} base CPM" value="${PRICING.base[c]}" data-act-change="px-base" data-ch="${c}" style="width:90px;text-align:right;padding:4px 6px"></td><td class="n">₹${PRICING.cost[c]}</td><td class="n">₹${r5(PRICING.cost[c]*(1+PRICING.minMargin)+2)}</td><td class="n">${pct(1-PRICING.cost[c]/PRICING.base[c],0)}</td></tr>`).join('')}</tbody></table></div>`, {pad:false, sub:`Base = cost × ${PRICING.markup} · premium capped at ×${PRICING.cap} · festive +${Math.round(PRICING.festive*100)}% in Oct–Nov`})}
  <div class="grid g2">${panel('Audience premiums', `<div class="tbl-wrap"><table><thead><tr><th>Driver</th><th>Values</th></tr></thead><tbody>
    ${Object.entries(PX).map(([k,vs])=>`<tr><td>${PX_LABEL[k]}</td><td class="ink2" style="font-size:12.5px">${Object.entries(vs).filter(([,m])=>m!==1).map(([v,m])=>`${dimLabel(k,v)} <b>${m<1?'−':'+'}${Math.round(Math.abs(m-1)*100)}%</b>`).join(' · ')}</td></tr>`).join('')}
    <tr><td>Model / brand conquest</td><td class="ink2" style="font-size:12.5px">1–2 models <b>+22%</b> · 3+ models <b>+15%</b> · brand <b>+10%</b></td></tr>
    <tr><td>Location</td><td class="ink2" style="font-size:12.5px">Metro cities only <b>+10%</b></td></tr>
    <tr><td>Festive season</td><td class="ink2" style="font-size:12.5px">Flight in Oct–Nov <b>+${Math.round(PRICING.festive*100)}%</b> (pro-rated by days)</td></tr>
    <tr><td>Niche audience</td><td class="ink2" style="font-size:12.5px">&lt;2% of visitors <b>+20%</b> · &lt;5% <b>+12%</b> · &lt;15% <b>+5%</b></td></tr></tbody></table></div>`, {pad:false})}
  ${panel('Package quotes', `<div class="tbl-wrap"><table><thead><tr><th>Package</th><th class="n">Premium</th>${LIVE_CH.map(c=>`<th class="n">${CH[c].name}</th>`).join('')}<th class="n">Margin</th></tr></thead><tbody>
    ${PACKAGES.map(p=>{ const q=priceQuote(p.aud,[]); const mg = 1 - sum(LIVE_CH.map(c=>PRICING.cost[c]))/sum(LIVE_CH.map(c=>q.cpm[c])); return `<tr><td><b>${p.name}</b></td><td class="n">×${q.mult.toFixed(2)}</td>${LIVE_CH.map(c=>`<td class="n">₹${q.cpm[c]}</td>`).join('')}<td class="n">${pct(mg,0)}</td></tr>`; }).join('')}</tbody></table></div>`, {pad:false, sub:'Margin = sell CPM vs expected media cost'})}</div>`;
ACT_CHANGE['px-base'] = el => { const v = +el.value; if (v>0){ PRICING.base[el.dataset.ch] = v; audit('adops@torque','Ad Ops','Changed base CPM',`${CH[el.dataset.ch].name} ₹${v}`); toast(`${CH[el.dataset.ch].name} base CPM set to ₹${v}`); render(); } };

// styles
document.head.insertAdjacentHTML('beforeend', `<style>
.pcard{border:1px solid var(--line);border-radius:14px;padding:16px 18px;background:linear-gradient(180deg,rgba(236,106,60,.06),transparent 70%);display:grid;gap:12px}
.pcard .pc-h{display:flex;align-items:center;gap:8px;font-weight:600;font-size:14px}
.pcard .pc-h .msi{color:#E4572E}
.pcard .pc-fix{margin-left:auto;font-size:11.5px;font-weight:500;color:#B5401F;background:rgba(236,106,60,.12);padding:3px 9px;border-radius:999px}
.pcard .pc-big{display:flex;flex-wrap:wrap;gap:10px}
.pcard .pc-ch{flex:1 1 150px;background:var(--surface,#fff);border:1px solid var(--line);border-radius:12px;padding:10px 14px;display:grid;gap:2px}
.pcard .pc-ch .muted{display:flex;align-items:center;gap:6px;font-size:12.5px}
.pcard .pc-ch b{font-size:24px;font-weight:700;letter-spacing:-.3px;font-variant-numeric:tabular-nums}
.pcard .pc-ch small{color:var(--ink-2);font-size:11.5px}
.pcard .pc-ch.blend{background:transparent;border-style:dashed}
.pcard .pc-why{display:grid;gap:6px}.pcard .pc-why p{margin:0;font-size:12.5px}
.pc-drv{display:flex;flex-wrap:wrap;gap:6px}
.pdrv{font-size:12px;padding:3px 9px;border-radius:999px;background:var(--bg-2,#f3f4f6);border:1px solid var(--line);cursor:default}
.pdrv b{color:#B5401F;font-weight:600}
.pcard.sm{padding:12px 14px;gap:8px}
.pcard.sm .pc-h{font-size:13px}
.pcard.sm .pc-rows{display:grid;gap:4px}
.pcard.sm .pc-rows>div{display:flex;align-items:center;gap:8px;font-size:13px}
.pcard.sm .pc-rows b{margin-left:auto;font-size:16px;font-variant-numeric:tabular-nums}
</style>`);

/* ---------- Google-style projection: estimated results with ranges ---------- */
const RNG = {cpmLo:.92, cpmHi:1.08, reach:.12, vtr:{youtube:[.25,.32]}, ctr:{youtube:[.004,.007], meta:[.009,.014]}};
const floorCpm = ch => r5(PRICING.cost[ch]*(1+PRICING.minMargin)+2);
const cpmRange = (ch, q) => [Math.max(floorCpm(ch), r5(q*RNG.cpmLo)), r5(q*RNG.cpmHi)];
const xrng = (a,b,f=fmtN) => { const x=f(a), y=f(b); return x===y ? x : `${x}–${y}`; };
const inr = v => '₹'+Math.round(v).toLocaleString('en-IN');
function projection(d){
  const q = quoteFor(d); const fc = forecastChannels(d);
  const rows = fc.rows.filter(r=>q.cpm[r.ch]).map(r=>{ const [lo,hi] = cpmRange(r.ch, q.cpm[r.ch]); const cap = (r.avail||r.imps)*.6;
    const iLo = Math.min(r.budget/hi*1000, cap), iHi = Math.min(r.budget/lo*1000, cap);
    const v = RNG.vtr[r.ch], c = RNG.ctr[r.ch]||[.005,.01];
    return {ch:r.ch, cpm:[lo,hi], imps:[iLo,iHi], budget:r.budget, views: v?[iLo*v[0], iHi*v[1]]:null, clicks:[iLo*c[0], iHi*c[1]], reach:r.reach}; });
  const S2 = k => [sum(rows.map(r=>r[k]?.[0]||0)), sum(rows.map(r=>r[k]?.[1]||0))];
  const imps = S2('imps'); const spend = sum(rows.map(r=>r.budget));
  return {q, rows, imps, cpm:[spend/imps[1]*1000, spend/imps[0]*1000], reach:[fc.reach*(1-RNG.reach), fc.reach*(1+RNG.reach)], views:S2('views'), clicks:S2('clicks'), days:fc.days, hasYT: rows.some(r=>r.views)};
}
function estCard(d, {compact=false}={}){
  const p = projection(d); const drivers = p.q.factors.map(x=>`<span class="pdrv" title="${esc(x.why)}">${esc(x.l)}</span>`).join('');
  const metric = (l, v, sub='') => `<div class="em"><span>${l}</span><b>${v}</b>${sub?`<small>${sub}</small>`:''}</div>`;
  const grid = `<div class="em-grid">${compact?'':metric('Impressions', xrng(...p.imps))+metric('Reach', xrng(...p.reach), 'unique people')}${metric('Avg. CPM', xrng(...p.cpm, inr))}${p.hasYT?metric('Video views', xrng(...p.views), 'YouTube'):''}${metric('Clicks', xrng(...p.clicks))}</div>`;
  const foot = `<p class="muted em-foot">Estimates for the whole flight (${p.days} days), based on similar automotive campaigns and the size of your audience. They aren't guaranteed.</p>`;
  if (compact) return `<div class="pcard sm"><div class="pc-h"><span class="msi s20" aria-hidden="true">insights</span><span>Your estimated results</span></div>${grid}${foot}</div>`;
  return `<div class="pcard"><div class="pc-h"><span class="msi s20" aria-hidden="true">insights</span><span>Your estimated results</span><span class="pc-fix">${inr(d.budget)} budget</span></div>${grid}
    <div class="tbl-wrap"><table class="em-tbl"><thead><tr><th>Channel</th><th class="n">Budget</th><th class="n">Impressions</th><th class="n">Avg. CPM</th>${p.hasYT?'<th class="n">Views</th>':''}<th class="n">Clicks</th></tr></thead><tbody>
      ${p.rows.map(r=>`<tr><td>${chTag(r.ch)}</td><td class="n">${fmtINR(r.budget)}</td><td class="n">${xrng(...r.imps)}</td><td class="n">${xrng(...r.cpm, inr)}</td>${p.hasYT?`<td class="n">${r.views?xrng(...r.views):'—'}</td>`:''}<td class="n">${xrng(...r.clicks)}</td></tr>`).join('')}</tbody></table></div>
    ${drivers?`<div class="pc-why"><span class="eyebrow">What's shaping your CPM</span><div class="pc-drv">${drivers}</div><p class="muted">Narrow, high-intent audiences cost more to reach. Broaden the audience to lower the CPM and reach more people.</p></div>`:''}
    ${foot}</div>`;
}
// swap the price card for the projection everywhere
priceCard = estCard;
WIZ_STEPS[4] = d => estCard(d) + _bud4(d)
  .replace(/<th class="n">(Buying|Your) CPM<\/th>/,'<th class="n">Avg. CPM (est.)</th>')
  .replace(/<td class="n">₹(\d+)<\/td><\/tr>/g, (m,v)=>{ const ch = LIVE_CH.find(c=>quoteFor(S.draft).cpm[c]===+v); return ch ? `<td class="n">${xrng(...cpmRange(ch,+v), inr)}</td></tr>` : m; })
  .replace(/Off-site CPM = platform media[^.]*\.|CPMs are set by the audience you choose\./, 'CPM ranges are estimates for this audience.');
WIZ_STEPS[7] = d => { const p = projection(d); return _rev7(d).replace(' · bought on CPM', ` · est. ${xrng(...p.imps)} impressions at ${xrng(...p.cpm, inr)} avg. CPM`); };
document.head.insertAdjacentHTML('beforeend', `<style>
.em-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px}
.em{background:var(--surface,#fff);border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:2px}
.em span{font-size:12px;color:var(--ink-2)}.em b{font-size:18px;font-weight:700;letter-spacing:-.2px;font-variant-numeric:tabular-nums}
.em small{font-size:11px;color:var(--ink-2)}
.pcard.sm .em-grid{grid-template-columns:1fr 1fr}.pcard.sm .em b{font-size:15px}
.em-foot{margin:0;font-size:11.5px}
.pcard .pc-h .msi{color:#E4572E}
.em-tbl td,.em-tbl th{padding:8px 10px;font-size:13px}
</style>`);
