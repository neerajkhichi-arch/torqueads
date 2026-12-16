/* =====================================================================
   Review actions (10 Dec 2026): tiered pricing by targeting depth, minimum
   order value, proposal maker, client access levels, targeting filters
   (draft for sales/business sign-off). Lead generation stays out of scope.
   ===================================================================== */

/* ---------- 6. Pricing: incremental tiers by targeting granularity ---------- */
const TIERS = [
  {k:1, name:'Broad',     desc:'All in-market auto users, or car vs bike only',            up:1.00},
  {k:2, name:'Segment',   desc:'Adds price band, body type, fuel, new/used or city tier',  up:1.25},
  {k:3, name:'Intent',    desc:'Adds research activity, intent level or recency',          up:1.50},
  {k:4, name:'Precision', desc:'Adds model or brand conquest, or 4+ layers combined',      up:1.80},
];
const SEG_DIMS = ['price_car','price_bike','body_car','body_bike','fuel','market','tier'], INT_DIMS = ['intent','intent_lvl','recency','visitor'], PRE_DIMS = ['model','brand'];
function tierOf(aud){
  const used = new Set(); (aud?.groups||[]).forEach(g=>g.rules.forEach(r=>{ if (!r.neg && r.vals.length && r.dim!=='vehicle') used.add(r.dim); }));
  let k = [...used].some(x=>PRE_DIMS.includes(x)) ? 4 : [...used].some(x=>INT_DIMS.includes(x)) ? 3 : [...used].some(x=>SEG_DIMS.includes(x)) ? 2 : 1;
  if (used.size>=4) k = Math.min(4, k+1);
  return {...TIERS[k-1], layers:used.size};
}
PRICING.mode = 'tiered';
const _pfGranular = priceFactors;
priceFactors = function(aud, geos){
  if (PRICING.mode!=='tiered') return _pfGranular(aud, geos);
  const t = tierOf(aud); return t.up>1 ? [{l:`Targeting depth: ${t.name}`, m:t.up, why:`Tier ${t.k} of 4 · ${t.desc}`}] : [];
};
function tierLadder(d){ const cur = tierOf(d.audience).k; const fs = festiveShare(d.start,d.end); const fest = 1+PRICING.festive*fs;
  return `<div class="tladder" role="list" aria-label="Pricing by targeting depth">${TIERS.map(t=>`<div class="tl ${t.k===cur?'on':''}" role="listitem"><span class="tk">Tier ${t.k}</span><b>${t.name}</b><small>${t.desc}</small><span class="tp">YouTube ${xrng(...cpmRange('youtube', r5(PRICING.base.youtube*t.up*fest)), inr)} · Meta ${xrng(...cpmRange('meta', r5(PRICING.base.meta*t.up*fest)), inr)}</span></div>`).join('')}</div>
  <p class="muted" style="margin:0;font-size:12.5px">Each extra layer of targeting moves the campaign up a tier. ${fs>0.01?`Includes the Oct–Nov festive uplift for ${Math.round(fs*100)}% of your flight.`:''}</p>`; }

/* ---------- 7. Minimum order value ---------- */
PRICING.mov = 200000;      // per campaign (placeholder until sales confirm)
PRICING.movCh = 50000;     // per channel, so a split line can exit the learning phase
function movCheck(d){ ensureDraftChannels(d); const sp = effSplit(d);
  const low = d.channels.filter(c=>d.budget*sp[c] < PRICING.movCh);
  return {ok: d.budget>=PRICING.mov && !low.length, total: d.budget<PRICING.mov, low}; }
function movNote(d){ const m = movCheck(d);
  if (m.ok) return `<div class="note">Minimum order: <b>${fmtINRx(PRICING.mov)}</b> per campaign and <b>${fmtINRx(PRICING.movCh)}</b> per channel.</div>`;
  return `<div class="note bad">${m.total?`The minimum order is <b>${fmtINRx(PRICING.mov)}</b> per campaign — raise the total budget to continue.`:''} ${m.low.length?`${m.low.map(c=>CH[c].name).join(', ')} ${m.low.length>1?'are':'is'} below <b>${fmtINRx(PRICING.movCh)}</b> — raise ${m.low.length>1?'their':'its'} share or remove the channel.`:''}</div>`; }
const _wiz4 = WIZ_STEPS[4];
WIZ_STEPS[4] = d => movNote(d) + _wiz4(d) + `<div class="chcard"><h3>${msi('stairs','s20')} Pricing by targeting depth</h3>${tierLadder(d)}</div>`;
const _wizAct = ACT.wiz;
ACT.wiz = el => { const i=+el.dataset.i; if (S.wiz<=4 && i>4 && S.draft && !movCheck(S.draft).ok){ S.wiz=4; render(); toast(`Minimum order is ${fmtINRx(PRICING.mov)} (and ${fmtINRx(PRICING.movCh)} per channel)`); return; } _wizAct(el); };
const _launch2 = ACT.launch;
ACT.launch = () => { if (S.draft && !movCheck(S.draft).ok){ toast(`Minimum order is ${fmtINRx(PRICING.mov)}`); S.wiz=4; render(); return; } _launch2(); };

/* ---------- 8. Lead generation is not offered: keep objectives display-only ---------- */
const _w0 = WIZ_STEPS[0];
WIZ_STEPS[0] = d => _w0(d).replace(/<p class="muted"[^>]*>Lead generation[^<]*<\/p>/, '');

/* ---------- 3. Proposal maker (sales) ---------- */
S.prop = {client:'Apex Motors', brand:'Apex Terrain SUV', contact:'Marketing team', objective:'Product/Model Launch', aud:'pkg:suv', channels:['youtube','meta'], split:{youtube:55,meta:45}, budget:1000000, start:'2027-01-05', end:'2027-02-03', valid:15, note:''};
S.proposals = [
  {id:'P-2031', client:'Apex Motors', title:'Apex Terrain SUV — Launch', budget:1000000, status:'Accepted', date:sdRecent('2026-09-18'), by:'Ritika (Sales)'},
  {id:'P-2036', client:'Voltra Mobility', title:'Voltra E3 — EV conquest', budget:600000, status:'Sent', date:sdRecent('2026-11-27'), by:'Aman (Sales)'},
  {id:'P-2039', client:'Northstar Finance', title:'Auto loan — Q4 awareness', budget:350000, status:'Draft', date:sdRecent('2026-12-08'), by:'Ritika (Sales)'},
];
function propDraft(){ const p=S.prop; const a = audFromKey(p.aud)||PACKAGES[0];
  const d = newDraft({name:p.brand, objective:p.objective, audienceName:a.name, audience:clone(a.aud), channels:p.channels.slice(), split:clone(p.split), budget:+p.budget||0, daily:Math.round((+p.budget||0)/Math.max(1,(new Date(p.end)-new Date(p.start))/DAY+1)), start:p.start, end:p.end, geos:[]});
  ensureDraftChannels(d); return d; }
function proposalDoc(){ const p=S.prop, d=propDraft(), pr=projection(d), t=tierOf(d.audience), m=movCheck(d); const users = cohortPool(d.audience);
  const vdate = new Date(TODAY); vdate.setDate(vdate.getDate()+(+p.valid||15));
  return `<article class="proposal" id="proposal">
    <header class="pp-h"><div><div class="pp-logo">Reach<span class="tq">IQ</span></div><div class="muted" style="font-size:12px">by CarDekho Group</div></div>
      <div style="text-align:right"><div class="eyebrow">Media proposal</div><b>${esc(p.client)}</b><div class="muted" style="font-size:12px">${dstr(iso(TODAY))} · valid until ${dstr(iso(vdate))}</div></div></header>
    <h1 class="pp-t">${esc(p.brand)} — ${esc(p.objective)}</h1>
    <p class="pp-lead">Reach ${fmtN(users)} in-market ${esc(d.audienceName.replace(/ Audience$/,'').toLowerCase())} shoppers from CarDekho, BikeDekho and ZigWheels on ${d.channels.map(c=>CH[c].name).join(' and ')}, ${dstr(p.start)} – ${dstr(p.end)} (${pr.days} days).</p>
    <div class="em-grid">${[['Investment',fmtINRx(d.budget)],['Impressions',xrng(...pr.imps)],['Reach',xrng(...pr.reach)],['Avg. CPM',xrng(...pr.cpm, inr)],...(pr.hasYT?[['Video views',xrng(...pr.views)]]:[]),['Clicks',xrng(...pr.clicks)]].map(([l,v])=>`<div class="em"><span>${l}</span><b>${v}</b></div>`).join('')}</div>
    <h3>Audience</h3><p><b>${esc(d.audienceName)}</b> — ${esc(audSummary(d.audience))}. Targeting depth: <b>Tier ${t.k} · ${t.name}</b>. Built from first-party research behaviour (up to 60-day lookback); the list is never shared.</p>
    <h3>Media plan</h3><div class="tbl-wrap"><table><thead><tr><th>Channel</th><th>Formats</th><th class="n">Budget</th><th class="n">Impressions</th><th class="n">Avg. CPM</th></tr></thead><tbody>
      ${pr.rows.map(r=>`<tr><td>${CH[r.ch].name}</td><td>${r.ch==='youtube'?'In-stream, Shorts, in-feed':'Feed, Reels, Stories'}</td><td class="n">${fmtINRx(r.budget)}</td><td class="n">${xrng(...r.imps)}</td><td class="n">${xrng(...r.cpm, inr)}</td></tr>`).join('')}
      <tr class="total"><td>Total</td><td></td><td class="n">${fmtINRx(d.budget)}</td><td class="n">${xrng(...pr.imps)}</td><td class="n">${xrng(...pr.cpm, inr)}</td></tr></tbody></table></div>
    <h3>Terms</h3><ul class="pp-terms"><li>Minimum order ${fmtINRx(PRICING.mov)} per campaign, ${fmtINRx(PRICING.movCh)} per channel.</li><li>Rates are held for this flight once the insertion order is signed; billed on delivered impressions up to the investment.</li><li>Estimates are based on similar automotive campaigns and audience size and are not guaranteed.</li><li>Prices exclude GST. Creative to be supplied 5 working days before start.</li></ul>
    ${p.note?`<h3>Notes</h3><p>${esc(p.note)}</p>`:''}
    ${m.ok?'':`<div class="note bad no-print">Below minimum order — adjust before sending.</div>`}
  </article>`; }
VIEWS.proposals = () => { const p=S.prop;
  const audOpts = [...PACKAGES.map(x=>['pkg:'+x.id, x.name]), ...AUDIENCES.map(x=>['aud:'+x.id, x.name])];
  const form = `<div class="stack" style="gap:12px">
    <div class="grid g2"><label class="f">Client<input type="text" data-bind="prop.client" data-rr="1" value="${esc(p.client)}"></label><label class="f">Brand / model<input type="text" data-bind="prop.brand" data-rr="1" value="${esc(p.brand)}"></label></div>
    <label class="f">Objective<select data-bind="prop.objective" data-rr="1">${OBJECTIVES.map(([o])=>`<option ${o===p.objective?'selected':''}>${o}</option>`).join('')}</select></label>
    <label class="f">Audience<select data-bind="prop.aud" data-rr="1">${audOpts.map(([v,l])=>`<option value="${v}" ${v===p.aud?'selected':''}>${esc(l)}</option>`).join('')}</select></label>
    <div><div class="eyebrow" style="margin-bottom:6px">Channels</div>${chips('prop.channels', LIVE_CH.map(c=>[c, CH[c].name]), p.channels)}</div>
    <div class="grid g2"><label class="f">Investment (₹)<input type="number" min="0" step="50000" data-bind="prop.budget" data-rr="1" value="${p.budget}"></label><label class="f">Valid for (days)<input type="number" min="1" data-bind="prop.valid" data-rr="1" value="${p.valid}"></label>
    <label class="f">Start<input type="date" data-bind="prop.start" data-rr="1" value="${p.start}"></label><label class="f">End<input type="date" data-bind="prop.end" data-rr="1" value="${p.end}"></label>
    ${p.channels.length>1?p.channels.map(c=>`<label class="f">${CH[c].name} share (%)<input type="number" min="0" max="100" data-bind="prop.split.${c}" data-rr="1" value="${p.split[c]||0}"></label>`).join(''):''}</div>
    <label class="f">Note to client (optional)<input type="text" data-bind="prop.note" data-rr="1" value="${esc(p.note)}" placeholder="e.g. Launch-week roadblock available on request"></label>
    <div class="row"><button class="btn pri" data-act="prop-print">${msi('picture_as_pdf','s20')} Download PDF</button><button class="btn" data-act="prop-save">Save as draft</button><button class="btn" data-act="prop-convert">Create campaign from proposal</button></div></div>`;
  const list = `<div class="tbl-wrap"><table><thead><tr><th>ID</th><th>Client</th><th>Proposal</th><th class="n">Investment</th><th>Status</th><th>Owner</th><th>Date</th></tr></thead><tbody>${S.proposals.map(x=>`<tr><td class="mono">${x.id}</td><td>${esc(x.client)}</td><td>${esc(x.title)}</td><td class="n">${fmtINR(x.budget)}</td><td><span class="pill ${x.status==='Accepted'?'live':x.status==='Sent'?'limited':''}">${x.status}</span></td><td>${x.by}</td><td>${dstr(x.date)}</td></tr>`).join('')}</tbody></table></div>`;
  return `<div class="grid g-side prop-wrap">${panel('Build a proposal', form, {sub:'Uses the live pricing and projection'})}<div>${proposalDoc()}</div></div>${panel('Recent proposals', list, {pad:false})}`; };
ACT['prop-print'] = () => { document.body.classList.add('printing-prop'); setTimeout(()=>{ window.print(); document.body.classList.remove('printing-prop'); }, 50); };
ACT['prop-save'] = () => { const p=S.prop; const id='P-'+(2040+S.proposals.length-3); S.proposals.unshift({id, client:p.client, title:`${p.brand} — ${p.objective}`, budget:+p.budget, status:'Draft', date:iso(TODAY), by:'You'}); audit('sales@reachiq','Sales','Saved proposal',`${id} · ${p.client} · ${fmtINR(p.budget)}`); toast(`${id} saved as draft`); render(); };
ACT['prop-convert'] = () => { const d = propDraft(); d.audSrc = S.prop.aud.startsWith('pkg:')?'package':'saved'; S.draft = d; S.wiz = 4; S.console='adv'; go('create'); toast('Draft campaign created from the proposal'); };

/* ---------- 4. Client access and visibility levels ---------- */
const ROLES = [
  ['Client admin','Brand / agency lead. Manages users and billing.'],
  ['Campaign manager','Plans, launches and edits campaigns.'],
  ['Viewer','Read-only reports for stakeholders.'],
  ['Agency','Manages several advertiser accounts.'],
  ['ReachIQ sales','Proposals, client accounts, negotiated terms.'],
  ['ReachIQ ad ops','Trafficking, QA, delivery, pricing.'],
];
const PERMS = [
  ['See campaign results (impressions, reach, clicks, views)', [1,1,1,1,1,1]],
  ['See spend and effective CPM', [1,1,0,1,1,1]],
  ['See audience size', [1,1,1,1,1,1]],
  ['See audience definition (rules)', [1,1,0,1,1,1]],
  ['Build custom audiences', [1,1,0,1,1,1]],
  ['Create and launch campaigns', [1,1,0,1,0,1]],
  ['Upload and approve creatives', [1,1,0,1,0,1]],
  ['Download reports', [1,1,1,1,1,1]],
  ['Billing, invoices and wallet', [1,0,0,1,1,0]],
  ['Manage users', [1,0,0,1,0,0]],
  ['See media cost and margin', [0,0,0,0,0,1]],
  ['Edit rate card and minimum order', [0,0,0,0,0,1]],
  ['Create proposals', [0,0,0,0,1,1]],
  ['Breakdowns by city and age (aggregated, min. 1,000 users)', [1,1,1,1,1,1]],
];
S.accessAdv = 'v1';
const ACC_USERS = {v1:[['Priya Menon','Client admin','Active'],['Rahul Shah','Campaign manager','Active'],['Media agency (Madison)','Agency','Invited'],['Finance desk','Viewer','Active']]};
VIEWS.access = () => { const users = ACC_USERS[S.accessAdv] || [['(no users yet)','—','—']];
  return `<div class="note warn">Draft for review with sales and business — roles and visibility are not final.</div>
  ${panel('Roles and what they can see', `<div class="tbl-wrap"><table class="acc"><thead><tr><th>Permission</th>${ROLES.map(([r,t])=>`<th class="c" title="${esc(t)}">${r}</th>`).join('')}</tr></thead><tbody>
    ${PERMS.map(([l,v])=>`<tr><td>${l}</td>${v.map(x=>`<td class="c">${x?'<span class="msi s20 ok" aria-label="Yes">check_circle</span>':'<span class="no" aria-label="No">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, {pad:false, sub:'Clients never see user-level data, media cost or margin'})}
  ${panel('Users', `<div class="row" style="margin:12px 16px">${seg('accessAdv', ADVERTISERS.slice(0,4).map(a=>[a.id, a.name]), S.accessAdv)}</div><div class="tbl-wrap"><table><thead><tr><th>User</th><th>Role</th><th>Status</th></tr></thead><tbody>${users.map(u=>`<tr><td>${esc(u[0])}</td><td><span class="tag">${u[1]}</span></td><td>${u[2]}</td></tr>`).join('')}</tbody></table></div>`, {pad:false})}`; };

/* ---------- 2. Targeting filters — offered set, to be agreed with sales & business ---------- */
S.filtOff = {visitor:true};
VIEWS.filters = () => `<div class="note warn">Proposed filter set. Sales and business to confirm which filters, values and price bands clients can use.</div>
  ${panel('Targeting filters offered to clients', `<div class="tbl-wrap"><table><thead><tr><th>Filter</th><th>Values</th><th>Pricing tier</th><th class="c">Offered</th></tr></thead><tbody>
    ${Object.entries(DIMS).map(([k,dm])=>{ const tier = PRE_DIMS.includes(k)?4:INT_DIMS.includes(k)?3:SEG_DIMS.includes(k)?2:1; return `<tr><td><b style="font-weight:500">${dm.label}</b></td><td class="ink2" style="font-size:12.5px">${Object.values(dm.vals).map(v=>v[0]).slice(0,8).join(' · ')}${Object.keys(dm.vals).length>8?' …':''}</td><td><span class="tag">Tier ${tier} · ${TIERS[tier-1].name}</span></td><td class="c"><input type="checkbox" aria-label="Offer ${esc(dm.label)}" data-act-change="filt" data-k="${k}" ${S.filtOff[k]?'':'checked'}></td></tr>`; }).join('')}</tbody></table></div>`, {pad:false, sub:'Proposed set — ticks take effect once agreed'})}`;
ACT_CHANGE.filt = el => { S.filtOff[el.dataset.k] = !el.checked; toast(`${DIMS[el.dataset.k].label} ${el.checked?'offered':'hidden'}`); };

/* ---------- admin pricing: model switch, tiers, MOV ---------- */
const _prc = VIEWS.pricing;
VIEWS.pricing = () => `<div class="row" style="gap:12px;align-items:center"><span class="muted">Pricing model</span>${seg('pxmode',[['tiered','Tiered by targeting depth'],['granular','Granular premiums']],PRICING.mode)}</div>
  ${panel('Targeting-depth tiers', `<div class="tbl-wrap"><table><thead><tr><th>Tier</th><th>What qualifies</th><th class="n">Uplift</th>${LIVE_CH.map(c=>`<th class="n">${CH[c].name} CPM</th>`).join('')}<th class="n">Margin</th></tr></thead><tbody>
    ${TIERS.map(t=>{ const cp = LIVE_CH.map(c=>r5(PRICING.base[c]*t.up)); return `<tr><td><b>${t.k} · ${t.name}</b></td><td class="ink2">${t.desc}</td><td class="n">+${Math.round((t.up-1)*100)}%</td>${cp.map(v=>`<td class="n">₹${v}</td>`).join('')}<td class="n">${pct(1-sum(LIVE_CH.map(c=>PRICING.cost[c]))/sum(cp),0)}</td></tr>`; }).join('')}</tbody></table></div>`, {pad:false, sub:'Festive +15% in Oct–Nov on top'})}
  ${panel('Minimum order value', `<div class="grid g2"><label class="f">Per campaign (₹)<input type="number" min="0" step="10000" value="${PRICING.mov}" data-act-change="mov" data-k="mov"></label><label class="f">Per channel (₹)<input type="number" min="0" step="5000" value="${PRICING.movCh}" data-act-change="mov" data-k="movCh"></label></div><p class="muted" style="margin:8px 0 0;font-size:12.5px">Placeholder values — to be confirmed with sales. Campaigns and proposals below these can't be launched or sent.</p>`)}
  ${_prc()}`;
ACT.set = (_set => el => { if (el.dataset.path==='pxmode'){ PRICING.mode = el.dataset.val; render(); return; } _set(el); })(ACT.set);
ACT_CHANGE.mov = el => { const v=+el.value; if (v>=0){ PRICING[el.dataset.k]=v; audit('adops@reachiq','Ad Ops','Changed minimum order',`${el.dataset.k} ${fmtINRx(v)}`); toast('Minimum order updated'); } };

/* ---------- navigation ---------- */
ADM_RAIL.splice(1, 0, {key:'sales', icon:'request_quote', label:'Sales', items:[['proposals','Proposals'],['access','Client access']]});
ADM_RAIL.find(r=>r.key==='supply').items.push(['filters','Targeting filters']);
Object.assign(VIEW_TITLE, {proposals:'Proposals', access:'Client access & visibility', filters:'Targeting filters'});

document.head.insertAdjacentHTML('beforeend', `<style>
.prop-wrap{grid-template-columns:400px 1fr !important;align-items:start}@media (max-width:1100px){.prop-wrap{grid-template-columns:1fr !important}}
.tladder{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.tl{border:1px solid var(--line);border-radius:12px;padding:10px 12px;display:grid;gap:3px;background:var(--surface)}
.tl .tk{font-size:11px;color:var(--ink-3);text-transform:uppercase;letter-spacing:.4px}
.tl b{font-size:14px}.tl small{font-size:11.5px;color:var(--ink-2);line-height:1.35}
.tl .tp{font-size:12px;font-variant-numeric:tabular-nums;margin-top:4px}
.tl.on{border-color:var(--accent);background:var(--accent-soft);box-shadow:var(--glow)}
.tl.on .tk{color:var(--accent-soft-ink)}
@media (max-width:900px){.tladder{grid-template-columns:1fr 1fr}}
.proposal{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:28px 32px;display:grid;gap:12px;box-shadow:var(--e1)}
.proposal h3{margin:8px 0 0;font-size:14px}.proposal p{margin:0;line-height:1.55}
.pp-h{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid var(--line);padding-bottom:12px}
.pp-logo{font-size:22px;font-weight:700;letter-spacing:-.4px}.pp-logo .tq{background:linear-gradient(100deg,#F58B5E,#EC6A3C 45%,#D9472A);-webkit-background-clip:text;background-clip:text;color:transparent}
.pp-t{font-size:22px;margin:6px 0 0;letter-spacing:-.3px}.pp-lead{color:var(--ink-2)}
.pp-terms{margin:0;padding-left:18px;font-size:12.5px;color:var(--ink-2);line-height:1.6}
.acc th.c,.acc td.c{text-align:center;font-size:12px}.acc .ok{color:var(--good)}.acc .no{color:var(--ink-3)}
th.c,td.c{text-align:center}
@media print{
  body.printing-prop *{visibility:hidden !important}
  body.printing-prop .proposal, body.printing-prop .proposal *{visibility:visible !important}
  body.printing-prop .proposal{position:absolute;left:0;top:0;width:100%;border:0;box-shadow:none;padding:0}
  body.printing-prop .no-print{display:none}
}
</style>`);
