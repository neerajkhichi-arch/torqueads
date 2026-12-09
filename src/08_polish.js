/* ---------- Visual polish: modern look, motion, count-up numbers ----------
   Loaded last so it sits on top of every other stylesheet. Respects reduced motion. */
document.head.insertAdjacentHTML('beforeend', `<style>
:root{
  --grad:linear-gradient(135deg,#F58B5E 0%,#EC6A3C 50%,#D9472A 100%);
  --grad-soft:linear-gradient(135deg,#FFF4EE 0%,#FDEBE4 100%);
  --e1:0 1px 2px rgba(16,24,40,.05),0 2px 10px rgba(16,24,40,.06);
  --e2:0 10px 28px rgba(16,24,40,.12),0 2px 6px rgba(16,24,40,.06);
  --glow:0 8px 22px rgba(228,87,46,.30);
  --ease:cubic-bezier(.2,.8,.2,1);
  --r:16px;
}
@media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){ --grad-soft:linear-gradient(135deg,#2B1A14 0%,#2A1610 100%); --e1:0 1px 2px rgba(0,0,0,.4),0 2px 10px rgba(0,0,0,.3); --e2:0 10px 28px rgba(0,0,0,.5); --glow:0 8px 22px rgba(255,120,80,.25);} }
:root[data-theme="dark"]{ --grad-soft:linear-gradient(135deg,#2B1A14 0%,#2A1610 100%); --e1:0 1px 2px rgba(0,0,0,.4),0 2px 10px rgba(0,0,0,.3); --e2:0 10px 28px rgba(0,0,0,.5); --glow:0 8px 22px rgba(255,120,80,.25); }

body{background:
  radial-gradient(1100px 520px at 105% -8%, rgba(139,92,246,.10), transparent 60%),
  radial-gradient(900px 480px at -8% -6%, rgba(236,106,60,.07), transparent 55%), var(--ground);
  background-attachment:fixed}
.gbar{background:color-mix(in srgb, var(--ground) 78%, transparent);backdrop-filter:saturate(1.4) blur(14px);-webkit-backdrop-filter:saturate(1.4) blur(14px)}

/* surfaces */
.panel,.chcard{border-radius:16px;box-shadow:var(--e1);border:1px solid color-mix(in srgb, var(--line) 55%, transparent);transition:box-shadow .25s var(--ease)}
.panel:hover{box-shadow:var(--e2)}
.kpis{background:transparent;box-shadow:none;gap:12px;overflow:visible}
.kpi{background:var(--surface);border-radius:16px;border:1px solid color-mix(in srgb, var(--line) 55%, transparent);border-right:1px solid color-mix(in srgb, var(--line) 55%, transparent)!important;box-shadow:var(--e1);transition:transform .2s var(--ease),box-shadow .2s var(--ease)}
.kpi:hover{transform:translateY(-3px);box-shadow:var(--e2)}
.kpi .v{font-weight:500;letter-spacing:-.3px}

/* option cards */
.opt{position:relative;border-radius:16px;border:1.5px solid var(--line);transition:transform .2s var(--ease),box-shadow .2s var(--ease),border-color .2s,background .2s}
.opt:not(.soon):hover{transform:translateY(-3px);box-shadow:var(--e2);border-color:color-mix(in srgb, var(--accent) 45%, var(--line));background:var(--surface)}
.opt:not(.soon):active{transform:translateY(-1px) scale(.99)}
.opt[aria-pressed="true"]{border:1.5px solid transparent;background:linear-gradient(var(--surface),var(--surface)) padding-box, var(--grad) border-box;box-shadow:var(--glow)}
.opt[aria-pressed="true"]::after{content:"check";font-family:"Material Symbols Outlined";position:absolute;top:10px;right:10px;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;font-size:16px;color:#fff;background:var(--grad);animation:pop .35s var(--ease)}
.opt b{font-weight:600}

/* chips, segmented, buttons */
.chipv{border-radius:999px;border-color:var(--line);transition:transform .15s var(--ease),background .2s,box-shadow .2s,border-color .2s}
.chipv:hover{transform:translateY(-1px);border-color:var(--accent);background:var(--surface)}
.chipv[aria-pressed="true"]{background:var(--grad);color:#fff;border-color:transparent;box-shadow:var(--glow)}
.chipv[aria-pressed="true"] .muted{color:#fff;opacity:.85}
.seg{border-color:var(--line);background:var(--sunk);padding:3px;gap:2px;border-radius:999px}
.seg button{border:0!important;border-radius:999px;background:transparent;transition:background .2s,color .2s,box-shadow .2s}
.seg button:hover{background:var(--surface)}
.seg button[aria-pressed="true"]{background:var(--surface);color:var(--accent);box-shadow:var(--e1)}
.btn{border-radius:999px;transition:transform .15s var(--ease),box-shadow .2s,background .2s}
.btn:active{transform:scale(.97)}
.btn.pri{background:var(--grad);border:0;color:#fff;box-shadow:0 2px 8px rgba(228,87,46,.25)}
.btn.pri:hover{background:var(--grad);box-shadow:var(--glow);transform:translateY(-1px)}

/* inputs */
input[type=text],input[type=number],input[type=date],input[type=url],select,textarea{border-radius:12px;border-color:var(--line-2);transition:border-color .15s,box-shadow .2s}
input:focus,select:focus,textarea:focus{box-shadow:0 0 0 4px color-mix(in srgb, var(--accent) 20%, transparent)}

/* navigation */
.rail-item .ic{transition:background .2s,transform .2s var(--ease)}
.rail-item:hover .ic{transform:translateY(-1px)}
.rail-item[aria-current="true"] .ic{background:var(--grad);color:#fff;box-shadow:var(--glow)}
.nitem{transition:background .2s,transform .15s}
.nitem[aria-current="page"]{background:var(--grad);color:#fff;box-shadow:var(--glow)}
.nitem[aria-current="page"]:hover{background:var(--grad)}
.steps button{transition:color .2s,border-color .25s}
.steps button[aria-current="step"]{border-bottom-width:3px}
.steps button[aria-current="step"] .k,.steps button.done .k{background:var(--grad);color:#fff;box-shadow:0 2px 8px rgba(228,87,46,.3)}

/* forecast */
.big{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:600;letter-spacing:-.5px}
#fc{background:linear-gradient(180deg, color-mix(in srgb, var(--surface) 92%, transparent), var(--surface))}
.meter{height:8px;border-radius:99px;background:var(--sunk);overflow:hidden;margin-top:8px}
.meter>span{display:block;height:100%;border-radius:inherit;background:var(--grad);transition:width .7s var(--ease)}
.meter.thin{height:5px;margin-top:4px}
.meter-l{display:flex;justify-content:space-between;font-size:12px;color:var(--ink-2);margin-top:6px}
.note{border-radius:12px}
.note.good{background:linear-gradient(135deg, var(--good-soft), color-mix(in srgb, var(--good-soft) 60%, var(--surface)))}

/* builder groups, tables, toast */
.rgroup{border-radius:16px!important;background:var(--grad-soft)!important;border-color:transparent!important}
tbody tr td{transition:background .15s}
.toast{border-radius:14px;box-shadow:var(--e2);animation:toastin .35s var(--ease)}

/* motion */
@keyframes rise{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
@keyframes pop{from{transform:scale(.4);opacity:0}to{transform:scale(1);opacity:1}}
@keyframes toastin{from{transform:translateY(16px);opacity:0}to{transform:none;opacity:1}}
#view.enter>*{animation:rise .45s var(--ease) both}
#view.enter>*:nth-child(2){animation-delay:.06s} #view.enter>*:nth-child(3){animation-delay:.12s} #view.enter>*:nth-child(4){animation-delay:.18s} #view.enter>*:nth-child(n+5){animation-delay:.22s}
#view.enter .opt-grid>*{animation:rise .4s var(--ease) both}
#view.enter .opt-grid>*:nth-child(2){animation-delay:.04s} #view.enter .opt-grid>*:nth-child(3){animation-delay:.08s} #view.enter .opt-grid>*:nth-child(4){animation-delay:.12s} #view.enter .opt-grid>*:nth-child(n+5){animation-delay:.16s}
@media (prefers-reduced-motion: reduce){ *,*::before,*::after{animation:none!important;transition:none!important} }
</style>`);

(function(){
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prev = new Map(); let lastKey = null;
  const parse = t => { const m = (t||'').trim().match(/^([^\d-]*)(-?[\d,]*\.?\d+)(.*)$/); if (!m) return null;
    return {pre:m[1], n:parseFloat(m[2].replace(/,/g,'')), dec:(m[2].split('.')[1]||'').length, comma:m[2].includes(','), suf:m[3]}; };
  const fmt = (p, v) => p.pre + (p.comma ? v.toLocaleString('en-IN',{minimumFractionDigits:p.dec,maximumFractionDigits:p.dec}) : v.toFixed(p.dec)) + p.suf;
  function animate(el, from, to){ const t0 = performance.now(), d = 650;
    const step = now => { if (!el.isConnected) return; const k = Math.min(1,(now-t0)/d), e = 1-Math.pow(1-k,3);
      el.textContent = fmt(to, from + (to.n-from)*e); if (k<1) requestAnimationFrame(step); else el.textContent = fmt(to, to.n); };
    requestAnimationFrame(step); }
  function countUps(){ if (reduce) return;
    document.querySelectorAll('#view .big, #view .kpi .v').forEach((el,i)=>{ const p = parse(el.textContent); const key = i+'|'+el.className;
      if (!p){ prev.delete(key); return; } const old = prev.get(key); prev.set(key, p);
      if (!old) animate(el, 0, p); else if (old.pre===p.pre && old.suf===p.suf && old.n!==p.n) animate(el, old.n, p); }); }
  const _render = render;
  render = function(){ _render.apply(this, arguments);
    const key = S.console+'|'+S.view+'|'+(S.view==='create'?S.wiz:'');
    if (key !== lastKey){ lastKey = key; prev.clear(); const v = document.getElementById('view');
      if (v && !reduce){ v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter'); setTimeout(()=>v.classList.remove('enter'), 900); } }
    countUps(); };
  const _rr = rr;
  rr = function(mode){ _rr.apply(this, arguments); if (mode==='fc') countUps(); };
  render();
})();

/* ---------- Modern dropdowns ----------
   Every native <select> gets a styled trigger and an animated list (search for long lists,
   keyboard support). The native select stays in the page and receives the choice as a
   normal 'change' event, so all existing bindings keep working. */
document.head.insertAdjacentHTML('beforeend', `<style>
.xs-hidden{position:absolute!important;opacity:0!important;pointer-events:none!important;width:1px!important;height:1px!important;overflow:hidden!important;margin:0!important}
.xs-trig{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;height:40px;min-height:40px;padding:0 7px 0 14px;font-weight:500;border:1px solid var(--line-2);border-radius:12px;background:var(--surface);cursor:pointer;text-align:left;font-size:14px;color:var(--ink);transition:border-color .15s,box-shadow .2s,background .15s,transform .15s}
.xs-trig:hover{border-color:var(--accent);background:color-mix(in srgb, var(--accent) 4%, var(--surface))}
.xs-trig:active{transform:scale(.99)}
.xs-trig[aria-expanded="true"]{border-color:var(--accent);box-shadow:0 0 0 4px color-mix(in srgb, var(--accent) 20%, transparent)}
.xs-trig:disabled{opacity:.55;cursor:not-allowed}
.xs-trig .xs-v{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.xs-trig .xs-c{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;flex:none;color:var(--ink-2);background:var(--sunk);transition:transform .25s var(--ease),color .2s,background .2s}
.xs-trig .xs-c svg{display:block}
.xs-trig:hover .xs-c{background:var(--accent-soft);color:var(--accent)}
.xs-trig[aria-expanded="true"] .xs-c{transform:rotate(180deg);background:var(--accent);color:#fff}
.rule{align-items:start!important}
.rule .xs-trig{margin-top:-4px}
.xs-pop{position:fixed;z-index:1000;background:var(--surface);border:1px solid color-mix(in srgb, var(--line) 60%, transparent);border-radius:14px;box-shadow:var(--e2),0 0 0 1px rgba(0,0,0,.02);padding:6px;display:flex;flex-direction:column;animation:xsin .18s var(--ease);transform-origin:top center}
.xs-pop.up{transform-origin:bottom center;animation-name:xsup}
@keyframes xsin{from{opacity:0;transform:translateY(-6px) scale(.98)}}
@keyframes xsup{from{opacity:0;transform:translateY(6px) scale(.98)}}
.xs-search{display:flex;align-items:center;gap:6px;margin:2px 2px 6px;padding:0 10px;border:1px solid var(--line);border-radius:10px;background:var(--sunk)}
.xs-search input{border:0!important;background:transparent!important;box-shadow:none!important;height:36px;flex:1;padding:0;min-width:0;outline:none}
.xs-search .msi{font-size:18px;color:var(--ink-3)}
.xs-list{overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain}
.xs-opt{white-space:nowrap;display:flex;align-items:center;gap:10px;width:100%;border:0;background:none;padding:9px 12px;border-radius:10px;font-size:14px;color:var(--ink);text-align:left;cursor:pointer;transition:background .12s}
.xs-opt .ck{font-size:18px;color:var(--accent);opacity:0;transform:scale(.6);transition:opacity .15s,transform .2s var(--ease);flex:none}
.xs-opt>span:last-child{overflow:hidden;text-overflow:ellipsis;min-width:0}
.xs-opt[aria-selected="true"]{font-weight:500;color:var(--accent)}
.xs-opt[aria-selected="true"] .ck{opacity:1;transform:none}
.xs-opt.act{background:var(--grad-soft)}
.xs-opt:disabled{opacity:.45;cursor:not-allowed}
.xs-grp{font-size:11.5px;font-weight:500;text-transform:uppercase;letter-spacing:.6px;color:var(--ink-3);padding:10px 12px 4px}
.xs-host{cursor:pointer}
.xs-host[aria-expanded="true"]{box-shadow:0 0 0 4px color-mix(in srgb, var(--accent) 18%, transparent)}
/* scope cards (View / Campaign) and account picker */
.scope{gap:12px;padding:4px 0 14px}
.scard{flex-direction:row!important;align-items:center;gap:12px;padding:10px 10px 10px 10px!important;min-width:250px;border-radius:16px!important;background:var(--surface);border:1px solid color-mix(in srgb, var(--line) 60%, transparent);box-shadow:var(--e1)!important;transition:transform .18s var(--ease),box-shadow .2s,border-color .2s;text-align:left}
.scard:hover{background:var(--surface)!important;transform:translateY(-2px);box-shadow:var(--e2)!important;border-color:color-mix(in srgb, var(--accent) 40%, var(--line))}
.scard.cur{border:1.5px solid transparent;background:linear-gradient(var(--surface),var(--surface)) padding-box, var(--grad) border-box!important}
.scard.cur::after{display:none!important}
.scard .ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;flex:none;background:var(--grad-soft);color:var(--accent)}
.scard .ic .msi{font-size:22px}
.scard .tx{display:flex;flex-direction:column;min-width:0;flex:1}
.scard .l{font-size:11.5px!important;font-weight:500;text-transform:uppercase;letter-spacing:.6px;color:var(--ink-3)!important}
.scard .v{font-size:15.5px!important;font-weight:600;text-decoration:none!important;color:var(--ink);display:block!important;max-width:380px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.datepick .box{border-radius:12px!important;display:inline-flex!important;align-items:center;justify-content:space-between;gap:10px;padding:6px 6px 6px 14px!important;border:1px solid var(--line-2)!important;background:var(--surface);font-weight:500;transition:border-color .2s,box-shadow .2s}
.datepick .box:hover{border-color:var(--accent)!important}
.datepick .box.xs-host[aria-expanded="true"]{border-color:var(--accent)!important;box-shadow:0 0 0 4px color-mix(in srgb, var(--accent) 18%, transparent)}
.scard>.dd,.acct-sel>.dd,.datepick .box>.dd{position:static!important;transform:none!important;width:28px;height:28px;border-radius:8px;display:grid;place-items:center;flex:none;margin-left:6px;background:var(--sunk);color:var(--ink-2);transition:transform .25s var(--ease),background .2s,color .2s}
.scard:hover>.dd,.acct-sel:hover>.dd,.datepick .box:hover>.dd{background:var(--accent-soft);color:var(--accent)}
.xs-host[aria-expanded="true"]>.dd{transform:rotate(180deg)!important;background:var(--accent);color:#fff}
.scard.xs-host[aria-expanded="true"]{box-shadow:var(--glow)!important}
.acct-sel{border-left:0!important;flex-direction:row!important;align-items:center;gap:6px;padding:6px 6px 6px 14px!important;border-radius:12px!important;transition:background .2s}
.acct-sel:hover{background:color-mix(in srgb, var(--accent) 6%, transparent)!important}
.acct-sel .a-main{font-weight:500}
.acct-sel.xs-host[aria-expanded="true"]{box-shadow:0 0 0 4px color-mix(in srgb, var(--accent) 18%, transparent)}
.xs-empty{padding:14px 12px;color:var(--ink-2);font-size:13px}
</style>`);

(function(){
  let cur = null;   // {sel, trig, pop, items, act}
  const txt = sel => { const o = sel.options[sel.selectedIndex]; return o ? o.textContent.trim() : ''; };

  function enhance(){
    document.querySelectorAll('select:not([data-xs])').forEach(sel=>{
      if (sel.multiple || sel.size > 1) return;
      sel.dataset.xs = '1';
      if (getComputedStyle(sel).opacity === '0'){   // overlay select on a custom card: open our list from the card itself
        const host = sel.parentElement; sel.classList.add('xs-hidden'); sel.tabIndex = -1; sel.setAttribute('aria-hidden','true');
        host.classList.add('xs-host'); host.tabIndex = 0; host.setAttribute('role','button'); host.setAttribute('aria-haspopup','listbox'); host.setAttribute('aria-expanded','false');
        if (sel.getAttribute('aria-label')) host.setAttribute('aria-label', sel.getAttribute('aria-label') + ': ' + txt(sel));
        host.addEventListener('click', e=>{ if (cur && cur.pop.contains(e.target)) return; e.preventDefault(); e.stopPropagation(); cur && cur.sel===sel ? close() : open(sel, host); });
        host.addEventListener('keydown', e=>{ if (['ArrowDown','Enter',' '].includes(e.key)){ e.preventDefault(); open(sel, host); } });
        return;
      }
      const t = document.createElement('button'); t.type = 'button'; t.className = 'xs-trig';
      t.setAttribute('aria-haspopup','listbox'); t.setAttribute('aria-expanded','false');
      const lab = sel.getAttribute('aria-label') || (sel.id && document.querySelector(`label[for="${CSS.escape(sel.id)}"]`)?.childNodes[0]?.textContent?.trim());
      if (lab) t.setAttribute('aria-label', lab + ': ' + txt(sel));
      t.innerHTML = '<span class="xs-v"></span><span class="xs-c" aria-hidden="true"><svg viewBox="0 0 20 20" width="16" height="16"><path d="M5.5 8l4.5 4.5L14.5 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
      t.querySelector('.xs-v').textContent = txt(sel);
      if (sel.style.width) t.style.width = sel.style.width;
      if (sel.style.height) t.style.minHeight = sel.style.height;
      t.disabled = sel.disabled;
      sel.classList.add('xs-hidden'); sel.tabIndex = -1; sel.setAttribute('aria-hidden','true');
      sel.after(t);
      t.addEventListener('click', e=>{ e.preventDefault(); e.stopPropagation(); cur && cur.sel===sel ? close() : open(sel, t); });
      t.addEventListener('keydown', e=>{ if (['ArrowDown','ArrowUp','Enter',' '].includes(e.key)){ e.preventDefault(); open(sel, t); } });
    });
  }

  function open(sel, trig){
    close();
    const opts = [...sel.options], long = opts.length > 8;
    const pop = document.createElement('div'); pop.className = 'xs-pop'; pop.setAttribute('role','listbox');
    pop.innerHTML = (long ? '<label class="xs-search"><span class="msi" aria-hidden="true">search</span><input type="text" placeholder="Search" aria-label="Search options"></label>' : '') + '<div class="xs-list"></div>';
    document.body.appendChild(pop);
    cur = {sel, trig, pop, items: [], act: -1};
    trig.setAttribute('aria-expanded','true');
    draw('');
    place();
    const q = pop.querySelector('input');
    if (q){ q.addEventListener('input', ()=>draw(q.value)); q.addEventListener('keydown', keys); setTimeout(()=>q.focus(), 0); }
    else pop.tabIndex = -1, pop.addEventListener('keydown', keys), setTimeout(()=>pop.focus({preventScroll:true}), 0);
    cur.items[cur.act]?.scrollIntoView({block:'nearest'});
  }

  function draw(query){
    const {sel, pop} = cur, list = pop.querySelector('.xs-list'), ql = query.trim().toLowerCase();
    list.innerHTML = ''; cur.items = []; let lastGrp = null;
    [...sel.options].forEach((o, i)=>{
      const label = o.textContent.trim(); if (ql && !label.toLowerCase().includes(ql)) return;
      const g = o.parentElement.tagName === 'OPTGROUP' ? o.parentElement.label : null;
      if (g && g !== lastGrp){ const h = document.createElement('div'); h.className = 'xs-grp'; h.textContent = g; list.appendChild(h); } lastGrp = g;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'xs-opt'; b.setAttribute('role','option');
      b.setAttribute('aria-selected', String(i === sel.selectedIndex)); b.disabled = o.disabled; b.dataset.i = i;
      b.innerHTML = '<span class="msi ck" aria-hidden="true">check</span><span></span>'; b.lastChild.textContent = label;
      b.addEventListener('click', e=>{ e.stopPropagation(); choose(i); });
      b.addEventListener('mousemove', ()=>setAct(cur.items.indexOf(b)));
      list.appendChild(b); cur.items.push(b);
    });
    if (!cur.items.length) list.innerHTML = '<div class="xs-empty">No matches</div>';
    setAct(Math.max(0, cur.items.findIndex(b=>b.getAttribute('aria-selected')==='true')));
  }

  function setAct(k){ if (!cur) return; cur.items.forEach(b=>b.classList.remove('act')); cur.act = k; const b = cur.items[k]; if (b){ b.classList.add('act'); b.scrollIntoView({block:'nearest'}); } }

  function place(){
    if (!cur) return; const {trig, pop} = cur;
    if (!trig.isConnected) return close();
    const r = trig.getBoundingClientRect(), vh = innerHeight, vw = innerWidth;
    pop.style.minWidth = Math.min(Math.max(r.width, 240), vw - 16) + 'px'; pop.style.maxWidth = Math.min(480, vw - 16) + 'px';
    const w = pop.offsetWidth; pop.style.left = Math.max(8, Math.min(r.left, vw - w - 8)) + 'px';
    const below = vh - r.bottom - 12, above = r.top - 12, up = below < 240 && above > below;
    const maxH = Math.min(380, up ? above : below); pop.style.maxHeight = Math.max(160, maxH) + 'px';
    pop.classList.toggle('up', up);
    if (up){ pop.style.top = ''; pop.style.bottom = (vh - r.top + 6) + 'px'; } else { pop.style.bottom = ''; pop.style.top = (r.bottom + 6) + 'px'; }
  }

  function keys(e){
    if (!cur) return; const n = cur.items.length;
    if (e.key === 'ArrowDown'){ e.preventDefault(); setAct(Math.min(n-1, cur.act+1)); }
    else if (e.key === 'ArrowUp'){ e.preventDefault(); setAct(Math.max(0, cur.act-1)); }
    else if (e.key === 'Enter'){ e.preventDefault(); const b = cur.items[cur.act]; if (b && !b.disabled) choose(+b.dataset.i); }
    else if (e.key === 'Escape' || e.key === 'Tab'){ e.preventDefault(); const t = cur.trig; close(); t.focus(); }
    else if (!cur.pop.querySelector('input') && e.key.length === 1){ const k = cur.items.findIndex(b=>b.textContent.trim().toLowerCase().startsWith(e.key.toLowerCase())); if (k >= 0) setAct(k); }
  }

  function choose(i){
    const {sel, trig} = cur; close();
    if (sel.selectedIndex !== i){ sel.selectedIndex = i; const v = trig.querySelector('.xs-v'); if (v) v.textContent = txt(sel);
      sel.dispatchEvent(new Event('input', {bubbles:true})); sel.dispatchEvent(new Event('change', {bubbles:true})); }
    if (trig.isConnected) trig.focus();
  }

  function close(){ if (!cur) return; cur.pop.remove(); cur.trig.setAttribute('aria-expanded','false'); cur = null; }

  document.addEventListener('pointerdown', e=>{ if (cur && !cur.pop.contains(e.target) && e.target !== cur.trig && !cur.trig.contains(e.target)) close(); }, true);
  addEventListener('resize', place);
  addEventListener('scroll', e=>{ if (cur && !cur.pop.contains(e.target)) place(); }, true);
  // labels that point at a hidden select open the dropdown instead
  document.addEventListener('click', e=>{ const l = e.target.closest('label[for]'); if (!l || e.target.closest('.xs-trig')) return;
    const s = document.getElementById(l.htmlFor); if (s && s.dataset.xs){ e.preventDefault(); s.nextElementSibling?.focus(); } });
  new MutationObserver(()=>{ if (cur && !cur.trig.isConnected) close(); enhance(); }).observe(document.body, {childList:true, subtree:true});
  enhance();
})();

/* ---------- Declutter: bigger logo, lighter navigation, compact scope cards ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.gbar{min-height:76px}
.logo{gap:12px;padding-right:8px}
.logo svg{width:42px;height:42px}
.logo b{font-size:26px;font-weight:600;color:var(--ink);letter-spacing:-.4px}
.logo .by{font-size:12.5px;margin-top:3px}
.acct-sel{margin-left:20px!important}
.acct-sel .a-main{font-size:16px}
.acct-sel .a-main small{font-size:12.5px}

.shell{grid-template-columns:84px 240px minmax(0,1fr)}
.shell.collapsed{grid-template-columns:84px minmax(0,1fr)}
.rail{gap:10px}
.fab{width:48px;height:48px;border-radius:16px;background:var(--grad);color:#fff;box-shadow:var(--glow)}
.fab:hover{background:var(--grad);transform:translateY(-1px)}
.fab .msi{font-size:26px}
.fablbl{font-size:12px;margin:-4px 0 10px}
.rail-item{font-size:12px;width:76px}
.rail-item .ic{width:52px;height:30px}

.subnav{gap:2px;padding:6px 12px 40px 4px}
.nitem{min-height:42px;font-size:14.5px;border-radius:12px;padding:0 14px}
.nitem[aria-current="page"],.nitem[aria-current="page"]:hover{background:var(--accent-soft);color:var(--accent-soft-ink);box-shadow:none;font-weight:600}
.nitem .ct{background:var(--sunk);border-radius:99px;padding:1px 8px;opacity:1;font-size:12px}
.nitem[aria-current="page"] .ct{background:var(--surface)}
.ngroup{background:transparent;padding:0;border-radius:0;margin-top:14px}
.ngroup>.nitem{font-size:11.5px;text-transform:uppercase;letter-spacing:.7px;color:var(--ink-3);min-height:30px;font-weight:500;font-family:var(--body)}
.ngroup>.nitem:hover{background:transparent;color:var(--ink-2)}
.ngroup>.nitem .msi{font-size:18px}
.ngroup .kids{gap:2px}
.ngroup .kids .nitem{padding-left:14px}

.scope{padding:2px 0 10px}
.scard{padding:6px 8px!important;min-width:220px;border-radius:14px!important}
.scard.cur{border:1px solid color-mix(in srgb, var(--line) 60%, transparent);background:var(--surface)!important}
.scard .ic{width:34px;height:34px;border-radius:10px}
.scard .ic .msi{font-size:19px}
.scard .l{font-size:11px!important}
.scard .v{font-size:14.5px!important}
.scard>.dd{width:26px;height:26px}
</style>`);

/* ---------- Brand: CarDekho colours in the wordmark (no T mark) ---------- */
document.head.insertAdjacentHTML('beforeend', `<style>
.logo svg{display:none}
.logo{padding-left:6px}
.logo b{font-size:27px;font-weight:700;letter-spacing:-.5px;color:var(--ink)}
.logo b .tq{background:linear-gradient(100deg,#F58B5E 0%,#EC6A3C 45%,#D9472A 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
.logo .by strong{color:var(--ink-2);font-weight:500}
.logo .wm{align-items:flex-end}.logo .by{align-self:flex-end;text-align:right}
</style>`);
