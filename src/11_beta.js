/* =====================================================================
   ReachIQ beta (Angad's checklist, 10 Dec 2026)
   1 cohort builder: 60-day lookback + GA4 demographics · 2 frequency ·
   3 recommended vs negotiated rate (floor + approval) · 4 format specs ·
   5 CPV for skippable · 6 client read-only view · 7 transparent reporting ·
   8 approval flow · 9 OEM consent · 10 change policy setting
   ===================================================================== */

/* ---------- 1. Cohort builder: 60-day default lookback, demographics ---------- */
DIMS.recency.vals = {'7d':['Within 7 days',.35], '14d':['Within 14 days',.53], '30d':['Within 30 days',.80], '60d':['Within 60 days (default)',1]};
DIMS.recency.label = 'Last activity (lookback)';
DIMS.age = {label:'Age (GA4 demographics)', scope:'any', vals:{'18-24':['18–24',.22],'25-34':['25–34',.38],'35-44':['35–44',.22],'45-54':['45–54',.11],'55+':['55+',.07]}};
DIMS.gender = {label:'Gender (GA4 demographics)', scope:'any', vals:{male:['Male',.78],female:['Female',.22]}};
SEG_DIMS.push('age','gender');

/* ---------- 5. CPV for skippable (YouTube) ---------- */
PRICING.cpvCost = 0.15;   // 2026 TrueView avg CPV in Media Sales accounts ≈ ₹0.09–0.15
const VTR = [.25,.32];
const r05 = v => Math.round(v*20)/20;
let cpvQuote = d => { const t = tierOf(d.audience); const fest = 1+PRICING.festive*festiveShare(d.start,d.end); const v = PRICING.cpvCost*PRICING.markup*t.up*fest; return {rec:r05(v), range:[r05(Math.max(PRICING.cpvCost*1.4, v*.92)), r05(v*1.08)]}; };
const canCPV = d => d.channels.includes('youtube') && (d.yt?.formats||[]).includes('instream');

/* ---------- 2/3/5. projection: frequency, negotiated CPM, CPV buying ---------- */
const _proj0 = projection;
projection = function(d){
  const p = _proj0(d);
  p.rows.forEach(r=>{
    const n = +d.negCpm?.[r.ch];
    if (n>0){ const k = ((r.cpm[0]+r.cpm[1])/2)/n; ['imps','clicks'].forEach(x=>r[x]=r[x].map(v=>v*k)); if (r.views) r.views=r.views.map(v=>v*k); r.cpm=[n,n]; }
    if (r.ch==='youtube' && d.ytBuy==='CPV' && canCPV(d)){ const q = cpvQuote(d), cv = +d.negCpv>0 ? [+d.negCpv,+d.negCpv] : q.range;
      r.views = [r.budget/cv[1], r.budget/cv[0]]; r.imps = [r.views[0]/VTR[1], r.views[1]/VTR[0]]; r.cpm = [r.budget/r.imps[1]*1000, r.budget/r.imps[0]*1000]; r.cpv = cv; }
  });
  const S2 = k => [sum(p.rows.map(r=>r[k]?.[0]||0)), sum(p.rows.map(r=>r[k]?.[1]||0))];
  const old = (p.imps[0]+p.imps[1])/2; p.imps = S2('imps'); p.views = S2('views'); p.clicks = S2('clicks');
  const spend = sum(p.rows.map(r=>r.budget)); p.cpm = [spend/p.imps[1]*1000, spend/p.imps[0]*1000];
  const k = old ? Math.pow(((p.imps[0]+p.imps[1])/2)/old, .6) : 1; p.reach = p.reach.map(v=>v*k);
  const mid = a => (a[0]+a[1])/2; const f = mid(p.imps)/Math.max(1,mid(p.reach)); p.freq = [f*.9, f*1.1];
  const yt = p.rows.find(r=>r.cpv); if (yt) p.cpv = yt.cpv;
  return p;
};
const fx = v => v.toFixed(1);
const freqHTML = p => `<div class="em"><span>Avg. frequency</span><b>${xrng(...p.freq, fx)}</b><small>per person, whole flight</small></div>`;
const _est0 = estCard;
estCard = function(d, o={}){ let h = _est0(d, o); const p = projection(d);
  if (!o.compact) h = h.replace(/(<span>Reach<\/span><b>[^<]*<\/b><small>unique people<\/small><\/div>)/, `$1${freqHTML(p)}`);
  else h = h.replace('<div class="em-grid">', `<div class="em-grid">${freqHTML(p)}`);
  if (p.cpv) h = h.replace(/(<span>Avg\. CPM<\/span><b>[^<]*<\/b><\/div>)/, `$1<div class="em"><span>CPV (YouTube)</span><b>${xrng(...p.cpv, v=>'₹'+v.toFixed(2))}</b><small>per completed view</small></div>`);
  return h; };
priceCard = estCard;

/* ---------- 4. Format specs, so setup doesn't break at execution ---------- */
const SPECS = {
  youtube:{ instream:['16:9','1920×1080 MP4',[12,30],'1 video · companion banner optional'], nonskip:['16:9','1920×1080 MP4',[6,15],'1 video'], bumper:['16:9','1920×1080 MP4',[0,6],'1 video'],
            shorts:['9:16','1080×1920 MP4',[6,30],'1 video'], infeed:['16:9','1920×1080 MP4 + thumbnail',[6,30],'1 video + headline'] },
  meta:{ feed:['4:5 or 1:1','1080×1350 / 1080×1080',[6,30],'1–10 images or videos'], reels:['9:16','1080×1920 MP4',[6,30],'1 video'], stories:['9:16','1080×1920',[6,15],'1 video or image'] },
};
function specRows(d){ const out=[]; d.channels.forEach(ch=>{ const ks = ch==='youtube'? (d.yt?.formats||[]) : ch==='meta' ? (d.meta?.placements||[]) : [];
  ks.forEach(k=>{ const sp=SPECS[ch]?.[k]; const pl=PLACEMENTS[ch]?.[k]; if(!sp||!pl) return; const {a, adapted} = assetFor(d, pl[1]); let st='todo', msg='To upload';
    if (a){ if (a.dur && (a.dur < sp[2][0]-0.5 || a.dur > sp[2][1]+0.5)){ st='bad'; msg=`${Math.round(a.dur)} s — needs ${sp[2][0]?sp[2][0]+'–':'≤'}${sp[2][1]} s`; } else { st='ok'; msg = adapted?'Adapted from 16:9':'Ready'; } }
    out.push({ch,k,name:pl[0],ar:sp[0],size:sp[1],dur:sp[2],assets:sp[3],st,msg}); }); }); return out; }
const durTxt = r => r[0] ? `${r[0]}–${r[1]} s` : `≤${r[1]} s`;
const _w6 = WIZ_STEPS[6];
WIZ_STEPS[6] = d => { ensureDraftChannels(d); const rows = specRows(d);
  return `<div class="chcard"><h3>${msi('rule','s20')} Format specs for this campaign</h3><div class="tbl-wrap"><table><thead><tr><th>Placement</th><th>Aspect</th><th>Size</th><th>Duration</th><th>Assets</th><th>Status</th></tr></thead><tbody>
    ${rows.map(r=>`<tr><td>${chTag(r.ch)} ${r.name}</td><td>${r.ar}</td><td>${r.size}</td><td>${durTxt(r.dur)}</td><td class="ink2">${r.assets}</td><td><span class="pill ${r.st==='ok'?'live':r.st==='bad'?'bad':'limited'}">${esc(r.msg)}</span></td></tr>`).join('')||'<tr><td colspan="6" class="muted">Pick formats in the Channels step.</td></tr>'}</tbody></table></div>
    <p class="muted" style="margin:0;font-size:12.5px">Each length needs its own upload: bumpers 6 s, non-skippable up to 15 s, skippable at the length you chose (up to 3 min main films and 30–50 s cutdowns). Wrong lengths, wrong shapes, or a vertical crop without OEM sign-off block launch.</p></div>` + _w6(d); };

/* ---------- 5. buying model on the Budget step ---------- */
const _w4b = WIZ_STEPS[4];
WIZ_STEPS[4] = d => { ensureDraftChannels(d); if (!canCPV(d)) d.ytBuy='CPM'; d.ytBuy ||= 'CPM'; const q = cpvQuote(d);
  const box = d.channels.includes('youtube') ? `<div class="chcard"><h3>${msi('smart_display','s20')} YouTube buying model</h3>
    <div class="row">${canCPV(d)?seg('draft.ytBuy',[['CPM','CPM (default)'],['CPV','CPV — pay per view']],d.ytBuy):'<span class="tag">CPM</span>'}</div>
    <p class="muted" style="margin:0;font-size:12.5px">${canCPV(d)?`CPV applies to skippable in-stream only: you pay when someone watches 30 s (or the whole ad if shorter) or clicks. Recommended CPV for this audience: <b>${xrng(...q.range, v=>'₹'+v.toFixed(2))}</b>. Other formats stay on CPM.`:'CPV is available when Skippable in-stream is selected in the Channels step.'}</p></div>` : '';
  return _w4b(d).replace('<div class="chcard"><h3>', box + '<div class="chcard"><h3>'); };

/* ---------- 9. OEM consent + 8. approval flow at launch ---------- */
const _w7b = WIZ_STEPS[7];
WIZ_STEPS[7] = d => { d.consent ||= {assets:false, caseStudy:false};
  return _w7b(d) + `<div class="chcard"><h3>${msi('verified_user','s20')} Consent and approval</h3>
    <label class="chk"><input type="checkbox" data-bind="draft.consent.assets" data-rr="1" ${d.consent.assets?'checked':''}> The OEM has approved running this campaign from CarDekho's ad accounts with their creatives and landing page <span class="muted">(required)</span></label>
    <label class="chk"><input type="checkbox" data-bind="draft.consent.caseStudy" data-rr="1" ${d.consent.caseStudy?'checked':''}> The OEM agrees to be named in a case study <span class="muted">(optional — otherwise results are shared without the brand name)</span></label>
    <div class="note">On launch the campaign goes to <b>${APPROVAL_STEPS.join(' → ')}</b> before it goes live. ${specRows(d).some(r=>r.st==='bad')?'<b>Fix the creative lengths flagged in the Creative step first.</b>':''}</div></div>`; };
const APPROVAL_STEPS = ['Sales lead','Business head','Ad ops QA'];   // placeholder — matrix to be closed with Angad
const _launch3 = ACT.launch;
ACT.launch = () => { const d=S.draft; if (!d) return;
  if (!d.consent?.assets){ toast('Confirm OEM consent before launch'); return; }
  if (specRows(d).some(r=>r.st==='bad')){ toast('Some creatives are the wrong length — see Creative step'); S.wiz=6; render(); return; }
  const before = CAMPAIGNS.length; _launch3();
  if (CAMPAIGNS.length>before){ const c = CAMPAIGNS[0]; c.approval = {i:0, log:[]}; c.changes = 0; toast(`${c.id} sent for approval: ${APPROVAL_STEPS[0]}`); } };
const _status0 = status;
status = c => (c.approval && c.approval.i < APPROVAL_STEPS.length) ? (c.approval.back ? 'returned' : 'approval') : _status0(c);
Object.assign(STATUS_LABEL, {approval:'Awaiting approval', returned:'Sent back'});
VIEWS.approvals = () => { const camps = CAMPAIGNS.filter(c=>c.approval && c.approval.i<APPROVAL_STEPS.length); const props = S.proposals.filter(p=>p.status==='Rate approval');
  return `<div class="note warn">Approval matrix is a placeholder (${APPROVAL_STEPS.join(' → ')}) until it is closed with Angad.</div>
  ${panel('Campaigns waiting', camps.length? `<div class="tbl-wrap"><table><thead><tr><th>Campaign</th><th>Client</th><th class="n">Budget</th><th>Audience</th><th>Consent</th><th>Step</th><th></th></tr></thead><tbody>${camps.map(c=>`<tr><td><b style="font-weight:500">${esc(c.name)}</b><div class="muted">${c.id}</div></td><td>${esc(advName(c.adv))}</td><td class="n">${fmtINR(c.budget)}</td><td>${esc(c.audienceName)}</td><td>${c.consent?.assets?'<span class="pill live">OEM ok</span>':'<span class="pill bad">Missing</span>'}${c.consent?.caseStudy?' <span class="tag">Case study ok</span>':''}</td><td>${c.approval.back?'<span class="pill bad">Sent back</span>':`${c.approval.i+1}/${APPROVAL_STEPS.length} · ${APPROVAL_STEPS[c.approval.i]}`}</td><td><div class="row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm pri" data-act="apr-ok" data-id="${c.id}">Approve</button><button class="btn sm" data-act="apr-back" data-id="${c.id}">Send back</button></div></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted" style="margin:16px">Nothing waiting.</p>', {pad:false})}
  ${panel('Proposals below recommended rate', props.length? `<div class="tbl-wrap"><table><thead><tr><th>ID</th><th>Client</th><th>Proposal</th><th class="n">Investment</th><th>Rates</th><th></th></tr></thead><tbody>${props.map(p=>`<tr><td class="mono">${p.id}</td><td>${esc(p.client)}</td><td>${esc(p.title)}</td><td class="n">${fmtINR(p.budget)}</td><td class="ink2">${esc(p.rates||'')}</td><td><button class="btn sm pri" data-act="aprp-ok" data-id="${p.id}">Approve rate</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted" style="margin:16px">Nothing waiting.</p>', {pad:false})}`; };
ACT['apr-ok'] = el => { const c=CAMPAIGNS.find(x=>x.id===el.dataset.id); c.approval.back=false; c.approval.log.push([APPROVAL_STEPS[c.approval.i],'Approved',iso(TODAY)]); audit('approver@cardekho','Approver','Approved campaign',`${c.id} · ${APPROVAL_STEPS[c.approval.i]}`); c.approval.i++; toast(c.approval.i>=APPROVAL_STEPS.length?`${c.id} approved — goes live on its start date`:`${c.id} → ${APPROVAL_STEPS[c.approval.i]}`); render(); };
ACT['apr-back'] = el => { const c=CAMPAIGNS.find(x=>x.id===el.dataset.id); c.approval.back=true; c.approval.log.push([APPROVAL_STEPS[c.approval.i],'Sent back',iso(TODAY)]); toast(`${c.id} sent back to the campaign owner`); render(); };
ACT['aprp-ok'] = el => { const p=S.proposals.find(x=>x.id===el.dataset.id); p.status='Draft'; p.rates += ' · approved'; toast(`${p.id} rate approved`); render(); };

/* ---------- 3. Proposal: recommended vs negotiated rate ---------- */
S.prop.neg = {youtube:'', meta:''}; S.prop.ytBuy = 'CPM';
function rateCheck(ch, d){ const q = quoteFor(d).cpm[ch]; const rec = q; const fl = floorCpm(ch); const n = +S.prop.neg[ch];
  if (!n) return {rec, fl, st:'rec'}; if (n < fl) return {rec, fl, n, st:'floor'}; if (n < rec*0.9) return {rec, fl, n, st:'approve'}; return {rec, fl, n, st:'ok'}; }
const _pd0 = propDraft;
propDraft = function(){ const d = _pd0(); const neg = {}; d.channels.forEach(ch=>{ const n=+S.prop.neg[ch]; if (n>=floorCpm(ch)) neg[ch]=n; }); d.negCpm = neg; return d; };
const _pv0 = VIEWS.proposals;
VIEWS.proposals = () => { const d = _pd0(); const rows = d.channels.map(ch=>[ch, rateCheck(ch, d)]);
  const sec = `<div class="chcard" style="margin:0"><h3>${msi('handshake','s20')} Rate</h3>
    ${rows.map(([ch,r])=>`<div class="rate-row"><span>${chTag(ch)}</span><span class="muted">Recommended <b>₹${r.rec}</b> · floor ₹${r.fl}</span><input type="number" min="0" placeholder="₹${r.rec}" aria-label="Negotiated ${CH[ch].name} CPM" data-bind="prop.neg.${ch}" data-rr="1" value="${S.prop.neg[ch]||''}">
      ${r.st==='floor'?'<span class="pill bad">Below floor — not allowed</span>':r.st==='approve'?'<span class="pill limited">Needs approval</span>':r.st==='ok'?'<span class="pill live">Within range</span>':''}</div>`).join('')}
    <p class="muted" style="margin:0;font-size:12.5px">Leave blank to quote the recommended CPM. Up to 10% below recommended is fine; lower needs business approval; below floor is blocked.</p></div>`;
  return _pv0().replace('<label class="f">Note to client', sec + '<label class="f">Note to client'); };
const _ppr = ACT['prop-print'];
ACT['prop-print'] = () => { const d=_pd0(); if (d.channels.some(ch=>rateCheck(ch,d).st==='floor')){ toast('A negotiated rate is below the floor'); return; } _ppr(); };
const _psv = ACT['prop-save'];
ACT['prop-save'] = () => { const d=_pd0(); const chk = d.channels.map(ch=>[ch, rateCheck(ch,d)]);
  if (chk.some(([,r])=>r.st==='floor')){ toast('A negotiated rate is below the floor'); return; }
  _psv(); const p = S.proposals[0]; p.rates = chk.map(([ch,r])=>`${CH[ch].name} ₹${r.n||r.rec}`).join(', ');
  if (chk.some(([,r])=>r.st==='approve')){ p.status='Rate approval'; toast(`${p.id} saved — rate sent for approval`); render(); } };

/* ---------- 10. Change policy (setting, not hard-coded) ---------- */
PRICING.changes = {included:2, months:3, fee:15000};
const changesAllowed = c => { const m = Math.max(1, Math.ceil(((new Date(c.end)-new Date(c.start))/DAY+1)/30)); return Math.ceil(m/PRICING.changes.months)*PRICING.changes.included; };
const termChange = () => `<li>Includes ${PRICING.changes.included} campaign changes per ${PRICING.changes.months} months (audience, budget split, creative swap or dates); further changes ${fmtINRx(PRICING.changes.fee)} each.</li><li>Runs from CarDekho's Google and Meta ad accounts with your creatives and landing page; your approval is required before launch.</li>`;
const _pdoc = proposalDoc;
proposalDoc = function(){ const p = projection(propDraft()); let h = _pdoc().replace('</ul>', termChange()+'</ul>');
  h = h.replace(/(<div class="em"><span>Reach<\/span><b>[^<]*<\/b><\/div>)/, `$1<div class="em"><span>Avg. frequency</span><b>${xrng(...p.freq, fx)}</b></div>`);
  return h; };
const _prc2 = VIEWS.pricing;
VIEWS.pricing = () => _prc2() + panel('Client change policy', `<div class="grid g3"><label class="f">Changes included<input type="number" min="0" value="${PRICING.changes.included}" data-act-change="chg" data-k="included"></label><label class="f">Per (months)<input type="number" min="1" value="${PRICING.changes.months}" data-act-change="chg" data-k="months"></label><label class="f">Fee per extra change (₹)<input type="number" min="0" step="1000" value="${PRICING.changes.fee}" data-act-change="chg" data-k="fee"></label></div><p class="muted" style="margin:8px 0 0;font-size:12.5px">Shown in proposals and the client view. A change is any edit to audience, budget split, creative or dates after launch.</p>`)
  + panel('YouTube CPV', `<p style="margin:0">Expected cost <b>₹${PRICING.cpvCost.toFixed(2)}</b> per view (2026 TrueView average) × ${PRICING.markup} × tier uplift → Broad ₹${r05(PRICING.cpvCost*PRICING.markup).toFixed(2)}, Precision ₹${r05(PRICING.cpvCost*PRICING.markup*1.8).toFixed(2)}. Floor ₹${(PRICING.cpvCost*1.4).toFixed(2)}.</p>`);
ACT_CHANGE.chg = el => { const v=+el.value; if (v>=0){ PRICING.changes[el.dataset.k]=v; toast('Change policy updated'); } };

/* ---------- 7. Transparent reporting ---------- */
function transparency(c){ const st=c.stats; const sp=effSplit(c); const pool = Math.max(1, cohortPool(c.audience));
  const rows = (c.channels||[]).filter(ch=>LIVE_CH.includes(ch)).map(ch=>{ const imps=st.imps*sp[ch], spend=st.spend*sp[ch], reach=(st.reach||st.imps/3)*Math.sqrt(sp[ch]);
    const views = ch==='youtube' ? (st.videoViews ? st.videoViews : imps*.27) : imps*.18;
    return {ch, imps, spend, reach, freq: imps/Math.max(1,reach), views, vtr: views/Math.max(1,imps), cpm: spend/Math.max(1,imps)*1000, cpv: spend/Math.max(1,views), src: ch==='youtube'?'Google Ads · Demand Gen':'Meta Ads Manager'}; });
  const T = {imps:sum(rows.map(r=>r.imps)), spend:sum(rows.map(r=>r.spend)), reach:st.reach||sum(rows.map(r=>r.reach)), views:sum(rows.map(r=>r.views))};
  T.freq=T.imps/Math.max(1,T.reach); T.vtr=T.views/Math.max(1,T.imps); T.cpm=T.spend/Math.max(1,T.imps)*1000; T.cpv=T.spend/Math.max(1,T.views);
  const sites = 'CarDekho · BikeDekho · ZigWheels';
  return panel('Delivery transparency', `${kpis([['Reach',fmtN(T.reach),`${pct(Math.min(1,T.reach/pool),1)} of ${fmtN(pool)} in cohort`],['Impressions',fmtN(T.imps),''],['Frequency',fx(T.freq),'per person'],['Views',fmtN(T.views),`${pct(T.vtr,1)} view rate`],['CPM',`₹${Math.round(T.cpm)}`,'effective'],['CPV',`₹${T.cpv.toFixed(2)}`,'effective']])}
    <div class="tbl-wrap" style="margin-top:12px"><table><thead><tr><th>Channel</th><th>Source</th><th class="n">Impressions</th><th class="n">Reach</th><th class="n">Freq.</th><th class="n">Views</th><th class="n">VTR</th><th class="n">CPM</th><th class="n">CPV</th></tr></thead><tbody>
    ${rows.map(r=>`<tr><td>${chTag(r.ch)}</td><td class="ink2">${r.src}</td><td class="n">${fmtN(r.imps)}</td><td class="n">${fmtN(r.reach)}</td><td class="n">${fx(r.freq)}</td><td class="n">${fmtN(r.views)}</td><td class="n">${pct(r.vtr,1)}</td><td class="n">₹${Math.round(r.cpm)}</td><td class="n">₹${r.cpv.toFixed(2)}</td></tr>`).join('')}</tbody></table></div>
    <div class="note" style="margin-top:12px">${msi('database','s20')} Audience source: <b>our GA4 data in BigQuery</b> (${sites}) → sent as a customer list to Google Ads for YouTube and as a Custom Audience to Meta, using hashed contacts of consenting logged-in users. Delivery numbers are pulled daily from Google Ads and Meta, unchanged.</div>`, {sub:'What the client sees'}); }
const _rep0 = VIEWS.reports;
VIEWS.reports = () => { const list=myCampaigns(); const c=list.find(x=>x.id===S.rep?.cid)||list[0]; const h=_rep0(); return c ? transparency(c) + h : h; };

/* ---------- 6. Client read-only view ---------- */
S.cvId = null;
VIEWS.clientview = () => { const list = CAMPAIGNS.filter(c=>!c.approval||c.approval.i>=APPROVAL_STEPS.length); const c = list.find(x=>x.id===S.cvId) || list.find(x=>x.stats?.imps>0) || list[0]; if (!c) return '<p class="muted">No campaigns.</p>'; S.cvId=c.id;
  const allowed = changesAllowed(c), used = c.changes||0; const formats = [...(c.channels.includes('youtube')?(c.yt?.formats||[]).map(k=>'YouTube '+(PLACEMENTS.youtube[k]?.[0]||k)):[]), ...(c.channels.includes('meta')?(c.meta?.placements||[]).map(k=>'Meta '+(PLACEMENTS.meta[k]?.[0]||k)):[])];
  return `<div class="row" style="gap:10px;align-items:center"><span class="muted">Preview as client:</span><select data-bind="cvId" data-rr="1">${list.map(x=>`<option value="${x.id}" ${x.id===c.id?'selected':''}>${esc(advName(x.adv))} — ${esc(x.name)}</option>`).join('')}</select></div>
  <div class="note">${msi('visibility','s20')} <b>Read-only client view.</b> ReachIQ is run by CarDekho; clients see their setup, cohort and reporting, and can't edit, see media cost or other advertisers.</div>
  <div class="grid g2">${panel('Campaign setup', `<div class="funnel">${[['Campaign',esc(c.name)],['Objective',c.objective],['Flight',`${dstr(c.start)} – ${dstr(c.end)}`],['Budget',fmtINRx(c.budget)],['Channels',c.channels.filter(x=>LIVE_CH.includes(x)).map(chTag).join(' ')],['Formats',formats.join(', ')||'—'],['Buying model',c.ytBuy==='CPV'?'YouTube CPV · Meta CPM':'CPM'],['Changes used',`${used} of ${allowed} included`]].map(([l,v])=>`<div class="fr"><span class="muted">${l}</span><b style="text-align:right;font-weight:500">${v}</b></div>`).join('')}</div>`)}
  ${panel('Cohort definition', `<div class="stack" style="gap:8px"><b>${esc(c.audienceName)}</b><p class="muted" style="margin:0">${esc(audSummary(c.audience))}</p><div class="funnel">${[['Cohort size',fmtN(cohortPool(c.audience))+' visitors (60-day lookback)'],['Targeting depth',`Tier ${tierOf(c.audience).k} · ${tierOf(c.audience).name}`],['Source','BigQuery (GA4 data) · CarDekho, BikeDekho; ZigWheels estimated'],['Privacy','Aggregated only; the list is never shared']].map(([l,v])=>`<div class="fr"><span class="muted">${l}</span><b style="text-align:right;font-weight:500">${v}</b></div>`).join('')}</div></div>`)}</div>
  ${transparency(c)}`; };

/* ---------- navigation + styles ---------- */
(()=>{ const s = ADM_RAIL.find(r=>r.key==='sales'); s.items.push(['approvals','Approvals'],['clientview','Client view']); })();
Object.assign(VIEW_TITLE, {approvals:'Approvals', clientview:'Client view (read-only)'});
document.head.insertAdjacentHTML('beforeend', `<style>
.pill.approval{background:var(--accent-soft);color:var(--accent-soft-ink)}.pill.returned{background:var(--bad-soft);color:var(--bad)}
.rate-row{display:grid;grid-template-columns:auto 1fr 96px;gap:6px 10px;align-items:center;font-size:13px}.rate-row .pill{grid-column:1/-1;justify-self:start}
.rate-row input{height:34px;text-align:right}
.grid.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
</style>`);

/* ---------- BigQuery route: custom cohorts → Google customer list (+ Meta) ---------- */
const BQ = {matchYT:.52};   // customer-list match rate on Google (typ. 20–60%)
const _chA = chAudience;
chAudience = function(ch, d){
  if (ch!=='youtube') return _chA(ch, d);
  const pool = cohortPool(d.audience) * PPDR();   // visitors → people
  const bq = pool * OFFSITE.consent * OFFSITE.identifiable * BQ.matchYT;       // logged-in users via BigQuery
  return ga4State(d).ready ? Math.max(_chA(ch, d), bq) : bq;                    // GA4 list (anonymous too) when the cohort has one
};
ga4Card = function(d){ const g = ga4State(d); const pool = cohortPool(d.audience) * PPDR();
  const bq = pool * OFFSITE.consent * OFFSITE.identifiable * BQ.matchYT, ga = pool * OFFSITE.consent * OFFSITE.googleMatch;
  const row = (ok, icon, title, sub) => `<div class="ga4row"><span class="msi" style="color:${ok?'var(--good)':'var(--warn)'}">${icon}</span><div><b style="font-weight:500">${title}</b><div class="muted" style="font-size:12.5px">${sub}</div></div></div>`;
  return row(g.ready, g.ready?'check_circle':'block', `GA4 audience${g.ready?': '+esc(g.key):' — not used'}`, g.ready ? `Ready · reaches every consented visitor Google recognises, logged in or not (~${fmtN(ga)})` : 'Custom cohorts skip GA4 (limited audience slots per property)')
       + row(true, 'database', 'BigQuery customer list', `Built from the GA4 export, refreshed daily (first fill up to 48 h). Logged-in, consented users only (~${fmtN(bq)} matched)`); };
CH.youtube.desc = 'Your cohort is sent from BigQuery to Google Ads as a customer list (hashed contacts of consenting logged-in users, refreshed daily). Runs as Demand Gen: in-stream, Shorts and feeds.';
const _w1bq = WIZ_STEPS[1];
WIZ_STEPS[1] = d => _w1bq(d).replace(/<b>YouTube<\/b> reaches them through GA4 audiences[^.]*\./, '<b>YouTube</b> reaches them through GA4 audiences (ready cohorts, any consented visitor) and BigQuery customer lists (any cohort, logged-in users with a hashed email or phone).');
