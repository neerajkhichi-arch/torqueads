/* =====================================================================
   ReachIQ forecast v2 (Tanuj's review, 12 Dec 2026) — ONE reach model,
   used by every screen: cohort → matched audience per platform → reach at budget.
   - reach never exceeds the matched audience; cross-channel reach ≤ cohort
   - budget, location, formats, creative length and frequency all move the forecast
   - over-supply blocks launch; daily cap vs total budget is checked
   - reach / frequency / view completion / cost per person reached lead (no clicks)
   - CPV derived from CPM and view rate (consistent pricing); internal GM view
   ===================================================================== */

/* ---- inputs that now move the forecast ---- */
const TEMP = {hot:{size:.22, price:1.30, label:"Hot", desc:"High intent, price checks, repeat visits, last 14 days"}, warm:{size:1, price:1, label:"Warm", desc:"Researched in the last 60 days"}, mix:{size:1.6, price:.80, label:"Warm + Cool", desc:"Adds older or lighter engagement (61–180 days); sold only in this mix"}};
const tempSize = d => (TEMP[d.temp]||TEMP.warm).size;
const geoShare = d => d.geos?.length ? Math.min(1, sum(d.geos.map(g=>GEO_SHARE[GEOS.indexOf(g)]||0))) : 1;   // GEO_SHARE from the engine
const flightDays = d => Math.max(1, Math.round((new Date(d.end)-new Date(d.start))/DAY)+1);
const YT_FMT = { instream:{cpm:1.00}, nonskip:{cpm:1.20, c100:.85}, bumper:{cpm:.90, c100:.92}, shorts:{cpm:.80, c100:.30}, infeed:{cpm:.70, c100:.20} };
const SKIP_LEN = [[6,'6 s',.60,.85],[15,'15 s',.38,1],[20,'20 s',.32,1.05],[30,'30 s',.27,1.1],[45,'45 s cutdown',.24,1.15],[120,'2 min film',.22,1.2],[180,'3 min film',.20,1.2]];   // [s, label, completion, CPM factor]
const skipCpm = len => (SKIP_LEN.find(x=>x[0]===+len)||SKIP_LEN[1])[3];
const skipC100 = len => (SKIP_LEN.find(x=>x[0]===+len)||SKIP_LEN[1])[2];
function ytMix(d){ const ks = (d.yt?.formats?.length ? d.yt.formats : ['instream']); const len = +d.ytLen || 15;
  const it = ks.map(k=>{ const b = YT_FMT[k]||YT_FMT.instream; return {cpm: k==='instream' ? b.cpm*skipCpm(len) : b.cpm, c100: k==='instream' ? skipC100(len) : b.c100}; });
  return {cpm: sum(it.map(x=>x.cpm))/it.length, c100: sum(it.map(x=>x.c100))/it.length, len}; }
const META_C100 = .12;                           // ThruPlay-style completion on Reels/Feed
const quartiles = c => [Math.pow(c,.35), Math.pow(c,.65), Math.pow(c,.85), c];   // 25 / 50 / 75 / 100 %
const REACHABLE = .85;
const RQ_SUPPLY = {youtube:45, meta:35};      // monthly ad opportunities per matched user (YouTube / FB+IG are heavy-use apps)                           // share of a matched list a platform can actually serve
const SPREAD = 2.2;                              // how fast reach saturates with impressions
function freqCapTotal(d){ const n = +d.freq?.n || 3, days = flightDays(d); return d.freq?.per==='week' ? n*Math.ceil(days/7) : n*days; }

/* geo applies to everything downstream; off-site campaigns use all three sites */
const _chA0 = chAudience; chAudience = (ch, d) => _chA0(ch, d) * geoShare(d) * tempSize(d);
const _edc0 = ensureDraftChannels; ensureDraftChannels = d => { _edc0(d); if (!d.channels.includes('owned')) d.sites = ['cd','bd','zw']; d.ytLen ||= 15; };

/* consistent CPV: CPV = CPM ÷ 1000 ÷ view rate */
const vtrOf = d => { const len = +d.ytLen || 15; return len > 30 ? .30 : skipC100(len); };   // skippable view rate (billable view = 30 s or completion)
cpvQuote = d => { const q = quoteFor(d).cpm.youtube * ytMix(d).cpm; const v = vtrOf(d); const r = q/1000/v;
  const fl = floorCpm('youtube')/1000/v; return {rec:Math.round(r*100)/100, range:[Math.max(fl, r*.92), r*1.08], floor:fl}; };

/* ---- THE model ---- */
function reachModel(d){
  ensureDraftChannels(d);
  const days = flightDays(d), geo = geoShare(d), cohort = cohortPool(d.audience) * geo * tempSize(d);
  const q = quoteFor(d), sp = effSplit(d), mix = ytMix(d), cap = freqCapTotal(d), target = d.freqMode==='target' ? (+d.freqTarget||9) : 0;
  const rows = d.channels.filter(ch=>LIVE_CH.includes(ch)).map(ch=>{
    const budget = d.budget * sp[ch];
    const matched = Math.min(cohort, chAudience(ch, d));
    const reachable = matched * REACHABLE;
    const perPerson = Math.min(cap, (RQ_SUPPLY[ch]||10) * days/30 * .6);
    const maxImps = reachable * perPerson;
    let cpm = (+d.negCpm?.[ch]) || q.cpm[ch] * (ch==='youtube' ? mix.cpm : 1), cpv = null, c100 = ch==='youtube' ? mix.c100 : META_C100;
    let wantImps = budget / cpm * 1000;
    if (ch==='youtube' && d.ytBuy==='CPV' && canCPV(d)){ cpv = (+d.negCpv) || cpvQuote(d).rec; const v = vtrOf(d); wantImps = budget / cpv / v; cpm = cpv * v * 1000; }
    const imps = Math.min(wantImps, maxImps);
    const reach = target ? Math.min(reachable, imps/target) : reachable * (1 - Math.exp(-imps/(Math.max(1,reachable)*Math.min(SPREAD, Math.max(1.1, cap*.45)))));   // a tight cap flattens frequency → more unique reach
    const spend = imps * cpm / 1000;
    const views = ch==='youtube' ? imps * (mix.len > 30 ? .30 : c100) : imps * META_C100;
    const ok = matched >= (OFFSITE.minList[ch]||1000);
    return {ch, budget, matched, reachable, maxImps, imps, reach, freq: imps/Math.max(1,reach), cpm, cpv, c100, quart: quartiles(c100), views, spend,
            overSupply: wantImps > maxImps*1.02, maxSpend: maxImps * cpm / 1000, ok, perPerson};
  });
  const reach = cohort * (1 - rows.reduce((a,r)=>a*(1 - Math.min(1, r.reach/Math.max(1,cohort))), 1));
  const imps = sum(rows.map(r=>r.imps)), spend = sum(rows.map(r=>r.spend));
  const yt = rows.find(r=>r.ch==='youtube');
  return {days, geo, cohort, rows, reach, imps, spend, budget: d.budget, views: sum(rows.map(r=>r.views)),
    freq: imps/Math.max(1,reach), cpp: spend/Math.max(1,reach), cpm: spend/Math.max(1,imps)*1000, yt,
    overSupply: rows.some(r=>r.overSupply), billable: spend, dailyShort: (+d.daily||0) > 0 && d.daily*days < d.budget*0.98, target};
}
const band = (v, cap) => [v*.9, Math.min(v*1.1, cap ?? Infinity)];
const pctS = v => (v*100 < 10 ? (v*100).toFixed(1) : Math.round(v*100)) + '%';

/* everything else reads the same model */
forecastChannels = function(d){ const m = reachModel(d);
  return {rows: m.rows.map(r=>({ch:r.ch, users:r.matched, avail:r.maxImps, imps:r.imps, reach:r.reach, budget:r.budget, cpm:r.cpm, ok:r.ok, canDeliver:!r.overSupply})), reach:m.reach, imps:m.imps, days:m.days}; };
projection = function(d){ const m = reachModel(d); const q = quoteFor(d);
  const rows = m.rows.map(r=>({ch:r.ch, budget:r.budget, cpm:[r.cpm*.95, r.cpm*1.05], imps:band(r.imps, r.maxImps), views:r.ch==='youtube'?band(r.views):null, clicks:[0,0], reach:r.reach, cpv:r.cpv?[r.cpv,r.cpv]:null}));
  return {q, rows, imps:band(m.imps), cpm:[m.cpm*.95, m.cpm*1.05], reach:band(m.reach, m.cohort), views:band(m.views), clicks:[0,0], days:m.days, hasYT:!!m.yt, freq:[m.freq*.95, m.freq*1.05], cpv: m.yt?.cpv?[m.yt.cpv,m.yt.cpv]:null}; };

/* ---- one funnel, same labels everywhere ---- */
/* How firm each number is: Measured (our BigQuery data) · Estimated (assumed rates) · Model (calculated) */
const SRC_TAG = {meas:['Measured','q-meas'], est:['Estimated','q-est'], model:['Model','q-model']};
const srcTag = k => `<span class="srctag s-${k}">${SRC_TAG[k][0]}<span class="gl-i" role="button" tabindex="0" data-gl-term="${SRC_TAG[k][1]}" aria-label="What does ${SRC_TAG[k][0]} mean?"><span class="msi" aria-hidden="true">info</span></span></span>`;
function funnelHTML(d, m){ const chs = m.rows;
  return `<div class="rfun">
    <div class="rf-step"><span class="rf-k">1 · Cohort</span>${srcTag('meas')}<b>${fmtN(m.cohort)}</b><small>visitors · ${esc(d.audienceName||'Custom audience')} · CarDekho, BikeDekho, ZigWheels (est.)${m.geo<1?` · ${pctS(m.geo)} in selected cities`:''}</small></div>
    <div class="rf-step"><span class="rf-k">2 · Matched audience</span>${srcTag('est')}${chs.map(r=>`<div class="rf-ch"><span>${CH[r.ch].name}</span><b>${fmtN(r.matched)}</b><small>${pctS(r.matched/Math.max(1,m.cohort))} of cohort</small></div>`).join('')}</div>
    <div class="rf-step hi"><span class="rf-k">3 · Estimated reach at ${fmtINR(d.budget)}</span>${srcTag('model')}<b>${xrng(...band(m.reach, m.cohort))}</b><small>${pctS(m.reach/Math.max(1,m.cohort))} of cohort · ${fx(m.freq)} avg frequency</small></div></div>`; }
function warnHTML(d, m){ const out=[];
  if (m.overSupply){ const r=m.rows.filter(x=>x.overSupply); out.push(`<div class="note bad">${r.map(x=>`<b>${CH[x.ch].name}</b> can deliver about <b>${fmtINR(x.maxSpend)}</b> to this audience at your frequency cap (budget ${fmtINR(x.budget)})`).join('; ')}. Lower the budget, widen the audience or cities, or raise the frequency cap. Launch is blocked until this is fixed; only delivered impressions are billed.</div>`); }
  if (m.dailyShort) out.push(`<div class="note warn">Your daily cap of <b>${fmtINRx(d.daily)}</b> × ${m.days} days spends at most <b>${fmtINRx(d.daily*m.days)}</b>, less than the ${fmtINRx(d.budget)} budget. <button class="linkbtn" data-act="fix-daily">Set daily cap to ${fmtINRx(Math.ceil(d.budget/m.days/100)*100)}</button></div>`);
  return out.join(''); }
estCard = function(d, o={}){ const m = reachModel(d); const yt = m.yt;
  const met = (l, v, s='') => `<div class="em"><span>${l}</span><b>${v}</b>${s?`<small>${s}</small>`:''}</div>`;
  const grid = `<div class="em-grid">${met('Reach', xrng(...band(m.reach, m.cohort)), `unique people · ${pctS(m.reach/Math.max(1,m.cohort))} of cohort`)}${met('Avg. frequency', fx(m.freq), m.target?`planned to ${m.target}`:`cap ${d.freq?.n||3}/${d.freq?.per||'day'}`)}${o.compact?'':met('Impressions', xrng(...band(m.imps)))}${yt?met('50% view completion', pctS(yt.quart[1]), `YouTube · ${fmtN(yt.imps*yt.quart[1])} views`):''}${met('Cost per person reached', '₹'+m.cpp.toFixed(2))}${o.compact?'':met(yt?.cpv?'CPV · CPM':'Avg. CPM', yt?.cpv?`₹${yt.cpv.toFixed(2)} · ₹${Math.round(m.cpm)}`:`₹${Math.round(m.cpm)}`)}</div>`;
  const foot = `<p class="muted em-foot">Estimates for ${m.days} days from the same model on every screen: cohort size, platform match rates, your cities, formats, creative length and frequency. Not guaranteed.</p>`;
  if (o.compact) return `<div class="pcard sm" id="estbox-sm"><div class="pc-h"><span class="msi s20" aria-hidden="true">insights</span><span>Your estimated results</span></div>${funnelHTML(d,m)}${grid}${foot}</div>`;
  return `<div class="pcard" id="estbox"><div class="pc-h"><span class="msi s20" aria-hidden="true">insights</span><span>Your estimated results</span><span class="pc-fix">${fmtINR(d.budget)} · ${m.days} days</span></div>
    ${funnelHTML(d,m)}${warnHTML(d,m)}${grid}
    <div class="tbl-wrap"><table class="em-tbl"><thead><tr><th>Channel</th><th class="n">Budget</th><th class="n">Matched</th><th class="n">Reach</th><th class="n">Freq.</th><th class="n">Impressions</th><th class="n">25/50/75/100% viewed</th><th class="n">${yt?.cpv?'CPV / CPM':'CPM'}</th></tr></thead><tbody>
      ${m.rows.map(r=>`<tr><td>${chTag(r.ch)}</td><td class="n">${fmtINR(r.budget)}</td><td class="n">${fmtN(r.matched)}</td><td class="n">${fmtN(r.reach)}</td><td class="n">${fx(r.freq)}</td><td class="n">${fmtN(r.imps)}</td><td class="n">${r.quart.map(x=>Math.round(x*100)).join(' / ')}%</td><td class="n">${r.cpv?`₹${r.cpv.toFixed(2)} / `:''}₹${Math.round(r.cpm)}</td></tr>`).join('')}</tbody></table></div>
    ${foot}</div>`; };
priceCard = estCard;

/* side panel = the same card (compact) + selection */
forecastPanel = function(){ const d=S.draft; if (!d) return ''; const m = reachModel(d);
  return `<header><h2>Delivery forecast</h2><span class="sp"></span><span class="sub">updates live</span></header><div class="body stack">${estCard(d,{compact:true})}
    <div class="funnel">${[['Selected audience', esc(d.audienceName)],['Cities', d.geos?.length? d.geos.join(', ') : 'All India'],['Flight', `${dstr(d.start)} – ${dstr(d.end)}`]].map(([l,v])=>`<div class="fr"><span class="muted">${l}</span><b style="text-align:right">${v}</b></div>`).join('')}</div>
    ${m.overSupply?'<div class="note bad">Budget exceeds what this audience can absorb — see Budget step.</div>': m.rows.some(r=>!r.ok)?'<div class="note bad">Audience too small on a channel — broaden it.</div>':'<div class="note good">Deliverable as planned.</div>'}</div>`; };
/* typing updates both the side panel and the main box; leaving a field re-renders the step */
const _rr0 = rr; rr = mode => { _rr0(mode); if (mode==='fc' && S.draft){ const b=$('#estbox'); if (b) b.outerHTML = estCard(S.draft); } };
document.addEventListener('change', e => { const el=e.target; if (el.dataset?.bind?.startsWith('draft.') && el.dataset.live && !el.dataset.rr) setTimeout(()=>{ if (document.activeElement===document.body || !document.activeElement?.closest('input,select,textarea')) render(); }, 0); });
ACT['fix-daily'] = () => { const d=S.draft; d.daily = Math.ceil(d.budget/flightDays(d)/100)*100; toast(`Daily cap set to ${fmtINRx(d.daily)}`); render(); };

/* ---- channel tiles + audience cards say the same thing ---- */
const _w1r = WIZ_STEPS[1];
WIZ_STEPS[1] = d => { const m = reachModel(d);
  let h = _w1r(d).replace(/<small style="color:var\(--ink\)">([^<]*) reachable in this audience<\/small>/g, (x, n) => `<small style="color:var(--ink)">${n} matched audience · ${fmtN(m.cohort)} in cohort</small>`);
  if (d.channels.includes('youtube')) h = h.replace(/(<h3>[^]*?YouTube formats<\/h3>[^]*?<\/div>)/, `$1<div class="f" style="margin-top:8px"><span>Skippable creative length <span class="muted">(changes view completion, CPV and reach)</span></span>${seg('draft.ytLen', SKIP_LEN.map(x=>[x[0], x[1]]), d.ytLen)}</div>`);
  return h; };
const _w2r = WIZ_STEPS[2]; WIZ_STEPS[2] = d => _w2r(d).replace(/<\/b> users<\/span>/g, '</b> in cohort</span>');
const _setR = ACT.set; ACT.set = el => { _setR(el); if (el.dataset.path==='draft.ytLen' && S.draft){ S.draft.ytLen = +S.draft.ytLen; render(); } };

/* ---- budget step ---- */
const _w4r = WIZ_STEPS[4];
WIZ_STEPS[4] = d => _w4r(d);
movNote = function(d){ const m = movCheck(d); const multi = d.channels.length > 1;
  const rule = `Minimum order: <b>${fmtINRx(PRICING.mov)}</b> per campaign${multi?` and <b>${fmtINRx(PRICING.movCh)}</b> per channel`:''}.`;
  if (m.ok) return `<div class="note">${rule}</div>`;
  return `<div class="note bad">${m.total?`Raise the total budget to at least <b>${fmtINRx(PRICING.mov)}</b>. `:''}${m.low.length&&multi?`${m.low.map(c=>CH[c].name).join(', ')} is below <b>${fmtINRx(PRICING.movCh)}</b> — raise its share or remove the channel.`:''}</div>`; };

/* ---- frequency: cap or plan to a target ---- */
const _w5r = WIZ_STEPS[5];
WIZ_STEPS[5] = d => { d.freqMode ||= 'cap'; const m = reachModel(d);
  return `<div class="row">${seg('draft.freqMode',[['cap','Cap frequency'],['target','Plan to a frequency target']],d.freqMode)}</div>` +
    (d.freqMode==='target' ? `<div class="grid g2"><label class="f">Target frequency per person over the flight<input type="number" min="1" max="30" data-bind="draft.freqTarget" data-rr="1" value="${d.freqTarget||9}"></label><div class="note">OEM launch plans typically aim for 9–10 over 4 weeks. At this target the budget reaches <b>${fmtN(m.reach)}</b> people (${pctS(m.reach/Math.max(1,m.cohort))} of cohort).</div></div>` : _w5r(d))
    + `<p class="muted" style="margin:0;font-size:12.5px">Frequency changes the forecast: a tighter cap spreads impressions over more people but limits how much budget the audience can absorb.</p>`; };

/* ---- launch: block over-supply ---- */
const _launchR = ACT.launch;
ACT.launch = () => { const d=S.draft; if (d){ const m=reachModel(d); if (m.overSupply){ toast('Budget is more than this audience can absorb — fix it on the Budget step'); S.wiz=4; render(); return; } } _launchR(); };

/* ---- default flight in the future (next Monday, 4 weeks) ---- */
function nextFlight(){ const t = new Date(); const s = new Date(t); s.setDate(t.getDate() + ((8 - t.getDay()) % 7 || 7)); const e = new Date(s); e.setDate(s.getDate()+27); const f = x => x.toISOString().slice(0,10); return [f(s), f(e)]; }
const _nd0 = newDraft; newDraft = (extra={}) => { const [s,e] = nextFlight(); return _nd0(Object.assign({start:s, end:e, daily:Math.ceil(1000000/28/100)*100}, extra)); };
(() => { const [s,e] = nextFlight(); S.prop.start = s; S.prop.end = e; })();

/* ---- proposal: reach-led, numbers from the same model ---- */
proposalDoc = function(){ const p=S.prop, d=propDraft(), m=reachModel(d), t=tierOf(d.audience), mv=movCheck(d);
  const vdate = new Date(); vdate.setDate(vdate.getDate()+(+p.valid||15)); const today = new Date().toISOString().slice(0,10);
  const yt = m.yt; const fmts = ch => ch==='youtube' ? (d.yt?.formats||[]).map(k=>k==='instream'?`Skippable (${(SKIP_LEN.find(x=>x[0]===+d.ytLen)||[0,'15 s'])[1]})`:PLACEMENTS.youtube[k]?.[0]).join(', ') : (d.meta?.placements||[]).map(k=>PLACEMENTS.meta[k]?.[0]).join(', ');
  return `<article class="proposal" id="proposal">
    <header class="pp-h"><div><div class="pp-logo">Reach<span class="tq">IQ</span></div><div class="muted" style="font-size:12px">by CarDekho Group</div></div>
      <div style="text-align:right"><div class="eyebrow">Reach proposal</div><b>${esc(p.client)}</b><div class="muted" style="font-size:12px">${dstr(today)} · valid until ${dstr(vdate.toISOString().slice(0,10))}</div></div></header>
    <h1 class="pp-t">${esc(p.brand)} — ${esc(p.objective)}</h1>
    <p class="pp-lead">Your cohort across CarDekho, BikeDekho and ZigWheels is <b>${fmtN(m.cohort)}</b> in-market ${esc(d.audienceName.replace(/ Audience$/,''))} shoppers. ${m.rows.map(r=>`<b>${fmtN(r.matched)}</b> are matched on ${CH[r.ch].name}`).join(' and ')}. With ${fmtINRx(d.budget)} over ${m.days} days we estimate reaching <b>${xrng(...band(m.reach, m.cohort))}</b> unique people (${pctS(m.reach/Math.max(1,m.cohort))} of the cohort) at an average frequency of <b>${fx(m.freq)}</b>.</p>
    ${funnelHTML(d,m)}
    <div class="em-grid">${[['Investment',fmtINRx(d.budget)],['Reach',xrng(...band(m.reach,m.cohort))],['Avg. frequency',fx(m.freq)],['Impressions',xrng(...band(m.imps))],...(yt?[['50% view completion',pctS(yt.quart[1])]]:[]),['Cost per person reached','₹'+m.cpp.toFixed(2)],['Avg. CPM','₹'+Math.round(m.cpm)]].map(([l,v])=>`<div class="em"><span>${l}</span><b>${v}</b></div>`).join('')}</div>
    <h3>Media plan</h3><div class="tbl-wrap"><table><thead><tr><th>Channel</th><th>Formats</th><th class="n">Budget</th><th class="n">Reach</th><th class="n">Freq.</th><th class="n">Impr.</th><th class="n">${yt?.cpv?'CPV / CPM':'CPM'}</th></tr></thead><tbody>
      ${m.rows.map(r=>`<tr><td>${CH[r.ch].name}</td><td>${fmts(r.ch)}</td><td class="n">${fmtINRx(r.budget)}</td><td class="n">${fmtN(r.reach)}</td><td class="n">${fx(r.freq)}</td><td class="n">${fmtN(r.imps)}</td><td class="n">${r.cpv?`₹${r.cpv.toFixed(2)} / `:''}₹${Math.round(r.cpm)}</td></tr>`).join('')}
      <tr class="total"><td>Total</td><td class="muted">reach de-duplicated</td><td class="n">${fmtINRx(d.budget)}</td><td class="n">${fmtN(m.reach)}</td><td class="n">${fx(m.freq)}</td><td class="n">${fmtN(m.imps)}</td><td class="n">₹${Math.round(m.cpm)}</td></tr></tbody></table></div>
    ${yt?`<p class="muted" style="margin:0;font-size:12.5px">YouTube view completion (25 / 50 / 75 / 100%): ${yt.quart.map(x=>Math.round(x*100)).join(' / ')}%.</p>`:''}
    <h3>Audience</h3><p><b>${esc(d.audienceName)}</b> — ${esc(audSummary(d.audience))}. Targeting depth: <b>Tier ${t.k} · ${t.name}</b>. Built from first-party research behaviour on CarDekho, BikeDekho and ZigWheels (up to 60-day lookback). The list is never shared.</p>
    <h3>Terms</h3><ul class="pp-terms"><li>Minimum order ${fmtINRx(PRICING.mov)} per campaign${d.channels.length>1?`, ${fmtINRx(PRICING.movCh)} per channel`:''}.</li><li>Rates are held for this flight once the insertion order is signed; billed on delivered impressions${yt?.cpv?' (YouTube on completed views)':''}, up to the investment.</li><li>Includes ${PRICING.changes.included} campaign changes per ${PRICING.changes.months} months; further changes ${fmtINRx(PRICING.changes.fee)} each.</li><li>Runs from CarDekho's Google and Meta ad accounts with your creatives and landing page; your approval is required before launch.</li><li>Estimates are based on cohort size, platform match rates and similar automotive campaigns, and are not guaranteed. Prices exclude GST.</li></ul>
    ${p.note?`<h3>Notes</h3><p>${esc(p.note)}</p>`:''}
    ${mv.ok?'':`<div class="note bad no-print">Below minimum order — adjust before sending.</div>`}${m.overSupply?`<div class="note bad no-print">Budget exceeds what this cohort can absorb — lower it or widen the audience before sending.</div>`:''}
  </article>`; };

/* internal economics in the proposal builder (never in the PDF) */
const _pvR = VIEWS.proposals;
VIEWS.proposals = () => { const d = propDraft(), m = reachModel(d);
  const rows = m.rows.map(r=>{ const cost = PRICING.cost[r.ch] * (r.ch==='youtube'?ytMix(d).cpm:1); const media = r.imps*cost/1000; return {ch:r.ch, cost, sell:r.cpm, media, rev:r.spend, gm:r.spend-media}; });
  const T = {media:sum(rows.map(r=>r.media)), rev:sum(rows.map(r=>r.rev))}; T.gm = T.rev-T.media;
  const sec = `<div class="chcard" style="margin:0"><h3>${msi('lock','s20')} Internal economics <span class="muted" style="font-weight:400;font-size:12px">· not shown to clients</span></h3>
    <div class="tbl-wrap"><table class="em-tbl"><thead><tr><th>CPM</th><th class="n">Media cost</th><th class="n">GM</th><th class="n">Sell</th></tr></thead><tbody>
    ${rows.map(r=>`<tr><td>${CH[r.ch].name}</td><td class="n">₹${Math.round(r.cost)}</td><td class="n">₹${Math.round(r.sell-r.cost)}</td><td class="n">₹${Math.round(r.sell)}</td></tr>`).join('')}</tbody></table></div>
    <div class="funnel">${[['Media cost',fmtINR(T.media)],['GM',`${fmtINR(T.gm)} · ${pct(T.gm/Math.max(1,T.rev),0)}`],['Revenue (sell)',fmtINR(T.rev)]].map(([l,v])=>`<div class="fr"><span class="muted">${l}</span><b style="text-align:right">${v}</b></div>`).join('')}</div>
    <p class="muted" style="margin:0;font-size:12.5px">CPMs quoted to clients are sell prices: media cost + GM. Media cost is the 2026 75th-percentile buying CPM. ${m.billable < d.budget*0.98 ? `Only ${fmtINR(m.billable)} of the ${fmtINR(d.budget)} can be delivered — revenue shown on deliverable.` : ''}</p></div>`;
  return _pvR().replace('<label class="f">Note to client', sec + '<label class="f">Note to client'); };

/* ---- reporting leads with reach, not clicks ---- */
VIEWS.reports = () => { const list=myCampaigns(); const c=list.find(x=>x.id===S.rep?.cid)||list[0];
  const k = kpis; kpis = () => ''; let h; try { h = _rep0(); } finally { kpis = k; }
  h = h.replace(/<section class="panel"><header><h2>Daily clicks<\/h2>[^]*?<\/section>/, '');
  return c ? transparency(c) + h : h; };
const _transR = transparency;
transparency = c => { const st=c.stats; const yt = c.channels?.includes('youtube'); const sp = effSplit(c);
  const ytImps = st.imps*(sp.youtube||0), c100 = yt ? Math.min(.9, (st.videoViews||ytImps*.27)/Math.max(1,ytImps)) : 0;
  return _transR(c) + (yt ? panel('YouTube view completion', `<div class="em-grid">${quartiles(c100).map((x,i)=>`<div class="em"><span>${[25,50,75,100][i]}% viewed</span><b>${pctS(x)}</b><small>${fmtN(ytImps*x)} views</small></div>`).join('')}</div>`, {sub:'Google Ads video quartiles'}) : ''); };

/* styles */
document.head.insertAdjacentHTML('beforeend', `<style>
.rfun{display:grid;grid-template-columns:1fr 1.2fr 1fr;gap:8px;align-items:stretch}
.rf-step{border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:3px;background:var(--surface);position:relative}
.rf-step+.rf-step::before{content:'→';position:absolute;left:-9px;top:50%;transform:translateY(-50%);color:var(--ink-3);font-size:12px}
.rf-step.hi{border-color:var(--accent);background:var(--accent-soft)}
.rf-k{font-size:11px;text-transform:uppercase;letter-spacing:.4px;color:var(--ink-3)}
.rf-step b{font-size:18px;font-weight:700;font-variant-numeric:tabular-nums}.rf-step small{font-size:11.5px;color:var(--ink-2)}
.rf-ch{display:grid;grid-template-columns:auto 1fr;gap:0 8px;align-items:baseline}.rf-ch span{font-size:12px;color:var(--ink-2)}.rf-ch b{font-size:15px;text-align:right}.rf-ch small{grid-column:1/-1;text-align:right}
.pcard.sm .rfun{grid-template-columns:1fr}
.em-tbl th,.em-tbl td{padding:7px 8px !important;font-size:12.5px !important;white-space:nowrap}
.proposal table th,.proposal table td{font-size:12.5px;padding:7px 8px}.pcard.sm .rf-step+.rf-step::before{display:none}
</style>`);
