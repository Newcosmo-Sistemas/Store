/* TechPOS · panel tipo dashboard. Tailwind (CDN) solo aporta utilidades de layout; los componentes viven aquí. */
:root{
  --bg:#f2f3f8;--surface:#fff;--surface-2:#f7f8fc;--line:#e3e6ef;--text:#1a1e2e;--muted:#667089;
  --brand:#4f46e5;--brand-2:#4338ca;--brand-soft:#eceeff;
  --side:#14172b;--side-line:#232842;--side-text:#aab1cc;--side-active:#252b52;
  --ok:#15803d;--ok-bg:#dcfce7;--warn:#a16207;--warn-bg:#fef3c7;--bad:#b91c1c;--bad-bg:#fee2e2;
  --radius:12px;--shadow:0 1px 2px rgba(20,23,43,.06),0 4px 14px rgba(20,23,43,.04);
  color-scheme:light;
}
.dark{
  --bg:#0d0f1d;--surface:#161a2d;--surface-2:#1b2036;--line:#272c47;--text:#e7e9f6;--muted:#97a0c2;
  --brand-soft:#262c5a;--side:#090b17;--side-line:#1c2038;--side-active:#212755;
  --ok:#4ade80;--ok-bg:#12351f;--warn:#fbbf24;--warn-bg:#3a2d0b;--bad:#f87171;--bad-bg:#3b1618;
  --shadow:0 1px 2px rgba(0,0,0,.4);color-scheme:dark;
}
html{scroll-padding-top:4rem}
body{background:var(--bg);color:var(--text);font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;font-size:15px;line-height:1.45;-webkit-font-smoothing:antialiased}
.muted{color:var(--muted)}
.hidden{display:none!important}
:focus-visible{outline:2px solid var(--brand);outline-offset:2px}

/* ---------- Layout ---------- */
.shell{display:grid;grid-template-columns:248px minmax(0,1fr);min-height:100vh}
.sidebar{background:var(--side);color:var(--side-text);position:sticky;top:0;height:100vh;height:100dvh;overflow-y:auto;display:flex;flex-direction:column;padding:1.1rem .8rem;gap:.2rem;z-index:40}
.brand{display:flex;align-items:center;gap:.6rem;padding:.2rem .6rem 1.1rem;color:#fff;font-weight:700;font-size:1.15rem;letter-spacing:-.01em}
.brand i{display:grid;place-items:center;width:2rem;height:2rem;border-radius:.6rem;background:var(--brand);font-style:normal;font-size:1.05rem}
.brand-logo{width:2.1rem;height:2.1rem;object-fit:contain;flex:none;filter:drop-shadow(0 2px 6px rgba(34,211,238,.35))}
.nav-group{font-size:.72rem;padding:.9rem .7rem .3rem;color:#6f7899;font-weight:600}
.nav-item{display:flex;align-items:center;gap:.7rem;width:100%;text-align:left;padding:.6rem .75rem;border-radius:.6rem;color:var(--side-text);font-weight:500;transition:background .15s,color .15s}
.nav-item:hover{background:var(--side-line);color:#fff}
.nav-item.active{background:var(--side-active);color:#fff;box-shadow:inset 3px 0 0 var(--brand)}
.ico{width:1.1rem;height:1.1rem;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.side-user{margin-top:auto;border-top:1px solid var(--side-line);padding:.9rem .6rem .2rem;display:flex;flex-direction:column;gap:.15rem}
.side-user b{color:#fff;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.side-user span{font-size:.8rem}
.side-user button{margin-top:.6rem;display:flex;align-items:center;gap:.5rem;color:var(--side-text);padding:.35rem 0}
.side-user button:hover{color:#fff}
.main{min-width:0;display:flex;flex-direction:column}
.topbar{position:sticky;top:0;z-index:30;display:flex;align-items:center;gap:.8rem;padding:.8rem 1.4rem;background:color-mix(in srgb,var(--bg) 88%,transparent);backdrop-filter:blur(8px);border-bottom:1px solid var(--line)}
.topbar h1{font-size:1.2rem;font-weight:700;letter-spacing:-.01em;line-height:1.2}
.topbar p{font-size:.82rem;color:var(--muted)}
.content{padding:1.4rem;max-width:84rem;width:100%;margin:0 auto}
.icon-btn{display:grid;place-items:center;width:2.3rem;height:2.3rem;border-radius:.6rem;border:1px solid var(--line);background:var(--surface);color:var(--text)}
.icon-btn:hover{background:var(--surface-2)}
.only-mobile{display:none}
.scrim{display:none}
@media (max-width:1023px){
  .shell{grid-template-columns:1fr}
  .sidebar{position:fixed;inset:0 auto 0 0;height:auto;width:260px;transform:translateX(-100%);transition:transform .2s}
  .sidebar.open{transform:none}
  .scrim.open{display:block;position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:35}
  .only-mobile{display:grid}
  .content{padding:1rem}.topbar{padding:.7rem 1rem}
}

/* ---------- Componentes ---------- */
.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:1.1rem;box-shadow:var(--shadow)}
.card>h2,.card>h3,.card-head h2,.card-head h3{font-weight:650;font-size:1rem}
.card-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.6rem;margin-bottom:.9rem}
.card-head p{font-size:.82rem;color:var(--muted)}
.kpi{display:flex;flex-direction:column;gap:.15rem;position:relative;overflow:hidden}
.kpi .k-label{font-size:.82rem;color:var(--muted);font-weight:500}
.kpi .k-value{font-size:1.75rem;font-weight:700;letter-spacing:-.02em;line-height:1.2}
.kpi .k-sub{font-size:.8rem;color:var(--muted)}
.kpi::before{content:"";position:absolute;left:0;top:.9rem;bottom:.9rem;width:3px;border-radius:0 3px 3px 0;background:var(--brand)}
.kpi.warn::before{background:#d97706}.kpi.bad::before{background:#dc2626}.kpi.ok::before{background:#16a34a}
.input,select.input,textarea.input{width:100%;border:1px solid var(--line);border-radius:.6rem;padding:.55rem .75rem;background:var(--surface);color:var(--text);font:inherit}
.input:focus{border-color:var(--brand);outline:2px solid color-mix(in srgb,var(--brand) 25%,transparent)}
.input[readonly]{background:var(--surface-2);color:var(--muted)}
.field{display:block;font-size:.85rem;font-weight:500}
.field>.input,.field>.row{margin-top:.3rem}
.hint{display:block;font-size:.78rem;color:var(--muted);margin-top:.25rem;font-weight:400}
.btn,.btn-sec,.btn-danger{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;border-radius:.6rem;padding:.55rem 1rem;font-weight:600;font-size:.9rem;transition:background .15s;white-space:nowrap}
.btn{background:var(--brand);color:#fff}.btn:hover{background:var(--brand-2)}
.btn-sec{background:var(--surface);color:var(--text);border:1px solid var(--line)}.btn-sec:hover{background:var(--surface-2)}
.btn-danger{background:var(--bad-bg);color:var(--bad)}.btn-danger:hover{filter:brightness(.97)}
.btn:disabled,.btn-sec:disabled,.btn-danger:disabled{opacity:.5;cursor:not-allowed}
.btn-sm{padding:.3rem .65rem;font-size:.8rem;border-radius:.5rem}
.link{color:var(--brand);font-weight:600;font-size:.85rem}.link:hover{text-decoration:underline}
.link.warn{color:var(--warn)}.link.bad{color:var(--bad)}
.brand-text{color:var(--brand)}
.dark .link:not(.warn):not(.bad),.dark .brand-text{color:#a5acff}
.badge{display:inline-block;padding:.1rem .55rem;border-radius:9999px;font-size:.74rem;font-weight:600;white-space:nowrap}
.b-ok{background:var(--ok-bg);color:var(--ok)}.b-warn{background:var(--warn-bg);color:var(--warn)}.b-bad{background:var(--bad-bg);color:var(--bad)}.b-info{background:var(--brand-soft);color:var(--brand)}
.dark .b-info{color:#a5acff}
.pchip{padding:.3rem .8rem;border-radius:9999px;background:var(--surface);border:1px solid var(--line);font-size:.85rem}
.pchip.active{background:var(--brand);border-color:var(--brand);color:#fff}
.table-wrap{overflow-x:auto}
table.tbl{width:100%;font-size:.88rem;border-collapse:collapse}
.tbl th{text-align:left;font-weight:600;font-size:.78rem;color:var(--muted);padding:.55rem .6rem;border-bottom:1px solid var(--line);white-space:nowrap}
.tbl td{padding:.65rem .6rem;border-bottom:1px solid var(--line);vertical-align:middle}
.tbl tbody tr:hover{background:var(--surface-2)}
.tbl tr:last-child td{border-bottom:0}
.tbl .num{text-align:right;font-variant-numeric:tabular-nums}
.actions{display:flex;flex-wrap:wrap;gap:.2rem .8rem}
.empty{padding:1.6rem 1rem;text-align:center;color:var(--muted);font-size:.9rem}
.toolbar{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;margin-bottom:1rem}
.toolbar .input{width:auto;min-width:11rem}.toolbar .grow{flex:1;min-width:12rem}

/* Gráficos ligeros (sin librerías) */
.vbars{display:flex;align-items:flex-end;gap:.6rem;height:11rem;padding-top:1rem}
.vbar{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:.3rem;min-width:0}
.vbar span.v{font-size:.72rem;color:var(--muted)}
.vbar .area{flex:1;width:100%;min-height:0;display:flex;align-items:flex-end;justify-content:center}
.vbar .col{width:100%;max-width:3rem;border-radius:.4rem .4rem 0 0;background:var(--brand);min-height:2px;transition:height .3s}
.vbar .col.zero{background:var(--line)}
.vbar span.l{font-size:.72rem;color:var(--muted);white-space:nowrap}
.hbar{margin-bottom:.8rem}
.hbar .row{display:flex;justify-content:space-between;font-size:.85rem;margin-bottom:.25rem;gap:.5rem}
.hbar .row span:first-child{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.track{height:.5rem;border-radius:9999px;background:var(--surface-2);border:1px solid var(--line);overflow:hidden}
.track i{display:block;height:100%;background:var(--brand);border-radius:9999px}
.feed{list-style:none;display:flex;flex-direction:column;gap:.75rem;font-size:.85rem}
.feed li{display:flex;gap:.6rem}
.feed .dot{width:.55rem;height:.55rem;border-radius:50%;margin-top:.4rem;background:#16a34a;flex:none}
.feed .dot.err{background:#dc2626}
.feed small{display:block;color:var(--muted);font-size:.75rem}

/* POS */
.prod{display:flex;flex-direction:column;gap:.35rem;text-align:left;background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);padding:.85rem;transition:border-color .15s,box-shadow .15s}
.prod:hover:not(:disabled){border-color:var(--brand);box-shadow:0 0 0 3px color-mix(in srgb,var(--brand) 18%,transparent)}
.prod:disabled{opacity:.5;cursor:not-allowed}
.cart-line{display:flex;align-items:center;gap:.5rem;font-size:.88rem}
.qty{display:inline-grid;place-items:center;width:1.9rem;height:1.9rem;border-radius:.5rem;border:1px solid var(--line);background:var(--surface-2)}
.totals{border-top:1px dashed var(--line);margin-top:.9rem;padding-top:.8rem;font-size:.9rem}
.totals div{display:flex;justify-content:space-between;padding:.12rem 0}
.totals .grand{font-size:1.25rem;font-weight:700}

/* Punto de venta */
.pos-head{display:grid;grid-template-columns:repeat(auto-fit,minmax(13rem,1fr));gap:.8rem}
.pos-val{margin-top:.3rem;padding:.55rem .75rem;border-radius:.6rem;background:var(--surface-2);border:1px solid var(--line);font-weight:600}
.pos-search{position:relative;z-index:20}
.search-results{position:absolute;left:1.1rem;right:1.1rem;top:calc(100% - .6rem);background:var(--surface);border:1px solid var(--line);border-radius:var(--radius);box-shadow:0 14px 36px rgba(0,0,0,.28);max-height:22rem;overflow:auto;z-index:50}
.sr-row{display:grid;grid-template-columns:6.5rem minmax(0,1fr) 8rem 5.5rem 6.5rem;gap:.7rem;align-items:center;width:100%;text-align:left;padding:.55rem .85rem;border-bottom:1px solid var(--line);cursor:pointer;font-size:.88rem}
.sr-row:last-child{border-bottom:0}
.sr-row.sr-head{position:sticky;top:0;background:var(--surface-2);font-size:.75rem;font-weight:600;color:var(--muted);cursor:default}
.sr-row:not(.sr-head):hover,.sr-row.active{background:var(--brand-soft)}
.sr-row.off{opacity:.5;cursor:not-allowed}
.sr-row .num{text-align:right}
.sr-row .sub{display:block;font-size:.74rem;color:var(--muted)}
.pos-table .cart-in{width:4.6rem;text-align:right;padding:.3rem .45rem}
.pos-foot{display:grid;grid-template-columns:1fr auto auto;gap:1rem;align-items:center}
.pos-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(8rem,1fr));gap:.6rem 1rem}
.pos-stats div{display:flex;flex-direction:column;font-size:.85rem}.pos-stats b{font-size:1rem}
.pos-grand{display:flex;align-items:center;gap:1rem;justify-content:space-between;background:var(--brand);color:#fff;border-radius:var(--radius);padding:.7rem 1.2rem;font-weight:700;font-size:1.6rem;min-width:15rem}
.pos-grand span:first-child{font-size:.85rem;opacity:.85}
.pos-actions{display:flex;flex-direction:column;gap:.4rem}
@media (max-width:900px){.pos-foot{grid-template-columns:1fr}.pos-grand{min-width:0}.pos-actions{flex-direction:row}.pos-actions .btn,.pos-actions .btn-sec{flex:1}
  .sr-row{grid-template-columns:minmax(0,1fr) 5rem 5.5rem}.sr-row .sr-code,.sr-row .sr-brand{display:none}}

/* Diálogos */
dialog.dlg{border:1px solid var(--line);border-radius:var(--radius);padding:0;background:var(--surface);color:var(--text);width:min(32rem,calc(100vw - 2rem));max-height:calc(100vh - 2rem);box-shadow:0 20px 60px rgba(0,0,0,.35)}
dialog.dlg::backdrop{background:rgba(10,12,28,.55)}
dialog.dlg form,dialog.dlg .dlg-body{padding:1.3rem;display:flex;flex-direction:column;gap:.85rem}
.dlg h2{font-size:1.1rem;font-weight:700}
.dlg-foot{display:flex;gap:.6rem;justify-content:flex-end;margin-top:.3rem}
.row{display:flex;gap:.5rem}
.row .input{flex:1;min-width:0}
.secret{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;background:var(--surface-2);border:1px dashed var(--line);border-radius:.6rem;padding:.6rem .8rem;display:flex;justify-content:space-between;gap:.6rem;align-items:center;word-break:break-all}
.notice{border-radius:.6rem;padding:.6rem .8rem;font-size:.82rem;background:var(--warn-bg);color:var(--warn)}

/* Login */
.login-screen{min-height:100vh;display:grid;place-items:center;padding:1.5rem;background:#0d0f1d;
  background-image:radial-gradient(60rem 40rem at 10% -10%,rgba(79,70,229,.35),transparent 60%),radial-gradient(50rem 40rem at 110% 110%,rgba(14,165,233,.22),transparent 60%)}
.login-card{width:100%;max-width:25rem;display:flex;flex-direction:column;gap:1.1rem;padding:2rem;border-radius:1.25rem;
  background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);
  box-shadow:0 24px 70px rgba(0,0,0,.45);color:#e9ebfa}
.login-logo{width:3.4rem;height:3.4rem;margin:0 auto;display:grid;place-items:center;border-radius:1rem;font-size:1.6rem;
  background:linear-gradient(135deg,#6366f1,#4338ca);box-shadow:0 8px 24px rgba(79,70,229,.55)}
.login-logo-img{display:block;width:7rem;height:auto;margin:0 auto;filter:drop-shadow(0 8px 22px rgba(34,211,238,.35))}
.status-pill{align-self:center;display:inline-flex;align-items:center;gap:.5rem;padding:.35rem .85rem;border-radius:9999px;font-size:.8rem;font-weight:600;
  color:#a9b0d0;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);transition:background .15s}
.status-pill:hover{background:rgba(255,255,255,.12)}
.status-pill i{width:.55rem;height:.55rem;border-radius:50%;background:currentColor;box-shadow:0 0 0 0 currentColor}
.status-pill[data-state=ok]{color:#4ade80}.status-pill[data-state=ok] i{animation:pulse-dot 2s infinite}
.status-pill[data-state=nodb]{color:#fbbf24}.status-pill[data-state=down]{color:#f87171}
@keyframes pulse-dot{0%{box-shadow:0 0 0 0 rgba(74,222,128,.55)}70%{box-shadow:0 0 0 .45rem rgba(74,222,128,0)}100%{box-shadow:0 0 0 0 rgba(74,222,128,0)}}
.tech-list{display:flex;flex-direction:column;font-size:.92rem}
.tech-list>div{display:flex;justify-content:space-between;gap:1rem;padding:.6rem 0;border-bottom:1px solid var(--line)}
.tech-list>div:last-child{border-bottom:0}
.tech-list dt{color:var(--muted)}.tech-list dd{font-weight:600;text-align:right}
.login-card h1{font-size:1.45rem;font-weight:700;letter-spacing:-.02em;color:#fff}
.login-card p{color:#a9b0d0;font-size:.9rem}
.login-card .field{color:#cfd4ee}
.login-card .input{background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.16);color:#fff;padding:.7rem .9rem;border-radius:.75rem}
.login-card .input::placeholder{color:#7d85a8}
.login-card .input:focus{border-color:#818cf8;background:rgba(255,255,255,.12)}
.pass-wrap{position:relative;margin-top:.3rem}
.pass-wrap .input{padding-right:3.6rem}
.pass-toggle{position:absolute;right:.5rem;top:50%;transform:translateY(-50%);font-size:.78rem;font-weight:600;color:#a5b4fc;padding:.25rem .5rem;border-radius:.4rem}
.pass-toggle:hover{background:rgba(255,255,255,.1)}
.login-btn{padding:.75rem 1rem;border-radius:.75rem;font-size:1rem;background:linear-gradient(135deg,#6366f1,#4f46e5);box-shadow:0 8px 22px rgba(79,70,229,.45)}
.login-btn:hover{background:linear-gradient(135deg,#6f72f3,#5b52f0)}
.login-card .login-foot{text-align:center;font-size:.78rem;color:#7d85a8}
#loginError{color:#fca5a5!important}

#toast{position:fixed;bottom:1rem;right:1rem;z-index:100;padding:.65rem 1rem;border-radius:.6rem;color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.25);max-width:min(24rem,calc(100vw - 2rem));font-size:.9rem}
@media print{.sidebar,.topbar{display:none}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
