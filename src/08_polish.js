/* ---------- Visual polish: modern look, motion, count-up numbers ----------
   Loaded last so it sits on top of every other stylesheet. Respects reduced motion. */
document.head.insertAdjacentHTML('beforeend', `<style>
:root{
  --grad:linear-gradient(135deg,#1A73E8 0%,#5B5CF0 55%,#8B5CF6 100%);
  --grad-soft:linear-gradient(135deg,#EEF4FF 0%,#F1EEFF 100%);
  --e1:0 1px 2px rgba(16,24,40,.05),0 2px 10px rgba(16,24,40,.06);
  --e2:0 10px 28px rgba(16,24,40,.12),0 2px 6px rgba(16,24,40,.06);
  --glow:0 8px 22px rgba(70,90,240,.30);
  --ease:cubic-bezier(.2,.8,.2,1);
  --r:16px;
}
@media (prefers-color-scheme: dark){ :root:not([data-theme="light"]){ --grad-soft:linear-gradient(135deg,#16233D 0%,#221B3D 100%); --e1:0 1px 2px rgba(0,0,0,.4),0 2px 10px rgba(0,0,0,.3); --e2:0 10px 28px rgba(0,0,0,.5); --glow:0 8px 22px rgba(120,130,255,.25);} }
:root[data-theme="dark"]{ --grad-soft:linear-gradient(135deg,#16233D 0%,#221B3D 100%); --e1:0 1px 2px rgba(0,0,0,.4),0 2px 10px rgba(0,0,0,.3); --e2:0 10px 28px rgba(0,0,0,.5); --glow:0 8px 22px rgba(120,130,255,.25); }

body{background:
  radial-gradient(1100px 520px at 105% -8%, rgba(139,92,246,.10), transparent 60%),
  radial-gradient(900px 480px at -8% -6%, rgba(26,115,232,.10), transparent 55%), var(--ground);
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
.btn.pri{background:var(--grad);border:0;color:#fff;box-shadow:0 2px 8px rgba(70,90,240,.25)}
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
.steps button[aria-current="step"] .k,.steps button.done .k{background:var(--grad);color:#fff;box-shadow:0 2px 8px rgba(70,90,240,.3)}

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
