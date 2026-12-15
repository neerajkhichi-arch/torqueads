/* Contextual help everywhere.
   1) Auto ⓘ: the first time a glossary term appears in a label, heading, table header or KPI on a screen,
      an ⓘ is added next to it; hover or focus shows the definition (one floating tooltip, kept on-screen).
   2) Help panel (? button or the "?" key): "On this screen" terms first, then a searchable A–Z glossary.
   Definitions read live values (pricing, live data) so they never drift from the product. */
const INR = n => fmtINRx(n);
const GLOSSARY = [
  {k:'cohort', t:'Cohort', m:/\bcohorts?\b/i, d:()=>`Everyone on our sites who matched your audience rules in the lookback window (60 days for Warm). It is the pool we can target, not the number we will reach. Sizes come from our own data in BigQuery.`},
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
  {k:'pool', t:'Cohort size bar', m:/\bin cohort\b/i, d:()=>`People in this audience over the lookback, from our BigQuery data (people ≈ 0.75 per device ID). The bar compares it with the largest audience shown.`},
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
let _glT; const _glObs = new MutationObserver(ms => {
  const ours = n => n.nodeType!==1 || n.classList?.contains('gl-i') || n.closest?.('#gl-tip,#gl-drawer,.datasrc');
  if (ms.every(m => ours(m.target) || ([...m.addedNodes].length && [...m.addedNodes].every(ours)))) return;
  clearTimeout(_glT); _glT = setTimeout(()=>annotate(), 60); });
function _glStart(){ _glObs.observe(document.body, {childList:true, subtree:true}); annotate(); }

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
const helpBtn = document.createElement('button'); helpBtn.className='gl-btn'; helpBtn.setAttribute('aria-label','Help: definitions (press ?)');
helpBtn.innerHTML = '<span class="msi" aria-hidden="true">help</span><span>Help</span>'; helpBtn.onclick = () => openHelp(); document.body.appendChild(helpBtn);
const drawer = document.createElement('aside'); drawer.id='gl-drawer'; drawer.setAttribute('aria-label','Help and definitions'); drawer.hidden = true; document.body.appendChild(drawer);
function termsOnScreen(){ const txt = (document.querySelector('main.main')||document.body).innerText; return GLOSSARY.filter(g=>g.m.test(txt)); }
function openHelp(focusKey){ const here = termsOnScreen(); const q = drawer.querySelector('input')?.value || '';
  const item = (g, open) => `<details ${open?'open':''} data-k="${g.k}"><summary>${esc(g.t)}</summary><p>${esc(g.d())}</p></details>`;
  const rest = GLOSSARY.filter(g=>!here.includes(g)).sort((a,b)=>a.t.localeCompare(b.t));
  drawer.innerHTML = `<header><b>Help</b><span class="sp"></span><button class="btn sm ghost" data-gl-close aria-label="Close help"><span class="msi s20" aria-hidden="true">close</span></button></header>
    <input type="search" placeholder="Search a term, e.g. reach, CPV, tier" aria-label="Search definitions" value="${esc(q)}">
    <div class="gl-list">${here.length?`<div class="eyebrow">On this screen</div>${here.map(g=>item(g, g.k===focusKey)).join('')}`:''}
    <div class="eyebrow">All terms</div>${rest.map(g=>item(g, g.k===focusKey)).join('')}</div>
    <p class="gl-foot">Hover or tab to any <span class="msi" aria-hidden="true">info</span> for a quick definition. Press <kbd>?</kbd> to open this panel, <kbd>Esc</kbd> to close.</p>`;
  drawer.hidden = false; hideTip();
  const inp = drawer.querySelector('input'); inp.oninput = () => { const s = inp.value.toLowerCase();
    drawer.querySelectorAll('details').forEach(d => { const g = GL[d.dataset.k]; d.hidden = s && !(g.t+' '+g.d()).toLowerCase().includes(s); if (s && !d.hidden) d.open = true; }); };
  drawer.querySelector('[data-gl-close]').onclick = closeHelp;
  const f = focusKey && drawer.querySelector(`details[data-k="${focusKey}"]`); (f ? f.querySelector('summary') : inp).focus();
  f?.scrollIntoView({block:'center'}); }
function closeHelp(){ if (!drawer.hidden){ drawer.hidden = true; helpBtn.focus(); } }

document.head.insertAdjacentHTML('beforeend', `<style>
.gl-i{display:inline-grid;place-items:center;width:18px;height:18px;margin-left:4px;vertical-align:-3px;border-radius:50%;color:var(--ink-3);cursor:help;font-weight:400;text-transform:none;letter-spacing:0}
.gl-i .msi{font-size:15px}.gl-i:hover,.gl-i:focus{color:var(--accent);background:var(--hover);outline:none}
.gl-i:focus-visible{box-shadow:0 0 0 2px var(--accent)}
#gl-tip{position:fixed;z-index:1000;display:grid;gap:6px;padding:12px 14px;border-radius:12px;background:#1F2430;color:#F3F5F9;box-shadow:var(--e2,0 8px 24px rgba(0,0,0,.25));font-size:12.5px;line-height:1.5;pointer-events:none}
#gl-tip b{font-size:13px}#gl-tip em{font-style:normal;color:#AAB3C5;font-size:11.5px}
.gl-btn{position:fixed;left:14px;bottom:12px;z-index:60;display:flex;align-items:center;gap:6px;padding:6px 12px 6px 8px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink-2);font:inherit;font-size:13px;box-shadow:var(--e1);cursor:pointer}
.gl-btn:hover{color:var(--accent);border-color:var(--sel-bd)}.gl-btn .msi{font-size:20px}
#gl-drawer{position:fixed;top:0;right:0;bottom:0;width:min(400px,100vw);z-index:900;background:var(--surface);border-left:1px solid var(--line);box-shadow:var(--e2);display:flex;flex-direction:column;gap:10px;padding:14px 16px}
#gl-drawer header{display:flex;align-items:center;gap:8px;font-size:16px}#gl-drawer .sp{flex:1}
#gl-drawer input{width:100%;padding:9px 12px;border-radius:10px;border:1px solid var(--line);background:var(--bg,transparent);color:var(--ink);font:inherit}
#gl-drawer .gl-list{overflow:auto;flex:1;display:flex;flex-direction:column;gap:2px}
#gl-drawer .eyebrow{margin:10px 0 4px}
#gl-drawer details{border-bottom:1px solid var(--line);padding:8px 2px}
#gl-drawer summary{cursor:pointer;font-weight:500;color:var(--ink)}#gl-drawer summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
#gl-drawer details p{margin:6px 0 2px;color:var(--ink-2);font-size:13px;line-height:1.55}
#gl-drawer details[open] summary{color:var(--accent)}
.gl-foot{margin:0;font-size:12px;color:var(--ink-3)}.gl-foot .msi{font-size:14px;vertical-align:-2px}
kbd{font:inherit;font-size:11px;padding:1px 6px;border-radius:5px;border:1px solid var(--line);background:var(--hover)}
#gl-drawer[hidden],#gl-tip[hidden]{display:none!important}
@media print{.gl-i,.gl-btn,#gl-drawer,#gl-tip{display:none!important}}
</style>`);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _glStart); else setTimeout(_glStart, 0);
