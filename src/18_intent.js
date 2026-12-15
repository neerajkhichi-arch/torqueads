/* ⓘ definitions for intent: builder chips, "Auto Intent — High" package, temperature cards */
TEMP.hot.size = LIVE_DATA.temp?.hot ?? DIMS.intent_lvl.vals.high[1];   // Hot = high-intent users (14 days) as a share of the 60-day pool
TEMP.mix.size = LIVE_DATA.temp?.mix ?? TEMP.mix.size;                    // Warm + Cool = 180-day pool ÷ 60-day pool (measured)
TEMP.hot.desc = 'High-intent users: price, EMI, dealer, compare or lead activity in the last 14 days';
const TEMP_DEF = { hot: INTENT_DEF.high, warm: 'Warm: everyone who viewed pages in this segment in the last 60 days, all intent levels.',
  mix: 'Warm + Cool: the warm cohort plus lighter or older engagement (61–180 days). Lower price; sold only as this mix.' };
const itip = (txt, lbl) => `<span class="itip" role="note" tabindex="0" aria-label="${esc(lbl || 'Definition')}: ${esc(txt)}" data-tip="${esc(txt)}"><span class="msi" aria-hidden="true">info</span></span>`;
const addTips = h => {
  // temperature cards
  Object.keys(TEMP_DEF).forEach(k => { const key = `data-val="${k}"`; let at = h.indexOf(key);
    while (at >= 0) { const b = h.lastIndexOf('<button', at); if (h.slice(b, at).includes('.temp"')) { const open = h.indexOf('>', at) + 1;
        h = h.slice(0, open) + itip(TEMP_DEF[k], TEMP[k].label + ' definition') + h.slice(open); }
      at = h.indexOf(key, at + key.length); } });
  // Auto Intent — High package card
  const key = 'data-kind="pkg" data-id="hi"'; const at = h.indexOf(key);
  if (at >= 0) { const open = h.indexOf('>', at) + 1; h = h.slice(0, open) + itip(INTENT_DEF.high, 'High intent definition') + h.slice(open); }
  // Packages page card
  h = h.replace(/(<div class="pkg">)(<div class="row"[^>]*><h3>Auto Intent — High<\/h3>)/, (m, a, b) => a + itip(INTENT_DEF.high, 'High intent definition') + b);
  // builder chips for intent level
  h = h.replace(/(<button class="chipv"[^>]*data-val="(high|medium|low)"[^>]*>)([^<]*)(<\/button>)/g,
    (m, a, v, l, c) => m.includes('b-val') ? `<span class="chipwrap">${a}${l}${c}${itip(INTENT_DEF[v], l + ' definition')}</span>` : m);
  return h; };
const _w2i = WIZ_STEPS[2]; WIZ_STEPS[2] = d => addTips(_w2i(d));
['proposals', 'audiences', 'packages'].forEach(v => { if (VIEWS[v]) { const f = VIEWS[v]; VIEWS[v] = (...a) => addTips(f(...a)); } });
document.head.insertAdjacentHTML('beforeend', `<style>
.itip{position:absolute;top:8px;right:8px;width:22px;height:22px;display:grid;place-items:center;border-radius:50%;color:var(--ink-3);cursor:help;z-index:2}
.pkg{position:relative}.pkg>.itip{top:12px;right:auto;left:calc(100% - 30px);transform:translateY(22px)}
.chipwrap{display:inline-flex;align-items:center;gap:2px}
.chipv + .itip{position:relative;top:auto;right:auto}
.itip .msi{font-size:17px}.itip:hover,.itip:focus{color:var(--accent);outline:none;background:var(--hover)}
.itip::after{content:attr(data-tip);position:absolute;right:0;top:26px;width:260px;padding:10px 12px;border-radius:10px;background:var(--ink,#1d1d1f);color:#fff;
  font-size:12px;line-height:1.45;font-weight:400;text-align:left;white-space:normal;box-shadow:var(--e2);opacity:0;pointer-events:none;transform:translateY(-4px);transition:opacity .15s,transform .15s}
.chipv + .itip::after{left:0;right:auto}
.itip:hover::after,.itip:focus::after{opacity:1;transform:none}
</style>`);
