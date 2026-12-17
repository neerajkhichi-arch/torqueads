/* Contextual help everywhere.
   1) Auto ⓘ: the first time a glossary term appears in a label, heading, table header or KPI on a screen,
      an ⓘ is added next to it; hover or focus shows the definition (one floating tooltip, kept on-screen).
   2) Help panel (? button or the "?" key): "On this screen" terms first, then a searchable A–Z glossary.
   Definitions read live values (pricing, live data) so they never drift from the product. */
const INR = n => fmtINRx(n);
const GLOSSARY = [
  {k:'cohort', t:'Cohort', m:/\bcohorts?\b/i, d:()=>`Visitors on our sites who matched your audience rules in the lookback window (60 days for Warm), counted like unique visitors in our traffic reports. It is the pool we can target, not the number we will reach. Sizes come from our own data in BigQuery.`},
  {k:'matched', t:'Matched audience', m:/\bmatched( audience| users)?\b/i, d:()=>`The part of the cohort YouTube or Meta can actually find, after consent and identity matching (usually 20–60% of the cohort). Reach can never be higher than this.`},
  {k:'reach', t:'Reach', m:/\b(est\.? |estimated )?reach(ed)?\b(?! planner)/i, d:()=>`Unique people who see the ad at least once during the flight. Shown as a range because delivery varies day to day. Reach across YouTube and Meta is counted once per person.`},
  {k:'impr', t:'Impressions', m:/\bimpr(\.|essions)\b/i, d:()=>`Number of times the ad was shown. One person can see it several times, so impressions ÷ reach = frequency.`},
  {k:'freq', t:'Frequency', m:/\b(avg\.? |average )?freq(\.|uency)\b(?! cap| target)/i, d:()=>`Average number of times each person reached saw the ad: impressions ÷ reach. 3–10 over a flight is typical for awareness.`},
  {k:'cap', t:'Frequency cap', m:/\bfrequency cap\b|\bcap \d+\/(day|week)\b/i, d:()=>`The most times one person can see the ad per day or week. A lower cap spreads budget over more people; too low and the budget may not fully deliver.`},
  {k:'target', t:'Frequency target', m:/\bfrequency target\b/i, d:()=>`Plan to an average number of exposures per person (e.g. 9–10 over 4 weeks) instead of a cap. Reach is then budget ÷ cost ÷ target.`},
  {k:'cpm', t:'CPM', m:/\b(avg\.? |e)?cpm\b/i, d:()=>`Cost per 1,000 impressions. Advertisers don't bid: ReachIQ quotes a CPM from the audience tier, temperature and season, and locks it when the proposal is approved.`},
  {k:'cpv', t:'CPV', m:/\bcpv\b/i, d:()=>`Cost per view on YouTube (a view = 30 seconds watched, or the whole ad if shorter). CPV = CPM ÷ 1,000 ÷ view rate, so the two always agree.`},
  {k:'vtr', t:'View rate', m:/\bview rate\b|\bvtr\b/i, d:()=>`Share of impressions that became a view. Depends on ad length: shorter ads are watched to the end more often.`},
  {k:'completion', t:'View completion', m:/\b(view completion|\d+% view(ed)?|completion)\b/i, d:()=>`Share of impressions watched to 25%, 50%, 75% and 100% of the video (Google Ads quartiles). The best measure of whether the film was seen.`},
  {k:'cpp', t:'Cost per person reached', m:/\bcost (per|\/) person( reached)?\b/i, d:()=>`Total cost ÷ unique people reached. Useful for comparing plans: a lower frequency cap usually lowers it.`},
  {k:'temp', t:'Audience temperature', m:/\b(audience )?temperature\b/i, d:()=>`How warm the audience is. Hot: ${INTENT_DEF.high} Warm: everyone who researched the segment in the last 60 days. Warm + Cool: adds lighter or older engagement (61–180 days), sold only as a mix at a lower price.`},
  {k:'intent', t:'Intent level', m:/\b(high|medium|low)[ -]intent\b|\bintent level\b/i, d:()=>`${INTENT_DEF.high} ${INTENT_DEF.medium} ${INTENT_DEF.low}`},
  {k:'tier', t:'Targeting tier', m:/\btier [1-4]\b|\btargeting (depth|tier)\b|\b(broad|segment|precision)\b(?= ·| tier|$)/i, d:()=>`How deep the targeting goes; each tier adds a CPM premium. ${TIERS.map(t=>`Tier ${t.k} ${t.name} (×${t.up}): ${t.desc}.`).join(' ')}`},
  {k:'recency', t:'Lookback / recency', m:/\b(lookback|recency|last activity)\b/i, d:()=>`How recently someone must have been active to count: 7, 14, 30 or 60 days. Shorter = smaller but hotter audience.`},
  {k:'pool', t:'Cohort size bar', m:/\bin cohort\b/i, d:()=>`Visitors in this audience over the lookback (GA4 device IDs, same as unique visitors in our traffic reports), from our BigQuery data. The bar compares it with the largest audience shown.`},
  {k:'skippable', t:'Skippable in-stream', m:/\bskippable\b(?!-)|\bin-stream\b/i, d:()=>`YouTube ads that can be skipped after 5 seconds. You pay per view (30 s, or the full ad if shorter). Lengths 6–180 s; longer ads cost more per view and complete less often.`},
  {k:'nonskip', t:'Non-skippable', m:/\bnon-?skippable\b/i, d:()=>`15-second YouTube ads that can't be skipped. Paid by CPM, with ~85% completion; good for a message that must be seen in full.`},
  {k:'bumper', t:'Bumper', m:/\bbumpers?\b/i, d:()=>`6-second non-skippable YouTube ads. Cheapest reach and frequency; best paired with a longer film.`},
  {k:'shorts', t:'Shorts', m:/\bshorts\b/i, d:()=>`Vertical ads between YouTube Shorts. Needs a 9:16 version of the creative.`},
  {k:'seq', t:'Ad sequencing', m:/\b(ad )?sequenc(e|ing)\b|\bcutdowns?\b|\bmain film\b/i, d:()=>`Show a long main film first, then retarget people who watched at least 50% with shorter cutdowns. Builds the story instead of repeating one ad.`},
  {k:'mov', t:'Minimum order', m:/\bminimum (order|spend)\b|\bmov\b/i, d:()=>`${INR(PRICING.mov)} per campaign, and ${INR(PRICING.movCh)} per channel when you use more than one channel.`},
  {k:'change', t:'Change policy', m:/\bchange (policy|fee)\b|\bchanges? (left|included)\b/i, d:()=>`${PRICING.changes?.included ?? 2} changes per ${PRICING.changes?.months ?? 3} months are included; each extra change costs ${INR(PRICING.changes?.fee ?? 15000)}.`},
  {k:'festive', t:'Festive pricing', m:/\bfestive (season|uplift|pricing)\b/i, d:()=>`Flights in October–November cost +${Math.round(PRICING.festive*100)}% because platform prices rise; pro-rated by the days that fall in that window.`},
  {k:'floor', t:'Floor price', m:/\bfloor\b/i, d:()=>`The lowest CPM we sell at, set to protect margin over expected media cost. Sales can't quote below it.`},
  {k:'pacing', t:'Pacing', m:/\bpacing\b|\bon pace\b/i, d:()=>`Spend so far against the budget. The tick on the bar marks where spend should be today; behind pace means the campaign may not spend in full.`},
  {k:'flight', t:'Flight', m:/\bflight\b/i, d:()=>`The campaign's start and end dates. Forecasts and pacing are calculated over the flight.`},
  {k:'supply', t:'Exceeds supply', m:/\b(exceeds|over)[ -]supply\b|\bmore than (this )?audience can (take|deliver)\b/i, d:()=>`The budget buys more impressions than this audience can absorb at your frequency settings. Widen the audience, raise the cap or lower the budget; launch is blocked until it fits.`},
  {k:'daily', t:'Daily budget', m:/\bdaily (budget|cap)\b|\/day\b/i, d:()=>`Most we spend in one day. Daily × days must cover the total budget, or part of it can't be spent.`},
  {k:'consent', t:'Consent & identity', m:/\b(consent|identifiable|customer match|customer list)\b/i, d:()=>`To send an audience to YouTube or Meta we upload hashed (unreadable) emails or phone numbers of logged-in users who agreed to personalised ads. Anonymous visitors can't be sent; that is why matched audiences are smaller than cohorts.`},
  {k:'matchrate', t:'Match rate', m:/\bmatch rates?\b|\b\d+% of (the )?cohort\b/i, d:()=>`Share of uploaded people the platform recognises as its own users. Typically 20–60%.`},
  {k:'source', t:'Where the numbers come from', m:/\bbigquery\b|\bsample campaigns\b|\bga4\b/i, d:()=>`Audience sizes and forecasts use our own GA4 data in BigQuery (CarDekho and BikeDekho, last 30 days to ${LIVE.asOf}; ZigWheels still estimated). Campaign delivery numbers are sample data until the first campaign runs.`},
  {k:'cpmlock', t:'Locked rate', m:/\blocked( cpm| rate)?\b/i, d:()=>`The CPM is fixed when the proposal is approved, so later changes to the rate card don't affect this campaign.`},
  {k:'approval', t:'Rate approval', m:/\brate approval\b|\bapprove rate\b/i, d:()=>`A quote more than 10% below the recommended CPM needs approval from the business head before it can be sent.`},
  {k:'gm', t:'Gross margin (internal)', m:/\bgross margin\b|\bgm\b|\bmedia cost\b/i, d:()=>`Internal only: sell price minus what we pay YouTube or Meta. Clients never see this.`},
  {k:'package', t:'Audience package', m:/\baudience packages?\b/i, d:()=>`Ready-made audiences (e.g. SUV, Luxury, EV) with a known size and price. Build custom if you need a specific combination.`},
  {k:'dedupe', t:'De-duplicated', m:/\bde-?duplicat(ed|ion)\b|\bunique people\b/i, d:()=>`People reached on both YouTube and Meta are counted once, so combined reach is less than the two added together.`},
];
GLOSSARY.push(
  {k:'q-meas', t:'Measured', m:/(?!)/, d:()=>`From our own GA4 data in BigQuery: CarDekho and BikeDekho visitors in the window (60 days for Warm, 14 days of high intent for Hot, 180 days for Warm + Cool), as of ${LIVE.asOf}. Cohort sizes are visitors (device IDs); for YouTube and Meta reach they are converted to people at ${LIVE.PPD_REACH||0.7} per device, because platforms reach people. ZigWheels is still an estimate until its data is in BigQuery.`},
  {k:'q-est', t:'Estimated', m:/(?!)/, d:()=>`Based on assumed rates, not yet measured: share of the cohort who consented to personalised ads, share we can identify (logged in, with email or phone), and YouTube / Meta match rates. Becomes measured once hashed contacts are connected and the platforms report match rates.`},
  {k:'q-model', t:'Model', m:/(?!)/, d:()=>`Calculated from your budget, CPM, flight, frequency cap and creative length, using a reach curve and platform supply based on typical YouTube / Meta delivery. It will be calibrated with real delivery after the first ReachIQ campaign.`});
const GL = Object.fromEntries(GLOSSARY.map(g=>[g.k,g]));

/* ---- auto ⓘ on labels ---- */
const SKIP = 'button,a,select,option,input,textarea,.itip,.gl-i,#gl-drawer,.datasrc,.toast,.rail,.nav,nav,.top,header.top,.logo,svg,.msi,.chipv';
function annotate(root){
  const main = root || document.querySelector('main.main') || document.body;
  const seen = new Set([...main.querySelectorAll('[data-gl-term]')].map(e=>e.dataset.glTerm));
  const els = main.querySelectorAll('th,h2,h3,h4,label,.eyebrow,.kpi .l,.l,.sub,b,small,span,p,div,td');
  for (const el of els){
    if (el.children.length || el.closest(SKIP) || el.dataset.glDone) continue;
    const txt = (el.textContent||'').trim(); if (txt.length < 3 || txt.length > 60 || /^[\d₹.,%×\s–-]+$/.test(txt)) continue;
    el.dataset.glDone = '1';
    const g = GLOSSARY.find(g => !seen.has(g.k) && g.m.test(txt)); if (!g) continue;
    seen.add(g.k);
    el.insertAdjacentHTML('beforeend', `<span class="gl-i" role="button" tabindex="0" data-gl-term="${g.k}" aria-label="What is ${esc(g.t)}?"><span class="msi" aria-hidden="true">info</span></span>`);
  }
}
const _glObs = new MutationObserver(ms => {
  const ours = n => n.nodeType!==1 || n.classList?.contains('gl-i') || n.closest?.('#gl-tip,#gl-drawer,.datasrc');
  if (ms.every(m => ours(m.target) || ([...m.addedNodes].length && [...m.addedNodes].every(ours)))) return;
  annotate(); });   // runs as a microtask, before the browser paints: no flicker or layout jump
function _glStart(){ _glObs.observe(document.body, {childList:true, subtree:true}); annotate(); }
/* also annotate in the same task as every full render */
if (typeof render === 'function'){ const _rH = render; render = function(...a){ const r = _rH.apply(this, a); try { annotate(); } catch(e){} return r; }; }

/* ---- one floating tooltip, clamped to the viewport ---- */
const tip = document.createElement('div'); tip.id = 'gl-tip'; tip.setAttribute('role','tooltip'); tip.hidden = true; document.body.appendChild(tip);
function showTip(el){ const g = GL[el.dataset.glTerm]; if (!g) return;
  tip.innerHTML = `<b>${esc(g.t)}</b><span>${esc(g.d())}</span><em>Press ? for all definitions</em>`; tip.hidden = false;
  const r = el.getBoundingClientRect(), w = Math.min(320, innerWidth - 24); tip.style.width = w+'px';
  const left = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width/2 - w/2)); tip.style.left = left+'px';
  const h = tip.offsetHeight; const below = r.bottom + 8 + h < innerHeight; tip.style.top = (below ? r.bottom + 8 : Math.max(8, r.top - h - 8))+'px';
  el.setAttribute('aria-describedby','gl-tip'); }
function hideTip(){ tip.hidden = true; }
document.addEventListener('mouseover', e => { const el = e.target.closest?.('.gl-i'); el ? showTip(el) : (!e.target.closest?.('#gl-tip') && hideTip()); });
document.addEventListener('focusin', e => { const el = e.target.closest?.('.gl-i'); el ? showTip(el) : hideTip(); });
document.addEventListener('click', e => { const el = e.target.closest?.('.gl-i'); if (el){ e.preventDefault(); e.stopPropagation(); openHelp(el.dataset.glTerm); } }, true);
document.addEventListener('keydown', e => { if (e.key==='Escape'){ hideTip(); closeHelp(); }
  const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'');
  if (!typing && e.key==='?'){ e.preventDefault(); openHelp(); }
  if (e.key==='Enter' && e.target.classList?.contains('gl-i')) openHelp(e.target.dataset.glTerm); });

/* ---- help panel ---- */
const GL_CAT = {audience:['Audience','groups'], reach:['Reach & delivery','visibility'], pricing:['Pricing','payments'], formats:['Formats','smart_display'], data:['Data & privacy','verified_user']};
const GL_META = { cohort:['audience','groups'], matched:['audience','join_inner'], temp:['audience','device_thermostat'], intent:['audience','local_fire_department'],
  tier:['audience','stairs'], recency:['audience','history'], pool:['audience','stacked_bar_chart'], package:['audience','inventory_2'],
  reach:['reach','visibility'], impr:['reach','bar_chart'], freq:['reach','repeat'], cap:['reach','block'], target:['reach','track_changes'],
  completion:['reach','donut_large'], vtr:['reach','play_circle'], cpp:['reach','person'], dedupe:['reach','merge'], pacing:['reach','speed'],
  flight:['reach','date_range'], supply:['reach','warning'], daily:['reach','today'],
  cpm:['pricing','payments'], cpv:['pricing','smart_display'], mov:['pricing','savings'], change:['pricing','edit_calendar'], festive:['pricing','celebration'],
  floor:['pricing','vertical_align_bottom'], cpmlock:['pricing','lock'], approval:['pricing','approval'], gm:['pricing','account_balance'],
  skippable:['formats','skip_next'], nonskip:['formats','timer_off'], bumper:['formats','timer'], shorts:['formats','smartphone'], seq:['formats','movie'],
  'q-meas':['data','fact_check'], 'q-est':['data','rule'], 'q-model':['data','functions'],
  consent:['data','verified_user'], matchrate:['data','percent'], source:['data','database'] };
const helpBtn = document.createElement('button'); helpBtn.className='gl-btn'; helpBtn.setAttribute('aria-label','Help: definitions (press ?)');
helpBtn.innerHTML = '<span class="msi" aria-hidden="true">help</span><span>Help</span>'; helpBtn.onclick = () => openHelp(); document.body.appendChild(helpBtn);
const drawer = document.createElement('aside'); drawer.id='gl-drawer'; drawer.setAttribute('aria-label','Help and definitions'); drawer.hidden = true; document.body.appendChild(drawer);
let _glCat = 'all';
function termsOnScreen(){ const txt = (document.querySelector('main.main')||document.body).innerText; return GLOSSARY.filter(g=>g.m.test(txt)); }
function firstSentence(t){ const m = t.match(/^.*?[.!?](\s|$)/); return (m ? m[0] : t).trim(); }
function glItem(g, open, here){ const [cat, ic] = GL_META[g.k] || ['data','info'];
  const d = g.d(), lead = firstSentence(d), rest = d.slice(lead.length).trim();
  return `<details class="gl-card c-${cat}" data-k="${g.k}" data-cat="${cat}" ${open?'open':''}>
    <summary><span class="gl-ic msi" aria-hidden="true">${ic}</span><span class="gl-tt"><b>${esc(g.t)}</b><small>${esc(lead)}</small></span>
      ${here?'<span class="gl-here" title="Used on this screen">on screen</span>':''}<span class="gl-chev msi" aria-hidden="true">expand_more</span></summary>
    <div class="gl-body">${rest?`<p>${esc(rest)}</p>`:''}<div class="gl-act"><span class="gl-cat">${GL_CAT[cat][0]}</span>
      ${here?`<button class="btn sm" data-gl-show="${g.k}"><span class="msi s18" aria-hidden="true">my_location</span>Show me</button>`:''}</div></div></details>`; }
function renderHelp(focusKey){ const here = termsOnScreen(); const q = (drawer.querySelector('input')?.value || '').toLowerCase();
  const hereKeys = new Set(here.map(g=>g.k));
  const pass = g => (_glCat==='all' || (GL_META[g.k]||[])[0]===_glCat) && (!q || (g.t+' '+g.d()).toLowerCase().includes(q));
  const a = here.filter(pass), b = GLOSSARY.filter(g=>!hereKeys.has(g.k) && pass(g)).sort((x,y)=>x.t.localeCompare(y.t));
  drawer.querySelector('.gl-list').innerHTML =
    (a.length?`<div class="gl-sec"><span class="msi" aria-hidden="true">my_location</span>On this screen <span class="gl-n">${a.length}</span></div>${a.map(g=>glItem(g, g.k===focusKey, true)).join('')}`:'') +
    (b.length?`<div class="gl-sec"><span class="msi" aria-hidden="true">menu_book</span>${a.length?'More terms':'All terms'} <span class="gl-n">${b.length}</span></div>${b.map(g=>glItem(g, g.k===focusKey, false)).join('')}`:'') +
    (!a.length && !b.length ? `<div class="gl-empty"><span class="msi" aria-hidden="true">search_off</span><p>No term matches “${esc(q)}”. Try reach, CPM, tier or consent.</p></div>` : '');
  drawer.querySelectorAll('.gl-chips button').forEach(c=>c.setAttribute('aria-pressed', String(c.dataset.cat===_glCat)));
  const f = focusKey && drawer.querySelector(`details[data-k="${focusKey}"]`); if (f){ f.scrollIntoView({block:'center'}); f.querySelector('summary').focus(); } }
function openHelp(focusKey){ if (focusKey) _glCat = 'all';
  if (drawer.hidden || !drawer.querySelector('.gl-list')){
    drawer.innerHTML = `<header><span class="gl-logo msi" aria-hidden="true">school</span><div><b>Help</b><small>${GLOSSARY.length} definitions · press <kbd>?</kbd> anytime</small></div>
      <span class="sp"></span><button class="gl-x" data-gl-close aria-label="Close help"><span class="msi" aria-hidden="true">close</span></button></header>
      <label class="gl-search"><span class="msi" aria-hidden="true">search</span><input type="search" placeholder="Search a term, e.g. reach, CPV, tier" aria-label="Search definitions"></label>
      <div class="gl-chips" role="group" aria-label="Filter by topic"><button data-cat="all">All</button>${Object.entries(GL_CAT).map(([k,[l,ic]])=>`<button data-cat="${k}"><span class="msi" aria-hidden="true">${ic}</span>${l}</button>`).join('')}</div>
      <div class="gl-list"></div>
      <p class="gl-foot"><span class="msi" aria-hidden="true">info</span> next to a term shows a quick definition. <kbd>Esc</kbd> closes.</p>`;
    const inp = drawer.querySelector('input'); inp.oninput = () => renderHelp();
    drawer.querySelectorAll('.gl-chips button').forEach(c => c.onclick = () => { _glCat = c.dataset.cat; renderHelp(); });
    drawer.querySelector('[data-gl-close]').onclick = closeHelp;
    drawer.addEventListener('click', e => { const b = e.target.closest('[data-gl-show]'); if (b) showOnScreen(b.dataset.glShow); });
  }
  drawer.hidden = false; requestAnimationFrame(()=>drawer.classList.add('open')); hideTip(); renderHelp(focusKey);
  if (!focusKey) drawer.querySelector('input').focus(); }
function closeHelp(){ if (!drawer.hidden){ drawer.classList.remove('open'); setTimeout(()=>{ drawer.hidden = true; }, 180); helpBtn.focus(); } }
function showOnScreen(k){ closeHelp(); const el = document.querySelector(`main .gl-i[data-gl-term="${k}"]`); if (!el) return;
  const host = el.parentElement; host.scrollIntoView({block:'center', behavior:'smooth'});
  setTimeout(()=>{ host.classList.add('gl-pulse'); el.focus({preventScroll:true}); showTip(el); setTimeout(()=>host.classList.remove('gl-pulse'), 2200); }, 350); }

document.head.insertAdjacentHTML('beforeend', `<style>
.gl-i{display:inline-grid;place-items:center;width:18px;height:18px;margin-left:4px;vertical-align:-3px;border-radius:50%;color:var(--ink-3);cursor:help;font-weight:400;text-transform:none;letter-spacing:0}
.gl-i .msi{font-size:15px}.gl-i:hover,.gl-i:focus{color:var(--accent);background:var(--hover);outline:none}
.gl-i:focus-visible{box-shadow:0 0 0 2px var(--accent)}
#gl-tip{position:fixed;z-index:1000;display:grid;gap:6px;padding:12px 14px;border-radius:12px;background:#1F2430;color:#F3F5F9;box-shadow:var(--e2,0 8px 24px rgba(0,0,0,.25));font-size:12.5px;line-height:1.5;pointer-events:none}
#gl-tip b{font-size:13px}#gl-tip em{font-style:normal;color:#AAB3C5;font-size:11.5px}
.gl-btn{position:fixed;left:14px;bottom:12px;z-index:60;display:flex;align-items:center;gap:6px;padding:6px 12px 6px 8px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink-2);font:inherit;font-size:13px;box-shadow:var(--e1);cursor:pointer}
.gl-btn:hover{color:var(--accent);border-color:var(--sel-bd)}.gl-btn .msi{font-size:20px}
#gl-drawer{position:fixed;top:0;right:0;bottom:0;width:min(420px,100vw);z-index:900;background:var(--surface);border-left:1px solid var(--line);box-shadow:var(--e2);display:flex;flex-direction:column;gap:12px;padding:16px 16px 12px;transform:translateX(24px);opacity:0;transition:transform .2s ease,opacity .2s ease}
#gl-drawer.open{transform:none;opacity:1}
#gl-drawer header{display:flex;align-items:center;gap:12px}#gl-drawer header b{display:block;font-size:17px}#gl-drawer header small{color:var(--ink-3);font-size:12px}#gl-drawer .sp{flex:1}
.gl-logo{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--accent-soft);color:var(--accent);font-size:22px}
.gl-x{width:34px;height:34px;border-radius:50%;border:0;background:transparent;color:var(--ink-2);cursor:pointer;display:grid;place-items:center}.gl-x:hover{background:var(--hover);color:var(--ink)}
.gl-search{display:flex;align-items:center;gap:8px;padding:0 12px;border-radius:12px;border:1px solid var(--line);background:var(--surface);transition:border-color .15s,box-shadow .15s}
.gl-search:focus-within{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}.gl-search .msi{color:var(--ink-3);font-size:20px}
.gl-search input{flex:1;border:0;outline:0;padding:10px 0;background:transparent;color:var(--ink);font:inherit}
.gl-chips{display:flex;gap:6px;flex-wrap:wrap}
.gl-chips button{display:flex;align-items:center;gap:4px;padding:5px 10px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink-2);font:inherit;font-size:12.5px;cursor:pointer;transition:all .15s}
.gl-chips button .msi{font-size:16px}.gl-chips button:hover{border-color:var(--sel-bd);color:var(--ink)}
.gl-chips button[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
#gl-drawer .gl-list{overflow:auto;flex:1;display:flex;flex-direction:column;gap:8px;padding:2px 2px 8px;margin:0 -2px}
.gl-sec{display:flex;align-items:center;gap:6px;margin:8px 0 2px;font-size:11.5px;font-weight:600;letter-spacing:.6px;text-transform:uppercase;color:var(--ink-3)}
.gl-sec .msi{font-size:16px}.gl-n{margin-left:auto;font-weight:500;letter-spacing:0;padding:1px 8px;border-radius:999px;background:var(--hover)}
.gl-card{border:1px solid var(--line);border-radius:14px;background:var(--surface);transition:border-color .15s,box-shadow .15s,transform .15s}
.gl-card:hover{border-color:var(--sel-bd);box-shadow:var(--e1);transform:translateY(-1px)}
.gl-card[open]{border-color:var(--accent);box-shadow:0 0 0 3px var(--accent-soft)}
.gl-card summary{list-style:none;display:flex;align-items:center;gap:12px;padding:12px 12px;cursor:pointer;border-radius:14px}
.gl-card summary::-webkit-details-marker{display:none}.gl-card summary::marker{content:""}
.gl-card summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.gl-ic{flex:none;width:36px;height:36px;border-radius:11px;display:grid;place-items:center;font-size:20px;background:var(--hover);color:var(--ink-2);transition:background .15s,color .15s}
.c-audience .gl-ic{background:#EAF0FD;color:#2457D6}.c-reach .gl-ic{background:#E3F3F2;color:#0E7C78}.c-pricing .gl-ic{background:#FDF3E3;color:#B26A00}
.c-formats .gl-ic{background:#FDECEC;color:#C2352B}.c-data .gl-ic{background:#EFEDFB;color:#5B4BC4}
.gl-card[open] .gl-ic{background:var(--accent);color:var(--accent-ink)}
.gl-tt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.gl-tt b{font-size:14px;color:var(--ink);font-weight:600}
.gl-tt small{font-size:12.5px;color:var(--ink-3);line-height:1.4;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.gl-card[open] .gl-tt small{-webkit-line-clamp:unset;color:var(--ink-2)}
.gl-here{flex:none;font-size:10.5px;padding:2px 7px;border-radius:999px;background:var(--accent-soft);color:var(--accent-soft-ink);font-weight:500}
.gl-chev{flex:none;color:var(--ink-3);transition:transform .2s ease}.gl-card[open] .gl-chev{transform:rotate(180deg);color:var(--accent)}
.gl-body{padding:0 14px 12px 60px;animation:glIn .2s ease}
.gl-body p{margin:0 0 10px;color:var(--ink-2);font-size:13px;line-height:1.55}
.gl-act{display:flex;align-items:center;gap:8px;justify-content:space-between}
.gl-cat{font-size:11.5px;color:var(--ink-3);padding:2px 8px;border-radius:6px;background:var(--hover)}
@keyframes glIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
.gl-empty{display:grid;justify-items:center;gap:6px;padding:28px 10px;color:var(--ink-3);text-align:center}.gl-empty .msi{font-size:32px}
.gl-foot{margin:0;font-size:12px;color:var(--ink-3);border-top:1px solid var(--line);padding-top:10px}.gl-foot .msi{font-size:14px;vertical-align:-2px}
.gl-pulse{border-radius:6px;animation:glPulse 1.1s ease 2}
@keyframes glPulse{0%{box-shadow:0 0 0 0 rgba(36,87,214,.55);background:transparent}50%{box-shadow:0 0 0 6px rgba(36,87,214,0);background:var(--accent-soft)}100%{box-shadow:0 0 0 0 rgba(36,87,214,0);background:transparent}}
@media (prefers-reduced-motion: reduce){#gl-drawer,.gl-card,.gl-chev,.gl-body,.gl-pulse{transition:none!important;animation:none!important}}
kbd{font:inherit;font-size:11px;padding:1px 6px;border-radius:5px;border:1px solid var(--line);background:var(--hover)}
#gl-drawer[hidden],#gl-tip[hidden]{display:none!important}
@media print{.gl-i,.gl-btn,#gl-drawer,#gl-tip{display:none!important}}
</style>`);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _glStart); else setTimeout(_glStart, 0);
