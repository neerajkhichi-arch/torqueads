/* =====================================================================
   ReachIQ round 2 (Tanuj + JSW inputs):
   - Audience temperature: Hot / Warm / Warm+Cool mix (Cool only in a mix)
   - One video upload per length; 2–3 min main films and 30–50 s cutdowns
   - Ad sequencing: main film → cutdowns to people who watched 50%
   - Vertical auto-crop of the OEM's 16:9 video needs OEM sign-off
   ===================================================================== */

/* ---------- audience temperature ---------- */
const _pfT = priceFactors;
priceFactors = function(aud, geos){ const f = _pfT(aud, geos); const t = TEMP[S._tempCtx||'warm']||TEMP.warm;
  if (t.price !== 1) f.push({l:`Audience: ${t.label}`, m:t.price, why:t.desc}); return f; };
const _pq = priceQuote; priceQuote = (aud, geos, d) => { const prev = S._tempCtx; S._tempCtx = d?.temp || 'warm';
  try { const q = _pq(aud, geos, d); q.cpm = Object.fromEntries(Object.entries(q.cpm).map(([k,v])=>[k, Math.max(floorCpm(k), v)])); return q; } finally { S._tempCtx = prev; } };
const tempSeg = (path, cur) => `<div class="tempcards">${Object.entries(TEMP).map(([k,t])=>`<button class="opt" data-act="set" data-path="${path}" data-val="${k}" aria-pressed="${(cur||'warm')===k}"><b>${t.label}</b><small>${t.desc}</small><small style="color:var(--ink)">${t.size<1?`~${Math.round(t.size*100)}% of the cohort`:t.size>1?`~${t.size}× the cohort`:'Full cohort'} · price ${t.price>1?'+':t.price<1?'−':'±'}${Math.round(Math.abs(t.price-1)*100)}%</small></button>`).join('')}</div>`;
const _w2t = WIZ_STEPS[2];
WIZ_STEPS[2] = d => { const list = d.audSrc==='saved' ? AUDIENCES : PACKAGES; let i = 0; const k = tempSize(d);
  const body = _w2t(d).replace(/<b>([^<]*)<\/b> in cohort<\/span>/g, (x) => { const a = list[i++]; return a ? `<b>${fmtN(cohortPool(a.aud)*k)}</b> in cohort</span>` : x; });
  return `<div><div class="eyebrow" style="margin-bottom:6px">Audience temperature</div>${tempSeg('draft.temp', d.temp)}</div>` + body; };
/* proposal builder gets the same control */
S.prop.temp = 'warm';
const _pdT = propDraft; propDraft = () => { const d = _pdT(); d.temp = S.prop.temp; return d; };
const _pvT = VIEWS.proposals;
VIEWS.proposals = () => _pvT().replace('<div><div class="eyebrow" style="margin-bottom:6px">Channels</div>', `<div><div class="eyebrow" style="margin-bottom:6px">Audience temperature</div>${tempSeg('prop.temp', S.prop.temp)}</div><div><div class="eyebrow" style="margin-bottom:6px">Channels</div>`);
const _funT = funnelHTML;
funnelHTML = (d, m) => _funT(d, m).replace(/(<span class="rf-k">1 · CarDekho cohort<\/span><b>[^<]*<\/b><small>)/, `$1${(TEMP[d.temp]||TEMP.warm).label} · `);

/* ---------- ad sequencing ---------- */
const SEQ_MAIN = [[120,'2 min film'],[150,'2.5 min film'],[180,'3 min film']];
const _rm0 = reachModel;
reachModel = function(d){ const m = _rm0(d); const r = m.rows.find(x=>x.ch==='youtube');
  if (!r || !d.seq?.on) return m;
  const q = quoteFor(d).cpm.youtube, mainLen = +d.seq.mainLen || 120, share = (+d.seq.mainShare||60)/100;
  const mainCpm = q * 1.2, cutCpm = q * skipCpm(45), c100main = skipC100(mainLen > 150 ? 180 : 120), qm = quartiles(c100main);
  const perPerson = r.perPerson, reachable = r.reachable;
  const mainImps = Math.min(r.budget*share/mainCpm*1000, reachable*perPerson*.5);
  const mainReach = reachable * (1 - Math.exp(-mainImps/(Math.max(1,reachable)*SPREAD)));
  const watched50 = mainReach * qm[1];
  const cutWant = r.budget*(1-share)/cutCpm*1000, cutCap = watched50 * Math.min(perPerson, (+d.seq.cutFreq||6));
  const cutImps = Math.min(cutWant, cutCap);
  Object.assign(r, {imps: mainImps+cutImps, reach: mainReach, freq:(mainImps+cutImps)/Math.max(1,mainReach), cpm:(mainImps*mainCpm+cutImps*cutCpm)/Math.max(1,mainImps+cutImps),
    spend:(mainImps*mainCpm+cutImps*cutCpm)/1000, c100:c100main, quart:qm, views: mainImps*.30 + cutImps*skipC100(45),
    overSupply: r.overSupply || cutWant > cutCap*1.02, maxSpend:(reachable*perPerson*.5*mainCpm + cutCap*cutCpm)/1000,
    seq:{mainLen, mainImps, mainReach, watched50, cutImps, cutFreq: cutImps/Math.max(1,watched50), cutWant, cutCap}});
  m.reach = m.cohort * (1 - m.rows.reduce((a,x)=>a*(1-Math.min(1, x.reach/Math.max(1,m.cohort))), 1));
  m.imps = sum(m.rows.map(x=>x.imps)); m.spend = sum(m.rows.map(x=>x.spend)); m.views = sum(m.rows.map(x=>x.views));
  m.freq = m.imps/Math.max(1,m.reach); m.cpp = m.spend/Math.max(1,m.reach); m.cpm = m.spend/Math.max(1,m.imps)*1000; m.overSupply = m.rows.some(x=>x.overSupply); m.billable = m.spend; m.yt = r;
  return m; };
const seqHTML = (d, m) => { const s = m.yt?.seq; if (!s) return '';
  return `<div class="seqflow"><div><span class="rf-k">Main film · ${(SEQ_MAIN.find(x=>x[0]===s.mainLen)||[0,s.mainLen+' s'])[1]}</span><b>${fmtN(s.mainReach)}</b><small>reached · ${fmtN(s.mainImps)} impressions</small></div><span class="arr">→</span>
    <div><span class="rf-k">Watched 50%</span><b>${fmtN(s.watched50)}</b><small>${pctS(s.watched50/Math.max(1,s.mainReach))} of those reached</small></div><span class="arr">→</span>
    <div><span class="rf-k">Cutdowns (30–50 s)</span><b>${fx(s.cutFreq)}×</b><small>each · ${fmtN(s.cutImps)} impressions${s.cutWant > s.cutCap*1.02 ? ' · <span style="color:var(--bad)">more budget than the 50% pool can absorb</span>' : ''}</small></div></div>`; };
const _estS = estCard;
estCard = (d, o={}) => { const h = _estS(d, o); if (o.compact || !d.seq?.on) return h; return h.replace('<div class="em-grid">', seqHTML(d, reachModel(d)) + '<div class="em-grid">'); };
priceCard = estCard;
const _pdS = proposalDoc;
proposalDoc = () => { const d = propDraft(); const h = _pdS(); return d.seq?.on ? h.replace('<h3>Media plan</h3>', `<h3>Ad sequence</h3>${seqHTML(d, reachModel(d))}<h3>Media plan</h3>`) : h; };

/* channels step: sequencing switch + main film length */
const _w1s = WIZ_STEPS[1];
WIZ_STEPS[1] = d => { d.seq ||= {on:false, mainLen:120, mainShare:60, cutFreq:6}; let h = _w1s(d);
  if (!d.channels.includes('youtube')) return h;
  const box = `<div class="chcard"><h3>${msi('movie','s20')} Ad sequence <span class="muted" style="font-weight:400;font-size:12px">· main film, then cutdowns</span></h3>
    <label class="chk"><input type="checkbox" data-bind="draft.seq.on" data-rr="1" ${d.seq.on?'checked':''}> Run the main film first, then retarget people who watched 50% with 30–50 s cutdowns (price, specs, variants, features)</label>
    ${d.seq.on?`<div class="f"><span>Main film length</span>${seg('draft.seq.mainLen', SEQ_MAIN, d.seq.mainLen)}</div>
    <div class="grid g2"><label class="f">Budget on main film (%)<input type="number" min="20" max="90" step="5" data-bind="draft.seq.mainShare" data-rr="1" value="${d.seq.mainShare}"></label>
    <label class="f">Cutdowns per 50% viewer (target)<input type="number" min="1" max="12" data-bind="draft.seq.cutFreq" data-rr="1" value="${d.seq.cutFreq}"></label></div>
    <p class="muted" style="margin:0;font-size:12.5px">Benchmark: OEM main films see 20–25% full views; the 50% viewers are the sequencing pool. Cutdowns typically run twice a week for 4 weeks.</p>`:''}</div>`;
  return h.replace('<div class="ga4row">', box + '<div class="ga4row">'); };
const _setS = ACT.set; ACT.set = el => { _setS(el); if (el.dataset.path==='draft.seq.mainLen' && S.draft){ S.draft.seq.mainLen = +S.draft.seq.mainLen; render(); } };

/* ---------- one upload per length ---------- */
const RANGE_FOR = len => ({6:[5,7],15:[12,16],20:[17,21],30:[25,31],45:[30,50],120:[90,150],180:[150,190]})[len] || [6,30];
function videoSlots(d){ const f = d.yt?.formats||[]; const out = [];
  if (!d.channels.includes('youtube')) return out;
  if (d.seq?.on){ const L = +d.seq.mainLen||120; out.push({key:'yt:main', label:`Main film · ${(SEQ_MAIN.find(x=>x[0]===L)||[0,L+' s'])[1]}`, range:[Math.max(90,L-30), L+15], use:'Skippable in-stream (sequence step 1)'});
    out.push({key:'yt:cut1', label:'Cutdown 1 · 30–50 s', range:[30,50], use:'Sequence step 2 — e.g. price & variants'}, {key:'yt:cut2', label:'Cutdown 2 · 30–50 s', range:[30,50], use:'Sequence step 2 — e.g. features & specs'}); }
  else if (f.includes('instream') || f.includes('infeed')){ const L = +d.ytLen||15; out.push({key:'yt:skip', label:`Skippable · ${(SKIP_LEN.find(x=>x[0]===L)||[0,L+' s'])[1]}`, range:RANGE_FOR(L), use:[f.includes('instream')&&'Skippable in-stream', f.includes('infeed')&&'In-feed'].filter(Boolean).join(', ')}); }
  if (f.includes('nonskip')) out.push({key:'yt:ns', label:'Non-skippable · up to 15 s', range:[6,15], use:'Non-skippable in-stream'});
  if (f.includes('bumper')) out.push({key:'yt:bump', label:'Bumper · 6 s', range:[5,6.5], use:'Bumper'});
  return out; }
const slotStatus = (d, s) => { const a = d.assets?.[s.key]; if (!a) return {st:'todo', msg:'To upload'};
  if (a.w && Math.abs(a.w/a.h - 16/9)/(16/9) > .04) return {st:'bad', msg:`${a.w}×${a.h} — needs 16:9`};
  if (a.dur && (a.dur < s.range[0]-.5 || a.dur > s.range[1]+.5)) return {st:'bad', msg:`${Math.round(a.dur)} s — needs ${s.range[0]}–${s.range[1]} s`};
  return {st:'ok', msg:`Ready${a.dur?` · ${Math.round(a.dur)} s`:''}`}; };
/* YouTube horizontal placements are handled by the length slots */
const _ns0 = neededShapes; neededShapes = d => { const o = _ns0(d); if (o.h){ o.h = o.h.filter(([ch])=>ch!=='youtube'); if (!o.h.length) delete o.h; } return o; };
const firstYT = d => ['yt:skip','yt:main','yt:ns','yt:bump','yt:cut1'].map(k=>d.assets?.[k]).find(Boolean) || d.assets?.h;
const _af0 = assetFor;
assetFor = (d, shape) => { if (shape==='h') { const a = firstYT(d); return {a: a||null, adapted:false}; }
  const own = (d.assets||{})[shape]; if (own) return {a:own, adapted:false}; const src = firstYT(d); return src ? {a:src, adapted:true} : {a:null, adapted:false}; };
specRows = function(d){ const out=[]; const slots = videoSlots(d);
  slots.forEach(s=>{ const r = slotStatus(d, s); out.push({ch:'youtube', k:s.key, name:s.label, ar:'16:9', size:'1920×1080 MP4', dur:s.range, assets:s.use, st:r.st, msg:r.msg}); });
  d.channels.forEach(ch=>{ const ks = ch==='youtube' ? (d.yt?.formats||[]).filter(k=>k==='shorts') : ch==='meta' ? (d.meta?.placements||[]) : [];
    ks.forEach(k=>{ const sp = SPECS[ch]?.[k], pl = PLACEMENTS[ch]?.[k]; if (!sp||!pl) return; const {a, adapted} = assetFor(d, pl[1]); let st='todo', msg='To upload';
      if (a){ if (adapted && !d.cropOk){ st='bad'; msg='Auto-crop from 16:9 needs OEM sign-off'; }
        else if (!adapted && a.dur && (a.dur < sp[2][0]-.5 || a.dur > sp[2][1]+.5)){ st='bad'; msg=`${Math.round(a.dur)} s — needs ${sp[2][0]}–${sp[2][1]} s`; }
        else { st='ok'; msg = adapted ? 'Cropped from 16:9 · OEM approved' : 'Ready'; } }
      out.push({ch, k, name:pl[0], ar:sp[0], size:sp[1], dur:sp[2], assets:sp[3], st, msg}); }); });
  return out; };
const _w6s = WIZ_STEPS[6];
WIZ_STEPS[6] = d => { const slots = videoSlots(d); const needsCrop = specRows(d).some(r=>r.msg.startsWith('Auto-crop')||r.msg.startsWith('Cropped'));
  const card = slots.length ? `<div class="chcard"><h3>${msi('video_library','s20')} YouTube videos — one upload per length</h3>
    ${slots.map(s=>{ const a = d.assets?.[s.key], r = slotStatus(d, s); return `<div class="slot"><div><b style="font-weight:500">${s.label}</b><small class="muted">${s.use} · 16:9, 1920×1080, ${s.range[0]}–${s.range[1]} s</small></div>
      <span class="pill ${r.st==='ok'?'live':r.st==='bad'?'bad':'limited'}">${esc(r.msg)}</span>
      <label class="btn sm" for="as-${s.key.replace(':','-')}">${a?'Replace':'Upload'}<input id="as-${s.key.replace(':','-')}" type="file" accept="video/*" data-act-change="asset" data-shape="${s.key}" style="display:none"></label>
      ${a?`<button class="linkbtn" data-act="asset-clear" data-shape="${s.key}">Remove</button>`:''}</div>`; }).join('')}</div>` : '';
  const crop = needsCrop ? `<div class="chcard"><label class="chk"><input type="checkbox" data-bind="draft.cropOk" data-rr="1" ${d.cropOk?'checked':''}> The OEM has approved auto-cropping their 16:9 video for vertical placements (Shorts, Reels, Stories). <span class="muted">Without this, upload a purpose-made 9:16 video.</span></label></div>` : '';
  return card + crop + _w6s(d); };

document.head.insertAdjacentHTML('beforeend', `<style>
.tempcards{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.seqflow{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;gap:8px;align-items:center;border:1px dashed var(--line-2);border-radius:12px;padding:10px 12px}
.seqflow>div{display:grid;gap:2px}.seqflow b{font-size:17px;font-variant-numeric:tabular-nums}.seqflow small{font-size:11.5px;color:var(--ink-2)}.seqflow .arr{color:var(--ink-3)}
.slot{display:grid;grid-template-columns:1fr auto auto auto;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line)}.slot small{display:block;font-size:12px}
</style>`);
