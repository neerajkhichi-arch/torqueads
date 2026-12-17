/* =========================================================
   CHANNELS — take ReachIQ cohorts off-site (YouTube, Meta) and
   onto a partner publisher network + open exchange.
   Loaded after 05_admin.js; extends the wizard, forecast,
   reports, navigation and admin console.
   ========================================================= */
document.head.insertAdjacentHTML('beforeend', `<style>
.chrow{display:inline-flex;gap:4px;align-items:center;margin-left:6px;vertical-align:middle}
.chrow .msi{font-size:16px;color:var(--ink-2)}
.chtag{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;padding:2px 10px 2px 6px;border-radius:99px;border:1px solid var(--line);color:var(--ink);white-space:nowrap}
.chtag .msi{font-size:16px}
.chtag{padding:3px 10px 3px 4px;gap:7px;background:var(--surface);font-weight:500}
.chmono{flex:none;display:inline-grid;place-items:center;min-width:20px;height:20px;padding:0 4px;box-sizing:border-box;border-radius:6px;background:var(--chc);color:#fff;font-size:10.5px;font-weight:700;letter-spacing:.2px;line-height:1}
.chmono.sm{min-width:16px;height:16px;font-size:9px;border-radius:5px;padding:0 3px}
.chlogo{flex:none;height:20px;width:auto;max-width:28px;object-fit:contain}.chlogo.sm{height:16px;max-width:22px}.chlogo.wide{max-width:none;height:15px}.chlogo.wide.sm{height:12px}.chtag.lk{padding:5px 12px}
h3 .chmono,h3 .chlogo,b .chmono,b .chlogo{margin-right:2px}
.chcard{border:1px solid var(--line);border-radius:8px;padding:14px 16px;display:flex;flex-direction:column;gap:10px;background:var(--surface)}
.chcard h3{margin:0;font-family:var(--display);font-size:15px;font-weight:500;display:flex;align-items:center;gap:8px}
.ga4row{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;border-radius:8px;background:var(--surface2, rgba(127,127,127,.08));margin-bottom:6px;font-size:13.5px}
.ga4row .msi{font-size:20px;margin-top:1px}
.flow{display:flex;flex-wrap:wrap;gap:0;border:1px solid var(--line);border-radius:8px;overflow:hidden}
.flow .st{flex:1 1 150px;padding:12px 14px;border-right:1px solid var(--line);display:flex;flex-direction:column;gap:4px;background:var(--surface)}
.flow .st:last-child{border-right:0}
.flow .st .msi{color:var(--accent)}
.flow .st b{font-size:13.5px;font-weight:500}
.flow .st span{font-size:12.5px;color:var(--ink-2)}
.opt.soon{opacity:.6;cursor:default;background:var(--sunk)}.opt.soon .soontag{margin-left:auto;font-size:11px;font-weight:500;color:var(--ink-2);border:1px solid var(--line);border-radius:99px;padding:2px 8px;white-space:nowrap}
.fneed{display:flex;gap:10px;align-items:center;padding:10px 12px;border:1px solid var(--line);border-radius:8px}
.fneed>div{flex:1}.fneed small{display:block;color:var(--ink-2);font-size:12px}
.up{border:1px solid var(--line);border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:8px}
.up label.btn{cursor:pointer}
.previews{display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start}
.pcol{display:flex;flex-direction:column;gap:6px}.pcol.h{flex:1 1 300px;max-width:420px}.pcol.v{flex:0 0 190px}.pcol.f{flex:0 1 280px}
.pv{position:relative;overflow:hidden;border-radius:10px;color:#fff;background:#111}
.pv video,.pv img{position:absolute;inset:0;width:100%;height:100%;display:block}
.pv .ph{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;padding:18px;font-family:var(--display);font-weight:700;font-size:18px;line-height:1.15}
.pv-h{aspect-ratio:16/9;width:100%}
.pv-h .adlab{position:absolute;left:10px;bottom:10px;font-size:11px;background:#000a;padding:2px 6px;border-radius:3px}
.pv-h .skip{position:absolute;right:0;bottom:14px;font-size:12px;background:#000c;padding:6px 12px;border:1px solid #fff5;border-right:0}
.pv-h .ttl{position:absolute;left:0;right:0;top:0;padding:8px 10px;font-size:12.5px;background:linear-gradient(#000a,#0000)}
.pv-h .prog{position:absolute;left:0;bottom:0;height:3px;width:28%;background:#F2B233}
.pv-v{aspect-ratio:9/16;width:190px;border:6px solid #1c1c1f;border-radius:18px}
.pv-v .top{position:absolute;left:10px;top:8px;font-size:12px;font-weight:600;text-shadow:0 1px 2px #0008;right:10px}
.pv-v .top .bar{display:block;height:3px;border-radius:2px;background:#fff9}
.pv-v .side{position:absolute;right:6px;bottom:70px;display:flex;flex-direction:column;gap:10px}
.pv-v .side .msi{font-size:20px;text-shadow:0 1px 2px #0008}
.pv-v .bot{position:absolute;left:0;right:0;bottom:0;padding:8px;background:linear-gradient(#0000,#000b);display:flex;flex-direction:column;gap:6px}
.pv-v .who{display:flex;gap:6px;align-items:center;font-size:11px;padding-right:34px}.pv-v .who b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:80px;font-weight:600}.pv-v .who small{opacity:.8;white-space:nowrap}
.pv-v .av,.pv-f .av{width:22px;height:22px;border-radius:50%;flex:none}
.pv-v .cta{background:#fff;color:#111;border-radius:6px;text-align:center;font-size:12px;font-weight:600;padding:6px}
.pv-f{background:var(--surface);color:var(--ink);border:1px solid var(--line);font-size:12.5px;width:100%;max-width:280px}
.pv-f .hd{display:flex;gap:8px;align-items:center;padding:8px 10px}.pv-f .hd small{display:block;color:var(--ink-2);font-size:11px}
.pv-f .tx{padding:0 10px 8px}
.pv-f .m{position:relative;aspect-ratio:4/5;color:#fff}
.pv-f .ft{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;background:var(--sunk);gap:8px}
.pv-f .ft small{color:var(--ink-2);font-size:11px;display:block}
.pv-f .ft .b{background:var(--line);border-radius:4px;padding:5px 9px;font-weight:500;white-space:nowrap}
.vmock{position:relative;aspect-ratio:16/9;width:100%;max-width:420px;border-radius:8px;overflow:hidden;color:#fff;font-family:var(--display);display:flex;align-items:center;justify-content:center;text-align:center;padding:24px}
.vmock .hl{font-size:22px;font-weight:700;line-height:1.1}
.vmock .adlab{position:absolute;left:10px;bottom:10px;font-size:11px;background:#000a;padding:2px 6px;border-radius:3px;font-family:var(--body)}
.vmock .skip{position:absolute;right:0;bottom:14px;font-size:12px;background:#000c;padding:6px 12px;font-family:var(--body);border:1px solid #fff5;border-right:0}
.vmock .prog{position:absolute;left:0;bottom:0;height:3px;width:28%;background:#F2B233}
.fmock{width:100%;max-width:320px;border:1px solid var(--line);border-radius:8px;background:var(--surface);overflow:hidden;font-size:13px}
.fmock .hd{display:flex;gap:8px;align-items:center;padding:10px}
.fmock .av{width:32px;height:32px;border-radius:50%;flex:none}
.fmock .hd small{display:block;color:var(--ink-2);font-size:11.5px}
.fmock .tx{padding:0 10px 10px;color:var(--ink)}
.fmock .img{aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;color:#fff;font-family:var(--display);font-weight:700;font-size:22px;padding:24px;text-align:center}
.fmock .ft{display:flex;justify-content:space-between;align-items:center;padding:10px;background:var(--sunk);gap:8px}
.fmock .ft small{color:var(--ink-2);font-size:11px;display:block}
.fmock .ft .b{background:var(--line);border-radius:4px;padding:6px 10px;font-weight:500;white-space:nowrap}
</style>`);

/* ---------- channel catalogue ---------- */
const CH = {
  owned:  {name:'ReachIQ sites',      icon:'language',      desc:'CarDekho, BikeDekho and ZigWheels — our own pages, first-party cohorts, full control.', color:'var(--c1)'},
  youtube:{name:'YouTube',           icon:'smart_display', desc:'Your cohort becomes a GA4 audience automatically and reaches YouTube through the GA4 360 → Google Ads link — nothing is uploaded. Runs as Demand Gen: in-stream, Shorts and feeds.', color:'var(--c2)'},
  meta:   {name:'Meta',              icon:'diversity_3',   desc:'Facebook and Instagram via Custom Audiences built from the same consented cohorts.', color:'var(--c3)'},
  network:{name:'Publisher network', icon:'hub',           desc:'Partner blogs and sites running the ReachIQ tag, plus the open exchange via OpenRTB.', color:'var(--c4)'},
};
const CH_ORDER = ['youtube','meta','owned','network'];
const LIVE_CH = ['youtube','meta'];   // ReachIQ sites and the publisher network come in a later phase
const OFFSITE = {
  consent:.58,        // share of cohort users who consented to off-site ad personalisation
  identifiable:.46,   // share with a hashed email / phone on file (logged-in, lead, app)
  idSync:.38,         // share recognised on partner sites via ReachIQ ID sync
  match:{youtube:.52, meta:.61},
  googleMatch:.72,    // share of consented GA4 visitors Google can recognise on YouTube (signed-in)
  minList:{youtube:1000, meta:10000},   // Google won't serve lists under ~1,000; ReachIQ rule for Meta uploads
  perUser:{youtube:7, meta:9, network:12},    // monthly ad opportunities per matched user
  media:{youtube:80, meta:40, network:70, exchange:48},  // ₹ CPM, 2026 P75 buying cost
  dataFee:40,          // ₹ CPM ReachIQ audience fee on off-site delivery
  mgmt:.15,            // managed-service fee on media
  minMatched:10000,
};
const NET_CATS = ['Auto','Finance','Tech','Travel','Lifestyle','News','Sports','Parenting'];
const NET_PUBS = [
  {id:'p01', name:'MotorHead Journal',  domain:'motorheadjournal.example', cat:'Auto',      uv:1.9e6, pv:7.4e6,  safety:96, status:'Live',    share:.70, since:sd('2026-04-02'), ctx:.62},
  {id:'p02', name:'Two Wheel Tales',    domain:'twowheeltales.example',    cat:'Auto',      uv:1.1e6, pv:4.2e6,  safety:94, status:'Live',    share:.70, since:sd('2026-05-11'), ctx:.58},
  {id:'p03', name:'EV Pulse India',     domain:'evpulse.example',          cat:'Auto',      uv:0.6e6, pv:2.1e6,  safety:98, status:'Live',    share:.72, since:sd('2026-06-20'), ctx:.66},
  {id:'p04', name:'MoneyMint',          domain:'moneymint.example',        cat:'Finance',   uv:3.2e6, pv:11.8e6, safety:95, status:'Live',    share:.68, since:sd('2026-03-15'), ctx:.18},
  {id:'p05', name:'Gadget Gully',       domain:'gadgetgully.example',      cat:'Tech',      uv:4.4e6, pv:15.5e6, safety:92, status:'Live',    share:.65, since:sd('2026-02-08'), ctx:.09},
  {id:'p06', name:'Trip With Tia',      domain:'tripwithtia.example',      cat:'Travel',    uv:1.4e6, pv:4.9e6,  safety:97, status:'Live',    share:.70, since:sd('2026-05-30'), ctx:.14},
  {id:'p07', name:'Desi Road Trips',    domain:'desiroadtrips.example',    cat:'Travel',    uv:0.8e6, pv:2.6e6,  safety:95, status:'Live',    share:.70, since:sd('2026-07-04'), ctx:.31},
  {id:'p08', name:'Urban Home & Style', domain:'urbanhomestyle.example',   cat:'Lifestyle', uv:2.6e6, pv:8.3e6,  safety:93, status:'Live',    share:.65, since:sd('2026-04-19'), ctx:.05},
  {id:'p09', name:'Metro Morning News', domain:'metromorning.example',     cat:'News',      uv:6.8e6, pv:31.0e6, safety:84, status:'Live',    share:.60, since:sd('2026-01-27'), ctx:.04},
  {id:'p10', name:'Cricket Corner',     domain:'cricketcorner.example',    cat:'Sports',    uv:5.1e6, pv:22.4e6, safety:90, status:'Live',    share:.62, since:sd('2026-03-03'), ctx:.03},
  {id:'p11', name:'Parent Pages',       domain:'parentpages.example',      cat:'Parenting', uv:1.2e6, pv:3.8e6,  safety:98, status:'Live',    share:.70, since:sd('2026-06-02'), ctx:.06},
  {id:'p12', name:'Torque & Tyres',     domain:'torquetyres.example',      cat:'Auto',      uv:0.4e6, pv:1.3e6,  safety:91, status:'In review', share:.70, since:sd('2026-09-18'), ctx:.70},
  {id:'p13', name:'Byte Street',        domain:'bytestreet.example',       cat:'Tech',      uv:0.9e6, pv:3.1e6,  safety:0,  status:'In review', share:.65, since:sd('2026-09-21'), ctx:.08},
];
const EXCHANGE = {name:'Open exchange (OpenRTB)', sites:'40,000+ sites and apps in India (sample)', imps:1.4e9, cpm:48};
const SSPS = [
  ['Google Ad Manager (AdX)', 'OpenRTB 2.6 · Authorized Buyers seat', 'Planned', '620M'],
  ['PubMatic',                'OpenRTB 2.6',                          'Planned', '310M'],
  ['Magnite',                 'OpenRTB 2.6',                          'Planned', '240M'],
  ['InMobi Exchange',         'OpenRTB 2.5 · in-app',                 'Planned', '230M'],
];
const netLive = () => NET_PUBS.filter(p=>p.status==='Live');
/* Channel badge: the official logo when src/brand/<channel>.svg|png exists (BRAND_LOGOS, injected by build.py),
   else a neutral monogram in the platform colour. We don't redraw trademarked logos. */
const CH_MONO = {youtube:['YT','#E5322D'], meta:['M','#0866FF'], owned:['CD','#2457D6'], network:['PN','#5B6472']};
const WIDE_LOGO = {meta:1};   // Meta only ships the full lockup (symbol + wordmark): show it whole, never cropped
const chBadge = (ch, sm) => { const L = (typeof BRAND_LOGOS!=='undefined') && BRAND_LOGOS[ch];
  if (L) return `<img class="chlogo${sm?' sm':''}${WIDE_LOGO[ch]?' wide':''}" src="${L}" alt="${WIDE_LOGO[ch]?(CH[ch]||{}).name||'':''}"${WIDE_LOGO[ch]?'':' aria-hidden="true"'}>`;
  const [t, c] = CH_MONO[ch] || ['•', '#5B6472']; return `<span class="chmono${sm?' sm':''}" style="--chc:${c}" aria-hidden="true">${t}</span>`; };
const chIcons = c => `<span class="chrow" title="${(c.channels||['owned']).map(x=>CH[x].name).join(', ')}">${(c.channels||['owned']).map(x=>chBadge(x, 1)).join('')}</span>`;
const chFull = ch => (typeof BRAND_LOGOS!=='undefined') && (BRAND_LOGOS[ch+'_full'] || (WIDE_LOGO[ch] && BRAND_LOGOS[ch]));
const chTag = ch => chFull(ch) ? `<span class="chtag lk" title="${CH[ch].name}"><img class="chlogo wide" src="${chFull(ch)}" alt="${CH[ch].name}"></span>` : `<span class="chtag">${chBadge(ch)}${CH[ch].name}</span>`;

/* ---------- existing sample campaigns get channels ---------- */
const CH_SEED = {
  'C-1041':{channels:['youtube','meta'], split:{youtube:60,meta:40}},
  'C-1042':{channels:['meta'], split:{meta:100}},
  'C-1043':{channels:['meta'], split:{meta:100}},
  'C-1044':{channels:['youtube','meta'], split:{youtube:50,meta:50}},
  'C-1045':{channels:['meta'], split:{meta:100}},
  'C-1046':{channels:['youtube'], split:{youtube:100}, yt:{formats:['instream','shorts']}},
  'C-1047':{channels:['meta'], split:{meta:100}},
  'C-1039':{channels:['youtube','meta'], split:{youtube:40,meta:60}},
};
CAMPAIGNS.forEach(c=>{ Object.assign(c, {channels:['youtube','meta'], split:{youtube:50,meta:50}, yt:{formats:['instream','bumper']}, meta:{platforms:['fb','ig'],placements:['feed','reels']}, net:{cats:['Auto'],exchange:false,safety:'strict'}}, CH_SEED[c.id]||{}); });

/* ---------- reach & forecast per channel ---------- */
const PPDR = () => (typeof LIVE!=='undefined' && LIVE.PPD_REACH) || 1;   // visitors → people
const cohortPool = aud => estimateAudience(aud, ['cd','bd','zw']).users;
function effSplit(d){
  const chs = d.channels||['owned']; const raw = chs.map(ch=>Math.max(0, +(d.split?.[ch])||0)); const tot = sum(raw);
  const out = {}; chs.forEach((ch,i)=> out[ch] = tot ? raw[i]/tot : 1/chs.length); return out;
}
function chAudience(ch, d){
  // cohort is counted in visitors; platforms match and reach people, so convert before matching
  const pool = cohortPool(d.audience) * PPDR();
  if (ch==='owned') return estimateAudience(d.audience, d.sites?.length? d.sites : ['cd','bd','zw']).users;
  if (ch==='youtube') return pool * OFFSITE.consent * OFFSITE.googleMatch;   // GA4 audience: every consented visitor, no login needed
  if (ch==='meta') return pool * OFFSITE.consent * OFFSITE.identifiable * OFFSITE.match[ch];
  // network: cohort users recognised on partner sites + contextual auto-intent readers
  const cats = d.net?.cats?.length ? d.net.cats : NET_CATS;
  const pubs = netLive().filter(p=>cats.includes(p.cat));
  const recognised = pool * OFFSITE.consent * OFFSITE.idSync * (sum(pubs.map(p=>p.uv))/sum(netLive().map(p=>p.uv))) * (d.net?.exchange? 2.1 : 1);
  const contextual = sum(pubs.map(p=>p.uv*p.ctx)) * .25;
  return recognised + contextual;
}
function chCpm(ch, d){
  if (ch==='youtube'||ch==='meta') return OFFSITE.media[ch]*(1+OFFSITE.mgmt) + OFFSITE.dataFee;
  if (ch==='network') return (d.net?.exchange ? (OFFSITE.media.network+OFFSITE.media.exchange)/2 : OFFSITE.media.network) + OFFSITE.dataFee*.5;
  return d.model==='CPM' ? d.bid : 250;
}
function forecastChannels(d){
  ensureDraftChannels(d); const sp = effSplit(d); const days = Math.max(1, Math.round((new Date(d.end)-new Date(d.start))/DAY)+1);
  const rows = (d.channels||['owned']).map(ch=>{
    const budget = d.budget * sp[ch];
    if (ch==='owned'){ const f = forecast(Object.assign({}, d, {budget})); return {ch, users:f.users, avail:f.availMonthly*days/30, imps:f.estImps, reach:f.estReach, budget, cpm: f.estImps? budget/f.estImps*1000 : 0, ok:f.ok, canDeliver:f.canDeliver}; }
    const users = chAudience(ch, d); const cpm = chCpm(ch, d);
    const avail = users * OFFSITE.perUser[ch] * days/30;
    const want = budget/cpm*1000; const imps = Math.min(want, avail*.6);
    const reach = Math.min(users*.85, imps/Math.max(2.2, Math.min(d.freq.n*days*.12, 6)));
    const ok = ch==='network' ? users>=K_ANON : users>=OFFSITE.minList[ch];
    return {ch, users, avail, imps, reach, budget, cpm, ok, canDeliver: want <= avail*.6*1.02};
  });
  const pool = Math.max(cohortPool(d.audience), ...rows.map(r=>r.users));
  const union = pool * (1 - rows.reduce((a,r)=>a*(1-clamp(r.reach/pool,0,1)), 1));
  return {rows, reach: union, imps: sum(rows.map(r=>r.imps)), days};
}

/* ---------- GA4 audiences (YouTube) ---------- */
const GA4_PROPS = [['cd','CarDekho','151299973',37],['bd','BikeDekho','346078998',22],['zw','ZigWheels','—',18]];  // [site, name, property, ReachIQ audiences in use]
const GA4_LIMIT = 400;
const ga4Key = name => 'ReachIQ | ' + String(name||'').toLowerCase().replace(/[^a-z0-9₹]+/g,'-').replace(/^-|-$/g,'');
const GA4_READY = new Set();            // filled below: packages + saved audiences are kept warm
const ga4State = d => { const k = ga4Key(d.audienceName); const custom = d.audienceName==='Custom audience' || d.audSrc==='custom';
  return {key:k, ready: !custom && GA4_READY.has(k)}; };
function ga4Card(d){ const g = ga4State(d); const sites = (d.sites?.length? d.sites : ['cd','bd','zw']).map(s=>SITES[s].name).join(' · ');
  return `<div class="ga4row"><span class="msi" style="color:${g.ready?'var(--good, #188038)':'var(--warn, #b06000)'}">${g.ready?'check_circle':'hourglass_top'}</span>
    <div><b style="font-weight:500">Google audience: ${esc(g.key)}</b><div class="muted" style="font-size:12.5px">${g.ready
      ? `Ready on YouTube · GA4 audience on ${sites}, shared to ReachIQ's Google Ads account`
      : `Will be created in GA4 automatically when you launch (${sites}). Fills from that moment — usually ready in 24–48 h; the YouTube line starts as soon as it passes ~1,000 users.`}</div></div></div>`; }

/* ---------- wizard: Channels step replaces Websites ---------- */
WIZ[1] = 'Channels';
WIZ[3] = 'Locations';   // only geography until our own sites (page inventory) launch
const _newDraft = newDraft;
newDraft = (extra={}) => Object.assign(_newDraft({}), {
  channels:['youtube','meta'], split:{youtube:55,meta:45},
  yt:{formats:['instream','bumper']}, meta:{platforms:['fb','ig'],placements:['feed','reels']},
  net:{cats:['Auto','Finance'], exchange:false, safety:'strict'}, offsite:{headline:'', primary:'Built for every road. Meet the new Terrain.'} }, extra);
function ensureDraftChannels(d){ d.channels = (d.channels||[]).filter(c=>LIVE_CH.includes(c)); if (!d.channels.length) d.channels = LIVE_CH.slice(); d.split ||= {owned:100}; d.yt ||= {formats:['instream']}; d.meta ||= {platforms:['fb','ig'],placements:['feed']}; d.net ||= {cats:['Auto'],exchange:false,safety:'strict'}; d.offsite ||= {primary:''};
  d.channels.forEach(ch=>{ if (!(+d.split[ch]>0)) d.split[ch] = ch==='owned'?60:20; }); }

WIZ_STEPS[1] = d => { ensureDraftChannels(d); const has = ch => d.channels.includes(ch);
  const card = ch => { const u = chAudience(ch, d); if (!LIVE_CH.includes(ch)) return `<div class="opt soon" aria-disabled="true"><b style="display:flex;gap:8px;align-items:center">${chBadge(ch)}${CH[ch].name}<span class="soontag">Coming later</span></b><small>${CH[ch].desc}</small></div>`; return `<button class="opt" data-act="toggle" data-path="draft.channels" data-val="${ch}" aria-pressed="${has(ch)}"><b style="display:flex;gap:8px;align-items:center">${chBadge(ch)}${CH[ch].name}</b><small>${CH[ch].desc}</small><small style="color:var(--ink)">${fmtN(u)} reachable in this audience</small></button>`; };
  return `<p class="muted" style="margin:0">Reach your audience on YouTube and Meta. Our own sites and partner publishers will be added in a later phase. Your audience list is never shared with you or other advertisers; ReachIQ runs the off-site buys in its own managed accounts.</p>
  <div class="opt-grid">${CH_ORDER.map(card).join('')}</div>
  ${has('owned')?`<div class="chcard"><h3>${msi('language','s20')} ReachIQ sites</h3>${chips('draft.sites',Object.values(SITES).map(s=>[s.id,`${s.name} <span class="muted">· ${fmtN(s.uv)} users</span>`]),d.sites)}</div>`:''}
  ${has('youtube')?`<div class="chcard"><h3>${msi('smart_display','s20')} YouTube formats</h3>${chips('draft.yt.formats',[['instream','Skippable in-stream'],['nonskip','Non-skippable (≤15 s)'],['bumper','Bumper (6 s)'],['shorts','Shorts'],['infeed','In-feed']],d.yt.formats)}<p class="muted" style="margin:0;font-size:12.5px">${ga4Card(d)}Bought as a Demand Gen campaign in ReachIQ's Google Ads account; Google places the ads across the YouTube surfaces you select.</p>${''}</div>`:''}
  ${has('meta')?`<div class="chcard"><h3>${msi('diversity_3','s20')} Meta placements</h3>${chips('draft.meta.platforms',[['fb','Facebook'],['ig','Instagram']],d.meta.platforms)}${chips('draft.meta.placements',[['feed','Feed'],['stories','Stories'],['reels','Reels']],d.meta.placements)}</div>`:''}
  ${has('network')?`<div class="chcard"><h3>${msi('hub','s20')} Publisher network</h3><div class="f"><span>Content categories</span>${chips('draft.net.cats',NET_CATS.map(c=>[c,`${c} <span class="muted">· ${netLive().filter(p=>p.cat===c).length}</span>`]),d.net.cats)}</div>
     <label class="chk" for="net-ex"><input id="net-ex" type="checkbox" data-bind="draft.net.exchange" data-rr="1" ${d.net.exchange?'checked':''}> Also buy the open exchange (OpenRTB) — ${EXCHANGE.sites}</label>
     <div class="row"><span class="muted" style="font-size:13px">Brand safety</span>${seg('draft.net.safety',[['strict','Strict'],['standard','Standard']],d.net.safety)}</div></div>`:''}
  ${(has('youtube')||has('meta'))?`<div class="note">Off-site reach counts only users who <b>allowed ad personalisation</b> (${pct(OFFSITE.consent,0)} of the cohort). <b>YouTube</b> reaches them through GA4 audiences — any consented visitor Google recognises, no login needed. <b>Meta</b> needs a hashed email or phone (${pct(OFFSITE.identifiable,0)}) and its match rate. Minimum ${fmtN(OFFSITE.minList.youtube)} users on YouTube, ${fmtN(OFFSITE.minList.meta)} on Meta.</div>`:''}`;
};
ACT.wiz = el => { const i=+el.dataset.i; if (i<0||i>=WIZ.length) return; const d=S.draft; ensureDraftChannels(d);
  if (S.wiz===1 && i>1){ if (!d.channels.length){ toast('Choose at least one channel'); return; } if (d.channels.includes('owned') && !d.sites.length){ toast('Pick at least one ReachIQ site, or turn ReachIQ sites off'); return; } if (d.channels.includes('network') && !d.net.cats.length && !d.net.exchange){ toast('Pick at least one publisher category'); return; } }
  S.wiz=i; render(); };

/* Inventory step: owned-site pages only */
const _inv = WIZ_STEPS[3];
WIZ_STEPS[3] = d => { ensureDraftChannels(d); const offs = d.channels.filter(c=>c!=='owned');
  const offNote = offs.length ? `<div class="note">Off-site placements (${offs.map(c=>CH[c].name).join(', ')}) are set in the Channels step. Geography below applies to every channel.</div>` : '';
  if (!d.channels.includes('owned')) return offNote + `<div><div class="eyebrow" style="margin-bottom:6px">Geography <span class="muted" style="font-weight:400">(none selected = all India)</span></div>${chips('draft.geos',GEOS.map(g=>[g,g]),d.geos)}</div>`;
  return offNote + _inv(d); };

/* Budget step: add channel split */
const _bud = WIZ_STEPS[4];
const _freq = WIZ_STEPS[5];
// Off-site only (YouTube / Meta): no pricing model, bid or sponsorship fee — platforms are bought on CPM
function budgetOffsite(d){ d.model='CPM'; const days=Math.max(1,Math.round((new Date(d.end)-new Date(d.start))/DAY)+1);
  return `<div class="grid g2"><label class="f" for="d-bud">Total campaign budget (₹)<input id="d-bud" type="number" min="10000" step="10000" data-bind="draft.budget" data-live="fc" value="${d.budget}"></label>
    <label class="f" for="d-daily">Daily budget cap (₹)<input id="d-daily" type="number" min="0" step="1000" data-bind="draft.daily" data-live="fc" value="${d.daily}"></label>
    <label class="f" for="d-start">Start<input id="d-start" type="date" data-bind="draft.start" data-rr="1" value="${d.start}"></label>
    <label class="f" for="d-end">End<input id="d-end" type="date" data-bind="draft.end" data-rr="1" value="${d.end}"></label></div>
    <div class="note">Even pacing target: <b>${fmtINRx(d.budget/days)}/day</b> over ${days} days. YouTube and Meta are bought on CPM in ReachIQ's accounts; delivery stops automatically when spend reaches the total budget.</div>`; }
WIZ_STEPS[5] = d => { ensureDraftChannels(d); if (d.channels.includes('owned')) return _freq(d);
  return `<div class="opt-grid">${[[1,'1 per person / day','Best for launches'],[3,'3 per person / day','Balance of reach and recall'],[2,'2 per person / week','Light-touch, always-on']].map(([n,l,t])=>{ const per = l.includes('week')?'week':'day'; return `<button class="opt" data-act="freq" data-n="${n}" data-per="${per}" aria-pressed="${d.freq.n===n&&d.freq.per===per}"><b>${l}</b><small>${t}</small></button>`; }).join('')}</div>
     <div class="grid g2"><label class="f" for="d-fn">Custom cap — impressions<input id="d-fn" type="number" min="1" max="50" data-bind="draft.freq.n" data-rr="1" value="${d.freq.n}"></label>
     <label class="f" for="d-fp">per<select id="d-fp" data-bind="draft.freq.per" data-rr="1"><option value="day" ${d.freq.per==='day'?'selected':''}>day</option><option value="week" ${d.freq.per==='week'?'selected':''}>week</option></select></label></div>
     <div class="note">The cap is set on each platform where the campaign type supports it. Where it doesn't, YouTube and Meta manage frequency automatically.</div>`; };
WIZ_STEPS[4] = d => { ensureDraftChannels(d); const sp = effSplit(d);
  const split = d.channels.length>1 ? `<div class="chcard"><h3>${msi('donut_large','s20')} Budget split by channel</h3>
    <div class="tbl-wrap"><table><thead><tr><th>Channel</th><th class="n">Share (%)</th><th class="n">Budget</th><th class="n">Buying CPM</th></tr></thead><tbody>
    ${d.channels.map(ch=>`<tr><td>${chTag(ch)}</td><td class="n"><input type="number" min="0" max="100" id="sp-${ch}" aria-label="${CH[ch].name} share" value="${Math.round((+d.split[ch]||0))}" data-bind="draft.split.${ch}" data-live="fc" data-rr="1" style="width:90px;text-align:right;height:34px"></td><td class="n">${fmtINR(d.budget*sp[ch])}</td><td class="n">₹${Math.round(chCpm(ch,d))}</td></tr>`).join('')}</tbody></table></div>
    <p class="muted" style="margin:0;font-size:12.5px">Shares are normalised to 100%. Off-site CPM = platform media + ${pct(OFFSITE.mgmt,0)} management fee + ₹${OFFSITE.dataFee} ReachIQ audience fee. ${d.channels.includes('owned')&&d.model!=='CPM'&&d.model!=='Sponsorship'?`Your ${d.model} price applies to ReachIQ sites; off-site channels are bought on CPM and reported against the same goal.`:''}</p></div>` : '';
  return (d.channels.includes('owned') ? _bud(d) : budgetOffsite(d)) + split; };

/* Creative step: ad formats per channel (horizontal 16:9, vertical 9:16, feed 4:5 / 1:1) */
const _cr = WIZ_STEPS[6];
const SHAPES = {
  h: {label:'Horizontal video · 16:9', spec:'1920×1080 MP4. 15–30 s works best; bumpers are 6 s.', accept:'video/*', ratios:[16/9], icon:'crop_landscape'},
  v: {label:'Vertical video · 9:16', spec:'1080×1920 MP4 (or an image for Stories). 15–30 s works best. Keep text and logo in the middle; the top and bottom are covered by app buttons.', accept:'video/*,image/*', ratios:[9/16], icon:'crop_portrait'},
  f: {label:'Feed · 4:5 or 1:1', spec:'1080×1350 or 1080×1080, image or MP4.', accept:'image/*,video/*', ratios:[4/5,1], icon:'crop_square'},
};
const PLACEMENTS = {
  youtube: {instream:['Skippable in-stream','h','Skippable after 5 s, before or during videos'], nonskip:['Non-skippable in-stream','h','Up to 15 s, can’t be skipped'], bumper:['Bumper','h','6 s, non-skippable'], infeed:['In-feed','h','In search and home feed, with headline'], shorts:['Shorts','v','Full-screen vertical, between Shorts']},
  meta: {feed:['Feed','f','Facebook and Instagram feeds'], reels:['Reels','v','Full-screen vertical, sound on'], stories:['Stories','v','Full-screen vertical, between Stories']},
};
function neededShapes(d){ const out = {}; // shape -> [[channel, placementKey]]
  if (d.channels.includes('youtube')) (d.yt.formats||[]).forEach(k=>{ const p=PLACEMENTS.youtube[k]; if(p) (out[p[1]] ||= []).push(['youtube',k]); });
  if (d.channels.includes('meta')) (d.meta.placements||[]).forEach(k=>{ const p=PLACEMENTS.meta[k]; if(p) (out[p[1]] ||= []).push(['meta',k]); });
  return out; }
function assetFor(d, shape){ const a=(d.assets||{})[shape]; if (a) return {a, adapted:false};
  const fb = shape==='h' ? null : (d.assets||{}).h; // no vertical / feed file: we adapt the horizontal one
  return fb ? {a:fb, adapted:true} : {a:null, adapted:false}; }
function media(a, cr, fit){ if (!a) return `<div class="ph" style="background:linear-gradient(140deg,${cr.c1},${cr.c2})"><span>${esc(cr.headline)}</span></div>`;
  return a.type.startsWith('video') ? `<video src="${a.url}" muted autoplay loop playsinline style="object-fit:${fit||'cover'}"></video>` : `<img src="${a.url}" alt="${esc(cr.headline)}" style="object-fit:${fit||'cover'}">`; }
function ytH(cr, a, k){ return `<div class="pv pv-h">${media(a,cr)}<span class="adlab">Ad · ${k==='bumper'?'0:06':'0:15'}</span>${['bumper','nonskip'].includes(k)?'':'<span class="skip">Skip ▸</span>'}${k==='infeed'?`<span class="ttl">${esc(cr.headline)}</span>`:''}<span class="prog"></span></div>`; }
function vert(cr, a, ch, k){ const yt = ch==='youtube';
  return `<div class="pv pv-v">${media(a,cr)}<div class="top">${yt?'Shorts':(k==='stories'?'<span class="bar"></span>':'Reels')}</div>
    <div class="side">${['favorite','chat_bubble','send'].map(i=>`<span class="msi">${i}</span>`).join('')}</div>
    <div class="bot"><div class="who"><span class="av" style="background:linear-gradient(140deg,${cr.c1},${cr.c2})"></span><b>${esc(advName(S.advId))}</b><small>Sponsored</small></div><div class="cta">${esc(cr.cta)}</div></div></div>`; }
function feed(cr, a, text){ return `<div class="pv pv-f"><div class="hd"><span class="av" style="background:linear-gradient(140deg,${cr.c1},${cr.c2})"></span><span><b>${esc(advName(S.advId))}</b><small>Sponsored</small></span></div><div class="tx">${esc(text||cr.sub)}</div><div class="m">${media(a,cr)}</div><div class="ft"><span><small>${esc((cr.url||'').replace(/^https?:\/\//,'').split('/')[0])}</small>${esc(cr.sub)}</span><span class="b">${esc(cr.cta)}</span></div></div>`; }
function shapeCheck(sh, a){ if (!a || !a.w) return '';
  const r = a.w/a.h, ok = SHAPES[sh].ratios.some(x=>Math.abs(r-x)/x < .04);
  const dur = a.dur ? ` · ${Math.round(a.dur)} s` : '';
  return ok ? `<span class="pill live">${a.w}×${a.h}${dur}</span>` : `<span class="pill limited">${a.w}×${a.h}${dur} · wrong shape, will be cropped</span>`; }
WIZ_STEPS[6] = d => { ensureDraftChannels(d); d.assets ||= {}; const cr=d.creative;
  const owned = d.channels.includes('owned'); const need = neededShapes(d); const shapes = Object.keys(SHAPES).filter(s=>need[s]);
  let base = _cr(d);
  if (!owned){ // no banner or site preview when our sites are not a channel
    base = base.replace(/<label class="f" for="cr-file">[\s\S]*?<\/label>/, '');
    base = base.replace(/<div class="grid g2" style="gap:6px"><label class="f" for="cr-c1">[\s\S]*?<\/label><\/div>/, '');
    base = base.replace('utm_source=reachiq&amp;utm_medium=display', 'utm_source={youtube|meta}&amp;utm_medium=paid_video');
    const i = base.indexOf('<div class="stack"><div class="eyebrow">Preview on');
    base = base.slice(0, i) + `<div class="stack"><div class="eyebrow">Formats this campaign needs</div>${shapes.length? shapes.map(s=>`<div class="fneed">${msi(SHAPES[s].icon,'s20')}<div><b>${SHAPES[s].label}</b><small>${need[s].map(([ch,k])=>CH[ch].name+' '+PLACEMENTS[ch][k][0]).join(' · ')}</small></div>${(d.assets[s])?'<span class="pill live">Uploaded</span>':'<span class="pill limited">To upload</span>'}</div>`).join('') : '<p class="muted">Pick YouTube formats or Meta placements in the Channels step.</p>'}</div></div>`;
  }
  if (!shapes.length) return base;
  const uploads = shapes.map(s=>{ const a=d.assets[s]; const fb = !a && s!=='h' && d.assets.h;
    return `<div class="up">
      <div class="row" style="gap:8px">${msi(SHAPES[s].icon,'s20')}<b style="font-weight:500">${SHAPES[s].label}</b><span style="flex:1"></span>${a?shapeCheck(s,a):(fb?'<span class="pill limited">Will adapt your 16:9 video</span>':'')}</div>
      <small class="muted">Used for: ${need[s].map(([ch,k])=>CH[ch].name+' '+PLACEMENTS[ch][k][0]).join(', ')}. ${SHAPES[s].spec}</small>
      <div class="row" style="gap:8px"><label class="btn sm" for="as-${s}">${a?'Replace file':'Upload file'}<input id="as-${s}" type="file" accept="${SHAPES[s].accept}" data-act-change="asset" data-shape="${s}" style="display:none"></label>${a?`<span class="muted" style="font-size:12.5px">${esc(a.name)}</span><button class="linkbtn" data-act="asset-clear" data-shape="${s}">Remove</button>`:''}</div></div>`; }).join('');
  const prev = [];
  if (d.channels.includes('youtube')) (d.yt.formats||[]).forEach(k=>{ const p=PLACEMENTS.youtube[k]; if(!p) return; const {a}=assetFor(d,p[1]);
    prev.push(`<div class="pcol ${p[1]}"><span class="eyebrow">YouTube ${p[0]}</span>${p[1]==='v'?vert(cr,a,'youtube',k):ytH(cr,a,k)}<small class="muted">${p[2]}</small></div>`); });
  if (d.channels.includes('meta')) (d.meta.placements||[]).forEach(k=>{ const p=PLACEMENTS.meta[k]; if(!p) return; const {a}=assetFor(d,p[1]);
    prev.push(`<div class="pcol ${p[1]}"><span class="eyebrow">Meta ${p[0]}</span>${p[1]==='v'?vert(cr,a,'meta',k):feed(cr,a,d.offsite.primary)}<small class="muted">${p[2]}</small></div>`); });
  const missingV = need.v && !d.assets.v, missingF = need.f && !d.assets.f;
  return base + `<div class="chcard"><h3>${msi('movie','s20')} Video and social formats</h3>
    <p class="muted" style="margin:0;font-size:13px">Upload one file per shape. Each is reused for every placement that needs that shape.</p>
    <div class="grid g2" style="align-items:start"><div class="stack" style="gap:12px">${uploads}
      ${d.channels.includes('meta')?`<label class="f" for="os-pt">Primary text (Meta)<textarea id="os-pt" maxlength="200" data-bind="draft.offsite.primary" data-live="1">${esc(d.offsite.primary)}</textarea></label>`:''}
      ${(missingV||missingF)?`<div class="note warn">${[missingV&&'vertical 9:16',missingF&&'feed 4:5'].filter(Boolean).join(' and ')} not uploaded: we'll centre-crop your horizontal video${d.assets.h?'':' once it is uploaded'}. A purpose-made vertical cut usually performs better on Shorts and Reels.</div>`:''}
      <p class="muted" style="margin:0;font-size:12.5px">Headline, call to action and landing page come from above. YouTube and Meta review every ad against their own policies before it runs.</p></div>
    <div class="previews">${prev.join('')}</div></div></div>`; };
ACT_CHANGE.asset = el => { const f=el.files[0]; if(!f) return; const s=el.dataset.shape; const url=URL.createObjectURL(f);
  const a = {name:f.name, type:f.type||'video/mp4', url}; const done=()=>{ S.draft.assets[s]=a; render(); };
  if (a.type.startsWith('video')){ const v=document.createElement('video'); v.preload='metadata'; v.onloadedmetadata=()=>{ a.w=v.videoWidth; a.h=v.videoHeight; a.dur=v.duration; done(); }; v.onerror=done; v.src=url; }
  else { const im=new Image(); im.onload=()=>{ a.w=im.naturalWidth; a.h=im.naturalHeight; done(); }; im.onerror=done; im.src=url; } };
ACT['asset-clear'] = el => { const s=el.dataset.shape; const a=S.draft.assets?.[s]; if (a) URL.revokeObjectURL(a.url); delete S.draft.assets[s]; render(); };

/* Review step: add channels */
const _rev = WIZ_STEPS[7];
WIZ_STEPS[7] = d => { ensureDraftChannels(d); const fc=forecastChannels(d); const sp=effSplit(d);
  return `<div class="chcard"><h3>${msi('hub','s20')} Channels</h3><div class="tbl-wrap"><table><thead><tr><th>Channel</th><th class="n">Budget</th><th class="n">Est. reach</th><th class="n">Est. impressions</th><th>Status</th></tr></thead><tbody>${fc.rows.map(r=>`<tr><td>${chTag(r.ch)}</td><td class="n">${fmtINR(d.budget*sp[r.ch])}</td><td class="n">${fmtN(r.reach)}</td><td class="n">${fmtN(r.imps)}</td><td>${r.ok?(r.canDeliver?'<span class="pill live">Ready</span>':'<span class="pill limited">Budget exceeds supply</span>'):'<span class="pill bad">Audience too small</span>'}</td></tr>`).join('')}</tbody></table></div></div>` + _rev(d); };

/* Forecast side panel: per channel */
forecastPanel = function(){
  const d=S.draft; if (!d) return ''; ensureDraftChannels(d);
  const fc = forecastChannels(d); const f = forecast(d);
  const bad = fc.rows.filter(r=>!r.ok), short = fc.rows.filter(r=>r.ok && !r.canDeliver);
  const verdict = !f.ok ? `<div class="note bad">This audience has fewer than ${K_ANON.toLocaleString('en-IN')} users. Broaden it — narrow audiences can't be targeted, to protect user privacy.</div>`
    : bad.length ? `<div class="note bad">${bad.map(r=>CH[r.ch].name).join(', ')}: audience too small to activate. Broaden the audience or remove the channel.</div>`
    : short.length ? `<div class="note warn">${short.map(r=>CH[r.ch].name).join(', ')} can't spend its full share. Move budget to another channel or widen targeting.</div>`
    : `<div class="note good">Deliverable across ${fc.rows.length} channel${fc.rows.length>1?'s':''}.</div>`;
  return `<header><h2>Delivery forecast</h2><span class="sp"></span><span class="sub">updates live</span></header><div class="body stack">
    <div><div class="eyebrow">Estimated reach, all channels</div><div class="big">${fmtN(fc.reach)}</div><div class="muted" style="font-size:12px">${fmtN(fc.imps)} impressions · ${fc.days} days · de-duplicated across channels</div>
      ${(()=>{ const pool=Math.max(1,cohortPool(d.audience)); const sh=Math.min(100,Math.round(fc.reach/pool*100)); return `<div class="meter" role="img" aria-label="${sh}% of the audience reached"><span style="width:${sh}%"></span></div><div class="meter-l"><span>${sh}% of the audience reached</span><span>${fmtN(pool)} in audience</span></div>`; })()}</div>
    <div class="stack" style="gap:10px">${fc.rows.map(r=>`<div style="display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;align-items:center;font-size:13px">${chBadge(r.ch)}<span>${CH[r.ch].name}</span><b style="font-weight:500">${fmtN(r.reach)}</b><span></span><span class="muted" style="font-size:12px">${fmtN(r.users)} in audience · ${fmtN(r.imps)} impr.</span><span class="muted" style="font-size:12px">${fmtINR(r.budget)}</span><span></span><div class="meter thin" style="grid-column:2/4"><span style="width:${Math.min(100,Math.round(r.reach/Math.max(1,fc.reach)*100))}%;${r.ch==='meta'?'background:linear-gradient(90deg,#8B5CF6,#C084FC)':r.ch==='youtube'?'background:linear-gradient(90deg,#E8710A,#F59E0B)':''}"></span></div></div>`).join('')}</div>
    <div class="funnel">${[['Selected audience', esc(d.audienceName)],...(d.channels.includes('owned')?[['ReachIQ-site placements', `${f.invCount} on ${d.sites.map(s=>SITES[s].name).join(', ')}`]]:[]),['Flight', `${dstr(d.start)} – ${dstr(d.end)}`]].map(([l,v])=>`<div class="fr"><span class="muted">${l}</span><b style="text-align:right">${v}</b></div>`).join('')}</div>
    ${verdict}
    <p class="muted" style="font-size:11.5px;margin:0">Advertisers only ever see aggregated counts. Off-site figures assume consent, ID coverage and platform match rates shown in Reach planner.</p></div>`;
};

/* ---------- reports: channel breakdown ---------- */
BREAKDOWNS.channel = ['Channel', c => (c.channels||['owned']).map(ch=>[CH[ch].name, effSplit(c)[ch]])];

/* ---------- navigation ---------- */
(()=>{ const c=ADV_RAIL.find(r=>r.key==='campaigns'); const g=c&&c.items.find(i=>i.group); if (g) g.items=g.items.filter(i=>i[0]!=='inventory'); })();
ADV_RAIL.splice(1, 0, {key:'channels', icon:'cell_tower', label:'Channels', items:[['reach','Reach planner'],['offsite','YouTube & Meta']]});
ADM_RAIL[1].items.splice(1, 0, ['network','Publisher network']);
ADM_RAIL[2].items.splice(1, 0, ['activation','Audience activation']);
Object.assign(VIEW_TITLE, {reach:'Reach planner', offsite:'YouTube & Meta', 'network-adv':'Publisher network', network:'Publisher network', activation:'Audience activation'});
S.rp = {aud:'pkg:suv'}; S.netAdv = {cat:'all'}; S.pubForm = {name:'', domain:'', cat:'Auto', pv:''};

/* ---------- ADVERTISER: Reach planner ---------- */
function audFromKey(k){ return k.startsWith('pkg:') ? PACKAGES.find(p=>'pkg:'+p.id===k) : AUDIENCES.find(a=>'aud:'+a.id===k); }
VIEWS.reach = () => {
  const src = audFromKey(S.rp.aud)||PACKAGES[0];
  const d = newDraft({audience:clone(src.aud), audienceName:src.name, channels:CH_ORDER.slice(), net:{cats:NET_CATS.slice(),exchange:true,safety:'standard'}, sites:['cd','bd','zw'], budget:1e12});
  const pool = cohortPool(src.aud);
  const rows = CH_ORDER.map(ch=>{ const users = chAudience(ch,d); const cpm = chCpm(ch,d); const imps = ch==='owned' ? forecast(Object.assign({},d,{budget:1e12})).availMonthly : users*OFFSITE.perUser[ch];
    const rate = ch==='owned'?1 : ch==='network'? users/pool : OFFSITE.match[ch];
    const min = ch==='owned'? K_ANON : ch==='network'? K_ANON : OFFSITE.minList[ch];
    return {ch, users, cpm, imps, rate, ok: users>=min}; });
  const opts=[...PACKAGES.map(p=>['pkg:'+p.id,p.name]),...AUDIENCES.map(a=>['aud:'+a.id,a.name])];
  return `<div class="row"><label class="f" for="rp-aud" style="min-width:300px">Audience<select id="rp-aud" data-bind="rp.aud" data-rr="1">${opts.map(([v,l])=>`<option value="${v}" ${v===S.rp.aud?'selected':''}>${esc(l)}</option>`).join('')}</select></label></div>
  ${kpis([['Cohort',fmtN(pool),'60-day visitors, 3 sites'],['Consented for off-site',fmtN(pool*PPDR()*OFFSITE.consent),pct(OFFSITE.consent,0)+' of people in the cohort'],['Matchable (hashed ID)',fmtN(pool*PPDR()*OFFSITE.consent*OFFSITE.identifiable),pct(OFFSITE.identifiable,0)+' have ID on file'],['Max reach, all channels',fmtN(forecastChannels(Object.assign({},d,{budget:5e7})).reach),'with ₹5Cr, 30 days']])}
  ${panel('Where this audience can run', `<div class="tbl-wrap"><table><thead><tr><th>Channel</th><th class="n m">Reachable users</th><th class="n m">Match / coverage</th><th class="n m">Monthly impressions</th><th class="n m">Buying CPM</th><th>Formats</th><th>Status</th></tr></thead><tbody>
    ${rows.map(r=>`<tr><td>${chTag(r.ch)}</td><td class="n">${fmtN(r.users)}</td><td class="n">${pct(r.rate,0)}</td><td class="n">${fmtN(r.imps)}</td><td class="n">₹${Math.round(r.cpm)}</td><td class="ink2" style="font-size:12.5px">${{owned:'Display, native, video, rich media',youtube:'In-stream, bumper, Shorts, in-feed',meta:'Feed, Stories, Reels',network:'Display, native, video'}[r.ch]}</td><td>${!LIVE_CH.includes(r.ch)?'<span class="pill">Coming later</span>':r.ok?'<span class="pill live">Available</span>':'<span class="pill bad">Too small</span>'}</td></tr>`).join('')}</tbody></table></div>`, {pad:false, actions:`<button class="btn pri" data-act="rp-plan">Plan a campaign on all channels</button>`})}
  ${panel('How your audience travels — without leaving ReachIQ', `<div class="flow">${[
    ['person_search','Cohort built','Page views on our 3 sites → price, body type, intent'],
    ['verified_user','Consent check','Only users who opted in to off-site personalisation'],
    ['tag','Hashed IDs','SHA-256 email / phone, or ReachIQ ID for partner sites'],
    ['join','Platform match','Google / Meta match inside their systems'],
    ['campaign','ReachIQ-managed buy','Runs in ReachIQ\'s ad accounts on your behalf'],
    ['bar_chart','Aggregated reporting','Reach, frequency, views and video completion — never the list']].map(([i,t,s])=>`<div class="st"><span class="msi">${i}</span><b>${t}</b><span>${s}</span></div>`).join('')}</div>`)}`;
};
ACT['rp-plan'] = () => { const src=audFromKey(S.rp.aud); S.draft=newDraft({audience:clone(src.aud), audienceName:src.name, audSrc:'custom', channels:CH_ORDER.slice(), split:{owned:45,youtube:20,meta:20,network:15}}); S.wiz=1; go('create'); };

/* ---------- ADVERTISER: YouTube & Meta ---------- */
VIEWS.offsite = () => {
  const list = myCampaigns().filter(c=>c.channels.some(ch=>ch==='youtube'||ch==='meta'));
  const lines = list.flatMap(c=>c.channels.filter(ch=>ch==='youtube'||ch==='meta').map(ch=>{ const sp=effSplit(c)[ch]; const r=rng(c.id+ch); const st=status(c);
    const imps=Math.round(c.stats.imps*sp*(ch==='youtube'?.55:.8)); const matched=chAudience(ch,c);
    return {c, ch, st, matched, imps, spend:c.stats.spend*sp, views: ch==='youtube'? Math.round(imps*(.28+r()*.08)) : 0, clicks: Math.round(imps*(ch==='meta'?.011:.004)*(0.9+r()*.2)), sync: st==='sched'?'Scheduled':'Synced · today 06:00'}; }));
  return `<div class="note">Off-site campaigns run in ReachIQ-managed Google Ads and Meta accounts, using your ReachIQ cohort. You approve creative and budget here; ReachIQ handles audience sync, platform setup and optimisation.</div>
  ${lines.length ? panel('Off-site line items', `<div class="tbl-wrap"><table><thead><tr><th>Campaign</th><th>Channel</th><th>Status</th><th>Audience sync</th><th class="n m">Matched users</th><th class="n m">Impr.</th><th class="n m">Views</th><th class="n m">View rate</th><th class="n m">Cost</th></tr></thead><tbody>
    ${lines.map(l=>`<tr><td><button class="cname" data-act="open-rep" data-id="${l.c.id}">${esc(l.c.name)}</button><div class="muted" style="font-size:12.5px">${esc(l.c.audienceName)}</div></td><td>${chTag(l.ch)}</td><td>${pill(l.st)}</td><td>${l.sync}</td><td class="n">${fmtN(l.matched)}</td><td class="n">${fmtN(l.imps)}</td><td class="n">${l.views?fmtN(l.views):'—'}</td><td class="n">${l.views?pct(l.views/Math.max(1,l.imps),1):'—'}</td><td class="n">${fmtINR(l.spend)}</td></tr>`).join('')}</tbody></table></div>`, {pad:false})
    : `<div class="panel"><div class="body stack"><b>No YouTube or Meta campaigns yet</b><span class="muted">Add YouTube or Meta in the Channels step of a new campaign to reach your cohort off-site.</span><div><button class="btn pri" data-act="rp-plan">Plan an off-site campaign</button></div></div></div>`}
  <div class="grid g2">${panel('YouTube', `<div class="stack"><div class="row" style="gap:6px">${['Skippable in-stream','Bumper (6 s)','Shorts','In-feed video'].map(t=>`<span class="tag">${t}</span>`).join('')}</div><p class="muted" style="margin:0">Bought on CPM or CPV. Reported as impressions, views, view rate and video completion.</p></div>`)}
    ${panel('Meta', `<div class="stack"><div class="row" style="gap:6px">${['Facebook Feed','Instagram Feed','Stories','Reels'].map(t=>`<span class="tag">${t}</span>`).join('')}</div><p class="muted" style="margin:0">Bought on CPM. Loans, insurance and similar ads may fall under Meta's special ad category rules, which limit audience targeting — ReachIQ checks this before launch.</p></div>`)}</div>`;
};

/* ---------- ADVERTISER: Publisher network ---------- */
VIEWS['network-adv'] = () => {
  const cat=S.netAdv.cat; const pubs=netLive().filter(p=>cat==='all'||p.cat===cat);
  const tot = sum(netLive().map(p=>p.pv*2.4));
  return kpis([['Partner publishers',netLive().length,`${NET_CATS.length} content categories`],['Monthly impressions',fmtN(tot),'direct, ReachIQ tag'],['Open exchange',fmtN(EXCHANGE.imps),'monthly, via OpenRTB'],['Avg. brand safety',Math.round(sum(netLive().map(p=>p.safety))/netLive().length)+'/100','verified quarterly']])
  + panel('Publishers', `<div class="tbar"><div class="filter" style="gap:8px;flex-wrap:wrap">${['all',...NET_CATS].map(c=>`<button class="chipv" data-act="set" data-path="netAdv.cat" data-val="${c}" aria-pressed="${cat===c}">${c==='all'?'All categories':c}</button>`).join('')}</div></div>
    <div class="tbl-wrap"><table><thead><tr><th>Publisher</th><th>Category</th><th class="n m">Monthly users</th><th class="n m">Monthly impr.</th><th class="n m">Auto-intent readers</th><th class="n m">Brand safety</th><th class="n m">Floor CPM</th></tr></thead><tbody>
    ${pubs.map(p=>`<tr><td><b style="font-weight:500">${p.name}</b><div class="muted mono">${p.domain}</div></td><td><span class="tag">${p.cat}</span></td><td class="n">${fmtN(p.uv)}</td><td class="n">${fmtN(p.pv*2.4)}</td><td class="n">${pct(p.ctx,0)}</td><td class="n">${p.safety}</td><td class="n">₹${Math.round(OFFSITE.media.network*(0.8+p.ctx*.6))}</td></tr>`).join('')}
    <tr class="total"><td><b style="font-weight:500">${EXCHANGE.name}</b><div class="muted">${EXCHANGE.sites}</div></td><td><span class="tag">All</span></td><td class="n">—</td><td class="n">${fmtN(EXCHANGE.imps)}</td><td class="n">contextual</td><td class="n">pre-bid filtered</td><td class="n">₹${EXCHANGE.cpm}</td></tr></tbody></table></div>`,
    {pad:false, actions:`<button class="btn pri" data-act="net-plan">Use in a campaign</button>`})
  + `<div class="note">How targeting works on partner sites: readers already in your ReachIQ cohort are recognised through a consented ReachIQ ID sync; everyone else is targeted by page context (auto, finance, travel content). Sample publishers shown — names are placeholders.</div>`;
};
ACT['net-plan'] = () => { const cat=S.netAdv.cat; S.draft=newDraft({channels:['network'], split:{network:100}, net:{cats:cat==='all'?NET_CATS.slice():[cat], exchange:false, safety:'strict'}}); S.wiz=1; go('create'); };

/* ---------- ADMIN: Publisher network ---------- */
VIEWS.network = () => {
  const live=netLive(); const pend=NET_PUBS.filter(p=>p.status!=='Live');
  const imps=sum(live.map(p=>p.pv*2.4)); const fill=.41; const rev=imps*fill*OFFSITE.media.network/1000*23/30;
  const f=S.pubForm;
  return kpis([['Live publishers',live.length,`${pend.length} in review`],['Monthly impressions',fmtN(imps),'ReachIQ tag, direct'],['Fill rate',pct(fill,0),'rest to house / backfill'],['Gross revenue MTD',fmtINR(rev),'network'],['Publisher payouts MTD',fmtINR(sum(live.map(p=>p.pv*2.4*fill*OFFSITE.media.network/1000*p.share))*23/30),'rev share 60–72%']])
  + panel('Partner publishers', `<div class="tbl-wrap"><table><thead><tr><th>Publisher</th><th>Category</th><th>Status</th><th class="n">Monthly users</th><th class="n">Monthly impr.</th><th class="n">Brand safety</th><th class="n">Rev share</th><th>Checks</th><th></th></tr></thead><tbody>
    ${NET_PUBS.map(p=>`<tr><td><b style="font-weight:500">${p.name}</b><div class="muted mono">${p.domain}</div></td><td><span class="tag">${p.cat}</span></td><td><span class="pill ${p.status==='Live'?'live':'limited'}">${p.status}</span></td><td class="n">${fmtN(p.uv)}</td><td class="n">${fmtN(p.pv*2.4)}</td><td class="n">${p.safety||'pending'}</td><td class="n">${pct(p.share,0)}</td>
      <td style="font-size:12.5px">${p.status==='Live'?'<span class="ok">✓</span> ads.txt · <span class="ok">✓</span> tag · <span class="ok">✓</span> content':'<span class="ok">✓</span> ads.txt · <span class="no">✕</span> tag · … content'}</td><td>${p.status!=='Live'?`<button class="btn sm" data-act="pub-approve" data-id="${p.id}">Approve</button>`:''}</td></tr>`).join('')}</tbody></table></div>`, {pad:false})
  + `<div class="grid g2">${panel('Onboard a publisher', `<div class="stack"><div class="grid g2" style="gap:10px"><label class="f" for="pf-n">Site name<input id="pf-n" type="text" data-bind="pubForm.name" value="${esc(f.name)}" placeholder="e.g. Highway Diaries"></label><label class="f" for="pf-d">Domain<input id="pf-d" type="text" data-bind="pubForm.domain" value="${esc(f.domain)}" placeholder="highwaydiaries.in"></label>
      <label class="f" for="pf-c">Category<select id="pf-c" data-bind="pubForm.cat">${NET_CATS.map(c=>`<option ${c===f.cat?'selected':''}>${c}</option>`).join('')}</select></label><label class="f" for="pf-pv">Monthly page views<input id="pf-pv" type="number" data-bind="pubForm.pv" value="${esc(f.pv)}" placeholder="500000"></label></div>
      <div class="note">Next steps sent to the publisher: add the ReachIQ line to <span class="mono">ads.txt</span>, install the ReachIQ tag, pass content and brand-safety review (usually 2–3 days). Monthly payouts by bank transfer at the agreed revenue share.</div>
      <div><button class="btn pri" data-act="pub-add">Send invite</button></div></div>`)}
    ${panel('Exchange connections (OpenRTB)', `<div class="tbl-wrap"><table><thead><tr><th>Exchange</th><th>Protocol</th><th>Status</th><th class="n">India monthly impr. (est.)</th></tr></thead><tbody>${SSPS.map(s=>`<tr><td><b style="font-weight:500">${s[0]}</b></td><td class="ink2" style="font-size:12.5px">${s[1]}</td><td><span class="pill sched">${s[2]}</span></td><td class="n">${s[3]}</td></tr>`).join('')}</tbody></table></div><div class="body" style="padding-top:0"><p class="muted" style="margin:0;font-size:12.5px">ReachIQ bids as a buyer (DSP seat) into these exchanges, applying the same audience, frequency and brand-safety rules. Volumes are placeholders pending integration.</p></div>`, {pad:false})}</div>`;
};
ACT['pub-approve'] = el => { const p=NET_PUBS.find(x=>x.id===el.dataset.id); p.status='Live'; p.safety=p.safety||93; audit('ops@reachiq','Admin','Approved publisher',`${p.name} (${p.domain})`); toast(p.name+' is live on the network'); render(); };
ACT['pub-add'] = () => { const f=S.pubForm; if (!f.name.trim()||!f.domain.trim()){ toast('Add a site name and domain'); return; }
  NET_PUBS.push({id:'p'+(NET_PUBS.length+1), name:f.name.trim(), domain:f.domain.trim(), cat:f.cat, uv:(+f.pv||300000)/3.5, pv:+f.pv||300000, safety:0, status:'In review', share:.65, since:iso(TODAY), ctx:f.cat==='Auto'?.6:.08});
  audit('ops@reachiq','Admin','Invited publisher',`${f.name} (${f.domain}) · ${f.cat}`); S.pubForm={name:'',domain:'',cat:'Auto',pv:''}; toast('Invite sent — publisher added as In review'); render(); };

/* ---------- ADMIN: Audience activation ---------- */
const SYNCS = [];
(function seedSyncs(){ const r=rng('sync');
  [...AUDIENCES.slice(0,3).map(a=>[a.name,a.aud]), ...[PACKAGES[4],PACKAGES[5],PACKAGES[2]].map(p=>[p.name,p.aud])].forEach(([name,aud],i)=>{
    GA4_READY.add(ga4Key(name));
    ['meta'].forEach((ch,j)=>{ if ((i+j)%3===2) return; const up = cohortPool(aud)*OFFSITE.consent*OFFSITE.identifiable; const rate = OFFSITE.match[ch]*(0.9+r()*.2);
      SYNCS.push({name, ch, uploaded:up, matched:up*rate, rate, last:`Today ${String(4+i).padStart(2,'0')}:${j?'30':'00'}`, status: up*rate<OFFSITE.minList.meta?'Below minimum':'Active'}); }); }); })();
PACKAGES.forEach(p=>GA4_READY.add(ga4Key(p.name))); AUDIENCES.forEach(a=>GA4_READY.add(ga4Key(a.name)));
const GA4_AUDS = (()=>{ const r=rng('ga4'); return [...GA4_READY].slice(0,9).map((k,i)=>({key:k, sites: i%3===2?'CarDekho · ZigWheels':'CarDekho · BikeDekho · ZigWheels',
  size: i===8 ? 780 : Math.round((cohortPool(PACKAGES[i%PACKAGES.length].aud)*OFFSITE.consent*OFFSITE.googleMatch)*(0.8+r()*.4)), status: i===8?'Filling':'Ready', used: i<6? 'Live campaign' : `${3+i} days ago`})); })();
GA4_AUDS.push({key:'ReachIQ | car.suv.10_20l.price.30d', sites:'CarDekho · ZigWheels', size:640, status:'Filling', used:'Created today'});
VIEWS.activation = () => kpis([['Destinations','2','YouTube (GA4 audiences), Meta (Marketing API)'],['GA4 audiences',GA4_AUDS.length,`${GA4_AUDS.filter(a=>a.status==='Ready').length} ready on YouTube`],['Meta audiences synced',SYNCS.length,'refreshed daily'],['IDs uploaded',fmtN(sum(SYNCS.map(s=>s.uploaded))),'hashed, consented'],['Avg. match rate',pct(sum(SYNCS.map(s=>s.rate))/SYNCS.length,0),''],['Opt-outs applied (24h)','3,412','removed on next sync']])
  + `<div class="grid g2">${['youtube','meta'].map(ch=>`<div class="chcard"><h3>${chBadge(ch)}${CH[ch].name}<span style="flex:1"></span><span class="pill live">Connected</span></h3><div class="muted" style="font-size:13px">${ch==='youtube'?'Cohorts are created as GA4 audiences on the CarDekho, BikeDekho and ZigWheels GA4 360 properties (Admin API) and shared to the ReachIQ Google Ads account by the GA4 link. Nothing is uploaded; Google already sees these visits through the Google tag. Customer Match (Data Manager API) stays optional for logged-in users.':'Custom Audiences in the ReachIQ Business Manager. POST /{audience_id}/users via Marketing API, max 10,000 records per call, matched within ~24 h; SHA-256 normalised email and phone.'}</div><div class="row" style="font-size:13px">${ch==='youtube'?`<span>Audiences: <b style="font-weight:500">${GA4_AUDS.length}</b></span><span>Status check: hourly</span><span>Archive after 60 days unused</span>`:`<span>Lists: <b style="font-weight:500">${SYNCS.length}</b></span><span>Matched users: <b style="font-weight:500">${fmtN(sum(SYNCS.map(s=>s.matched)))}</b></span><span>Refresh: daily 04:00 IST</span>`}</div></div>`).join('')}</div>`
  + panel('GA4 audiences (YouTube)', `<div class="tbl-wrap"><table><thead><tr><th>GA4 audience</th><th>Sites</th><th class="n">Size on YouTube</th><th>Status</th><th>Last used</th></tr></thead><tbody>
    ${GA4_AUDS.map(a=>`<tr><td class="mono" style="font-size:12.5px">${esc(a.key)}</td><td>${a.sites}</td><td class="n">${fmtN(a.size)}</td><td><span class="pill ${a.status==='Ready'?'live':'limited'}">${a.status}</span></td><td>${a.used}</td></tr>`).join('')}</tbody></table></div>
    <div class="row" style="padding:12px 16px;font-size:13px;gap:20px">${GA4_PROPS.map(([s,n,p,u])=>`<span>${n} <span class="muted">(${p})</span>: <b style="font-weight:500">${u}</b> / ${GA4_LIMIT} audience slots</span>`).join('')}</div>`,
    {pad:false, sub:'Created on demand when an advertiser picks a cohort; popular cohorts kept warm. Ready = visible in Google Ads and above ~1,000 users.'})
  + panel('Synced audiences (Meta)', `<div class="tbl-wrap"><table><thead><tr><th>Cohort</th><th>Destination</th><th class="n">Uploaded (consented)</th><th class="n">Matched</th><th class="n">Match rate</th><th>Last sync</th><th>Status</th><th></th></tr></thead><tbody>
    ${SYNCS.map((s,i)=>`<tr><td><b style="font-weight:500">${esc(s.name)}</b></td><td>${chTag(s.ch)}</td><td class="n">${fmtN(s.uploaded)}</td><td class="n">${fmtN(s.matched)}</td><td class="n">${pct(s.rate,0)}</td><td>${s.last}</td><td><span class="pill ${s.status==='Active'?'live':'limited'}">${s.status}</span></td><td><button class="btn sm ghost" data-act="sync-now" data-i="${i}">Sync now</button></td></tr>`).join('')}</tbody></table></div>`, {pad:false, sub:'Lists live only in ReachIQ-owned accounts; advertisers never receive them'})
  + `<div class="note"><b>Rules applied on every sync:</b> only users with off-site consent · withdrawn consent removed within 24 hours · no sensitive categories · Meta list must match ≥ ${fmtN(OFFSITE.minList.meta)} users and a YouTube GA4 audience ≥ ${fmtN(OFFSITE.minList.youtube)} before a campaign can use it · lists deleted on the platform 30 days after last use.</div>`;
ACT['sync-now'] = el => { const s=SYNCS[+el.dataset.i]; const d=new Date(); s.last=`Today ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`; audit('system','Governance','Synced audience',`${s.name} → ${CH[s.ch].name} · ${fmtN(s.matched)} matched`); toast(`${s.name} synced to ${CH[s.ch].name}`); render(); };

/* ---------- ADMIN: extend existing pages ---------- */
const _ov = VIEWS.overview;
VIEWS.overview = () => { const by = CH_ORDER.map(ch=>[CH[ch].name, sum(CAMPAIGNS.map(c=>(effSplit(c)[ch]||0)*c.stats.spend))]);
  const netRev = sum(netLive().map(p=>p.pv*2.4*.41*OFFSITE.media.network/1000))*23/30;
  by[3][1] += netRev;
  return _ov() + `<div class="grid g2">${panel('Revenue by channel (MTD)', hbars(by,{fmt:fmtINR}), {sub:'ReachIQ sites include direct campaigns only in this view'})}${panel('Off-site & network at a glance', `<div class="stack" style="gap:10px;font-size:13.5px">${[['Audiences synced to YouTube / Meta', SYNCS.length, 'activation'],['Partner publishers live', netLive().length, 'network'],['Publishers in review', NET_PUBS.filter(p=>p.status!=='Live').length, 'network'],['Exchange connections planned', SSPS.length, 'network']].map(([l,v,go_])=>`<div class="row" style="justify-content:space-between"><span>${l}</span><span class="row"><b style="font-weight:500">${v}</b><button class="btn sm ghost" data-act="go" data-v="${go_}">Open</button></span></div>`).join('')}</div>`)}</div>`; };

const _pr = VIEWS.pricing;
VIEWS.pricing = () => _pr() + panel('Off-site and network pricing', `<div class="tbl-wrap"><table><thead><tr><th>Channel</th><th>What the advertiser pays</th><th class="n">Sample buying CPM</th></tr></thead><tbody>
  <tr><td>${chTag('youtube')}</td><td>Platform media at cost + ${pct(OFFSITE.mgmt,0)} management fee + ₹${OFFSITE.dataFee} CPM audience fee</td><td class="n">₹${Math.round(OFFSITE.media.youtube*(1+OFFSITE.mgmt)+OFFSITE.dataFee)}</td></tr>
  <tr><td>${chTag('meta')}</td><td>Platform media at cost + ${pct(OFFSITE.mgmt,0)} management fee + ₹${OFFSITE.dataFee} CPM audience fee</td><td class="n">₹${Math.round(OFFSITE.media.meta*(1+OFFSITE.mgmt)+OFFSITE.dataFee)}</td></tr>
  <tr><td>${chTag('network')}</td><td>Network CPM (publisher gets 60–72%) + ₹${OFFSITE.dataFee/2} CPM when cohort-targeted</td><td class="n">₹${Math.round(OFFSITE.media.network+OFFSITE.dataFee/2)}</td></tr>
  <tr><td><span class="chtag"><span class="msi">public</span>Open exchange</span></td><td>Clearing price + ReachIQ margin + audience fee</td><td class="n">₹${Math.round(OFFSITE.media.exchange+OFFSITE.dataFee/2)}</td></tr></tbody></table></div>`, {pad:false, sub:'sample rates — to be set by Sales / Yield'});

const _ar = VIEWS.arch;
VIEWS.arch = () => _ar() + panel('Channels architecture', `<div class="tbl-wrap"><table><tbody>${[
  ['Channel router','Splits a campaign into per-channel line items and budgets; re-balances daily in Phase 2','Campaign service'],
  ['GA4 audience service','Turns each picked cohort into a GA4 audience on every site (find-or-create, reuse identical picks, archive unused); the GA4 → Google Ads link shares it for YouTube','GA4 Admin API (v1alpha) · Google Ads API'],
  ['Activation service (Meta)','Builds consented, hashed ID lists per cohort; pushes to Meta Marketing API (Custom Audiences); optional Google Customer Match via Data Manager API; daily refresh, opt-out purge','Worker · KMS for hashing salt'],
  ['Off-site buyer','Creates YouTube buys as Demand Gen campaigns (classic Video campaigns are read-only in the API) and Meta campaign → ad set → ad in ReachIQ-owned accounts','Google Ads API · Meta Marketing API'],
  ['Reporting sync','Pulls impressions, views, clicks, cost and conversions hourly into unified reporting','Google Ads API reporting · Meta Insights API'],
  ['Pixel route (optional)','Fires cohort events via Meta Pixel / Conversions API and Google tag so platforms build audiences from site visitors — larger reach, needs explicit consent','Meta CAPI · Google tag'],
  ['Publisher SDK / tag','ReachIQ tag on partner sites calls the same /v1/decide API; ID sync with consent','Edge ad server'],
  ['Publisher portal','Onboarding, ads.txt check, brand-safety review, earnings, payouts','Web app · ledger'],
  ['DSP bidder','OpenRTB 2.6 bidder for exchange supply; same targeting, caps and pacing','Go · < 80 ms bid timeout'],
  ['Unified reporting','Normalises platform metrics into one schema (impr., views, clicks, conversions) by channel','ClickHouse'],
].map(r=>`<tr><td><b style="font-weight:500">${r[0]}</b></td><td class="ink2">${r[1]}</td><td class="mono muted">${r[2]}</td></tr>`).join('')}</tbody></table></div>`, {pad:false});

const _pv = VIEWS.privacy;
VIEWS.privacy = () => panel('Off-site activation controls', `<div class="stack"><label class="chk" for="gv-os"><input id="gv-os" type="checkbox" checked disabled> Separate consent purpose for “personalised ads on other platforms” — users can opt in to on-site cohorts but out of off-site sharing</label>
  <label class="chk" for="gv-os2"><input id="gv-os2" type="checkbox" checked disabled> Hash identifiers (SHA-256, normalised) before they leave ReachIQ; raw email / phone never sent</label>
  <label class="chk" for="gv-os3"><input id="gv-os3" type="checkbox" checked disabled> Lists stay in ReachIQ-owned platform accounts; never shared to advertiser accounts</label>
  <label class="chk" for="gv-os4"><input id="gv-os4" type="checkbox" checked disabled> Minimum ${fmtN(OFFSITE.minList.meta)} matched users per Meta list, ${fmtN(OFFSITE.minList.youtube)} per YouTube GA4 audience · withdrawn consent purged within 24 hours</label>
  <p class="muted" style="margin:0;font-size:12.5px">These need Legal / DPO sign-off and matching updates to the consent notice and platform data-processing terms before launch.</p></div>`) + _pv();

/* boot again so new nav appears */
render();
