/* Measurement (replaces "Conversions & tracking"): what a reach product reports, brand lift, verification. */
VIEWS.tracking = () => { const list = myCampaigns(); const c = list.find(x => x.channels?.includes('youtube')) || list[0];
  const card = (ic, t, d, src) => `<div class="ms-card"><span class="msi" aria-hidden="true">${ic}</span><b>${t}</b><p>${d}</p><small>${src}</small></div>`;
  return `<p class="muted" style="margin:0;max-width:80ch">ReachIQ is a reach and awareness product. Every campaign is measured on who saw the ad and how much of it they watched, not on clicks or leads.</p>
  ${panel('Reported on every campaign', `<div class="ms-grid">
    ${card('visibility','Reach and frequency','Unique people reached and how often, per channel and combined. Combined reach counts people seen on both YouTube and Meta once.','Google Ads and Meta reach reporting, daily')}
    ${card('donut_large','Video completion','Share of impressions watched to 25%, 50%, 75% and 100%, by ad length.','Google Ads video quartiles · Meta ThruPlay')}
    ${card('play_circle','Views and view rate','Views (30 s, or the full ad if shorter) and views ÷ impressions.','Google Ads · Meta')}
    ${card('person','Cost per person reached','Spend ÷ unique people reached, the easiest way to compare plans.','Calculated by ReachIQ')}
    ${card('groups','Audience delivered','Ads run only to the cohort\'s customer list, so delivery is on-audience by design. Size and match rate are shown on the report.','ReachIQ · Google Ads · Meta')}
    ${card('verified','Invalid traffic removed','Platforms filter invalid traffic before billing; we bill exactly what they report.','Google Ads · Meta')}</div>`, {sub:'in Campaign reports'})}
  <div class="grid g2">
  ${panel('Brand lift study (YouTube)', `<div class="stack" style="gap:10px"><p style="margin:0">Google surveys people who saw the ad against a control group that didn't, and reports the lift in <b>ad recall</b>, <b>awareness</b> and <b>consideration</b>.</p>
    <div class="note">Available on request for larger YouTube campaigns. Google sets the minimum spend per study; we confirm eligibility when the proposal is built.</div>
    ${c ? `<div class="row" style="justify-content:space-between"><span class="muted">Example: ${esc(c.name)}</span><span class="pill">Not requested</span></div>` : ''}</div>`)}
  ${panel('Independent verification', `<div class="stack" style="gap:10px"><p style="margin:0">Third-party measurement of reach and audience (e.g. Kantar or Comscore) for clients who need an independent number.</p>
    <div class="note">Planned. Until then, all numbers come directly from Google Ads and Meta, unchanged.</div></div>`)}
  </div>
  ${panel('Landing page tagging', `<p style="margin:0">We add UTM tags to the advertiser's landing page link so their own analytics can see visits from the campaign (utm_source = youtube or meta, utm_medium = paid_video). Site visits and conversions belong to the advertiser's analytics; they are not ReachIQ KPIs.</p>`)}`; };
document.head.insertAdjacentHTML('beforeend', `<style>
.ms-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px}
.ms-card{border:1px solid var(--line);border-radius:14px;padding:14px;display:grid;gap:6px;align-content:start}
.ms-card .msi{width:36px;height:36px;border-radius:11px;display:grid;place-items:center;background:var(--accent-soft);color:var(--accent);font-size:20px}
.ms-card b{font-size:14px}.ms-card p{margin:0;color:var(--ink-2);font-size:13px;line-height:1.5}.ms-card small{color:var(--ink-3);font-size:12px}
</style>`);

/* Ads & creatives: YouTube and Meta video creatives (replaces the old display-banner preview). */
VIEWS.creatives = () => {
  const list = myCampaigns(); const cur = list.find(c => c.id === S.crPreview) || list[0];
  if (!cur) return `<div class="note">No creatives yet. Upload videos in the Creative step of a new campaign.</div>`;
  const cr = cur.creative || {}, chs = (cur.channels || ['youtube']).filter(ch => LIVE_CH.includes(ch));
  const st = status(cur), stPill = st === 'sched' ? '<span class="pill">In review</span>' : '<span class="pill live">Approved</span>';
  const len = cur.ytLen || 15;
  const rows = [
    ...(chs.includes('youtube') ? [['youtube', `Skippable in-stream · ${len} s`, '16:9 · 1920×1080'], ['youtube', 'Shorts', '9:16 · 1080×1920 · auto-crop needs your sign-off'], ['youtube', 'In-feed', 'Thumbnail 16:9 + headline']] : []),
    ...(chs.includes('meta') ? [['meta', 'Facebook & Instagram feed', '4:5 or 1:1 · up to 60 s'], ['meta', 'Reels & Stories', '9:16 · 1080×1920']] : [])];
  const frame = (ratio, cls) => `<div class="cv-frame ${cls}" style="--bg:${cr.c1 || '#1B2B3A'};--ac:${cr.c2 || '#2457D6'}"><div class="cv-video"><span class="msi" aria-hidden="true">play_circle</span>
      <div class="cv-copy"><b>${esc(cr.headline || cur.name)}</b><small>${esc(cr.sub || '')}</small></div></div>
      <div class="cv-bar"><span>${esc(cur.name.split(' — ')[0])} · Sponsored</span><span class="cv-cta">${esc(cr.cta || 'Learn more')}</span></div><span class="cv-r">${ratio}</span></div>`;
  return `<div class="grid g-side">${panel('Preview: ' + esc(cur.name), `<div class="cv-wrap">${frame('16:9 · YouTube in-stream', 'wide')}${frame('9:16 · Shorts / Reels', 'tall')}</div>
      <p class="muted" style="margin:10px 0 0;font-size:12.5px">Illustrative layout. Platforms render the final ad around your video; the call to action opens the advertiser's landing page.</p>`, {sub: 'YouTube and Meta'})}
    ${panel('Creative library', `<div class="stack">${list.map(c => `<button class="opt" data-act="set" data-path="crPreview" data-val="${c.id}" aria-pressed="${c.id === cur.id}"><div class="row" style="justify-content:space-between"><b>${esc(c.creative?.headline || c.name)}</b>${(c.channels||[]).filter(x=>LIVE_CH.includes(x)).map(x=>chBadge(x,1)).join('')}</div><span class="muted" style="font-size:12.5px">${esc(c.name)}</span></button>`).join('')}</div>`)}</div>
    ${panel('Assets in this campaign', `<div class="tbl-wrap"><table><thead><tr><th>Channel</th><th>Placement</th><th>Spec</th><th>Status</th></tr></thead><tbody>
      ${rows.map(([ch, p, sp]) => `<tr><td>${chTag(ch)}</td><td>${p}</td><td class="ink2" style="font-size:12.5px">${sp}</td><td>${stPill}</td></tr>`).join('')}</tbody></table></div>
      <div class="body" style="padding-top:8px"><p class="muted" style="margin:0;font-size:12.5px">Landing page: <span class="mono">${esc(cr.url || '—')}</span> · CTA: ${esc(cr.cta || 'Learn more')} · Creative and landing page are the advertiser's own.</p></div>`, {pad: false})}`;
};
document.head.insertAdjacentHTML('beforeend', `<style>
.cv-wrap{display:flex;gap:16px;align-items:flex-end;flex-wrap:wrap}
.cv-frame{position:relative;border-radius:14px;overflow:hidden;background:#0F1218;color:#fff;box-shadow:var(--e1)}
.cv-frame.wide{width:min(420px,100%)}.cv-frame.tall{width:150px}
.cv-video{position:relative;display:grid;place-items:center;background:linear-gradient(135deg,var(--bg),var(--ac))}
.cv-frame.wide .cv-video{aspect-ratio:16/9}.cv-frame.tall .cv-video{aspect-ratio:9/16}
.cv-video>.msi{font-size:48px;opacity:.9}
.cv-copy{position:absolute;left:12px;right:12px;bottom:10px;display:grid;gap:2px;text-shadow:0 1px 6px rgba(0,0,0,.4)}
.cv-copy b{font-size:15px;line-height:1.25}.cv-frame.tall .cv-copy b{font-size:12.5px}.cv-copy small{font-size:11.5px;opacity:.9}
.cv-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;background:#171B23;font-size:11.5px;color:#C9CED8}
.cv-cta{background:#fff;color:#0F1218;border-radius:999px;padding:3px 10px;font-weight:600;white-space:nowrap}
.cv-frame.tall .cv-bar{flex-direction:column;align-items:flex-start}
.cv-r{position:absolute;top:8px;left:8px;font-size:10.5px;background:rgba(0,0,0,.45);padding:2px 7px;border-radius:999px}
</style>`);
