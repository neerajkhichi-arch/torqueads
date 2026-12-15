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
.logo b .tq,.pp-logo .tq,.tq{background:linear-gradient(100deg,#5B86F2 0%,#2457D6 100%)!important;-webkit-background-clip:text!important;background-clip:text!important;color:transparent!important}
.pcard .pc-h .msi{color:var(--accent)!important}
.btn.pri{box-shadow:none!important}
</style>`);
