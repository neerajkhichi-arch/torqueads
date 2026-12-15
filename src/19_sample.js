/* Demo honesty: campaigns, spend and delivery are sample data until the first real campaign runs.
   Audience sizes and forecasts are live (BigQuery). Reach-led reporting: no click / conversion tips. */
const SAMPLE_NOTE = () => `<div class="samplebar" role="note"><span class="msi" aria-hidden="true">science</span>
  <span><b>Sample campaigns · demo account.</b> Campaigns, spend and delivery numbers here are illustrative; nothing has run yet.
  Audience sizes and forecasts use our real BigQuery data (as of ${LIVE.asOf}).</span></div>`;
const LATER_NOTE = () => `<div class="samplebar later" role="note"><span class="msi" aria-hidden="true">schedule</span>
  <span><b>Later phase · preview.</b> Ads on our own sites and the publisher network are not live yet; ReachIQ runs on YouTube and Meta today. Numbers on this screen are sample data.</span></div>`;
const SAMPLE_VIEWS = ['campaigns','reports','creatives','offsite','billing','delivery','advertisers','proposals','clientview','approvals'];
const LATER_VIEWS = ['overview','inventory','inv-admin','adserver','network','network-adv','pub-home','pub-reports','pub-sites','pub-add','pub-units','pub-blocking','pub-pay','pub-profile','pub-policy','pub-queue','pub-payouts'];
const wrapNote = (views, note) => views.forEach(v => { const f = VIEWS[v]; if (!f) return; VIEWS[v] = (...a) => {
  let h = f(...a);
  if (v === 'reports') h = h.replace(/<section class="panel"><header><h2>Optimisation suggestions<\/h2>[^]*?<\/section>/, '');
  return S.api && note === SAMPLE_NOTE ? h : note() + h; }; });
wrapNote(SAMPLE_VIEWS, SAMPLE_NOTE); wrapNote(LATER_VIEWS, LATER_NOTE);
document.head.insertAdjacentHTML('beforeend', `<style>
.samplebar{display:flex;gap:10px;align-items:flex-start;padding:10px 14px;border:1px dashed var(--line-2,#c9c9c9);border-radius:10px;background:var(--hover);color:var(--ink-2);font-size:13px;line-height:1.45;margin-bottom:14px}
.panel:has(> .tbar + .selbar){position:relative}
.tbar + .selbar{position:absolute;top:0;left:0;right:0;height:var(--tbar-h,65px);box-sizing:border-box;z-index:3;margin:0;border-radius:inherit;border-bottom-left-radius:0;border-bottom-right-radius:0;display:flex;align-items:center;animation:selIn .15s ease}
@keyframes selIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.samplebar.later{border-color:#E8C77A;background:#FDF6E7}.samplebar.later .msi{color:#8A5300}
.samplebar .msi{font-size:20px;color:var(--ink-3)}.samplebar b{color:var(--ink)}
</style>`);
