/* Enterprise look: orange stays as the brand accent (logo, primary action, focus),
   everything else neutral. No gradients or glows on controls. Loaded last. */
document.head.insertAdjacentHTML('beforeend', `<style>
:root{--glow:none;--sel-bg:#FBF3EF;--sel-bd:#E9B8A6;--sel-ink:#8A2E14;--pri:#C9431F;--pri-h:#B03A1B}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--sel-bg:#2B1F1A;--sel-bd:#6B3A2A;--sel-ink:#FFC9B5;--pri:#E4572E;--pri-h:#F06A43}}
/* primary actions: flat, one colour */
.btn.pri,.btn.pri:hover{background:var(--pri)!important;box-shadow:none!important;transform:none!important}
.btn.pri:hover{background:var(--pri-h)!important}
.fab,.fab:hover{background:var(--pri)!important;box-shadow:var(--e1)!important;transform:none!important}
/* selected chips / cards / segments: quiet tint + thin border */
.chipv[aria-pressed="true"]{background:var(--sel-bg)!important;color:var(--sel-ink)!important;border:1px solid var(--sel-bd)!important;box-shadow:none!important;font-weight:500}
.chipv[aria-pressed="true"] .muted{color:var(--sel-ink)!important;opacity:.75}
.opt[aria-pressed="true"]{background:var(--surface)!important;border:1.5px solid var(--accent)!important;box-shadow:none!important}
.opt[aria-pressed="true"]::after{background:var(--accent)!important;box-shadow:none!important;width:20px!important;height:20px!important;font-size:14px!important}
.seg button[aria-pressed="true"]{color:var(--ink)!important;font-weight:600;box-shadow:var(--e1)!important}
.tl.on{box-shadow:none!important}
/* navigation: neutral selection with a thin accent marker */
.nitem[aria-current="page"],.nitem[aria-current="page"]:hover{background:var(--hover)!important;color:var(--ink)!important;box-shadow:inset 3px 0 0 var(--accent)!important;font-weight:600}
.rail-item[aria-current="true"] .ic{background:var(--hover)!important;color:var(--ink)!important;box-shadow:none!important}
.rail-item[aria-current="true"]{color:var(--ink)!important}
/* wizard steps */
.steps button[aria-current="step"] .k{background:var(--ink)!important;color:var(--surface)!important;box-shadow:none!important}
.steps button.done .k{background:var(--hover)!important;color:var(--ink-2)!important;box-shadow:none!important}
.steps button[aria-current="step"]{color:var(--ink)!important}
/* numbers and meters: no gradient text */
.big{background:none!important;-webkit-background-clip:initial!important;background-clip:initial!important;color:var(--ink)!important}
.meter>span{background:var(--ink-2)!important}
.scard.cur{background:var(--surface)!important;border:1px solid var(--line)!important}
.scard.xs-host[aria-expanded="true"]{box-shadow:var(--e2)!important}
/* cards */
.pcard{background:var(--surface)!important}
.pcard .pc-h .msi{color:var(--ink-2)!important}
.pc-fix{background:var(--hover)!important;color:var(--ink-2)!important}
.rf-step.hi{background:var(--sel-bg)!important;border-color:var(--sel-bd)!important}
a,.linkbtn{color:var(--accent)}
</style>`);
