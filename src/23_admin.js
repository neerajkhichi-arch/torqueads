/* ---------- Admin panel: sign-ups, go-live, data ops, revenue ----------
   One focused rail for the ReachIQ team. Older / later-phase screens move under "More".
   Sign-ups, campaigns and money are SAMPLE data; the data-ops screen shows our real setup status. */
S.adm = { suTab:'New', su:null, gl:null };
const dAgo = n => iso(new Date(TODAY.getTime() - n*864e5));

/* ---- sample sign-ups (the website form will feed this once it saves) ---- */
const SIGNUPS = [
  {id:'S-201', name:'Priya Menon',   email:'priya.menon@voltra-ev.in',  company:'Voltra EV',            role:'Brand (OEM) team', at:dAgo(0), status:'New',       checks:{email:true, domain:true,  gst:null, auth:null, consent:true}},
  {id:'S-202', name:'Karan Bedi',    email:'karan@mediaworksindia.com', company:'MediaWorks India',     role:'Media agency',     at:dAgo(1), status:'New',       checks:{email:true, domain:true,  gst:null, auth:false, consent:true}, client:'Ridgeway Two-Wheelers'},
  {id:'S-203', name:'Ankit Rao',     email:'ankitrao1990@gmail.com',    company:'Rao Motors',           role:'Dealer group',     at:dAgo(1), status:'New',       checks:{email:true, domain:false, gst:null, auth:null, consent:true}},
  {id:'S-204', name:'Sneha Kapoor',  email:'sneha.k@meridianlux.in',    company:'Meridian Luxury Cars', role:'Dealer group',     at:dAgo(3), status:'Verifying', checks:{email:true, domain:true,  gst:true, auth:null, consent:true}},
  {id:'S-205', name:'Rahul Verma',   email:'rahul.verma@crestline.co',  company:'Crestline Tyres',      role:'Brand (OEM) team', at:dAgo(5), status:'Approved',  checks:{email:true, domain:true,  gst:true, auth:null, consent:true}},
  {id:'S-206', name:'Test User',     email:'test@test.com',             company:'test',                 role:'Other',            at:dAgo(6), status:'Rejected',  checks:{email:false,domain:false, gst:null, auth:null, consent:true}, reason:'Not a business account'},
];
const SU_CHECKS = s => [
  ['email','Work email verified', 'Clicked the link we emailed'],
  ['domain','Email matches the company', s.checks.domain===false ? 'Personal email (gmail etc.) or a different domain' : 'Domain belongs to '+s.company],
  ['gst','GST / company documents', 'GSTIN checked on the GST portal'],
  ...(s.role==='Media agency' ? [['auth','Brand authorisation letter', 'Agency must show it can buy for '+(s.client||'the brand')]] : []),
  ['consent','Agreed to be contacted', 'From the sign-up form'],
];
const suReady = s => SU_CHECKS(s).every(([k]) => s.checks[k]===true);

/* ---- go-live pipeline on sample campaigns ---- */
const GL_STAGES = ['Submitted','In review','Approved','Lists synced','Live'];
const GL_CHECKS = [
  ['audience','Audience is big enough', 'Matched audience above the YouTube / Meta minimums'],
  ['creative','Creatives meet format rules', 'Lengths, ratios and landing page checked for YouTube and Meta'],
  ['consent','OEM consent on file', 'Brand allows us to run their creatives in CarDekho accounts'],
  ['io','Signed IO / budget confirmed', 'Budget, dates and rates agreed with the client'],
];
const GLS = {};
CAMPAIGNS.slice(0,6).forEach((c,i) => { GLS[c.id] = { stage:[1,0,1,2,4,3][i], checks:{audience:i!==1, creative:i>1, consent:i!==0||false, io:i>=2}, log:[] }; });
const glOf = c => GLS[c.id];

/* ---- rail ---- */
(() => {
  const all = ADM_RAIL.flatMap(r => r.items.flatMap(it => it.group ? it.items : [it]));
  const used = new Set(['advertisers','access','delivery','proposals','activation','filters','pricing']);
  const more = all.filter(([v]) => !used.has(v) && !['adm-home','signups','golive','dataops','revenue'].includes(v));
  const NEW = [
    {key:'home', icon:'space_dashboard', label:'Home', items:[['adm-home','Admin home']]},
    {key:'clients', icon:'how_to_reg', label:'Clients', items:[['signups','Sign-ups & approval'],['advertisers','Advertisers'],['access','Client access']]},
    {key:'camps', icon:'rocket_launch', label:'Campaigns', items:[['golive','Approvals & go-live'],['delivery','Delivery & pacing'],['proposals','Proposals']]},
    {key:'data', icon:'database', label:'Data', items:[['dataops','Data & audience ops'],['activation','Audience activation'],['filters','Targeting filters']]},
    {key:'money', icon:'payments', label:'Revenue', items:[['revenue','Revenue & margin'],['pricing','Rate card & pricing']]},
    {key:'more', icon:'more_horiz', label:'More', items: more},
  ];
  ADM_RAIL.splice(0, ADM_RAIL.length, ...NEW);
  CONSOLES.adm[2] = 'adm-home';
  Object.assign(VIEW_TITLE, {'adm-home':'Admin home', signups:'Sign-ups & approval', golive:'Approvals & go-live', dataops:'Data & audience ops', revenue:'Revenue & margin'});
})();

const admNote = t => `<div class="samplebar" role="note"><span class="msi" aria-hidden="true">science</span><span><b>Sample data.</b> ${t}</span></div>`;
const chk = (ok, na) => ok===true ? `<span class="ck ok">${msi('check')}</span>` : ok===false ? `<span class="ck no">${msi('close')}</span>` : `<span class="ck wait">${msi('more_horiz')}</span>`;

/* ================= Admin home ================= */
VIEWS['adm-home'] = () => {
  const newSu = SIGNUPS.filter(s => s.status==='New' || s.status==='Verifying').length;
  const waiting = CAMPAIGNS.filter(c => glOf(c) && glOf(c).stage < 2).length;
  const live = CAMPAIGNS.filter(c => glOf(c) && glOf(c).stage === 4).length;
  const m = money(); const refreshDue = Math.round((new Date(LIVE.asOf).getTime() + 30*864e5 - TODAY.getTime())/864e5);
  const card = (icon, n, t, sub, v, tone='') => `<button class="aq ${tone}" data-act="go" data-v="${v}"><span class="aq-i">${msi(icon)}</span><b class="num">${n}</b><span class="aq-t">${t}</span><span class="aq-s">${sub}</span><span class="aq-go">${msi('arrow_forward')}</span></button>`;
  return admNote('Sign-ups, campaigns and revenue here are illustrative. Data status is real.') + `
  <div class="aq-grid">
    ${card('how_to_reg', newSu, 'Sign-ups to verify', 'Check email domain, GST and agency letters', 'signups', newSu?'hot':'')}
    ${card('fact_check', waiting, 'Campaigns to approve', 'Audience, creatives, OEM consent, IO', 'golive', waiting?'hot':'')}
    ${card('rocket_launch', live, 'Campaigns live', 'Running in CarDekho Google & Meta accounts', 'golive')}
    ${card('database', refreshDue>0 ? refreshDue+'d' : 'Due', 'Until data refresh', 'Last BigQuery refresh '+LIVE.asOf, 'dataops', refreshDue<=5?'hot':'')}
    ${card('payments', pct(m.gmPct,0), 'Gross margin', fmtINR(m.gm)+' on '+fmtINR(m.rev)+' delivered', 'revenue')}
    ${card('link_off', '2', 'Setup blockers', 'Identity view · BigQuery grant', 'dataops', 'warn')}
  </div>
  ${panel('Go-live pipeline', pipeStrip(), {sub:'Sample campaigns by stage', actions:`<button class="btn" data-act="go" data-v="golive">Open</button>`})}`;
};
const pipeStrip = () => `<div class="pipe">${GL_STAGES.map((st,i) => { const n = CAMPAIGNS.filter(c => glOf(c) && glOf(c).stage===i).length;
  return `<div class="pp ${n?'has':''}"><span class="pp-n num">${n}</span><span class="pp-t">${st}</span></div>`; }).join(`<span class="pp-ar">${msi('chevron_right')}</span>`)}</div>`;

/* ================= Sign-ups & approval ================= */
VIEWS.signups = () => {
  const tabs = ['New','Verifying','Approved','Rejected'];
  const list = SIGNUPS.filter(s => s.status===S.adm.suTab);
  const sel = SIGNUPS.find(s => s.id===S.adm.su) || list[0];
  if (sel) S.adm.su = sel.id;
  return admNote('These sign-ups are examples. Real ones will appear here once the website form saves them (Google Sheet or database).') + `
  <div class="segtabs">${tabs.map(t => `<button class="${t===S.adm.suTab?'on':''}" data-act="su-tab" data-t="${t}">${t}<span class="ct">${SIGNUPS.filter(s=>s.status===t).length}</span></button>`).join('')}</div>
  <div class="split">
    <div class="sulist">${list.length ? list.map(s => `<button class="sucard ${sel&&s.id===sel.id?'on':''}" data-act="su-open" data-id="${s.id}">
        <span class="av">${esc(s.name.split(' ').map(w=>w[0]).join('').slice(0,2))}</span>
        <span class="su-m"><b>${esc(s.name)}</b><small>${esc(s.company)} · ${esc(s.role)}</small></span>
        <span class="su-r"><small>${s.at===iso(TODAY)?'Today':s.at}</small>${suBar(s)}</span></button>`).join('') : `<p class="muted" style="padding:18px">Nothing here.</p>`}</div>
    <div class="sudetail">${sel ? suDetail(sel) : ''}</div>
  </div>`;
};
const suBar = s => { const c = SU_CHECKS(s), ok = c.filter(([k]) => s.checks[k]===true).length;
  return `<span class="mini"><i style="width:${ok/c.length*100}%"></i></span><small>${ok}/${c.length}</small>`; };
const suDetail = s => `
  <div class="sd-h"><span class="av lg">${esc(s.name.split(' ').map(w=>w[0]).join('').slice(0,2))}</span>
    <div><h3>${esc(s.name)}</h3><p class="muted">${esc(s.email)}</p><p class="muted">${esc(s.company)} · ${esc(s.role)}${s.client?' · for '+esc(s.client):''}</p></div>
    <span class="pill ${s.status==='Approved'?'live':s.status==='Rejected'?'bad':'limited'}">${s.status}</span></div>
  <h4>Verification</h4>
  <div class="cklist">${SU_CHECKS(s).map(([k,t,d]) => `<div class="ckrow">${chk(s.checks[k])}<div><b>${t}</b><small>${esc(d)}</small></div>
    ${s.status==='Approved'||s.status==='Rejected' ? '' : `<div class="ck-act"><button class="btn sm" data-act="su-ck" data-id="${s.id}" data-k="${k}" data-v="1">${msi('check')}</button><button class="btn sm" data-act="su-ck" data-id="${s.id}" data-k="${k}" data-v="0">${msi('close')}</button></div>`}</div>`).join('')}</div>
  ${s.reason ? `<div class="note warn">Rejected: ${esc(s.reason)}</div>` : ''}
  ${s.status==='Approved' ? `<div class="note">Advertiser account created. They can sign in and build audiences; campaigns still need approval before going live.</div>` : ''}
  ${s.status==='New'||s.status==='Verifying' ? `<div class="sd-act">
    <button class="btn" data-act="su-reject" data-id="${s.id}">Reject</button>
    <button class="btn pri" data-act="su-approve" data-id="${s.id}" ${suReady(s)?'':'disabled title="Complete all checks first"'}>${msi('how_to_reg')} Approve & create account</button></div>
    ${suReady(s) ? '' : '<p class="muted" style="font-size:12.5px;margin-top:8px">Approve unlocks when every check is ticked.</p>'}` : ''}`;
ACT['su-tab'] = el => { S.adm.suTab = el.dataset.t; S.adm.su = null; render(); };
ACT['su-open'] = el => { S.adm.su = el.dataset.id; render(); };
ACT['su-ck'] = el => { const s = SIGNUPS.find(x=>x.id===el.dataset.id); s.checks[el.dataset.k] = el.dataset.v==='1'; if (s.status==='New') s.status='Verifying'; S.adm.suTab = s.status; render(); };
ACT['su-approve'] = el => { const s = SIGNUPS.find(x=>x.id===el.dataset.id); if (!suReady(s)) return;
  s.status = 'Approved'; const id = 'v'+(ADVERTISERS.length+1);
  if (!ADVERTISERS.some(a => a.name===s.company)) ADVERTISERS.push({id, name:s.company, type:s.role==='Media agency'?'Agency':s.role==='Dealer group'?'Dealer group':'OEM', wallet:0, credit:0, status:'Active', kyc:'Verified', since:iso(TODAY), owner:'You'});
  audit('admin@reachiq','Admin','Approved sign-up',`${s.id} · ${s.company}`); S.adm.suTab='Approved'; toast(`${s.company} approved: advertiser account created`); render(); };
ACT['su-reject'] = el => { const s = SIGNUPS.find(x=>x.id===el.dataset.id); s.status='Rejected';
  s.reason = s.checks.domain===false ? 'Email does not match the company' : s.checks.auth===false ? 'No brand authorisation letter' : 'Could not verify the business';
  audit('admin@reachiq','Admin','Rejected sign-up',`${s.id} · ${s.reason}`); S.adm.suTab='Rejected'; toast(`${s.name} rejected`); render(); };

/* ================= Approvals & go-live ================= */
VIEWS.golive = () => {
  const camps = CAMPAIGNS.filter(glOf); const sel = camps.find(c => c.id===S.adm.gl);
  return admNote('Campaigns are examples. "Push live" will create the campaign in CarDekho\'s Google Ads and Meta accounts once the API connection is set up; today it only changes the status here.') + `
  <div class="kanban">${GL_STAGES.map((st,i) => `<div class="kcol"><div class="kh"><b>${st}</b><span class="ct">${camps.filter(c=>glOf(c).stage===i).length}</span></div>
    ${camps.filter(c=>glOf(c).stage===i).map(c => { const g = glOf(c), ok = GL_CHECKS.filter(([k])=>g.checks[k]).length;
      return `<button class="kcard ${sel&&sel.id===c.id?'on':''}" data-act="gl-open" data-id="${c.id}"><b>${esc(c.name)}</b><small>${esc(advName(c.adv))}</small>
        <span class="kc-f"><span class="chrow">${(c.channels||[]).map(x=>chBadge(x,1)).join('')}</span><span class="num">${fmtINR(c.budget)}</span></span>
        ${i<2 ? `<span class="mini"><i style="width:${ok/GL_CHECKS.length*100}%"></i></span>` : ''}</button>`; }).join('') || '<p class="kempty">—</p>'}</div>`).join('')}</div>
  ${sel ? glDetail(sel) : `<p class="muted" style="margin-top:12px">Pick a campaign to review it.</p>`}`;
};
const glDetail = c => { const g = glOf(c), allOk = GL_CHECKS.every(([k]) => g.checks[k]);
  const next = {0:['gl-review','Start review','fact_check'], 1:['gl-approve','Approve','verified'], 2:['gl-sync','Sync audience lists','sync'], 3:['gl-live','Push live','rocket_launch']}[g.stage];
  const matched = (c.channels||[]).filter(ch => ch==='youtube'||ch==='meta').map(ch => [ch, chAudience(ch, c)]);
  return panel(`${esc(c.name)} <span class="muted" style="font-weight:400">· ${c.id}</span>`, `
    <div class="gl-grid">
      <div><h4>Checks</h4><div class="cklist">${GL_CHECKS.map(([k,t,d]) => `<label class="ckrow tgl"><input type="checkbox" ${g.checks[k]?'checked':''} ${g.stage>=2?'disabled':''} data-act-change="gl-ck" data-id="${c.id}" data-k="${k}">${chk(g.checks[k])}<div><b>${t}</b><small>${d}</small></div></label>`).join('')}</div></div>
      <div><h4>Summary</h4><dl class="dl">
        <dt>Advertiser</dt><dd>${esc(advName(c.adv))}</dd><dt>Audience</dt><dd>${esc(c.audienceName||'')}</dd>
        <dt>Cohort</dt><dd>${fmtN(cohortPool(c.audience))} visitors</dd>
        ${matched.map(([ch,n]) => `<dt>${CH[ch].name} matched</dt><dd>${fmtN(n)} people <span class="srctag q-est">Est.</span></dd>`).join('')}
        <dt>Budget</dt><dd>${fmtINR(c.budget)} · ${c.start} → ${c.end}</dd><dt>Stage</dt><dd>${GL_STAGES[g.stage]}</dd></dl>
        ${g.log.length ? `<h4>History</h4><ul class="glog">${g.log.map(l=>`<li>${l}</li>`).join('')}</ul>` : ''}</div>
    </div>`, {actions: next ? `${g.stage<2?`<button class="btn" data-act="gl-back" data-id="${c.id}">Send back</button>`:''}<button class="btn pri" data-act="${next[0]}" data-id="${c.id}" ${g.stage===1&&!allOk?'disabled title="Tick every check first"':''}>${msi(next[2])} ${next[1]}</button>` : '<span class="pill live">Live</span>'});
};
const glMove = (el, to, msg) => { const c = CAMPAIGNS.find(x=>x.id===el.dataset.id), g = glOf(c); g.stage = to; g.log.unshift(`${iso(TODAY)} · ${msg}`);
  audit('admin@reachiq','Admin',msg,c.id); toast(`${c.id}: ${msg}`); render(); };
ACT['gl-open'] = el => { S.adm.gl = el.dataset.id; render(); };
ACT['gl-review'] = el => glMove(el, 1, 'Review started');
ACT['gl-approve'] = el => { const g = glOf(CAMPAIGNS.find(x=>x.id===el.dataset.id)); if (!GL_CHECKS.every(([k])=>g.checks[k])) return; glMove(el, 2, 'Approved'); };
ACT['gl-sync'] = el => glMove(el, 3, 'Audience lists synced to Google Ads and Meta');
ACT['gl-live'] = el => glMove(el, 4, 'Pushed live');
ACT['gl-back'] = el => glMove(el, 0, 'Sent back to the campaign owner');
ACT_CHANGE['gl-ck'] = el => { const g = glOf(CAMPAIGNS.find(x=>x.id===el.dataset.id)); g.checks[el.dataset.k] = el.checked; render(); };

/* ================= Data & audience ops (real status) ================= */
VIEWS.dataops = () => {
  const W = LIVE_DATA.devices_by_window['60'];
  const due = new Date(new Date(LIVE.asOf).getTime() + 30*864e5);
  const src = [
    ['CarDekho website', W.cd.web, 'Connected', 'live'], ['CarDekho app', W.cd.app, 'Connected', 'live'],
    ['BikeDekho website', W.bd.web, 'Connected', 'live'], ['BikeDekho app', W.bd.app, 'Connected', 'live'],
    ['ZigWheels', null, 'Not in BigQuery yet · using an estimate', 'limited'],
  ];
  const steps = [
    ['BigQuery read access (ga4_raw_data)', 'Done', 'live', 'Ajay Yadav'],
    ['Output dataset reachiq_audiences + service account', 'Done', 'live', 'Hemant'],
    ['Google Ads admin on ReachIQ account (662-564-9060)', 'Done', 'live', 'Girnar admin'],
    ['Upload table customer_match_upload', 'Created (empty)', 'live', 'ReachIQ team'],
    ['Data manager → BigQuery connection', 'Waiting: BigQuery Data Owner grant', 'limited', 'Hemant'],
    ['Identity view: hashed email / phone with consent', 'Waiting', 'limited', 'Ashish'],
    ['Meta Custom Audience API', 'Not started', 'paused', 'ReachIQ team'],
  ];
  const lib = PACKAGES.map(p => { const d = {audience:p.aud, audienceName:p.name, channels:['youtube','meta']};
    return {name:p.name, vis:cohortPool(p.aud), ga4:GA4_READY.has(ga4Key(p.name)), yt:chAudience('youtube', d), meta:chAudience('meta', d)}; });
  return kpis([
      ['Last refresh', LIVE.asOf, 'BigQuery, 60-day window'],
      ['Next refresh', due.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}), 'Monthly · about ₹200 per run'],
      ['Unique visitors (60 days)', fmtN(W.cd.web+W.cd.app+W.bd.web+W.bd.app), 'CarDekho + BikeDekho'],
      ['Open blockers', steps.filter(s=>s[2]!=='live').length, 'See setup checklist below']]) + `
  <div class="grid g2">
    ${panel('Data sources', `<div class="tbl-wrap"><table><thead><tr><th>Source</th><th class="n">Visitors, 60 days</th><th>Status</th></tr></thead><tbody>
      ${src.map(([n,v,st,c]) => `<tr><td>${n}</td><td class="n">${v==null?'—':fmtN(v)}</td><td><span class="pill ${c}">${st}</span></td></tr>`).join('')}</tbody></table></div>`, {pad:false})}
    ${panel('Setup checklist', `<div class="cklist">${steps.map(([t,st,c,who]) => `<div class="ckrow">${chk(c==='live'?true:c==='paused'?false:null)}<div><b>${t}</b><small>${st} · ${who}</small></div></div>`).join('')}</div>`)}
  </div>
  ${panel('Cohort library', `<div class="tbl-wrap"><table><thead><tr><th>Cohort</th><th class="n">Visitors, 60 days</th><th>GA4 audience (YouTube)</th><th>BigQuery list</th><th class="n">YouTube matched</th><th class="n">Meta matched</th></tr></thead><tbody>
    ${lib.map(r => `<tr><td>${esc(r.name)}</td><td class="n">${fmtN(r.vis)}</td><td>${r.ga4?'<span class="pill live">Ready</span>':'<span class="pill paused">Not set up</span>'}</td><td><span class="pill limited">Waiting on identity view</span></td><td class="n">${fmtN(r.yt)} <span class="srctag q-est">Est.</span></td><td class="n">${fmtN(r.meta)} <span class="srctag q-est">Est.</span></td></tr>`).join('')}</tbody></table></div>`,
    {pad:false, sub:'Matched sizes become measured once lists sync and Google / Meta report them'})}`;
};

/* ================= Revenue & margin (sample) ================= */
function money(){
  const rows = CAMPAIGNS.filter(c => c.stats && c.stats.spend > 0).map(c => {
    const split = effSplit(c); let cost = 0;
    Object.entries(split).forEach(([ch, w]) => { cost += (c.stats.imps * w / 1000) * (PRICING.cost[ch] || 0); });
    const rev = c.stats.spend; return {c, rev, cost, gm: rev - cost, gmPct: rev ? (rev - cost)/rev : 0, sell: c.stats.imps ? rev/c.stats.imps*1000 : 0, buy: c.stats.imps ? cost/c.stats.imps*1000 : 0}; });
  const rev = sum(rows.map(r=>r.rev)), cost = sum(rows.map(r=>r.cost)), booked = sum(CAMPAIGNS.map(c=>c.budget||0));
  return {rows, rev, cost, gm: rev-cost, gmPct: rev ? (rev-cost)/rev : 0, booked};
}
VIEWS.revenue = () => { const m = money();
  const byAdv = {}; m.rows.forEach(r => { const a = advName(r.c.adv); byAdv[a] = byAdv[a] || {rev:0, gm:0}; byAdv[a].rev += r.rev; byAdv[a].gm += r.gm; });
  const advRows = Object.entries(byAdv).sort((a,b)=>b[1].rev-a[1].rev); const top = advRows[0]?.[1].rev || 1;
  return admNote('Revenue and costs are illustrative until the first campaign runs. Media cost uses our expected buying CPMs from the rate card.') +
  kpis([['Booked', fmtINR(m.booked), 'Signed budgets'], ['Delivered (billed)', fmtINR(m.rev), pct(m.rev/Math.max(1,m.booked),0)+' of booked'],
        ['Media cost', fmtINR(m.cost), 'Paid to Google / Meta'], ['Gross margin', fmtINR(m.gm), pct(m.gmPct,0)+' of delivered']]) + `
  <div class="grid g2">
    ${panel('Margin by advertiser', `<div class="advbars">${advRows.map(([a,v]) => `<div class="ab"><span class="ab-n">${esc(a)}</span><span class="ab-b"><i class="rev" style="width:${v.rev/top*100}%"></i><i class="gm" style="width:${v.gm/top*100}%"></i></span><span class="ab-v num">${fmtINR(v.rev)} · ${pct(v.gm/Math.max(1,v.rev),0)}</span></div>`).join('')}
      <p class="muted" style="font-size:12.5px;margin-top:10px"><i class="lg rev"></i> Delivered <i class="lg gm"></i> Gross margin</p></div>`)}
    ${panel('Rate card', `<div class="tbl-wrap"><table><thead><tr><th>Channel</th><th class="n">Buy CPM</th><th class="n">Base sell CPM</th><th class="n">Floor</th><th class="n">Margin at base</th></tr></thead><tbody>
      ${LIVE_CH.map(ch => `<tr><td>${chTag(ch)}</td><td class="n">₹${PRICING.cost[ch]}</td><td class="n">₹${PRICING.base[ch]}</td><td class="n">₹${floorCpm(ch)}</td><td class="n">${pct(1-PRICING.cost[ch]/PRICING.base[ch],0)}</td></tr>`).join('')}</tbody></table></div>`,
      {pad:false, actions:`<button class="btn" data-act="go" data-v="pricing">Edit rate card</button>`})}
  </div>
  ${panel('By campaign', `<div class="tbl-wrap"><table><thead><tr><th>Campaign</th><th>Advertiser</th><th>Channels</th><th class="n">Delivered</th><th class="n">Media cost</th><th class="n">Gross margin</th><th class="n">GM %</th><th class="n">Sell / buy CPM</th></tr></thead><tbody>
    ${m.rows.map(r => `<tr><td>${esc(r.c.name)}</td><td>${esc(advName(r.c.adv))}</td><td>${chIcons(r.c)}</td><td class="n">${fmtINR(r.rev)}</td><td class="n">${fmtINR(r.cost)}</td><td class="n">${fmtINR(r.gm)}</td><td class="n"><span class="gmp ${r.gmPct<0.4?'lo':''}">${pct(r.gmPct,0)}</span></td><td class="n">₹${Math.round(r.sell)} / ₹${Math.round(r.buy)}</td></tr>`).join('')}</tbody></table></div>`, {pad:false})}`;
};

document.head.insertAdjacentHTML('beforeend', `<style>
.aq-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:14px;margin-bottom:16px}
.aq{position:relative;text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:18px;padding:18px;display:grid;gap:4px;cursor:pointer;font:inherit;color:inherit;transition:transform .2s,box-shadow .2s,border-color .2s;overflow:hidden}
.aq:hover{transform:translateY(-2px);box-shadow:0 14px 30px -20px rgba(36,87,214,.6);border-color:#C3D3F8}
.aq-i{width:40px;height:40px;border-radius:12px;background:var(--accent-soft);color:var(--accent);display:grid;place-items:center;margin-bottom:6px}
.aq.hot .aq-i{background:linear-gradient(135deg,#7C6CFF,#2457D6 60%,#14B8E6);color:#fff}.aq.warn .aq-i{background:#FEF3E0;color:#9A5B00}
.aq b{font-size:30px;font-weight:700;letter-spacing:-.02em;line-height:1.1}.aq-t{font-weight:600}.aq-s{font-size:12.5px;color:var(--ink-3)}
.aq-go{position:absolute;right:16px;top:18px;color:var(--ink-3);transition:transform .2s}.aq:hover .aq-go{transform:translateX(3px);color:var(--accent)}
.pipe{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.pp{flex:1;min-width:110px;border:1px solid var(--line);border-radius:14px;padding:12px;display:grid}.pp.has{border-color:#C3D3F8;background:var(--accent-soft)}
.pp-n{font-size:24px;font-weight:700}.pp-t{font-size:12.5px;color:var(--ink-2)}.pp-ar{color:var(--ink-3)}
.segtabs{display:inline-flex;background:var(--sunk);border-radius:12px;padding:4px;gap:4px;margin-bottom:14px}
.segtabs button{border:0;background:none;padding:8px 14px;border-radius:9px;font:500 14px var(--body);color:var(--ink-2);cursor:pointer;display:flex;gap:8px;align-items:center}
.segtabs button.on{background:var(--surface);color:var(--ink);box-shadow:var(--shadow)}.segtabs .ct{font-size:12px;background:var(--line);border-radius:99px;padding:0 7px}
.split{display:grid;grid-template-columns:minmax(280px,380px) 1fr;gap:16px;align-items:start}
.sulist{display:grid;gap:8px}
.sucard{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:14px;padding:12px;cursor:pointer;font:inherit;color:inherit;transition:.15s}
.sucard:hover{border-color:#C3D3F8}.sucard.on{border-color:var(--accent);box-shadow:0 10px 24px -18px rgba(36,87,214,.8)}
.av{width:38px;height:38px;border-radius:50%;background:linear-gradient(135deg,#7C6CFF,#2457D6 60%,#14B8E6);color:#fff;display:grid;place-items:center;font-weight:600;font-size:13px}.av.lg{width:52px;height:52px;font-size:17px}
.su-m{display:grid;min-width:0}.su-m small,.su-r small{color:var(--ink-3);font-size:12px}.su-r{display:grid;justify-items:end;gap:4px}
.mini{display:block;width:70px;height:5px;border-radius:5px;background:var(--sunk);overflow:hidden}.mini i{display:block;height:100%;background:linear-gradient(90deg,#7C6CFF,#2457D6,#14B8E6)}
.sudetail{border:1px solid var(--line);background:var(--surface);border-radius:18px;padding:20px}
.sd-h{display:flex;gap:14px;align-items:flex-start;margin-bottom:14px}.sd-h h3{margin:0 0 2px;font-size:18px}.sd-h p{margin:0;font-size:13px}.sd-h .pill{margin-left:auto}
.sudetail h4,.gl-grid h4{margin:14px 0 8px;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:var(--ink-3)}
.cklist{display:grid;gap:8px}.ckrow{display:flex;gap:12px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:10px 12px}
.ckrow b{display:block;font-weight:500}.ckrow small{color:var(--ink-3);font-size:12.5px}.ckrow>div{flex:1}
.ck{flex:none;width:26px;height:26px;border-radius:50%;display:grid;place-items:center}.ck .msi{font-size:17px}
.ck.ok{background:#E6F4EA;color:#188038}.ck.no{background:#FCE8E6;color:#B3261E}.ck.wait{background:var(--sunk);color:var(--ink-3)}
.ck-act{display:flex;gap:6px}.btn.sm{padding:4px 8px;min-height:0}
.ckrow.tgl{cursor:pointer}.ckrow.tgl input{position:absolute;opacity:0}
.sd-act{display:flex;gap:10px;justify-content:flex-end;margin-top:16px}
.kanban{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin-bottom:16px}
.kcol{background:var(--sunk);border-radius:16px;padding:10px;display:grid;gap:8px;align-content:start;min-height:180px}
.kh{display:flex;justify-content:space-between;align-items:center;padding:2px 4px 4px;font-size:13px}.kh .ct{font-size:12px;background:var(--surface);border-radius:99px;padding:0 8px}
.kcard{text-align:left;border:1px solid var(--line);background:var(--surface);border-radius:12px;padding:10px;display:grid;gap:4px;cursor:pointer;font:inherit;color:inherit;transition:.15s}
.kcard:hover{transform:translateY(-2px);border-color:#C3D3F8}.kcard.on{border-color:var(--accent);box-shadow:0 10px 24px -18px rgba(36,87,214,.8)}
.kcard b{font-size:13.5px;font-weight:600;line-height:1.3}.kcard small{color:var(--ink-3);font-size:12px}.kc-f{display:flex;justify-content:space-between;align-items:center;font-size:12.5px}
.kcard .mini{width:100%}.kempty{color:var(--ink-3);text-align:center;margin:20px 0}
.gl-grid{display:grid;grid-template-columns:1.2fr 1fr;gap:20px}.gl-grid h4:first-child{margin-top:0}
.dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0;font-size:13.5px}.dl dt{color:var(--ink-3)}.dl dd{margin:0}
.glog{margin:0;padding-left:18px;font-size:13px;color:var(--ink-2)}
.advbars{display:grid;gap:12px}.ab{display:grid;grid-template-columns:150px 1fr auto;gap:12px;align-items:center;font-size:13px}
.ab-b{position:relative;height:12px;border-radius:12px;background:var(--sunk);overflow:hidden}.ab-b i{position:absolute;left:0;top:0;bottom:0;border-radius:12px}
.ab-b i.rev,.lg.rev{background:#C9D8FB}.ab-b i.gm,.lg.gm{background:linear-gradient(90deg,#7C6CFF,#2457D6,#14B8E6)}
.lg{display:inline-block;width:10px;height:10px;border-radius:3px;margin:0 4px 0 10px;vertical-align:-1px}
.gmp{font-weight:600;color:#188038}.gmp.lo{color:#B3261E}
@media (max-width:1100px){.aq-grid{grid-template-columns:1fr 1fr}.kanban{grid-template-columns:1fr 1fr}.split,.gl-grid{grid-template-columns:1fr}}
</style>`);

/* ================= Admin look: its own shell (dark sidebar, dense workspace) ================= */
S.adm.more = false;
const ADM_ICON = {'adm-home':'space_dashboard', signups:'how_to_reg', advertisers:'store', access:'key', golive:'rocket_launch', delivery:'speed', proposals:'request_quote',
  dataops:'database', activation:'hub', filters:'tune', revenue:'payments', pricing:'sell'};
const admBadge = v => v==='signups' ? SIGNUPS.filter(s=>s.status==='New'||s.status==='Verifying').length : v==='golive' ? CAMPAIGNS.filter(c=>glOf(c)&&glOf(c).stage<2).length : 0;
const _admRender = render;
render = function(){
  _admRender();
  const on = S.console==='adm'; document.body.classList.toggle('adm-ui', on);
  if (!on) return;
  const sec = ADM_RAIL.find(r => r.items.some(i => i[0]===S.view)) || ADM_RAIL[0];
  const logo = document.querySelector('.gbar .logo svg')?.outerHTML || '';
  const item = ([v,l]) => { const n = admBadge(v); return `<button class="as-i" data-act="go" data-v="${v}" ${S.view===v?'aria-current="page"':''}>${msi(ADM_ICON[v]||'chevron_right')}<span>${l}</span>${n?`<em>${n}</em>`:''}</button>`; };
  $('#rail').innerHTML = `<div class="as-brand">${logo}<b>Reach<span>IQ</span></b><i>Admin</i></div>
    ${ADM_RAIL.filter(r=>r.key!=='more').map(r => `<div class="as-sec">${r.label}</div>${r.items.map(item).join('')}`).join('')}
    <button class="as-sec as-more" data-act="adm-more">More ${msi(S.adm.more||sec.key==='more'?'expand_less':'expand_more')}</button>
    ${S.adm.more||sec.key==='more' ? ADM_RAIL.find(r=>r.key==='more').items.map(item).join('') : ''}
    <div class="as-foot"><div class="as-who"><span class="av">AO</span><span><b>ReachIQ Ad Ops</b><small>Platform admin</small></span></div>
      <button class="as-sw" data-act="to-console" data-c="adv">${msi('open_in_new')} Advertiser view</button></div>`;
  $('#title').innerHTML = `<span class="crumb">Admin <i>/</i> ${sec.label}</span>${esc(VIEW_TITLE[S.view]||'')}`;
};
ACT['adm-more'] = () => { S.adm.more = !S.adm.more; render(); };

document.head.insertAdjacentHTML('beforeend', `<style>
body.adm-ui{background:#F3F5F9!important;padding-left:252px}
body.adm-ui .shell{grid-template-columns:minmax(0,1fr)!important}
body.adm-ui .subnav{display:none!important}
body.adm-ui .rail{position:fixed!important;left:0;top:0;bottom:0;width:252px;max-height:none!important;z-index:40;background:#0B1220;color:#CBD5E1;
  display:flex!important;flex-direction:column;align-items:stretch!important;gap:2px!important;padding:16px 12px!important;overflow-y:auto!important}
.as-brand{display:flex;align-items:center;gap:10px;padding:4px 10px 18px;border-bottom:1px solid rgba(255,255,255,.08);margin-bottom:10px}
.as-brand svg{width:30px;height:30px}.as-brand b{font:700 20px var(--display);color:#fff;letter-spacing:-.3px}.as-brand b span{background:linear-gradient(100deg,#A5B4FC,#7DD3FC);-webkit-background-clip:text;background-clip:text;color:transparent}
.as-brand i{font-style:normal;font:700 10.5px var(--body);letter-spacing:.08em;text-transform:uppercase;color:#0B1220;background:linear-gradient(100deg,#A5B4FC,#7DD3FC);border-radius:6px;padding:3px 7px;margin-left:auto}
.as-sec{font:600 11px var(--body);letter-spacing:.09em;text-transform:uppercase;color:#64748B;padding:14px 10px 6px;background:none;border:0;text-align:left;display:flex;align-items:center;justify-content:space-between;cursor:default}
.as-more{cursor:pointer}.as-more:hover{color:#CBD5E1}
.as-i{display:flex;align-items:center;gap:12px;width:100%;border:0;background:none;color:#CBD5E1;font:500 14px var(--body);padding:9px 10px;border-radius:10px;cursor:pointer;text-align:left;transition:background .15s,color .15s}
.as-i .msi{font-size:20px;color:#7C8BA5;transition:color .15s}.as-i span{flex:1}
.as-i:hover{background:rgba(255,255,255,.06);color:#fff}.as-i:hover .msi{color:#fff}
.as-i[aria-current="page"]{background:linear-gradient(100deg,rgba(124,108,255,.28),rgba(36,87,214,.28));color:#fff;box-shadow:inset 3px 0 0 #7DD3FC}
.as-i[aria-current="page"] .msi{color:#7DD3FC}
.as-i em{font-style:normal;font:700 11px var(--body);background:#F43F5E;color:#fff;border-radius:99px;padding:1px 7px}
.as-foot{margin-top:auto;padding-top:14px;border-top:1px solid rgba(255,255,255,.08);display:grid;gap:10px}
.as-who{display:flex;gap:10px;align-items:center;padding:0 6px}.as-who .av{width:34px;height:34px;font-size:12px}.as-who b{display:block;color:#fff;font-size:13.5px;font-weight:600}.as-who small{color:#64748B;font-size:12px}
.as-sw{display:flex;align-items:center;justify-content:center;gap:8px;border:1px solid rgba(255,255,255,.14);background:none;color:#CBD5E1;border-radius:10px;padding:9px;font:500 13px var(--body);cursor:pointer}.as-sw:hover{background:rgba(255,255,255,.06);color:#fff}.as-sw .msi{font-size:17px}
body.adm-ui .gbar{background:#fff!important;backdrop-filter:none!important;border-bottom:1px solid #E5E9F0;min-height:60px!important;padding:8px 24px!important}
body.adm-ui .gbar .logo,body.adm-ui #hamb{display:none!important}
body.adm-ui .main{padding:0 28px 60px!important}
body.adm-ui .phead{padding-top:18px}
body.adm-ui #title{font:650 24px var(--display);letter-spacing:-.3px;display:grid;gap:2px}
.crumb{font:500 12.5px var(--body);color:#64748B;letter-spacing:0}.crumb i{font-style:normal;margin:0 4px;color:#CBD5E1}
body.adm-ui .phead .help{display:none}
body.adm-ui .panel,body.adm-ui .kpi,body.adm-ui .aq,body.adm-ui .sudetail,body.adm-ui .sucard{border-radius:12px!important;box-shadow:0 1px 2px rgba(15,23,42,.05)!important;border-color:#E5E9F0!important}
body.adm-ui .panel header{padding:12px 16px!important}
body.adm-ui table{font-size:13px}body.adm-ui th{font-size:11.5px!important;text-transform:uppercase;letter-spacing:.05em;color:#64748B!important;background:#F8FAFC}
body.adm-ui td,body.adm-ui th{padding-top:9px!important;padding-bottom:9px!important}
body.adm-ui .kpi .v{font-size:26px!important}
body.adm-ui .kcol{background:#E9EDF4}
body.adm-ui .gl-btn{left:268px!important}
.as-i{padding:7px 10px}.as-sec{padding-top:12px}
@media (max-width:900px){body.adm-ui{padding-left:0}body.adm-ui .gl-btn{left:14px!important}body.adm-ui .rail{position:static!important;width:auto;flex-direction:row!important;overflow-x:auto!important}.as-sec,.as-foot,.as-brand{display:none}}
</style>`);

/* ================= Admin sign-in (prototype gate) =================
   Admin is reached at /app/#admin. Advertisers never see the admin console in their menus.
   Prototype only: checks the email domain, no real password check. Production: Google Workspace SSO. */
const ADMIN_DOMAINS = ['girnarsoft.com','cardekho.com','girnarcare.com'];
const admAuthed = () => { try { return !!sessionStorage.getItem('riq_admin'); } catch(e){ return !!S.admUser; } };
function admLogin(show){
  let el = document.getElementById('adm-login');
  if (!show){ if (el) el.remove(); return; }
  if (el) return;
  const logo = document.querySelector('.gbar .logo svg')?.outerHTML || '';
  document.body.insertAdjacentHTML('beforeend', `<div id="adm-login" role="dialog" aria-modal="true" aria-labelledby="al-t"><div class="al-card">
    <div class="al-brand">${logo}<b>Reach<span>IQ</span></b><i>Admin</i></div>
    <h2 id="al-t">Team sign-in</h2><p>For the ReachIQ team at CarDekho Group.</p>
    <form id="al-f" novalidate>
      <label>Work email<input name="email" type="email" autocomplete="username" placeholder="you@girnarsoft.com" required></label>
      <label>Password<input name="pw" type="password" autocomplete="current-password" required></label>
      <div class="al-err" id="al-err" hidden></div>
      <button class="al-go" type="submit">Sign in ${msi('arrow_forward')}</button>
    </form>
    <a class="al-back" href="../">${msi('arrow_back')} Back to ReachIQ</a>
  </div></div>`);
  document.getElementById('al-f').onsubmit = e => { e.preventDefault(); const f = e.target, em = f.email.value.trim().toLowerCase(), er = document.getElementById('al-err');
    const dom = em.split('@')[1] || '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em) || !f.pw.value){ er.textContent = 'Enter your work email and password.'; er.hidden = false; return; }
    if (!ADMIN_DOMAINS.includes(dom)){ er.textContent = 'Use your CarDekho Group email. Advertisers sign in from the ReachIQ home page.'; er.hidden = false; return; }
    f.pw.value = ''; try { sessionStorage.setItem('riq_admin', em); } catch(x){ S.admUser = em; }
    audit(em, 'Admin', 'Signed in to admin', ''); admLogin(false); S.console = 'adm'; go('adm-home'); };
  setTimeout(() => document.querySelector('#al-f input')?.focus(), 50);
}
const _toConsole = ACT['to-console'];
ACT['to-console'] = el => { if (el.dataset.c === 'adm' && !admAuthed()){ S.pop = null; admLogin(true); return; } _toConsole(el); };
ACT['adm-signout'] = () => { try { sessionStorage.removeItem('riq_admin'); } catch(e){} S.admUser = null; S.console = 'adv'; S.view = 'campaigns'; render(); location.hash = ''; toast('Signed out of admin'); };
const _admRender2 = render;
render = function(){
  if (S.console === 'adm' && !admAuthed()){ S.console = 'adv'; S.view = 'campaigns'; }
  _admRender2();
  if (!admAuthed()) document.querySelectorAll('[data-c="adm"]').forEach(b => b.remove());   // advertisers never see the admin console
  if (S.console === 'adm'){ const who = admAuthed() ? (()=>{ try { return sessionStorage.getItem('riq_admin'); } catch(e){ return S.admUser; } })() : '';
    const w = document.querySelector('.as-who'); if (w && who) w.innerHTML = `<span class="av">${esc(who[0].toUpperCase())}</span><span><b>${esc(who.split('@')[0])}</b><small>${esc(who.split('@')[1])}</small></span><button class="as-out" data-act="adm-signout" title="Sign out">${msi('logout')}</button>`; }
};
window.addEventListener('load', () => { if (location.hash === '#admin'){ if (admAuthed()){ S.console = 'adm'; go('adm-home'); } else admLogin(true); } });
window.addEventListener('hashchange', () => { if (location.hash === '#admin' && !admAuthed()) admLogin(true); });

document.head.insertAdjacentHTML('beforeend', `<style>
#adm-login{position:fixed;inset:0;z-index:2000;display:grid;place-items:center;padding:20px;background:radial-gradient(900px 500px at 80% -10%,rgba(124,108,255,.35),transparent 60%),radial-gradient(700px 400px at 0% 110%,rgba(20,184,230,.25),transparent 60%),#0B1220}
.al-card{width:100%;max-width:400px;background:#111A2E;border:1px solid rgba(255,255,255,.08);border-radius:20px;padding:30px;color:#CBD5E1;box-shadow:0 30px 80px -30px rgba(0,0,0,.8)}
.al-brand{display:flex;align-items:center;gap:10px;margin-bottom:22px}.al-brand svg{width:32px;height:32px}
.al-brand b{font:700 21px var(--display);color:#fff}.al-brand b span{background:linear-gradient(100deg,#A5B4FC,#7DD3FC);-webkit-background-clip:text;background-clip:text;color:transparent}
.al-brand i{font-style:normal;font:700 10.5px var(--body);letter-spacing:.08em;text-transform:uppercase;color:#0B1220;background:linear-gradient(100deg,#A5B4FC,#7DD3FC);border-radius:6px;padding:3px 7px}
.al-card h2{color:#fff;font:650 22px var(--display);margin:0 0 4px}.al-card>p{margin:0 0 20px;font-size:13.5px;color:#8A9AB5}
#al-f{display:grid;gap:14px}#al-f label{display:grid;gap:6px;font-size:12.5px;font-weight:600;color:#94A3B8}
#al-f input{font:15px var(--body);padding:11px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.12);background:#0B1220;color:#fff;outline:none}
#al-f input:focus{border-color:#7DD3FC;box-shadow:0 0 0 3px rgba(125,211,252,.2)}
.al-err{font-size:13px;color:#FCA5A5}
.al-go{display:flex;align-items:center;justify-content:center;gap:8px;border:0;border-radius:12px;padding:12px;font:600 15px var(--body);color:#fff;cursor:pointer;background:linear-gradient(100deg,#6C5CFF,#2457D6 55%,#1497D6)}
.al-go .msi{font-size:19px}
.al-back{display:inline-flex;align-items:center;gap:6px;margin-top:18px;font-size:13px;color:#8A9AB5;text-decoration:none}.al-back:hover{color:#fff}.al-back .msi{font-size:16px}
.as-who{position:relative}.as-out{margin-left:auto;border:0;background:none;color:#7C8BA5;cursor:pointer;border-radius:8px;padding:4px;display:grid;place-items:center}.as-out:hover{color:#fff;background:rgba(255,255,255,.08)}
</style>`);
