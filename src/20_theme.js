/* Theme: Cobalt blue (chosen 15 Dec 2026, replaces orange). Loaded last so it wins over earlier palettes.
   Heat gauges on the temperature cards stay warm-coloured on purpose (hot = red). */
document.head.insertAdjacentHTML('beforeend', `<style>
:root{--accent:#2457D6;--accent-strong:#1B44AA;--accent-ink:#FFFFFF;--accent-soft:#EAF0FD;--accent-soft-ink:#173A8C;
  --pri:#2457D6;--pri-h:#1B44AA;--sel-bg:#EAF0FD;--sel-bd:#B9CBF4;--sel-ink:#173A8C;--c1:#2457D6;
  --grad:linear-gradient(135deg,#5B86F2 0%,#2457D6 100%);--grad-soft:linear-gradient(135deg,#F2F6FE 0%,#EAF0FD 100%)}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--accent:#7FA2F5;--accent-strong:#9DB8F8;--accent-ink:#0B1B44;
  --accent-soft:#1A2747;--accent-soft-ink:#C9D7FB;--pri:#4F7BEA;--pri-h:#6B91F0;--sel-bg:#18213A;--sel-bd:#2D4580;--sel-ink:#C9D7FB;--c1:#7FA2F5;
  --grad:linear-gradient(135deg,#7FA2F5 0%,#4F7BEA 100%);--grad-soft:linear-gradient(135deg,#141C30 0%,#18213A 100%)}}
:root[data-theme="dark"]{--accent:#7FA2F5;--accent-strong:#9DB8F8;--accent-ink:#0B1B44;--accent-soft:#1A2747;--accent-soft-ink:#C9D7FB;
  --pri:#4F7BEA;--pri-h:#6B91F0;--sel-bg:#18213A;--sel-bd:#2D4580;--sel-ink:#C9D7FB;--c1:#7FA2F5;
  --grad:linear-gradient(135deg,#7FA2F5 0%,#4F7BEA 100%);--grad-soft:linear-gradient(135deg,#141C30 0%,#18213A 100%)}
.logo svg{display:block!important;width:34px!important;height:34px!important;flex:none}
.logo b .tq,.pp-logo .tq,.tq{background:linear-gradient(100deg,#7C6CFF 0%,#2457D6 55%,#14B8E6 100%)!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important}
.pcard .pc-h .msi{color:var(--accent)!important}
.btn.pri{box-shadow:none!important}
/* Numbers: Inter with tabular figures; units (%, ₹, ×) set a step smaller so the digits lead */
.srctag{display:inline-flex;align-items:center;gap:1px;margin-left:8px;padding:1px 2px 1px 8px;border-radius:999px;font-size:10.5px;font-weight:600;letter-spacing:.3px;text-transform:none;vertical-align:1px}
.rf-step .srctag,.srctag{justify-self:start;align-self:start;width:max-content;max-width:max-content}
.srctag .gl-i{width:16px;height:16px;margin-left:1px}.srctag .gl-i .msi{font-size:13px}
.s-meas{background:#E3F3E9;color:#17683F}.s-est{background:#FDF1DC;color:#8A5300}.s-model{background:#EAF0FD;color:#1B44AA}
:root{--num:"Inter","Roboto",Arial,sans-serif}
.kpi .v,.em b,.big,.rf-step b,.num{font-family:var(--num)!important;font-variant-numeric:tabular-nums;font-feature-settings:"tnum" 1,"cv11" 1;letter-spacing:-.4px}
.kpi .v{font-weight:600!important;font-size:28px!important}
.kpi .v .u-pct,.kpi .v .u-cur,.em b .u-pct,.em b .u-cur,.big .u-pct,.big .u-cur,.u-pct,.u-cur{font-size:.68em!important;font-weight:500;letter-spacing:0;margin-left:1px;color:var(--ink-2)}
.kpi .v .u-cur,.em b .u-cur,.big .u-cur{margin:0 1px 0 0!important}
/* KPI cards: keep the ⓘ in the card's top-right corner so long labels never push the number down */
.kpi{position:relative}.kpi .l .gl-i{position:absolute;top:10px;right:10px;margin:0}.kpi .l{padding-right:22px;display:block}
</style>`);

/* wrap units in big numbers after each render (cheap, idempotent) */
function _unitize(root){ (root||document).querySelectorAll('.kpi .v,.em b,.big').forEach(el=>{ if (el.dataset.u || el.children.length) return; const t = el.textContent;
  if (!/[%₹]/.test(t)) { el.dataset.u = 1; return; }
  el.innerHTML = esc(t).replace(/^(\s*)₹/, '$1<span class="u-cur">₹</span>').replace(/%(\s*)$/, '<span class="u-pct">%</span>$1'); el.dataset.u = 1; }); }
if (typeof render === 'function'){ const _rU = render; render = function(...a){ const r = _rU.apply(this, a); try { _unitize(); } catch(e){} return r; }; }
new MutationObserver(()=>{ try { _unitize(); } catch(e){} }).observe(document.body, {childList:true, subtree:true});
