/* When the UI is served by the ReachIQ backend (same origin), saves, submissions and approvals go to the API,
   which re-checks everything server-side. On the Vercel demo there is no API and the UI runs on its own. */
S.api = false;
fetch('/api/health', {credentials:'same-origin'}).then(r => r.ok ? r.json() : null).then(j => { if (j?.ok){ S.api = true; S.apiSizes = j.sizes; render(); } }).catch(()=>{});
async function api(path, body, method='POST'){
  const r = await fetch(path, {method, credentials:'same-origin', headers:{'Content-Type':'application/json'}, body: body ? JSON.stringify(body) : undefined});
  const j = await r.json().catch(()=>({}));
  if (!r.ok){ const d = j.detail; throw new Error(typeof d==='string' ? d : d?.msg || d?.code || `Error ${r.status}`); }
  return j; }
const plain = d => JSON.parse(JSON.stringify(d, (k,v) => k==='assets' ? Object.fromEntries(Object.entries(v||{}).map(([s,a])=>[s,{name:a.name,dur:a.dur,w:a.w,h:a.h}])) : v));

const _launchA = ACT.launch;
ACT.launch = () => { if (!S.api) return _launchA(); const d = S.draft; if (!d) return;
  api('/api/campaigns', {advertiser: advName(S.advId), name: d.name, draft: plain(d), consent: d.consent||{}})
    .then(j => { _launchA(); toast(`${j.id} submitted — next: ${j.next} approval`); })
    .catch(e => toast(e.message)); };
const _saveA = ACT['prop-save'];
ACT['prop-save'] = () => { if (!S.api) return _saveA(); const p = S.prop, d = propDraft();
  api('/api/proposals', {client:p.client, brand:p.brand, objective:p.objective, draft: plain(d), negotiated: Object.fromEntries(Object.entries(p.neg||{}).filter(([,v])=>+v>0).map(([k,v])=>[k,+v]))})
    .then(j => { _saveA(); toast(`${j.id} saved${j.status==='rate_approval'?' — rate sent for approval':''}`); })
    .catch(e => toast(e.message)); };

/* small status chip so everyone knows whether numbers are live */
const _shellA = typeof bannerHTML === 'function' ? bannerHTML : null;
document.head.insertAdjacentHTML('beforeend', `<style>.datasrc{position:fixed;right:14px;bottom:12px;z-index:50;font-size:11.5px;padding:4px 10px;border-radius:999px;background:var(--surface);border:1px solid var(--line);color:var(--ink-2);box-shadow:var(--e1)}</style>`);
const _renderA = render; render = function(){ _renderA(); let el = document.querySelector('.datasrc'); if (!el){ el = document.createElement('div'); el.className='datasrc'; document.body.appendChild(el); }
  el.textContent = S.api ? (S.apiSizes==='bigquery' ? 'Live data · BigQuery' : 'Connected · model estimates') : (typeof LIVE!=='undefined' ? `Sample campaigns · audience sizes from BigQuery (30 days to ${LIVE.asOf})` : 'Demo · sample data'); };
