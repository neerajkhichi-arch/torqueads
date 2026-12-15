/* Demo honesty: campaigns, spend and delivery are sample data until the first real campaign runs.
   Audience sizes and forecasts are live (BigQuery). Reach-led reporting: no click / conversion tips. */
const SAMPLE_NOTE = () => `<div class="samplebar" role="note"><span class="msi" aria-hidden="true">science</span>
  <span><b>Sample campaigns · demo account.</b> Campaigns, spend and delivery numbers here are illustrative; nothing has run yet.
  Audience sizes and forecasts use real BigQuery data (30 days to ${LIVE.asOf}).</span></div>`;
['campaigns', 'reports'].forEach(v => { const f = VIEWS[v]; VIEWS[v] = (...a) => {
  let h = f(...a);
  if (v === 'reports') h = h.replace(/<section class="panel"><header><h2>Optimisation suggestions<\/h2>[^]*?<\/section>/, '');
  return S.api ? h : SAMPLE_NOTE() + h; }; });
document.head.insertAdjacentHTML('beforeend', `<style>
.samplebar{display:flex;gap:10px;align-items:flex-start;padding:10px 14px;border:1px dashed var(--line-2,#c9c9c9);border-radius:10px;background:var(--hover);color:var(--ink-2);font-size:13px;line-height:1.45;margin-bottom:14px}
.panel:has(> .tbar + .selbar){position:relative}
.tbar + .selbar{position:absolute;top:0;left:0;right:0;height:var(--tbar-h,65px);box-sizing:border-box;z-index:3;margin:0;border-radius:inherit;border-bottom-left-radius:0;border-bottom-right-radius:0;display:flex;align-items:center;animation:selIn .15s ease}
@keyframes selIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
.samplebar .msi{font-size:20px;color:var(--ink-3)}.samplebar b{color:var(--ink)}
</style>`);
