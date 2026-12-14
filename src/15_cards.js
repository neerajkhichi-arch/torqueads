/* Interactive audience cards: icon, cohort-size bar, targeting tier, heat gauge; hover/press motion */
const PKG_ICON = {mass:'directions_car', entry:'savings', premium:'workspace_premium', lux:'diamond', ev:'electric_car', suv:'airport_shuttle', pbike:'two_wheeler', used:'car_repair', hi:'local_fire_department'};
const HEAT = {hot:5, warm:3, mix:2};
const _w2c = WIZ_STEPS[2];
WIZ_STEPS[2] = d => { let h = _w2c(d); const k = tempSize(d);
  const list = d.audSrc==='saved' ? AUDIENCES.map(a=>({id:a.id, kind:'aud', aud:a.aud})) : d.audSrc==='custom' ? [] : PACKAGES.map(p=>({id:p.id, kind:'pkg', aud:p.aud}));
  const sizes = list.map(x=>cohortPool(x.aud)*k); const max = Math.max(1, ...sizes);
  list.forEach((x, i)=>{ const key = `data-kind="${x.kind}" data-id="${x.id}"`; const at = h.indexOf(key); if (at < 0) return;
    const open = h.indexOf('>', at) + 1, close = h.indexOf('</button>', at);
    const t = tierOf(x.aud), w = Math.max(4, Math.round(Math.sqrt(sizes[i]/max)*100));
    const icon = `<span class="ac-ic msi" aria-hidden="true">${x.kind==='pkg' ? (PKG_ICON[x.id]||'groups') : 'tune'}</span>`;
    const viz = `<span class="ac-viz"><span class="ac-bar" title="Cohort size relative to the largest audience"><span style="width:${w}%"></span></span><span class="ac-tier t${t.k}">Tier ${t.k} · ${t.name}</span></span>`;
    h = h.slice(0, open) + icon + h.slice(open, close) + viz + h.slice(close); });
  /* temperature cards: heat gauge + size bar */
  Object.keys(TEMP).forEach(tk=>{ const key = `data-path="draft.temp" data-val="${tk}"`; const at = h.indexOf(key); if (at<0) return;
    const close = h.indexOf('</button>', at); const n = HEAT[tk];
    const g = `<span class="heat h-${tk}" aria-label="Intent heat ${n} of 5">${[1,2,3,4,5].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</span>`;
    h = h.slice(0, close) + g + h.slice(close); });
  return h; };

document.head.insertAdjacentHTML('beforeend', `<style>
.opt-grid .opt,.tempcards .opt{transition:transform .18s var(--ease,ease),box-shadow .18s,border-color .18s;cursor:pointer;position:relative}
.opt-grid .opt:hover,.tempcards .opt:hover{transform:translateY(-2px);box-shadow:var(--e2);border-color:var(--line-2)}
.opt-grid .opt:active,.tempcards .opt:active{transform:translateY(0) scale(.99)}
.opt-grid .opt[aria-pressed="true"],.tempcards .opt[aria-pressed="true"]{box-shadow:0 0 0 3px var(--sel-bg)!important}
.ac-ic{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--hover);color:var(--ink-2);font-size:20px;margin-bottom:6px;transition:background .18s,color .18s}
.opt:hover .ac-ic{background:var(--sel-bg);color:var(--sel-ink)}
.opt[aria-pressed="true"] .ac-ic{background:var(--accent);color:#fff}
.ac-viz{display:grid;gap:6px;margin-top:8px;width:100%}
.ac-bar{display:block;height:6px;border-radius:999px;background:var(--hover);overflow:hidden}
.ac-bar>span{display:block;height:100%;border-radius:inherit;background:var(--ink-3);transition:width .6s var(--ease,ease)}
.opt:hover .ac-bar>span,.opt[aria-pressed="true"] .ac-bar>span{background:var(--accent)}
.ac-tier{justify-self:start;font-size:11px;padding:2px 8px;border-radius:999px;border:1px solid var(--line);color:var(--ink-2)}
.ac-tier.t3{border-color:var(--sel-bd);color:var(--sel-ink)}.ac-tier.t4{background:var(--sel-bg);border-color:var(--sel-bd);color:var(--sel-ink)}
.heat{display:flex;gap:3px;margin-top:10px}.heat i{width:18px;height:6px;border-radius:3px;background:var(--hover)}
.heat.h-hot i.on{background:#D9472A}.heat.h-warm i.on{background:#E8A13B}.heat.h-mix i.on{background:#8AA4C8}
@media (prefers-reduced-motion: reduce){.opt-grid .opt,.tempcards .opt,.ac-bar>span{transition:none}.opt-grid .opt:hover,.tempcards .opt:hover{transform:none}}
</style>`);
