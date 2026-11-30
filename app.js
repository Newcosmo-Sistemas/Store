// TechPOS SaaS · Frontend (panel tipo dashboard)
const API_URL = 'https://script.google.com/macros/s/AKfycbyhn2T56hM6w0188si38mvx-OhYIo6kE0oMvka-JxQ_s1eLLlAMy9eccpM7GNzWx-z2/exec';
const APP_VERSION = 'TECHPOS v1.0';
const SUPPORT_WHATSAPP = '';   // WhatsApp de soporte con código de país, sin + ni espacios. Ej.: '51987654321'
const IGV_RATE = 0.18, LOW_STOCK = 3, EXPIRY_WARN_DAYS = 15;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const money = n => 'S/ ' + Number(n || 0).toFixed(2);
const round2 = n => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico = n => `<svg class="ico"><use href="#i-${n}"/></svg>`;

/* ---------- Fechas (siempre en hora local del navegador) ---------- */
const parseD = v => { if (!v) return null; const d = new Date(v); return isNaN(d) ? null : d; };
const dayKey = v => { const d = parseD(v); return d ? d.toLocaleDateString('sv-SE') : ''; };   // AAAA-MM-DD local
const fmtDate = v => { const d = parseD(v); return d ? d.toLocaleDateString('es-PE') : '—'; };
const fmtDT = v => { const d = parseD(v); return d ? d.toLocaleString('es-PE') : (v ? String(v) : '—'); };
const daysLeft = v => { const d = parseD(v); return d ? Math.ceil((d - Date.now()) / 864e5) : null; };
const daysText = v => { const n = daysLeft(v); return n === null ? '' : n < 0 ? `hace ${-n} d` : n === 0 ? 'hoy' : `en ${n} d`; };

const state = {productos: [], ventas: [], cart: [], cat: 'Todas', q: '', token: '', user: null, view: '', loaded: false,
  businesses: [], adminUsers: [], teamUsers: [], tenantReports: null, auditLogs: [], userFilter: '', userScope: 'admin', paying: false, cajaInfo: null, lastSale: null, devoluciones: [], clientes: [], proveedores: [], compras: [], purchaseLines: []};

/* ---------- Utilidades de UI ---------- */
let toastTimer;
function toast(msg, ok = true) {
  const t = $('#toast'); t.textContent = msg; t.style.background = ok ? '#047857' : '#b91c1c';
  t.classList.remove('hidden'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.add('hidden'), 3800);
}
const FATAL = /sesión vencida|negocio suspendido|licencia vencida/i;
const api = {
  async post(body) {
    let r;
    try {
      r = await fetch(API_URL, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'},
        body: JSON.stringify({...body, token: body.token ?? state.token})});
    } catch (e) { throw new Error('Sin conexión con el servidor. Revisa tu internet.'); }
    let d;
    try { d = await r.json(); } catch (e) { throw new Error('Respuesta inválida del servidor.'); }
    if (!d.ok) { const err = new Error(d.error || 'Error del servidor'); err.fatal = body.action !== 'login' && FATAL.test(err.message); throw err; }
    return d;
  },
  load() { return this.post({action: 'all'}); }
};
function fail(e) { toast(e.message, false); if (e.fatal) logout(true); }
const submitBtn = e => e.submitter || e.target.querySelector('button:not([type=button])');
async function busy(btn, fn) { if (!btn || btn.disabled) return; btn.disabled = true; try { return await fn(); } finally { btn.disabled = false; } }
const kpi = (label, value, sub = '', tone = '') => `<div class="card kpi ${tone}"><span class="k-label">${esc(label)}</span><span class="k-value">${value}</span><span class="k-sub">${esc(sub)}</span></div>`;
const roleLabel = r => ({SUPERADMIN: 'Superadmin', BUSINESS_ADMIN: 'Administrador', CAJERO: 'Cajero', VENDEDOR: 'Vendedor', BUSINESS_USER: 'Vendedor', ALMACEN: 'Almacén'})[r] || r || '—';
const PLAN_ALIAS = {PRUEBA: 'PRUEBA', MENSUAL: 'MENSUAL', TRIMESTRAL: 'TRIMESTRAL', ANUAL: 'ANUAL', 'Básico': 'MENSUAL', Profesional: 'TRIMESTRAL', Premium: 'ANUAL'};
const planKey = p => PLAN_ALIAS[p] || 'PRUEBA';
const planLabel = p => ({PRUEBA: 'Prueba · 7 días', MENSUAL: 'Mensual · 30 días', TRIMESTRAL: 'Trimestral · 90 días', ANUAL: 'Anual · 365 días'})[planKey(p)];
const planShort = p => ({PRUEBA: 'Prueba', MENSUAL: 'Mensual', TRIMESTRAL: 'Trimestral', ANUAL: 'Anual'})[planKey(p)];
function genPass(len = 14) {
  const cs = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789', a = new Uint32Array(len); crypto.getRandomValues(a);
  return [...a].map(n => cs[n % cs.length]).join('');
}
function setMode(dlg, mode) { dlg.querySelectorAll('[data-only]').forEach(el => el.classList.toggle('hidden', el.dataset.only !== mode)); }
function showSecret(title, user, pass, extra = '') {
  $('#secretTitle').textContent = title; $('#secretUser').textContent = user; $('#secretPass').textContent = pass; $('#secretExtra').textContent = extra;
  $('#secretDlg').showModal();
}

/* Gráficos ligeros */
function vbars(el, items, fmt = v => v) {
  const max = Math.max(...items.map(i => i.value), 0);
  el.innerHTML = items.map(i => {
    const h = max ? Math.max(Math.round(i.value / max * 100), 4) : 0;
    return `<div class="vbar" title="${esc(i.label)}: ${esc(fmt(i.value))}"><span class="v">${i.value ? esc(fmt(i.value)) : ''}</span><div class="area"><div class="col ${i.value ? '' : 'zero'}" style="height:${i.value ? h : 2}%"></div></div><span class="l">${esc(i.label)}</span></div>`;
  }).join('');
}
function hbars(el, items, fmt = v => v) {
  const max = Math.max(...items.map(i => i.value), 1);
  el.innerHTML = items.map(i => `<div class="hbar"><div class="row"><span>${esc(i.label)}</span><b>${esc(fmt(i.value))}</b></div><div class="track"><i style="width:${Math.round(i.value / max * 100)}%"></i></div></div>`).join('') || '<p class="empty">Sin datos todavía.</p>';
}

/* ---------- Navegación ---------- */
const NAV = {
  SUPERADMIN: [['adash', 'Panel general', 'home'], ['businesses', 'Negocios', 'building'], ['users', 'Usuarios', 'users'], ['systemReport', 'Reportes y auditoría', 'shield'], ['sbackup', 'Respaldos', 'box']],
  BUSINESS_ADMIN: [['dash', 'Resumen', 'home'], ['pos', 'Punto de venta', 'cart'], ['inv', 'Inventario', 'box'], ['customers', 'Clientes', 'users'], ['suppliers', 'Compras', 'box'], ['reports', 'Reportes', 'file'], ['team', 'Mi equipo', 'users'], ['backup', 'Respaldo', 'shield']],
  CAJERO: [['pos', 'Punto de venta', 'cart']], VENDEDOR: [['pos', 'Punto de venta', 'cart']], BUSINESS_USER: [['pos', 'Punto de venta', 'cart']],
  ALMACEN: [['inv', 'Inventario', 'box'], ['suppliers', 'Compras', 'box']]
};
const TITLES = {
  adash: ['Panel general', 'Licencias, negocios y actividad del sistema'], businesses: ['Negocios', 'Altas, licencias y suspensiones'],
  users: ['Usuarios', 'Edita usuarios y restablece claves de cualquier negocio'], systemReport: ['Reportes y auditoría', 'Quién hizo qué y cuándo'],
  dash: ['Resumen', 'Cómo va tu negocio'], pos: ['Punto de venta', 'Busca o escanea productos y cobra'], inv: ['Inventario', 'Productos, precios y stock'],
  reports: ['Reportes', 'Ventas, caja, kardex e inventario valorizado'],
  customers: ['Clientes', 'Historial de compras y créditos'], suppliers: ['Compras y proveedores', 'Ingresa mercadería y controla a tus proveedores'], team: ['Mi equipo', 'Empleados y permisos de tu negocio'],
  backup: ['Respaldo', 'Descarga una copia de tu información'], sbackup: ['Respaldos del sistema', 'Copias de seguridad de todos los negocios']
};
const DATA_VIEWS = ['dash', 'pos', 'inv'];
const LOADERS = {
  adash: () => loadAdminDash(), businesses: () => loadBusinesses(), users: () => loadAdminUsers(), systemReport: () => loadSystemReport(),
  reports: () => loadTenantReports(), team: () => loadTeam(), customers: () => ensureData(), suppliers: () => ensureData(), backup: () => showBackupInfo(), sbackup: () => {}, dash: () => ensureData(), pos: async () => { await ensureData(); if (canCash()) { try { await loadCaja(); } catch (e) { fail(e); } } }, inv: () => ensureData()
};
function ensureData() { return state.loaded ? renderAll() : refresh(); }

function showApp() {
  $('#loginScreen').classList.add('hidden'); $('#appScreen').classList.remove('hidden');
  const role = state.user.role, items = NAV[role] || NAV.VENDEDOR;
  $('#nav').innerHTML = items.map(([v, l, i]) => `<button class="nav-item" data-view="${v}">${ico(i)}<span>${l}</span></button>`).join('');
  $('#userName').textContent = state.user.name || state.user.username;
  $('#userMeta').textContent = role === 'SUPERADMIN' ? 'Superadministrador' : (state.user.businessName ? state.user.businessName + ' · ' : '') + roleLabel(role);
  const canPrice = role === 'BUSINESS_ADMIN', pf = $('#prodForm').elements.Precio_Venta;
  pf.readOnly = !canPrice; pf.placeholder = canPrice ? 'Precio venta' : 'Lo define el administrador';
  state.loaded = false; showView(items[0][0]);
}
function showView(v) {
  if (!state.user) return;
  if (!(NAV[state.user.role] || NAV.VENDEDOR).some(x => x[0] === v)) return toast('Tu cargo no tiene acceso a esta sección.', false);
  state.view = v;
  $$('.view').forEach(x => x.classList.add('hidden')); $('#view-' + v).classList.remove('hidden');
  $$('.nav-item').forEach(x => x.classList.toggle('active', x.dataset.view === v));
  $('#pageTitle').textContent = TITLES[v][0]; $('#pageSub').textContent = TITLES[v][1];
  closeSidebar(); LOADERS[v]();
  if (v === 'pos') setTimeout(() => $('#search').focus(), 0);
}
const closeSidebar = () => { $('#sidebar').classList.remove('open'); $('#scrim').classList.remove('open'); };
$('#btnMenu').onclick = () => { $('#sidebar').classList.add('open'); $('#scrim').classList.add('open'); };
$('#scrim').onclick = closeSidebar;
$('#nav').onclick = e => { const b = e.target.closest('[data-view]'); if (b) showView(b.dataset.view); };
$('#btnRefresh').onclick = () => DATA_VIEWS.includes(state.view) ? refresh() : LOADERS[state.view]();
$('#btnTheme').onclick = () => { const d = document.documentElement.classList.toggle('dark'); try { localStorage.setItem('tp_theme', d ? 'dark' : 'light'); } catch (e) {} };
document.addEventListener('click', e => {
  const c = e.target.closest('[data-close]'); if (c) c.closest('dialog').close();
  const g = e.target.closest('[data-gen]'); if (g) { const f = $('#' + g.dataset.gen); f.elements.password.value = genPass(); f.elements.password.type = 'text'; }
  const cp = e.target.closest('[data-copy]');
  if (cp) { const txt = $('#' + cp.dataset.copy).textContent; (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('Copiado'), () => toast('No se pudo copiar; selecciónalo manualmente.', false)); }
});

/* ---------- Sesión ---------- */
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault(); $('#loginError').textContent = '';
  const btn = $('#loginBtn'); btn.disabled = true; btn.textContent = 'Ingresando…';
  const f = Object.fromEntries(new FormData(e.target));
  try {
    const d = await api.post({action: 'login', ...f, token: ''});
    state.token = d.token; state.user = d.user;
    sessionStorage.setItem('tp_token', d.token); sessionStorage.setItem('tp_user', JSON.stringify(d.user));
    e.target.reset(); showApp();
  } catch (err) { $('#loginError').textContent = err.message; }
  finally { btn.disabled = false; btn.textContent = 'Ingresar'; }
});
async function logout(silent) {
  if (!silent) { try { await api.post({action: 'logout'}); } catch (e) {} }
  state.token = ''; state.user = null; state.loaded = false; state.cart = []; state.productos = []; state.ventas = []; state.businesses = []; state.adminUsers = []; state.teamUsers = []; state.tenantReports = null; state.auditLogs = []; state.cajaInfo = null; state.lastSale = null; state.devoluciones = []; state.clientes = []; state.proveedores = []; state.compras = []; state.purchaseLines = [];
  try { sessionStorage.clear(); } catch (e) {}
  $$('dialog[open]').forEach(d => d.close());
  $('#appScreen').classList.add('hidden'); $('#loginScreen').classList.remove('hidden');
}
$('#btnLogout').onclick = () => logout(false);
$('#togglePass').onclick = () => { const i = $('#loginPass'), show = i.type === 'password'; i.type = show ? 'text' : 'password'; $('#togglePass').textContent = show ? 'Ocultar' : 'Ver'; };

/* ======================================================================
   NEGOCIO: datos, POS, inventario
   ====================================================================== */
async function refresh() {
  try {
    const d = await api.load(); state.productos = d.productos || []; state.ventas = d.ventas || []; state.devoluciones = d.devoluciones || []; state.clientes = d.clientes || []; state.proveedores = d.proveedores || []; state.compras = d.compras || [];
    if (canCash() && state.view === 'pos') await loadCaja(true);
    state.loaded = true; renderAll();
  } catch (e) { fail(e); }
}
const canCash = () => !!state.user && state.user.role !== 'ALMACEN' && state.user.role !== 'SUPERADMIN';
const cajaOpen = () => !canCash() || !!state.cajaInfo?.caja;
async function loadCaja(silent) {
  try { state.cajaInfo = await api.post({action: 'caja_estado'}); }
  catch (e) { if (!silent || e.fatal) throw e; }
  if (!silent) renderCajaBar();
}
function renderCajaBar() {
  const bar = $('#cajaBar'); if (!canCash()) return bar.classList.add('hidden');
  bar.classList.remove('hidden');
  const c = state.cajaInfo?.caja, last = state.lastSale ? `<button id="btnReprintLast" class="link">Reimprimir última venta</button>` : '';
  bar.innerHTML = c
    ? `<span class="badge b-ok">Caja abierta</span><span class="text-sm flex-1 min-w-0">Desde ${esc(fmtDT(c.Apertura))} · ${esc(c.Usuario_Apertura)} · Efectivo esperado <b>${money(state.cajaInfo.esperado)}</b></span>${last}<button id="btnCajaMov" class="btn-sec btn-sm">Gasto / retiro</button><button id="btnCajaClose" class="btn-sec btn-sm">Cerrar caja</button>`
    : `<span class="badge b-bad">Caja cerrada</span><span class="muted text-sm flex-1 min-w-0">Abre la caja para empezar a vender.</span>${last}<button id="btnCajaOpen" class="btn btn-sm">Abrir caja</button>`;
  renderCart();
}
function renderAll() { renderCats(); renderGrid(); renderCajaBar(); renderPosHead(); renderCart(); renderInventory(); renderRestock(); renderDashboard(); fillClientLists(); renderCustomers(); renderSuppliers(); }

function renderCats() {
  const cats = ['Todas', ...new Set(state.productos.map(p => p.Categoria).filter(Boolean))];
  if (!cats.includes(state.cat)) state.cat = 'Todas';
  $('#cats').innerHTML = cats.map(c => `<button data-cat="${esc(c)}" class="pchip ${c === state.cat ? 'active' : ''}">${esc(c)}</button>`).join('');
}
function renderGrid() {
  const q = state.q.toLowerCase();
  const list = state.productos.filter(p => (state.cat === 'Todas' || p.Categoria === state.cat) && (!q || String(p.Nombre).toLowerCase().includes(q) || String(p.SKU).toLowerCase().includes(q)));
  $('#grid').innerHTML = list.map(p => {
    const st = Number(p.Stock) || 0;
    return `<button class="prod" data-sku="${esc(p.SKU)}" ${st <= 0 ? 'disabled' : ''}><span class="muted text-xs">${esc(p.SKU)}${p.Marca ? ' · ' + esc(p.Marca) : ''}</span><span class="font-medium">${esc(p.Nombre)}</span><span class="flex justify-between items-center mt-1"><b class="brand-text">${money(p.Precio_Venta)}</b><span class="badge ${st <= LOW_STOCK ? 'b-bad' : 'b-ok'}">${st <= 0 ? 'Agotado' : 'Stock ' + st}</span></span></button>`;
  }).join('') || '<p class="empty" style="grid-column:1/-1">Sin resultados</p>';
}
const stockOf = sku => Number(state.productos.find(p => String(p.SKU) === String(sku))?.Stock || 0);
const prodOf = sku => state.productos.find(p => String(p.SKU) === String(sku));
const maxDesc = () => state.user?.role === 'BUSINESS_ADMIN' ? 50 : 10;           // el servidor aplica el mismo tope
const unitPrice = l => round2(l.precio * (1 - (Number(l.desc) || 0) / 100));
function calcTotals(lines) {
  const subtotal = round2(lines.reduce((s, l) => s + unitPrice(l) * l.cant, 0)), igv = round2(subtotal * IGV_RATE);
  return {subtotal, igv, total: round2(subtotal + igv), ahorro: round2(lines.reduce((s, l) => s + (l.precio - unitPrice(l)) * l.cant, 0)), unidades: lines.reduce((s, l) => s + l.cant, 0)};
}
const totals = () => calcTotals(state.cart);
function addToCart(sku, qty = 1, desc = null) {
  const p = prodOf(sku); if (!p) return false;
  const line = state.cart.find(l => l.sku === String(sku)), n = (line?.cant || 0) + qty;
  if (n > Number(p.Stock)) { toast('Stock insuficiente (disponible: ' + Number(p.Stock) + ')', false); return false; }
  if (line) { line.cant = n; if (desc !== null && desc > 0) line.desc = desc; }
  else state.cart.push({sku: String(p.SKU), nombre: p.Nombre, marca: p.Marca || '', precio: Number(p.Precio_Venta), desc: desc || 0, cant: qty});
  renderCart(); return true;
}
function renderCart() {
  $('#cartBody').innerHTML = state.cart.map(l => `<tr><td>${esc(l.sku)}</td><td>${esc(l.nombre)}${l.marca ? `<div class="hint">${esc(l.marca)}</div>` : ''}</td><td class="num">${money(l.precio)}</td>
    <td class="num"><input class="input cart-in" type="number" min="1" max="${stockOf(l.sku)}" step="1" value="${l.cant}" data-cq="${esc(l.sku)}" aria-label="Cantidad"></td>
    <td class="num"><input class="input cart-in" type="number" min="0" max="${maxDesc()}" step="0.5" value="${l.desc || 0}" data-cd="${esc(l.sku)}" aria-label="Descuento %"></td>
    <td class="num">${money(unitPrice(l))}</td><td class="num"><b>${money(unitPrice(l) * l.cant)}</b></td><td><button class="link bad" data-cdel="${esc(l.sku)}" aria-label="Quitar">Quitar</button></td></tr>`).join('')
    || '<tr><td colspan="8" class="empty">Busca un producto arriba para empezar la venta.</td></tr>';
  const t = totals();
  $('#cartCount').textContent = state.cart.length ? '· ' + state.cart.length + (state.cart.length === 1 ? ' ítem' : ' ítems') : '';
  $('#tUnits').textContent = t.unidades; $('#tSave').textContent = money(t.ahorro); $('#tSub').textContent = money(t.subtotal); $('#tIgv').textContent = money(t.igv); $('#tTot').textContent = money(t.total);
  $('#btnPay').disabled = !state.cart.length || !cajaOpen();
}
function renderPosHead() {
  $('#posDate').textContent = new Date().toLocaleDateString('es-PE', {day: '2-digit', month: '2-digit', year: 'numeric'});
  $('#posSeller').textContent = state.user?.name || state.user?.username || '';
}

function renderInventory() {
  const q = ($('#invSearch').value || '').trim().toLowerCase();
  const list = state.productos.filter(p => !q || String(p.Nombre).toLowerCase().includes(q) || String(p.SKU).toLowerCase().includes(q));
  $('#invBody').innerHTML = list.map(p => `<tr><td>${esc(p.SKU)}</td><td>${esc(p.Nombre)}<div class="hint">${esc(p.Marca || '')}</div></td><td>${esc(p.Categoria)}</td><td class="num">${money(p.Precio_Venta)}</td><td class="num"><span class="badge ${isLow(p) ? 'b-bad' : 'b-ok'}">${esc(p.Stock)}</span>${Number(p.Stock_Minimo) > 0 ? `<div class="hint">mín. ${esc(p.Stock_Minimo)}</div>` : ''}</td><td><div class="actions"><button class="link" data-edit="${esc(p.SKU)}">Editar</button><button class="link bad" data-del="${esc(p.SKU)}">Borrar</button></div></td></tr>`).join('') || '<tr><td colspan="6" class="empty">No hay productos para mostrar.</td></tr>';
}
function renderRestock() {
  const sel = $('#restockSku'), cur = sel.value;
  const opts = state.productos.map(p => `<option value="${esc(p.SKU)}">${esc(p.SKU)} – ${esc(p.Nombre)}</option>`).join('');
  sel.innerHTML = opts; if (cur && [...sel.options].some(o => o.value === cur)) sel.value = cur;
  const adj = $('#adjustSku'), curA = adj.value;
  adj.innerHTML = opts; if (curA && [...adj.options].some(o => o.value === curA)) adj.value = curA;
  updateAdjustPreview();
}

function parseItems(v) { try { return JSON.parse(v.Productos_JSON) || []; } catch (e) { return []; } }
const parseJ = s => { try { return JSON.parse(s) || []; } catch (e) { return []; } };
const minOf = p => Number(p.Stock_Minimo) > 0 ? Number(p.Stock_Minimo) : LOW_STOCK;
const isLow = p => Number(p.Stock) <= minOf(p);
const isAdmin = () => state.user?.role === 'BUSINESS_ADMIN';
const estadoBadge = v => ({ANULADA: '<span class="badge b-bad">Anulada</span>', DEVUELTA: '<span class="badge b-bad">Devuelta</span>', DEV_PARCIAL: '<span class="badge b-warn">Dev. parcial</span>'})[v.Estado] || '';
const saleActions = v => `<button class="link" data-reprint="${esc(v.ID_Venta)}" data-fmt="ticket">Ticket</button> · <button class="link" data-reprint="${esc(v.ID_Venta)}" data-fmt="a4">A4</button>`
  + (isAdmin() && v.Estado !== 'ANULADA' && v.Estado !== 'DEVUELTA' ? ` · <button class="link bad" data-return="${esc(v.ID_Venta)}">Devolver</button>` : '');

function renderDashboard() {
  const V = state.ventas || [], D = state.devoluciones || [], today = dayKey(new Date()), month = today.slice(0, 7);
  const sum = (a, f = 'Total') => a.reduce((s, v) => s + Number(v[f] || 0), 0);
  const net = pred => round2(sum(V.filter(v => pred(dayKey(v.Fecha)))) - sum(D.filter(d => pred(dayKey(d.Fecha))), 'Monto'));
  const hoyN = V.filter(v => dayKey(v.Fecha) === today).length, mesN = V.filter(v => dayKey(v.Fecha).startsWith(month)).length;
  const hoy = net(k => k === today), mes = net(k => k.startsWith(month));
  const low = state.productos.filter(isLow).sort((a, b) => Number(a.Stock) - Number(b.Stock));
  const deudores = (state.clientes || []).filter(c => Number(c.Saldo) > 0), porCobrar = round2(sum(deudores, 'Saldo'));
  $('#kpis').innerHTML = kpi('Ventas de hoy', money(hoy), hoyN + ' operaciones · netas de devoluciones') + kpi('Ingresos del mes', money(mes), mesN + ' ventas')
    + kpi('Ticket promedio', money(mesN ? mes / mesN : 0), 'Este mes') + kpi('Por cobrar', money(porCobrar), deudores.length ? deudores.length + ' clientes con deuda' : 'Sin deudas', deudores.length ? 'warn' : 'ok')
    + kpi('Stock bajo', low.length, low.length ? 'Productos por reponer' : 'Todo en orden', low.length ? 'warn' : 'ok');
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const k = dayKey(d); days.push({label: d.toLocaleDateString('es-PE', {weekday: 'short', day: 'numeric'}), value: Math.max(net(x => x === k), 0)}); }
  vbars($('#salesChart'), days, v => 'S/ ' + Math.round(v));
  const count = {};
  V.forEach(v => parseItems(v).forEach(i => count[i.nombre] = (count[i.nombre] || 0) + Number(i.cant)));
  D.forEach(d => parseJ(d.Items_JSON).forEach(i => count[i.nombre] = (count[i.nombre] || 0) - Number(i.cant)));
  hbars($('#topProducts'), Object.entries(count).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([label, value]) => ({label, value})), v => v + ' uds.');
  $('#salesBody').innerHTML = V.slice(-10).reverse().map(v => `<tr><td>${esc(nroCI(v))}</td><td>${esc(fmtDT(v.Fecha))}</td><td>${esc(v.Cliente_Nombre)}</td><td>${esc(v.Metodo_Pago)} ${estadoBadge(v)}</td><td class="num">${money(v.Total)}</td><td class="whitespace-nowrap">${saleActions(v)}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">Aún no hay ventas registradas.</td></tr>';
  $('#lowStock').innerHTML = low.slice(0, 8).map(p => `<div class="flex justify-between gap-2 py-1 text-sm"><span class="truncate">${esc(p.Nombre)}</span><span class="badge b-bad" title="Mínimo ${minOf(p)}">${esc(p.Stock)} / ${minOf(p)}</span></div>`).join('')
    + (low.length ? '<div class="mt-2"><button class="link" data-goto="suppliers">Registrar compra →</button></div>' : '') || '<p class="empty">Sin alertas de stock.</p>';
}

/* Comprobantes internos y cierres de caja: se imprimen desde un iframe oculto (no lo bloquean los bloqueadores de ventanas). */
const nroCI = v => 'CI-' + String(v?.Nro || 0).padStart(6, '0');
const DOC_NOTE = 'COMPROBANTE INTERNO · No válido como comprobante de pago electrónico';
function printHtml(html) {
  const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
  const d = f.contentWindow.document; d.open(); d.write(html); d.close();
  setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 2000); }, 250);
}
function bizHeader() {
  const u = state.user || {};
  return {name: esc(u.businessName || 'TechPOS'), ruc: u.businessRuc ? 'RUC ' + esc(u.businessRuc) : '', tel: u.businessPhone ? 'Tel. ' + esc(u.businessPhone) : ''};
}
function printDoc(v, fmt = 'ticket') {
  if (!v) return;
  const h = bizHeader(), items = parseItems(v), cli = esc(v.Cliente_Nombre || 'Cliente general'), doc = v.Cliente_Doc ? ' · ' + esc(v.Cliente_Doc) : '';
  const vend = v.Usuario ? esc(v.Usuario) : '';
  if (fmt === 'a4') {
    const rows = items.map(i => `<tr><td class="c">${esc(i.cant)}</td><td>${esc(i.nombre)}${i.desc ? ' <small>(Dscto ' + esc(i.desc) + '%)</small>' : ''}<br><small>${esc(i.sku)}</small></td><td class="r">${money(i.precio)}</td><td class="r">${money(i.cant * i.precio)}</td></tr>`).join('');
    return printHtml(`<html><head><title>${esc(nroCI(v))}</title><style>@page{size:A4;margin:16mm}body{font-family:Arial,sans-serif;font-size:13px;color:#111}
h1{font-size:20px;margin:0}h2{font-size:15px;margin:0;text-align:right}.top{display:flex;justify-content:space-between;border-bottom:2px solid #111;padding-bottom:10px;margin-bottom:14px}
.meta{display:grid;grid-template-columns:1fr 1fr;gap:4px 24px;margin-bottom:14px}table{width:100%;border-collapse:collapse}th{background:#eee;text-align:left;padding:6px;border-bottom:1px solid #999}
td{padding:6px;border-bottom:1px solid #ddd;vertical-align:top}.c{text-align:center}.r{text-align:right}small{color:#666}.tot{width:260px;margin:14px 0 0 auto}.tot div{display:flex;justify-content:space-between;padding:3px 0}
.tot .g{font-size:17px;font-weight:bold;border-top:2px solid #111;margin-top:4px;padding-top:6px}.note{margin-top:36px;text-align:center;color:#555;font-size:11px;border-top:1px dashed #999;padding-top:8px}</style></head>
<body><div class="top"><div><h1>${h.name}</h1><div>${h.ruc}${h.ruc && h.tel ? ' · ' : ''}${h.tel}</div></div><div><h2>COMPROBANTE INTERNO</h2><h2>${esc(nroCI(v))}</h2></div></div>
<div class="meta"><div><b>Fecha:</b> ${esc(fmtDT(v.Fecha))}</div><div><b>Pago:</b> ${esc(v.Metodo_Pago)}${v.Estado === 'ANULADA' ? ' · <b>ANULADO</b>' : ''}</div><div><b>Cliente:</b> ${cli}${doc}</div><div><b>Atendido por:</b> ${vend || '—'}</div></div>
<table><thead><tr><th class="c" style="width:60px">Cant.</th><th>Descripción</th><th class="r" style="width:100px">P. unit.</th><th class="r" style="width:110px">Importe</th></tr></thead><tbody>${rows}</tbody></table>
<div class="tot"><div><span>Subtotal</span><span>${money(v.Subtotal)}</span></div><div><span>IGV (18%)</span><span>${money(v.IGV_Impuesto)}</span></div><div class="g"><span>TOTAL</span><span>${money(v.Total)}</span></div></div>
<div class="note">${DOC_NOTE}<br>Gracias por su compra</div></body></html>`);
  }
  const rows = items.map(i => `<tr><td>${esc(i.cant)} x ${esc(i.nombre)}${i.desc ? ' (-' + esc(i.desc) + '%)' : ''}</td><td style="text-align:right">${money(i.cant * i.precio)}</td></tr>`).join('');
  printHtml(`<html><head><title>${esc(nroCI(v))}</title><style>@page{size:80mm auto;margin:3mm}body{font-family:monospace;font-size:12px;width:72mm}table{width:100%}h3,p{text-align:center;margin:.3em 0}hr{border:0;border-top:1px dashed #000}.t{display:flex;justify-content:space-between}</style></head>
<body><h3>${h.name}</h3>${h.ruc ? `<p>${h.ruc}</p>` : ''}${h.tel ? `<p>${h.tel}</p>` : ''}<p><b>COMPROBANTE INTERNO</b></p><p>${esc(nroCI(v))}</p><p>${esc(fmtDT(v.Fecha))}</p>
<p>Cliente: ${cli}${doc}</p>${vend ? `<p>Atendió: ${vend}</p>` : ''}<hr><table>${rows}</table><hr>
<div class="t"><span>Subtotal</span><span>${money(v.Subtotal)}</span></div><div class="t"><span>IGV (18%)</span><span>${money(v.IGV_Impuesto)}</span></div><div class="t"><b>TOTAL</b><b>${money(v.Total)}</b></div>
<p>Pago: ${esc(v.Metodo_Pago)}</p>${v.Estado === 'ANULADA' ? '<p><b>*** ANULADO ***</b></p>' : ''}<hr><p style="font-size:10px">${DOC_NOTE}</p><p>¡Gracias por su compra!</p></body></html>`);
}
const printTicket = v => printDoc(v, 'ticket');
function printCierre(c, r) {
  const h = bizHeader(), por = (r && r.porMetodo) || {}, d = r?.devoluciones || {};
  const lines = Object.keys(por).map(m => `<div class="t"><span>${esc(m)} (${por[m]?.n || 0})</span><span>${money(por[m]?.total)}</span></div>`).join('');
  const dif = Number(c.Diferencia || 0), row = (a, b) => `<div class="t"><span>${a}</span><span>${b}</span></div>`;
  printHtml(`<html><head><title>Cierre de caja</title><style>@page{size:80mm auto;margin:3mm}body{font-family:monospace;font-size:12px;width:72mm}h3,p{text-align:center;margin:.3em 0}hr{border:0;border-top:1px dashed #000}.t{display:flex;justify-content:space-between}</style></head>
<body><h3>${h.name}</h3><p><b>CIERRE DE CAJA</b></p><p>${esc(c.ID)}</p><hr>
${row('Apertura', esc(fmtDT(c.Apertura)))}${row('Cierre', esc(fmtDT(c.Cierre)))}${row('Abrió', esc(c.Usuario_Apertura))}${row('Cerró', esc(c.Usuario_Cierre))}<hr>
${lines}<div class="t"><b>Total ventas</b><b>${money(r?.total)}</b></div><hr>
${row('Monto inicial', money(c.Monto_Inicial))}${row('+ Ventas en efectivo', money(c.Ventas_Efectivo))}
${Number(d.efectivo) ? row('− Devoluciones efectivo', money(d.efectivo)) : ''}${Number(r?.abonosEfectivo) ? row('+ Abonos efectivo', money(r.abonosEfectivo)) : ''}
${Number(r?.ingresos) ? row('+ Ingresos de caja', money(r.ingresos)) : ''}${Number(r?.egresos) ? row('− Gastos y retiros', money(r.egresos)) : ''}
<div class="t"><b>Efectivo esperado</b><b>${money(c.Esperado)}</b></div>${row('Efectivo contado', money(c.Monto_Contado))}
<div class="t"><b>Diferencia</b><b>${dif > 0 ? '+' : ''}${money(dif)}</b></div>${c.Observacion ? `<p>Obs.: ${esc(c.Observacion)}</p>` : ''}<hr><p>Firma: ______________</p></body></html>`);
}
function printNote80(title, rowsHtml, foot = '') {
  const h = bizHeader();
  printHtml(`<html><head><title>${esc(title)}</title><style>@page{size:80mm auto;margin:3mm}body{font-family:monospace;font-size:12px;width:72mm}h3,p{text-align:center;margin:.3em 0}hr{border:0;border-top:1px dashed #000}.t{display:flex;justify-content:space-between}</style></head>
<body><h3>${h.name}</h3><p><b>${esc(title)}</b></p><hr>${rowsHtml}<hr>${foot}<p>Firma: ______________</p></body></html>`);
}
function printDevolucion(d) {
  const items = parseJ(d.Items_JSON).map(i => `<div class="t"><span>${esc(i.cant)} x ${esc(i.nombre)}</span><span>${money(i.cant * i.precio)}</span></div>`).join('');
  printNote80(d.Tipo === 'ANULACION' ? 'ANULACIÓN DE VENTA' : 'NOTA DE DEVOLUCIÓN',
    `<div class="t"><span>Venta</span><span>${esc(nroCI({Nro: d.Nro}))}</span></div><div class="t"><span>Fecha</span><span>${esc(fmtDT(d.Fecha))}</span></div><div class="t"><span>Cliente</span><span>${esc(d.Cliente_Nombre || '')}</span></div><hr>${items}`,
    `<div class="t"><b>Monto devuelto</b><b>${money(d.Monto)}</b></div><div class="t"><span>Forma</span><span>${esc(d.Metodo_Pago)}</span></div><p>Motivo: ${esc(d.Motivo)}</p>`);
}
function printAbono(d) {
  printNote80('RECIBO DE ABONO', `<div class="t"><span>Cliente</span><span>${esc(d.cliente)}</span></div><div class="t"><span>Fecha</span><span>${esc(fmtDT(d.abono.Fecha))}</span></div><div class="t"><span>Método</span><span>${esc(d.abono.Metodo_Pago)}</span></div>`,
    `<div class="t"><b>Abono</b><b>${money(d.abono.Monto)}</b></div><div class="t"><span>Saldo pendiente</span><span>${money(d.saldo)}</span></div>`);
}

let srList = [], srActive = -1;
function closeResults() { $('#searchResults').classList.add('hidden'); $('#search').setAttribute('aria-expanded', 'false'); srActive = -1; }
function renderResults() {
  const q = $('#search').value.trim().toLowerCase(), box = $('#searchResults');
  if (!q) return closeResults();
  srList = state.productos.filter(p => [p.SKU, p.Nombre, p.Marca, p.Categoria].some(x => String(x || '').toLowerCase().includes(q)))
    .sort((a, b) => (Number(b.Stock) > 0) - (Number(a.Stock) > 0)).slice(0, 8);
  srActive = srList.findIndex(p => Number(p.Stock) > 0);
  box.innerHTML = srList.length
    ? '<div class="sr-row sr-head"><span class="sr-code">Código</span><span>Descripción</span><span class="sr-brand">Marca / Categoría</span><span class="num">Stock</span><span class="num">Precio</span></div>'
      + srList.map((p, i) => { const st = Number(p.Stock) || 0; return `<div class="sr-row ${st <= 0 ? 'off' : ''} ${i === srActive ? 'active' : ''}" role="option" data-ri="${i}"><span class="sr-code">${esc(p.SKU)}</span><span class="sr-name"><span class="sr-desc">${esc(p.Nombre)}</span>${Number(p.Garantia_Meses) ? `<span class="sub">Garantía ${esc(p.Garantia_Meses)} meses</span>` : ''}</span><span class="sr-brand">${esc(p.Marca || '—')}<span class="sub">${esc(p.Categoria || '')}</span></span><span class="num sr-stock"><span class="badge ${isLow(p) ? 'b-bad' : 'b-ok'}">${st <= 0 ? 'Agotado' : 'Stock ' + st}</span></span><span class="num sr-price"><b>${money(p.Precio_Venta)}</b></span></div>`; }).join('')
    : '<div class="empty">No hay productos que coincidan.</div>';
  box.classList.remove('hidden'); $('#search').setAttribute('aria-expanded', 'true');
}
function pickResult(i) { const p = srList[i]; if (!p) return; if (Number(p.Stock) <= 0) return toast('Producto agotado', false); closeResults(); $('#search').value = ''; openAdd(p.SKU); }
$('#search').addEventListener('input', renderResults);
$('#search').addEventListener('keydown', e => {
  const box = $('#searchResults');
  if (e.key === 'Escape') { closeResults(); return; }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && srList.length && !box.classList.contains('hidden')) {
    e.preventDefault(); const dir = e.key === 'ArrowDown' ? 1 : -1; let i = srActive;
    for (let k = 0; k < srList.length; k++) { i = (i + dir + srList.length) % srList.length; if (Number(srList[i].Stock) > 0) break; }
    srActive = i; [...box.querySelectorAll('[data-ri]')].forEach((r, n) => { r.classList.toggle('active', n === i); if (n === i) r.scrollIntoView({block: 'nearest'}); }); return;
  }
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const v = e.target.value.trim().toLowerCase(), exact = state.productos.find(x => String(x.SKU).toLowerCase() === v);
  if (exact) { if (addToCart(exact.SKU, 1)) { e.target.value = ''; closeResults(); } return; }      // código exacto (lector de barras): agrega 1 directo
  if (srActive >= 0) pickResult(srActive);
});
$('#searchResults').addEventListener('mousedown', e => { const r = e.target.closest('[data-ri]'); if (r) { e.preventDefault(); pickResult(Number(r.dataset.ri)); } });
document.addEventListener('click', e => { if (!e.target.closest('.pos-search')) closeResults(); });

/* Diálogo "Agregar": información del producto, cantidad, descuento y resumen de la venta */
let addSku = '';
function openAdd(sku) {
  const p = prodOf(sku); if (!p) return;
  const inCart = state.cart.find(l => l.sku === String(sku))?.cant || 0, avail = Number(p.Stock) - inCart;
  if (avail < 1) return toast('Ya agregaste todo el stock disponible de este producto.', false);
  addSku = String(sku);
  $('#addTitle').textContent = 'Agregar producto';
  $('#addInfo').innerHTML = `<div class="font-medium">${esc(p.Nombre)}</div><div class="muted">Código ${esc(p.SKU)}${p.Marca ? ' · ' + esc(p.Marca) : ''}${p.Categoria ? ' · ' + esc(p.Categoria) : ''}</div>`
    + `<div class="mt-1">Precio <b>${money(p.Precio_Venta)}</b> · Stock <b>${Number(p.Stock)}</b>${inCart ? ` · Ya en la venta: <b>${inCart}</b>` : ''}${Number(p.Garantia_Meses) ? ` · Garantía ${esc(p.Garantia_Meses)} meses` : ''}</div>`;
  const q = $('#addQty'), d = $('#addDesc'); q.value = 1; q.max = avail; d.value = 0; d.max = maxDesc(); d.title = 'Máximo ' + maxDesc() + '%';
  $('#addDlg').showModal(); q.focus(); q.select(); updateAddPreview();
}
function updateAddPreview() {
  const p = prodOf(addSku); if (!p) return;
  const qty = Math.max(Number($('#addQty').value) || 0, 0), desc = Math.min(Math.max(Number($('#addDesc').value) || 0, 0), maxDesc());
  const pu = unitPrice({precio: Number(p.Precio_Venta), desc});
  $('#addPU').value = money(pu); $('#addLine').innerHTML = `Total de esta línea: <b>${money(pu * qty)}</b>${desc ? ` <span class="muted">(ahorro ${money((Number(p.Precio_Venta) - pu) * qty)})</span>` : ''}`;
  const lines = state.cart.map(l => ({...l})), ex = lines.find(l => l.sku === addSku);
  if (ex) { ex.cant += qty; if (desc > 0) ex.desc = desc; } else if (qty > 0) lines.push({sku: addSku, nombre: p.Nombre, precio: Number(p.Precio_Venta), desc, cant: qty});
  $('#addSummary').innerHTML = lines.map(l => `<tr${l.sku === addSku ? ' style="background:var(--brand-soft)"' : ''}><td>${esc(l.sku)}</td><td>${esc(l.nombre)}</td><td class="num">${l.cant}</td><td class="num">${money(unitPrice(l))}</td><td class="num">${money(unitPrice(l) * l.cant)}</td></tr>`).join('');
  const t = calcTotals(lines);
  $('#addTotals').innerHTML = `<div><span class="muted">Subtotal</span><span>${money(t.subtotal)}</span></div><div><span class="muted">IGV (18%)</span><span>${money(t.igv)}</span></div><div class="grand"><span>Total</span><span>${money(t.total)}</span></div>`;
}
$('#addQty').addEventListener('input', updateAddPreview); $('#addDesc').addEventListener('input', updateAddPreview);
$('#addForm').onsubmit = e => {
  e.preventDefault();
  const qty = Number($('#addQty').value), desc = Number($('#addDesc').value) || 0;
  if (!Number.isInteger(qty) || qty < 1) return toast('La cantidad debe ser un entero mayor a 0.', false);
  if (desc < 0 || desc > maxDesc()) return toast('Descuento máximo permitido: ' + maxDesc() + '%.', false);
  if (addToCart(addSku, qty, desc)) { $('#addDlg').close(); $('#search').focus(); }
};

/* Tabla de productos agregados: cantidad y descuento editables */
$('#cartBody').addEventListener('change', e => {
  const q = e.target.dataset.cq, d = e.target.dataset.cd;
  if (q) {
    const l = state.cart.find(x => x.sku === q), n = Number(e.target.value);
    if (!Number.isInteger(n) || n < 1) toast('La cantidad debe ser un entero mayor a 0.', false);
    else if (n > stockOf(q)) toast('Stock insuficiente (disponible: ' + stockOf(q) + ')', false);
    else l.cant = n;
  }
  if (d) {
    const l = state.cart.find(x => x.sku === d), v = Number(e.target.value) || 0;
    if (v < 0 || v > maxDesc()) toast('Descuento máximo permitido: ' + maxDesc() + '%.', false); else l.desc = v;
  }
  renderCart();
});
$('#cartBody').addEventListener('click', e => { const s = e.target.closest('[data-cdel]')?.dataset.cdel; if (s) { state.cart = state.cart.filter(l => l.sku !== s); renderCart(); } });
$('#invSearch').addEventListener('input', renderInventory);
$('#cats').onclick = e => { const b = e.target.closest('[data-cat]'); if (b) { state.cat = b.dataset.cat; renderCats(); renderGrid(); } };
$('#grid').onclick = e => { const b = e.target.closest('[data-sku]'); if (b) openAdd(b.dataset.sku); };
$('#btnClear').onclick = () => { state.cart = []; renderCart(); };
$('#btnPay').onclick = () => {
  if (!cajaOpen()) return toast('Abre la caja antes de cobrar.', false);
  const t = totals(), doc = $('#posDoc').value.trim(), nom = $('#posName').value.trim();
  $('#payClient').textContent = 'Cliente: ' + (nom || 'Cliente general') + (doc ? ' · ' + doc : '') + ' · Vendedor: ' + (state.user?.name || state.user?.username || '');
  $('#paySummary').innerHTML = state.cart.map(l => `<tr><td>${esc(l.sku)}</td><td>${esc(l.nombre)}${l.desc ? ` <span class="badge b-info">-${esc(l.desc)}%</span>` : ''}</td><td class="num">${l.cant}</td><td class="num">${money(unitPrice(l))}</td><td class="num">${money(unitPrice(l) * l.cant)}</td></tr>`).join('');
  $('#payTotals').innerHTML = (t.ahorro ? `<div><span class="muted">Ahorro por descuentos</span><span>${money(t.ahorro)}</span></div>` : '') + `<div><span class="muted">Subtotal</span><span>${money(t.subtotal)}</span></div><div><span class="muted">IGV (18%)</span><span>${money(t.igv)}</span></div>`;
  $('#payTotal').textContent = money(t.total); $('#payForm').elements.formato.value = localStorage.getItem('tp_fmt') || 'ticket'; $('#payDlg').showModal();
};
$('#payForm').onsubmit = async e => {
  e.preventDefault(); if (state.paying) return;           // evita ventas duplicadas por doble clic
  state.paying = true; const btn = $('#btnConfirm'); btn.disabled = true;
  const f = Object.fromEntries(new FormData(e.target)), fmt = f.formato || 'ticket'; delete f.formato;
  f.cliente_doc = $('#posDoc').value.trim(); f.cliente_nombre = $('#posName').value.trim(); f.cliente_id = $('#posClientId').value;
  if (f.metodo === 'Crédito' && (!String(f.cliente_doc).trim() || !String(f.cliente_nombre).trim())) { state.paying = false; btn.disabled = false; return toast('Para vender a crédito indica el DNI/RUC y el nombre del cliente.', false); }
  try { localStorage.setItem('tp_fmt', fmt); } catch (x) {}
  try {
    const d = await api.post({action: 'venta', ...f, items: state.cart.map(l => ({sku: l.sku, cant: l.cant, desc: l.desc || 0}))});
    state.cart = []; clearPosClient(); e.target.reset(); $('#payDlg').close(); renderCart(); toast('Venta registrada'); state.lastSale = d.venta; if (fmt !== 'none') printDoc(d.venta, fmt); await refresh();
  } catch (err) { fail(err); if (/caja está cerrada/i.test(err.message)) { $('#payDlg').close(); try { await loadCaja(); } catch (x) {} } }
  finally { state.paying = false; btn.disabled = false; }
};
$('#prodForm').addEventListener('reset', () => setTimeout(() => { $('#prodTitle').textContent = 'Nuevo producto'; $('#prodForm').elements.SKU.readOnly = false; }, 0));
$('#prodForm').onsubmit = async e => {
  e.preventDefault();
  await busy(submitBtn(e), async () => {
    try { await api.post({action: 'guardarProducto', producto: Object.fromEntries(new FormData(e.target))}); e.target.reset(); toast('Producto guardado'); await refresh(); }
    catch (err) { fail(err); }
  });
};
$('#invBody').onclick = async e => {
  const ed = e.target.closest('[data-edit]')?.dataset.edit, del = e.target.closest('[data-del]')?.dataset.del;
  if (ed) {
    const p = state.productos.find(x => String(x.SKU) === ed), f = $('#prodForm');
    if (p.Categoria && ![...f.elements.Categoria.options].some(o => o.value === p.Categoria)) f.elements.Categoria.add(new Option(p.Categoria, p.Categoria));
    Object.keys(p).forEach(k => { if (f.elements[k]) f.elements[k].value = p[k]; });
    f.elements.SKU.readOnly = true; $('#prodTitle').textContent = 'Editar producto'; f.scrollIntoView({behavior: 'smooth', block: 'center'});
  }
  if (del && confirm('¿Eliminar el producto ' + del + '? Esta acción no se puede deshacer.')) {
    try { await api.post({action: 'eliminarProducto', sku: del}); toast('Producto eliminado'); await refresh(); } catch (err) { fail(err); }
  }
};
$('#restockForm').onsubmit = async e => {
  e.preventDefault();
  await busy(submitBtn(e), async () => {
    try { await api.post({action: 'reabastecer', ...Object.fromEntries(new FormData(e.target))}); e.target.reset(); toast('Stock actualizado'); await refresh(); }
    catch (err) { fail(err); }
  });
};
const reprint = (e, list) => { const b = e.target.closest('[data-reprint]'); if (b) printDoc(list.find(v => v.ID_Venta === b.dataset.reprint), b.dataset.fmt || 'ticket'); };
$('#salesBody').onclick = e => reprint(e, state.ventas);
$('#tenantSalesBody').onclick = e => reprint(e, state.tenantReports?.ventas || []);

/* ---------- Caja: apertura y cierre ---------- */
$('#cajaBar').onclick = async e => {
  if (e.target.closest('#btnCajaOpen')) { $('#cajaOpenForm').reset(); $('#cajaOpenDlg').showModal(); }
  if (e.target.closest('#btnCajaMov')) { $('#cajaMovForm').reset(); $('#cajaMovDlg').showModal(); }
  if (e.target.closest('#btnReprintLast')) printDoc(state.lastSale, localStorage.getItem('tp_fmt') === 'a4' ? 'a4' : 'ticket');
  if (e.target.closest('#btnCajaClose')) {
    try { await loadCaja(); } catch (err) { return fail(err); }
    const ci = state.cajaInfo; if (!ci?.caja) return toast('No hay una caja abierta.', false);
    const por = ci.resumen.porMetodo;
    $('#cajaCloseSummary').innerHTML = `<div><span class="muted">Apertura</span><span>${esc(fmtDT(ci.caja.Apertura))}</span></div><div><span class="muted">Monto inicial</span><span>${money(ci.caja.Monto_Inicial)}</span></div>`
      + Object.keys(por).map(m => `<div><span class="muted">${esc(m)} (${por[m].n})</span><span>${money(por[m].total)}</span></div>`).join('')
      + (ci.resumen.devoluciones?.efectivo ? `<div><span class="muted">− Devoluciones en efectivo</span><span>${money(ci.resumen.devoluciones.efectivo)}</span></div>` : '')
      + (ci.resumen.abonosEfectivo ? `<div><span class="muted">+ Abonos en efectivo</span><span>${money(ci.resumen.abonosEfectivo)}</span></div>` : '')
      + (ci.resumen.ingresos ? `<div><span class="muted">+ Ingresos de caja</span><span>${money(ci.resumen.ingresos)}</span></div>` : '')
      + (ci.resumen.egresos ? `<div><span class="muted">− Gastos y retiros</span><span>${money(ci.resumen.egresos)}</span></div>` : '')
      + `<div class="grand"><span>Efectivo esperado</span><span id="cajaEsperado">${money(ci.esperado)}</span></div>`;
    $('#cajaCloseForm').reset(); $('#cajaDiff').textContent = ''; $('#cajaCloseDlg').showModal(); $('#cajaContado').focus();
  }
};
$('#cajaContado').addEventListener('input', e => {
  const exp = state.cajaInfo?.esperado || 0, v = e.target.value === '' ? null : round2(Number(e.target.value) - exp), el = $('#cajaDiff');
  el.textContent = v === null ? '' : v === 0 ? 'Cuadra exacto.' : v > 0 ? `Sobran ${money(v)}` : `Faltan ${money(-v)}`;
  el.style.color = v === null || v === 0 ? '' : v > 0 ? 'var(--warn)' : 'var(--bad)';
});
$('#cajaOpenForm').onsubmit = async e => {
  e.preventDefault();
  await busy(submitBtn(e), async () => {
    try { await api.post({action: 'caja_abrir', monto: e.target.elements.monto.value}); $('#cajaOpenDlg').close(); toast('Caja abierta'); await loadCaja(); }
    catch (err) { fail(err); }
  });
};
$('#cajaCloseForm').onsubmit = async e => {
  e.preventDefault();
  await busy(submitBtn(e), async () => {
    try {
      const d = await api.post({action: 'caja_cerrar', contado: e.target.elements.contado.value, observacion: e.target.elements.observacion.value});
      $('#cajaCloseDlg').close(); state.cajaInfo = {caja: null}; renderCajaBar(); toast('Caja cerrada'); printCierre(d.caja, d.resumen);
    } catch (err) { fail(err); }
  });
};

/* ---------- Ajuste de kardex ---------- */
const ADJ_PH = {CONTEO: 'Stock real contado', SALIDA: 'Unidades a sacar', ENTRADA: 'Unidades a ingresar'};
function updateAdjustPreview() {
  const f = $('#adjustForm'), t = f.elements.tipo.value, q = f.elements.cantidad.value, p = state.productos.find(x => String(x.SKU) === f.elements.sku.value);
  f.elements.cantidad.placeholder = ADJ_PH[t]; f.elements.cantidad.min = t === 'CONTEO' ? 0 : 1;
  if (!p || q === '') return void ($('#adjustPreview').textContent = p ? 'Stock actual: ' + Number(p.Stock) : '');
  const cur = Number(p.Stock), n = Number(q), after = t === 'CONTEO' ? n : t === 'SALIDA' ? cur - n : cur + n;
  $('#adjustPreview').textContent = `Stock actual ${cur} → quedará ${after} (${after - cur >= 0 ? '+' : ''}${after - cur})`;
  $('#adjustPreview').style.color = after < 0 ? 'var(--bad)' : '';
}
['adjustSku', 'adjustTipo', 'adjustQty'].forEach(id => $('#' + id).addEventListener('input', updateAdjustPreview));
$('#adjustForm').onsubmit = async e => {
  e.preventDefault();
  await busy(submitBtn(e), async () => {
    try {
      const d = await api.post({action: 'ajustarStock', ...Object.fromEntries(new FormData(e.target))});
      toast(d.sinCambios ? 'El stock ya coincide con el conteo; no hubo cambios.' : `Stock ajustado: ${d.anterior} → ${d.stock}`);
      e.target.elements.cantidad.value = ''; e.target.elements.observacion.value = ''; await refresh();
    } catch (err) { fail(err); }
  });
};

/* ---------- Respaldo ---------- */
function showBackupInfo() {
  let t = ''; try { t = localStorage.getItem('tp_lastbackup') || ''; } catch (e) {}
  $('#backupInfo').textContent = t ? 'Último respaldo descargado desde este equipo: ' + fmtDT(t) : 'Aún no has descargado un respaldo desde este equipo.';
}
$('#btnBackup').onclick = e => busy(e.currentTarget, async () => {
  try {
    toast('Generando respaldo… puede tardar unos segundos');
    const d = await api.post({action: 'respaldo_descargar'});
    const bin = atob(d.base64), arr = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    const url = URL.createObjectURL(new Blob([arr], {type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    const a = document.createElement('a'); a.href = url; a.download = d.filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 2000);
    try { localStorage.setItem('tp_lastbackup', new Date().toISOString()); } catch (x) {}
    showBackupInfo(); toast('Respaldo descargado');
  } catch (err) { fail(err); }
});
$('#btnBackupAll').onclick = e => busy(e.currentTarget, async () => {
  const out = $('#backupAllResult'); out.textContent = 'Creando copias en Drive…';
  try {
    const d = await api.post({action: 'admin_backup'});
    const link = /^https:\/\/drive\.google\.com\//.test(d.carpeta || '') ? ` · <a class="link" target="_blank" rel="noopener" href="${esc(d.carpeta)}">Abrir carpeta</a>` : '';
    out.innerHTML = `<b>${Number(d.copias)}</b> copias creadas el ${esc(fmtDT(d.fecha))}${link}` + ((d.errores || []).length ? `<div class="notice mt-2">${d.errores.map(esc).join('<br>')}</div>` : '');
  } catch (err) { out.textContent = ''; fail(err); }
});

/* ======================================================================
   NEGOCIO: equipo (administrador del negocio)
   ====================================================================== */
async function loadTeam() {
  if (state.user.role !== 'BUSINESS_ADMIN') return;
  try { const d = await api.post({action: 'tenant_users'}); state.teamUsers = d.users || []; renderTeam(); } catch (e) { fail(e); }
}
function renderTeam() {
  $('#teamUsersBody').innerHTML = state.teamUsers.map(u => `<tr><td><b>${esc(u.Username)}</b><div class="hint">${esc(u.Nombre || '')}</div></td><td>${esc(roleLabel(u.Role))}</td><td><span class="badge ${u.Estado === 'ACTIVO' ? 'b-ok' : 'b-bad'}">${u.Estado === 'ACTIVO' ? 'Activo' : 'Desactivado'}</span></td><td>${u.Role === 'BUSINESS_ADMIN' ? '<span class="hint">Lo gestiona el superadministrador</span>' : `<div class="actions"><button class="link" data-act="team-edit" data-id="${esc(u.ID)}">Editar</button><button class="link warn" data-act="team-pwd" data-id="${esc(u.ID)}">Nueva clave</button></div>`}</td></tr>`).join('') || '<tr><td colspan="4" class="empty">Aún no hay empleados creados.</td></tr>';
}
$('#teamReload').onclick = loadTeam;
$('#teamUserForm').onsubmit = async e => {
  e.preventDefault();
  await busy(submitBtn(e), async () => {
    try { await api.post({action: 'tenant_createUser', ...Object.fromEntries(new FormData(e.target))}); e.target.reset(); toast('Empleado creado correctamente'); await loadTeam(); }
    catch (err) { fail(err); }
  });
};

/* ======================================================================
   NEGOCIO: reportes
   ====================================================================== */
async function loadTenantReports() {
  try {
    const d = await api.post({action: 'tenant_reports', desde: $('#repFrom').value, hasta: $('#repTo').value, sku: $('#repSku').value});
    const r = d.reports || {}; state.tenantReports = r; const s = r.resumen || {};
    $('#tenantReportKpis').innerHTML = kpi('Ventas netas', money(s.ventasNetas), (s.cantidadVentas || 0) + ' ventas · bruto ' + money(s.totalVentas) + ' − devoluciones ' + money(s.devoluciones)) + kpi('Compras del periodo', money(s.compras), 'Mercadería ingresada') + kpi('Por cobrar', money(s.porCobrar), 'Créditos pendientes de clientes', Number(s.porCobrar) > 0 ? 'warn' : 'ok') + kpi('Inventario a costo', money(s.valorCosto), (s.productos || 0) + ' productos')
      + kpi('Inventario a venta', money(s.valorVenta), (s.unidadesStock || 0) + ' unidades en stock')
      + kpi('Utilidad', money(s.utilidad), 'Ventas netas sin IGV − costo real de cada venta', Number(s.utilidad) < 0 ? 'bad' : 'ok');
    $('#tenantSalesBody').innerHTML = (r.ventas || []).slice().reverse().map(v => `<tr><td>${esc(fmtDT(v.Fecha))}</td><td>${esc(nroCI(v))}</td><td>${esc(v.Cliente_Nombre)}</td><td>${esc(v.Metodo_Pago)} ${estadoBadge(v)}</td><td class="num">${money(v.Subtotal)}</td><td class="num">${money(v.IGV_Impuesto)}</td><td class="num"><b>${money(v.Total)}</b></td><td class="whitespace-nowrap">${saleActions(v)}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">No hay ventas en este periodo.</td></tr>';
    const prods = (r.inventario && r.inventario.length) ? r.inventario : (state.productos || []);
    $('#tenantKardexBody').innerHTML = (r.kardex || []).slice().reverse().map(m => {
      const p = prods.find(x => String(x.SKU) === String(m.SKU)), inc = /ENTRADA|INICIAL/.test(m.Tipo);
      return `<tr><td>${esc(fmtDT(m.Fecha))}</td><td>${esc(m.SKU)}</td><td>${esc(p?.Nombre || '—')}</td><td>${esc(m.Tipo)}</td><td class="num" style="color:var(${inc ? '--ok' : '--bad'})">${inc ? '+' : '−'}${Number(m.Cantidad || 0)}</td><td class="num">${Number(m.Saldo_Despues || 0)}</td><td>${esc(m.Usuario || '')}</td><td>${esc(m.Referencia || '')}</td></tr>`;
    }).join('') || '<tr><td colspan="8" class="empty">No hay movimientos para este filtro.</td></tr>';
    $('#kardexNotice').textContent = 'El Kardex contiene los movimientos guardados desde la activación del registro de inventario; los anteriores no pueden reconstruirse.';
    $('#tenantValuedBody').innerHTML = (r.inventario || []).map(p => `<tr><td>${esc(p.SKU)}</td><td>${esc(p.Nombre)}</td><td class="num">${Number(p.Stock || 0)}</td><td class="num">${money(p.Precio_Costo)}</td><td class="num">${money(p.Valor_Costo)}</td><td class="num">${money(p.Precio_Venta)}</td><td class="num"><b>${money(p.Valor_Venta)}</b></td></tr>`).join('') || '<tr><td colspan="7" class="empty">No hay productos registrados.</td></tr>';
    renderReportExtras(r);
  } catch (e) { fail(e); }
}
function renderReportExtras(r) {
  $('#tenantRetBody').innerHTML = (r.devoluciones || []).slice().reverse().map(d => `<tr><td>${esc(fmtDT(d.Fecha))}</td><td>${esc(nroCI({Nro: d.Nro}))}</td><td>${d.Tipo === 'ANULACION' ? 'Anulación' : 'Parcial'}</td><td>${esc(d.Motivo)}</td><td>${esc(d.Usuario)}</td><td>${esc(d.Metodo_Pago)}</td><td class="num" style="color:var(--bad)">−${money(d.Monto)}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">No hay devoluciones en este periodo.</td></tr>';
  const days = (r.porDia || []).slice(-14).map(d => ({label: String(d.label).slice(5), value: Math.max(d.total, 0)}));
  vbars($('#repDayChart'), days, v => 'S/ ' + Math.round(v));
  const f = v => money(v);
  hbars($('#repMethod'), (r.porMetodo || []).map(x => ({label: `${x.label} (${x.n})`, value: Math.max(x.total, 0)})), f);
  hbars($('#repTop'), (r.topProductos || []).slice(0, 8).map(x => ({label: `${x.label} · ${x.cant} uds.`, value: Math.max(x.total, 0)})), f);
  hbars($('#repCat'), (r.porCategoria || []).map(x => ({label: `${x.label} · utilidad ${money(x.utilidad)}`, value: Math.max(x.total, 0)})), f);
  hbars($('#repSeller'), (r.porVendedor || []).map(x => ({label: `${x.label} (${x.n})`, value: Math.max(x.total, 0)})), f);
  const inv = r.inventario || [], cat = {};
  inv.forEach(p => { const k = p.Categoria || 'Sin categoría'; cat[k] = (cat[k] || 0) + Number(p.Valor_Costo || 0); });
  hbars($('#valuedCat'), Object.entries(cat).sort((a, b) => b[1] - a[1]).map(([label, value]) => ({label, value: round2(value)})), f);
  const tc = inv.reduce((a, p) => a + Number(p.Valor_Costo || 0), 0), tv = inv.reduce((a, p) => a + Number(p.Valor_Venta || 0), 0), tu = inv.reduce((a, p) => a + Number(p.Stock || 0), 0);
  if (inv.length) $('#tenantValuedBody').insertAdjacentHTML('beforeend', `<tr style="font-weight:700"><td colspan="2">TOTAL (utilidad potencial ${money(tv - tc)})</td><td class="num">${tu}</td><td></td><td class="num">${money(tc)}</td><td></td><td class="num">${money(tv)}</td></tr>`);
  $('#tenantCajasBody').innerHTML = (r.cajas || []).slice().reverse().map(c => {
    const dif = Number(c.Diferencia || 0), open = c.Estado === 'ABIERTA';
    return `<tr><td>${esc(fmtDT(c.Apertura))}</td><td>${open ? '—' : esc(fmtDT(c.Cierre))}</td><td>${esc(c.Usuario_Apertura)}${c.Usuario_Cierre && c.Usuario_Cierre !== c.Usuario_Apertura ? ' / ' + esc(c.Usuario_Cierre) : ''}</td><td class="num">${money(c.Monto_Inicial)}</td><td class="num">${open ? '—' : money(c.Ventas_Efectivo)}</td><td class="num">${open ? '—' : money(c.Esperado)}</td><td class="num">${open ? '—' : money(c.Monto_Contado)}</td><td class="num" style="color:var(${dif < 0 ? '--bad' : dif > 0 ? '--warn' : '--ok'})">${open ? '—' : (dif > 0 ? '+' : '') + money(dif)}</td><td><span class="badge ${open ? 'b-warn' : 'b-ok'}">${open ? 'Abierta' : 'Cerrada'}</span></td><td>${open ? '' : `<button class="link" data-cierre="${esc(c.ID)}">Imprimir</button>`}</td></tr>`;
  }).join('') || '<tr><td colspan="10" class="empty">No hay cajas en este periodo.</td></tr>';
}
$('#tenantCajasBody').onclick = e => {
  const id = e.target.closest('[data-cierre]')?.dataset.cierre, c = (state.tenantReports?.cajas || []).find(x => x.ID === id); if (!c) return;
  let r = {}; try { r = JSON.parse(c.Resumen_JSON || '{}'); } catch (x) {}
  printCierre(c, r);
};
$('#exportCajas').onclick = () => exportRowsCsv('TechPOS_cierres_caja.csv', (state.tenantReports?.cajas || []).map(({Resumen_JSON, ...c}) => c));
$('#repApply').onclick = loadTenantReports;
$('#exportSales').onclick = () => exportRowsCsv('TechPOS_reporte_ventas.csv', state.tenantReports?.ventas || []);
$('#exportKardex').onclick = () => exportRowsCsv('TechPOS_kardex.csv', state.tenantReports?.kardex || []);
$('#exportValued').onclick = () => exportRowsCsv('TechPOS_inventario_valorizado.csv', state.tenantReports?.inventario || []);
function exportRowsCsv(filename, rows, cols) {
  if (!rows.length) return toast('No hay datos para exportar', false);
  cols = cols || Object.keys(rows[0]); const q = v => { let s = String(v ?? ''); if (typeof v === 'string' && /^[=+\-@]/.test(s) && isNaN(Number(s))) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
  const csv = '\ufeff' + [cols.join(';'), ...rows.map(r => cols.map(k => q(r[k])).join(';'))].join('\r\n');
  const url = URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8;'}));
  const a = document.createElement('a'); a.href = url; a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* ======================================================================
   SUPERADMIN: panel general
   ====================================================================== */
const ACTION_LABEL = {login: 'Inicio de sesión', logout: 'Cierre de sesión', venta: 'Venta', guardarProducto: 'Producto guardado', eliminarProducto: 'Producto eliminado',
  reabastecer: 'Reabastecimiento', tenant_createUser: 'Empleado creado', tenant_updateUser: 'Empleado editado', admin_createBusiness: 'Negocio creado',
  admin_updateBusiness: 'Negocio editado', admin_updateLicense: 'Licencia renovada', admin_suspend: 'Estado de negocio cambiado', admin_createUser: 'Usuario creado',
  admin_updateUser: 'Usuario editado', admin_resetPassword: 'Clave restablecida', admin_deleteUser: 'Usuario eliminado'};
const actionLabel = a => ACTION_LABEL[a] || a || '—';
function detailObj(raw) { try { return JSON.parse(raw || '{}') || {}; } catch (e) { return {}; } }
const detailText = raw => { const o = detailObj(raw), t = Object.entries(o).map(([k, v]) => k + ': ' + v).join(' · '); return t || '—'; };

async function loadAdminDash() {
  try {
    const d = (await api.post({action: 'admin_dashboard'})).dashboard; state.adminDashLic = d.licencias || [];
    $('#aKpis').innerHTML = kpi('Negocios activos', d.activos, 'de ' + d.negocios + ' registrados', 'ok')
      + kpi('Por vencer', d.porVencer, 'En los próximos 15 días', d.porVencer ? 'warn' : '')
      + kpi('Vencidos', d.vencidos, d.suspendidos + ' suspendidos', d.vencidos ? 'bad' : '')
      + kpi('Usuarios activos', d.usuariosActivos, 'de ' + d.usuarios + ' en total');
    vbars($('#aLogins'), (d.logins || []).map(x => ({label: new Date(x.dia + 'T12:00:00').toLocaleDateString('es-PE', {weekday: 'short', day: 'numeric'}), value: Math.max(x.total, 0)})));
    hbars($('#aPlans'), ['PRUEBA', 'MENSUAL', 'TRIMESTRAL', 'ANUAL'].map(k => ({label: planShort(k), value: Number((d.planes || {})[k] || 0)})));
    $('#aExpiring').innerHTML = (d.licencias || []).map(b => { const s = bizStatus(b); return `<tr><td><b>${esc(b.Nombre)}</b></td><td>${esc(planShort(b.Plan))}</td><td>${esc(fmtDate(b.Vencimiento))} <span class="hint">${esc(daysText(b.Vencimiento))}</span></td><td><span class="badge b-${s.tone}">${s.label}</span></td><td><button class="link" data-act="renew" data-id="${esc(b.ID)}">Renovar</button></td></tr>`; }).join('') || '<tr><td colspan="5" class="empty">Ninguna licencia vence pronto.</td></tr>';
    $('#aFeed').innerHTML = (d.actividad || []).map(x => { const err = x.Estado === 'ERROR'; return `<li><span class="dot ${err ? 'err' : ''}"></span><div><b>${esc(actionLabel(x.Accion))}</b> · ${esc(x.Usuario || '—')}<small>${esc(fmtDT(x.Fecha))}${err ? ' · ' + esc(detailObj(x.Detalle).error || 'Error') : ''}</small></div></li>`; }).join('') || '<li class="empty">Sin actividad registrada.</li>';
  } catch (e) { fail(e); }
}

/* ======================================================================
   SUPERADMIN: negocios
   ====================================================================== */
function bizStatus(b) {
  const n = daysLeft(b.Vencimiento);
  if (String(b.Estado) === 'SUSPENDIDO') return {key: 'SUSPENDIDO', label: 'Suspendido', tone: 'bad', soon: false};
  if (n !== null && n < 0) return {key: 'VENCIDO', label: 'Vencido', tone: 'bad', soon: false};
  if (n !== null && n <= EXPIRY_WARN_DAYS) return {key: 'ACTIVO', label: 'Por vencer', tone: 'warn', soon: true};
  return {key: 'ACTIVO', label: 'Activo', tone: 'ok', soon: false};
}
async function loadBusinesses() {
  try { state.businesses = (await api.post({action: 'admin_businesses'})).businesses || []; renderBusinesses(); } catch (e) { fail(e); }
}
function renderBusinesses() {
  const q = $('#bizSearch').value.trim().toLowerCase(), f = $('#bizFilter').value;
  const list = state.businesses.filter(b => { const s = bizStatus(b); return (!q || [b.Nombre, b.RUC, b.Email].some(x => String(x || '').toLowerCase().includes(q))) && (!f || (f === 'POR_VENCER' ? s.soon : s.key === f)); });
  $('#businessBody').innerHTML = list.map(b => {
    const s = bizStatus(b), suspended = String(b.Estado) === 'SUSPENDIDO';
    return `<tr><td><b>${esc(b.Nombre)}</b><div class="hint">${esc([b.RUC, b.Email].filter(Boolean).join(' · '))}</div></td><td><span class="badge b-${s.tone}">${s.label}</span></td><td>${esc(planShort(b.Plan))}</td><td>${esc(fmtDate(b.Vencimiento))} <span class="hint">${esc(daysText(b.Vencimiento))}</span></td><td>${Number(b.UsuariosActivos || 0)} <span class="hint">/ ${Number(b.Usuarios || 0)}</span></td><td><div class="actions"><button class="link" data-act="biz-users" data-id="${esc(b.ID)}">Usuarios</button><button class="link" data-act="edit-biz" data-id="${esc(b.ID)}">Editar</button><button class="link" data-act="renew" data-id="${esc(b.ID)}">Renovar</button><button class="link ${suspended ? '' : 'warn'}" data-act="toggle" data-id="${esc(b.ID)}">${suspended ? 'Activar' : 'Suspender'}</button></div></td></tr>`;
  }).join('') || '<tr><td colspan="6" class="empty">No hay negocios que coincidan.</td></tr>';
}
$('#bizSearch').addEventListener('input', renderBusinesses); $('#bizFilter').addEventListener('change', renderBusinesses);
$('#btnNewBiz').onclick = () => openBusinessDlg(null);

function openBusinessDlg(b) {
  const f = $('#businessForm'); f.reset(); setMode($('#businessDlg'), b ? 'edit' : 'create');
  $('#businessDlgTitle').textContent = b ? 'Editar negocio' : 'Nuevo negocio y licencia';
  f.elements.username.required = !b; f.elements.password.required = !b; f.elements.businessId.value = b ? b.ID : '';
  if (b) {
    f.elements.nombre.value = b.Nombre || ''; f.elements.ruc.value = b.RUC || ''; f.elements.telefono.value = b.Telefono || ''; f.elements.email.value = b.Email || '';
    f.elements.planEdit.value = planKey(b.Plan); f.elements.vencimiento.value = dayKey(b.Vencimiento); f.dataset.origVence = f.elements.vencimiento.value;
  }
  $('#businessDlg').showModal();
}
$('#businessForm').onsubmit = async e => {
  e.preventDefault(); const v = Object.fromEntries(new FormData(e.target));
  await busy(submitBtn(e), async () => {
    try {
      if (!v.businessId) {
        const d = await api.post({action: 'admin_createBusiness', nombre: v.nombre, ruc: v.ruc, email: v.email, telefono: v.telefono, username: v.username.trim(), password: v.password, plan: v.planCreate});
        $('#businessDlg').close(); showSecret('Negocio creado', v.username.trim(), v.password, 'Base de datos independiente: ' + d.business.databaseUrl);
      } else {
        await api.post({action: 'admin_updateBusiness', businessId: v.businessId, nombre: v.nombre, ruc: v.ruc, email: v.email, telefono: v.telefono, plan: v.planEdit, vencimiento: v.vencimiento !== e.target.dataset.origVence ? v.vencimiento : ''});
        $('#businessDlg').close(); toast('Negocio actualizado');
      }
      await loadBusinesses();
    } catch (err) { fail(err); }
  });
};
function openLicenseDlg(b) {
  const f = $('#licenseForm'); f.elements.businessId.value = b.ID; f.elements.plan.value = planKey(b.Plan);
  $('#licenseInfo').textContent = b.Nombre + ' · vence el ' + fmtDate(b.Vencimiento) + ' ' + daysText(b.Vencimiento);
  $('#licenseDlg').showModal();
}
$('#licenseForm').onsubmit = async e => {
  e.preventDefault(); const v = Object.fromEntries(new FormData(e.target));
  await busy(submitBtn(e), async () => {
    try { await api.post({action: 'admin_updateLicense', businessId: v.businessId, plan: v.plan}); $('#licenseDlg').close(); toast('Licencia renovada con plan ' + planShort(v.plan)); refreshAdminViews(); }
    catch (err) { fail(err); }
  });
};
const refreshAdminViews = () => { if (state.view === 'adash') loadAdminDash(); else if (state.view === 'businesses') loadBusinesses(); else if (state.view === 'users') loadAdminUsers(); };

/* ======================================================================
   SUPERADMIN: usuarios y claves
   ====================================================================== */
async function loadAdminUsers() {
  try {
    const [u, b] = await Promise.all([api.post({action: 'admin_users'}), api.post({action: 'admin_businesses'})]);
    state.adminUsers = u.users || []; state.businesses = b.businesses || [];
    const sel = $('#userBizFilter'), cur = state.userFilter || sel.value || '';
    sel.innerHTML = '<option value="">Todos los negocios</option>' + state.businesses.map(x => `<option value="${esc(x.ID)}">${esc(x.Nombre)}</option>`).join('');
    sel.value = cur; state.userFilter = ''; renderAdminUsers();
  } catch (e) { fail(e); }
}
function renderAdminUsers() {
  const q = $('#userSearch').value.trim().toLowerCase(), biz = $('#userBizFilter').value;
  const list = state.adminUsers.filter(u => (!biz || String(u.BusinessId) === biz) && (!q || String(u.Username).toLowerCase().includes(q) || String(u.Nombre || '').toLowerCase().includes(q)));
  $('#adminUsersBody').innerHTML = list.map(u => `<tr><td><b>${esc(u.Username)}</b><div class="hint">${esc(u.Nombre || '')}</div></td><td>${esc(u.BusinessNombre)}</td><td>${esc(roleLabel(u.Role))}</td><td><span class="badge ${u.Estado === 'ACTIVO' ? 'b-ok' : 'b-bad'}">${u.Estado === 'ACTIVO' ? 'Activo' : 'Desactivado'}</span></td><td><div class="actions"><button class="link" data-act="edit-user" data-id="${esc(u.ID)}">Editar</button><button class="link warn" data-act="pwd-user" data-id="${esc(u.ID)}">Restablecer clave</button></div></td></tr>`).join('') || '<tr><td colspan="5" class="empty">No hay usuarios que coincidan.</td></tr>';
}
$('#userSearch').addEventListener('input', renderAdminUsers); $('#userBizFilter').addEventListener('change', renderAdminUsers);
$('#btnNewUser').onclick = () => openUserDlg(null, 'admin');

function openUserDlg(u, scope, resetPass) {
  const f = $('#userForm'), create = !u; f.reset(); state.userScope = scope; setMode($('#userDlg'), create ? 'create' : 'edit');
  const roles = [['CAJERO', 'Cajero'], ['VENDEDOR', 'Vendedor'], ['ALMACEN', 'Almacén']];
  if (scope === 'admin') roles.unshift(['BUSINESS_ADMIN', 'Administrador del negocio']);
  f.elements.role.innerHTML = roles.map(([v, l]) => `<option value="${v}">${l}</option>`).join('');
  f.elements.userId.value = u ? u.ID : '';
  if (create) {
    f.elements.businessId.innerHTML = state.businesses.map(b => `<option value="${esc(b.ID)}">${esc(b.Nombre)}</option>`).join('');
    f.elements.businessId.value = $('#userBizFilter').value || (state.businesses[0]?.ID ?? ''); f.elements.role.value = 'VENDEDOR';
  } else {
    f.elements.username.value = u.Username; f.elements.nombre.value = u.Nombre || ''; f.elements.role.value = u.Role; f.elements.estado.value = u.Estado;
  }
  f.elements.username.readOnly = scope !== 'admin' && !create; f.elements.password.required = create; f.elements.password.type = 'text';
  $('#passLabel').textContent = create ? 'Clave inicial' : 'Nueva clave';
  f.elements.password.placeholder = create ? 'Mínimo 10 caracteres' : 'Déjalo vacío para no cambiarla';
  $('#userDlgTitle').textContent = create ? 'Nuevo usuario' : resetPass ? 'Restablecer clave' : 'Editar usuario';
  $('#userDlgBiz').textContent = u ? (u.BusinessNombre || state.user.businessName || '') : '';
  $('#userDelete').classList.toggle('hidden', create || scope !== 'admin');
  if (resetPass) f.elements.password.value = genPass();
  $('#userDlg').showModal(); if (resetPass) f.elements.password.focus();
}
$('#userForm').onsubmit = async e => {
  e.preventDefault(); const v = Object.fromEntries(new FormData(e.target)), scope = state.userScope;
  await busy(submitBtn(e), async () => {
    try {
      const username = String(v.username || '').trim();
      if (!v.userId) {
        await api.post({action: 'admin_createUser', businessId: v.businessId, username, nombre: v.nombre, role: v.role, password: v.password});
        $('#userDlg').close(); showSecret('Usuario creado', username, v.password);
      } else {
        const body = {action: scope === 'admin' ? 'admin_updateUser' : 'tenant_updateUser', userId: v.userId, nombre: v.nombre, role: v.role, estado: v.estado};
        if (scope === 'admin') body.username = username;
        if (v.password) body.password = v.password;
        await api.post(body); $('#userDlg').close();
        if (v.password) showSecret('Clave actualizada', username, v.password, 'Las sesiones abiertas de este usuario se cerraron; deberá ingresar con la nueva clave.'); else toast('Usuario actualizado');
      }
      scope === 'admin' ? loadAdminUsers() : loadTeam();
    } catch (err) { fail(err); }
  });
};
$('#userDelete').onclick = async () => {
  const f = $('#userForm'), name = f.elements.username.value;
  if (!confirm(`¿Eliminar definitivamente al usuario "${name}"? Si solo quieres impedir su acceso, desactívalo en su lugar.`)) return;
  try { await api.post({action: 'admin_deleteUser', userId: f.elements.userId.value}); $('#userDlg').close(); toast('Usuario eliminado'); loadAdminUsers(); } catch (err) { fail(err); }
};

/* Acciones de tabla (negocios, usuarios, equipo, licencias por vencer) */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const id = b.dataset.id, act = b.dataset.act;
  const biz = state.businesses.find(x => String(x.ID) === id) || (state.adminDashLic || []).find(x => String(x.ID) === id);
  try {
    if (act === 'edit-biz') openBusinessDlg(biz);
    else if (act === 'renew') openLicenseDlg(biz || {ID: id, Nombre: 'Negocio', Plan: 'MENSUAL', Vencimiento: ''});
    else if (act === 'biz-users') { state.userFilter = id; showView('users'); }
    else if (act === 'toggle') {
      const suspend = String(biz.Estado) !== 'SUSPENDIDO';
      if (!confirm(suspend ? `¿Suspender "${biz.Nombre}"? Sus usuarios no podrán ingresar hasta que lo actives.` : `¿Activar "${biz.Nombre}"?`)) return;
      await api.post({action: 'admin_suspend', businessId: id, suspend}); toast(suspend ? 'Negocio suspendido' : 'Negocio activado'); await loadBusinesses();
    }
    else if (act === 'edit-user') openUserDlg(state.adminUsers.find(x => String(x.ID) === id), 'admin');
    else if (act === 'pwd-user') openUserDlg(state.adminUsers.find(x => String(x.ID) === id), 'admin', true);
    else if (act === 'team-edit') openUserDlg(state.teamUsers.find(x => String(x.ID) === id), 'tenant');
    else if (act === 'team-pwd') openUserDlg(state.teamUsers.find(x => String(x.ID) === id), 'tenant', true);
  } catch (err) { fail(err); }
});

/* ======================================================================
   SUPERADMIN: reportes y auditoría
   ====================================================================== */
async function loadSystemReport() {
  try {
    const r = (await api.post({action: 'admin_system_report'})).report || {};
    $('#systemReportKpis').innerHTML = kpi('Tiendas registradas', Number(r.totalNegocios || 0), (r.negociosActivos || 0) + ' activas') + kpi('Licencias vencidas', Number(r.licenciasVencidas || 0), (r.negociosSuspendidos || 0) + ' suspendidas', r.licenciasVencidas ? 'bad' : '')
      + kpi('Usuarios', Number(r.totalUsuarios || 0), (r.usuariosActivos || 0) + ' activos') + kpi('Accesos / errores', (r.accesosRegistrados || 0) + ' / ' + (r.erroresRegistrados || 0), 'Según los últimos eventos', r.erroresRegistrados ? 'warn' : '');
    state.auditLogs = r.auditoria || []; $('#reportGenerated').textContent = 'Últimos 200 eventos · generado ' + fmtDT(r.generado); renderAudit();
  } catch (e) { fail(e); }
}
function renderAudit() {
  const f = $('#auditFilter').value, rows = state.auditLogs.filter(x => !f || x.Estado === f);
  $('#auditBody').innerHTML = rows.map(x => `<tr><td class="whitespace-nowrap">${esc(fmtDT(x.Fecha))}</td><td>${esc(x.Usuario || '—')}</td><td>${esc(roleLabel(x.Rol))}</td><td>${esc(actionLabel(x.Accion))}</td><td><span class="badge ${x.Estado === 'ERROR' ? 'b-bad' : 'b-ok'}">${esc(x.Estado === 'ERROR' ? 'Error' : 'Correcto')}</span></td><td class="max-w-xs truncate" title="${esc(x.Detalle || '')}">${esc(detailText(x.Detalle))}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">No hay eventos para este filtro.</td></tr>';
}
$('#auditFilter').addEventListener('change', renderAudit);
$('#reportExport').onclick = () => exportRowsCsv('TechPOS_reporte_sistema.csv', state.auditLogs, ['Fecha', 'Usuario', 'Rol', 'BusinessId', 'Accion', 'Estado', 'Detalle']);

/* ---------- Inicio ---------- */
/* ---------- Estado del sistema (login) ---------- */
const SYS = {
  checking: ['Verificando…', 'Verificando…'],
  ok: ['Sistema operativo', 'Conectada (Google Sheets)'],
  nodb: ['Base de datos sin conexión', 'Sin conexión con Google Sheets'],
  down: ['Sin conexión con el servidor', 'No disponible']
};
let sysKind = 'checking';
function setSys(k) {
  sysKind = k; $('#statusPill').dataset.state = k; $('#statusPill span').textContent = SYS[k][0];
  $('#techState').textContent = SYS[k][0]; $('#techDb').textContent = SYS[k][1]; $('#techVersion').textContent = APP_VERSION;
}
async function checkHealth() {
  setSys('checking');
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 9000);
  try {
    const r = await fetch(API_URL + '?action=health&_=' + Date.now(), {signal: ctl.signal}), d = await r.json();
    setSys(d && d.ok ? (d.db === false ? 'nodb' : 'ok') : 'down');
  } catch (e) { setSys('down'); }
  finally { clearTimeout(t); }
}
$('#statusPill').onclick = () => { $('#statusDlg').showModal(); checkHealth(); };
$('#statusDlg').addEventListener('click', e => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$('#supportBtn').onclick = () => {
  if (!SUPPORT_WHATSAPP) return toast('Falta configurar SUPPORT_WHATSAPP en app.js.', false);
  const msg = `Hola, necesito soporte técnico de ${APP_VERSION}. Estado del sistema: ${SYS[sysKind][0]}.`;
  window.open('https://wa.me/' + SUPPORT_WHATSAPP + '?text=' + encodeURIComponent(msg), '_blank', 'noopener');
};
checkHealth();

/* ---------- Clientes en el POS ---------- */
function fillClientLists() {
  const cs = state.clientes || [];
  $('#clientDocs').innerHTML = cs.filter(c => c.Documento).map(c => `<option value="${esc(c.Documento)}">${esc(c.Nombre)}</option>`).join('');
  $('#clientNames').innerHTML = cs.map(c => `<option value="${esc(c.Nombre)}"></option>`).join('');
}
function clearPosClient() { $('#posDoc').value = ''; $('#posName').value = ''; $('#posClientId').value = ''; $('#posClientInfo').textContent = ''; }
function pickClient(by) {
  const v = String(by === 'doc' ? $('#posDoc').value : $('#posName').value).trim().toLowerCase();
  const c = v ? (state.clientes || []).find(x => String(by === 'doc' ? x.Documento : x.Nombre).toLowerCase() === v) : null;
  $('#posClientId').value = c ? c.ID : '';
  if (c) { if (by === 'doc') $('#posName').value = c.Nombre; else $('#posDoc').value = c.Documento || ''; }
  $('#posClientInfo').textContent = c ? (Number(c.Saldo) > 0 ? `Cliente registrado · debe ${money(c.Saldo)}` : 'Cliente registrado') : '';
}
$('#posDoc').addEventListener('input', () => pickClient('doc'));
$('#posName').addEventListener('input', () => pickClient('name'));

/* ---------- Gastos y retiros de caja ---------- */
$('#cajaMovForm').onsubmit = async e => {
  e.preventDefault();
  await busy(submitBtn(e), async () => {
    try { await api.post({action: 'caja_mov', ...Object.fromEntries(new FormData(e.target))}); $('#cajaMovDlg').close(); toast('Movimiento registrado'); await loadCaja(); }
    catch (err) { fail(err); }
  });
};

/* ---------- Devoluciones y anulaciones ---------- */
let returnSaleId = '';
function returnedQty(id) {
  const m = {}; (state.devoluciones || []).filter(d => d.ID_Venta === id).forEach(d => parseJ(d.Items_JSON).forEach(i => { m[i.sku] = (m[i.sku] || 0) + Number(i.cant || 0); })); return m;
}
function openReturn(id) {
  const v = (state.ventas || []).find(x => x.ID_Venta === id); if (!v) return toast('Venta no encontrada. Actualiza la página.', false);
  const got = returnedQty(id), sold = {};
  parseItems(v).forEach(i => { const k = String(i.sku); sold[k] = sold[k] || {sku: k, nombre: i.nombre, cant: 0}; sold[k].cant += Number(i.cant || 0); });
  const rows = Object.values(sold).map(i => ({...i, dev: got[i.sku] || 0, rest: i.cant - (got[i.sku] || 0)}));
  if (!rows.some(r => r.rest > 0)) return toast('Esta venta ya fue devuelta por completo.', false);
  returnSaleId = id;
  $('#returnInfo').textContent = `${nroCI(v)} · ${fmtDT(v.Fecha)} · ${v.Cliente_Nombre} · ${v.Metodo_Pago} · ${money(v.Total)}`;
  $('#returnLines').innerHTML = rows.map(r => `<tr><td>${esc(r.nombre)}<div class="hint">${esc(r.sku)}</div></td><td class="num">${r.cant}</td><td class="num">${r.dev}</td><td class="num"><input type="number" min="0" max="${r.rest}" step="1" value="0" data-rsku="${esc(r.sku)}" ${r.rest ? '' : 'disabled'} class="input" style="width:5rem;text-align:right" aria-label="Cantidad a devolver"></td></tr>`).join('');
  $('#returnNote').textContent = v.Metodo_Pago === 'Efectivo' ? 'Se descontará el efectivo devuelto de la caja abierta.' : v.Metodo_Pago === 'Crédito' ? 'Se reducirá la deuda del cliente.' : 'El stock vuelve al inventario y queda en el Kardex.';
  $('#returnForm').reset(); $('#returnDlg').showModal();
}
async function sendReturn(anular) {
  const items = [...$$('#returnLines [data-rsku]')].map(i => ({sku: i.dataset.rsku, cant: Number(i.value) || 0})).filter(i => i.cant > 0);
  const motivo = $('#returnMotivo').value.trim();
  if (!motivo) return toast('Indica el motivo.', false);
  if (!anular && !items.length) return toast('Indica cuántas unidades devolver.', false);
  if (anular && !confirm('¿Anular la venta completa? Se devolverá todo lo que aún no se haya devuelto.')) return;
  try {
    const d = await api.post({action: 'devolverVenta', id: returnSaleId, items, motivo, anular});
    $('#returnDlg').close(); toast(anular ? 'Venta anulada' : 'Devolución registrada'); printDevolucion(d.devolucion);
    await refresh(); if (state.view === 'reports') loadTenantReports();
  } catch (err) { fail(err); }
}
$('#returnForm').onsubmit = e => { e.preventDefault(); busy(submitBtn(e), () => sendReturn(false)); };
$('#returnAll').onclick = e => busy(e.currentTarget, () => sendReturn(true));
document.addEventListener('click', e => {
  const r = e.target.closest('[data-return]'); if (r) openReturn(r.dataset.return);
  const g = e.target.closest('[data-goto]'); if (g) showView(g.dataset.goto);
});

/* ---------- Clientes ---------- */
function custStats() {
  const m = {};
  (state.ventas || []).forEach(v => { const k = v.Cliente_ID; if (!k) return; const o = m[k] || (m[k] = {n: 0, total: 0, last: ''}); o.n++; o.total += Number(v.Total || 0); if (String(v.Fecha) > o.last) o.last = String(v.Fecha); });
  (state.devoluciones || []).forEach(d => { const k = d.Cliente_ID; if (k && m[k]) m[k].total -= Number(d.Monto || 0); });
  return m;
}
function renderCustomers() {
  const q = ($('#custSearch').value || '').trim().toLowerCase(), st = custStats(), all = state.clientes || [];
  const list = all.filter(c => !q || [c.Nombre, c.Documento, c.Telefono].some(x => String(x || '').toLowerCase().includes(q)));
  const deudores = all.filter(c => Number(c.Saldo) > 0);
  $('#custKpis').innerHTML = kpi('Clientes', all.length, 'Registrados') + kpi('Con deuda', deudores.length, 'Créditos pendientes', deudores.length ? 'warn' : 'ok') + kpi('Por cobrar', money(round2(deudores.reduce((s, c) => s + Number(c.Saldo), 0))), 'Total de deudas', deudores.length ? 'warn' : 'ok');
  $('#custBody').innerHTML = list.map(c => { const s = st[c.ID] || {n: 0, total: 0, last: ''}; return `<tr><td>${esc(c.Nombre)}<div class="hint">${esc(c.Email || '')}</div></td><td>${esc(c.Documento || '—')}</td><td>${esc(c.Telefono || '—')}</td><td class="num">${s.n}</td><td class="num">${money(s.total)}</td><td>${s.last ? esc(fmtDT(s.last)) : '—'}</td><td class="num">${Number(c.Saldo) > 0 ? `<span class="badge b-warn">${money(c.Saldo)}</span>` : '—'}</td><td class="whitespace-nowrap"><button class="link" data-chist="${esc(c.ID)}">Historial</button> · <button class="link" data-cedit="${esc(c.ID)}">Editar</button>${Number(c.Saldo) > 0 ? ` · <button class="link warn" data-cpay="${esc(c.ID)}">Abonar</button>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="8" class="empty">No hay clientes. Se registran solos al vender con DNI/RUC y nombre, o con «Nuevo cliente».</td></tr>';
}
$('#custSearch').addEventListener('input', renderCustomers);
function openCustomer(c) {
  const f = $('#customerForm'); f.reset();
  ['ID', 'Documento', 'Nombre', 'Telefono', 'Email', 'Direccion'].forEach(k => { f.elements[k].value = c ? (c[k] ?? '') : ''; });
  $('#customerTitle').textContent = c ? 'Editar cliente' : 'Nuevo cliente'; $('#customerDlg').showModal();
}
$('#custNew').onclick = () => openCustomer(null);
$('#customerForm').onsubmit = async e => {
  e.preventDefault();
  await busy(submitBtn(e), async () => {
    try { await api.post({action: 'clienteGuardar', cliente: Object.fromEntries(new FormData(e.target))}); $('#customerDlg').close(); toast('Cliente guardado'); await refresh(); }
    catch (err) { fail(err); }
  });
};
let histId = '';
function openHist(id) {
  const c = (state.clientes || []).find(x => x.ID === id); if (!c) return;
  histId = id; const V = (state.ventas || []).filter(v => v.Cliente_ID === id).reverse(), st = custStats()[id] || {n: 0, total: 0};
  $('#histTitle').textContent = c.Nombre + (c.Documento ? ' · ' + c.Documento : '');
  $('#histSummary').textContent = `${st.n} compras · ${money(st.total)} comprado${Number(c.Saldo) > 0 ? ' · Deuda ' + money(c.Saldo) : ''}`;
  $('#histBody').innerHTML = V.map(v => `<tr><td>${esc(nroCI(v))}</td><td>${esc(fmtDT(v.Fecha))}</td><td>${esc(v.Metodo_Pago)} ${estadoBadge(v)}</td><td class="num">${money(v.Total)}</td><td class="whitespace-nowrap">${saleActions(v)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">Aún no tiene compras.</td></tr>';
  $('#histPay').classList.toggle('hidden', !(Number(c.Saldo) > 0)); $('#histDlg').showModal();
}
function openDebtPay(id) {
  const c = (state.clientes || []).find(x => x.ID === id); if (!c) return;
  const f = $('#payDebtForm'); f.reset(); f.elements.cliente_id.value = id; f.elements.monto.value = Number(c.Saldo).toFixed(2); f.elements.monto.max = c.Saldo;
  $('#payDebtInfo').textContent = `${c.Nombre} · deuda actual ${money(c.Saldo)}`; $('#payDebtDlg').showModal();
}
$('#custBody').onclick = e => {
  const h = e.target.closest('[data-chist]')?.dataset.chist, ed = e.target.closest('[data-cedit]')?.dataset.cedit, p = e.target.closest('[data-cpay]')?.dataset.cpay;
  if (h) openHist(h); if (ed) openCustomer((state.clientes || []).find(x => x.ID === ed)); if (p) openDebtPay(p);
};
$('#histBody').onclick = e => { const b = e.target.closest('[data-reprint]'); if (b) printDoc((state.ventas || []).find(v => v.ID_Venta === b.dataset.reprint), b.dataset.fmt || 'ticket'); };
$('#histPay').onclick = () => { $('#histDlg').close(); openDebtPay(histId); };
$('#payDebtForm').onsubmit = async e => {
  e.preventDefault();
  await busy(submitBtn(e), async () => {
    try {
      const d = await api.post({action: 'abonoRegistrar', ...Object.fromEntries(new FormData(e.target))});
      $('#payDebtDlg').close(); toast('Abono registrado'); printAbono(d); await refresh();
    } catch (err) { fail(err); }
  });
};
$('#custExport').onclick = () => { const st = custStats(); exportRowsCsv('TechPOS_clientes.csv', (state.clientes || []).map(c => ({Documento: c.Documento, Nombre: c.Nombre, Telefono: c.Telefono, Email: c.Email, Compras: (st[c.ID] || {}).n || 0, Total_comprado: round2((st[c.ID] || {}).total || 0), Deuda: c.Saldo}))); };

/* ---------- Compras y proveedores ---------- */
function renderSuppliers() {
  const sups = state.proveedores || [], sel = $('#purSup'), cur = sel.value;
  sel.innerHTML = '<option value="">Selecciona proveedor…</option>' + sups.map(s => `<option value="${esc(s.ID)}">${esc(s.Nombre)}</option>`).join('');
  if (cur && [...sel.options].some(o => o.value === cur)) sel.value = cur;
  const ps = $('#purSku'), curP = ps.value;
  ps.innerHTML = state.productos.map(p => `<option value="${esc(p.SKU)}">${esc(p.SKU)} – ${esc(p.Nombre)}</option>`).join('');
  if (curP && [...ps.options].some(o => o.value === curP)) ps.value = curP;
  $('#purCajaWrap').classList.toggle('hidden', !canCash());
  $('#supBody').innerHTML = sups.map(s => `<tr><td>${esc(s.Nombre)}<div class="hint">${esc(s.RUC || '')}</div></td><td>${esc(s.Contacto || '')}<div class="hint">${esc(s.Telefono || '')}</div></td><td><button class="link" data-supedit="${esc(s.ID)}">Editar</button></td></tr>`).join('') || '<tr><td colspan="3" class="empty">Aún no hay proveedores.</td></tr>';
  $('#purBody').innerHTML = (state.compras || []).slice().reverse().map(c => `<tr><td>${esc(fmtDT(c.Fecha))}</td><td>${esc(c.Proveedor_Nombre)}</td><td>${esc(c.Documento || '—')}</td><td>${parseJ(c.Items_JSON).map(i => esc(i.cant + ' x ' + i.nombre)).join('<br>')}</td><td class="num">${money(c.Total)}</td><td>${c.Pagado_Caja === 'SI' ? 'Caja' : '—'}</td><td>${esc(c.Usuario)}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">Aún no hay compras registradas.</td></tr>';
  renderPurLines();
}
function renderPurLines() {
  const L = state.purchaseLines;
  $('#purLines').innerHTML = L.map((l, i) => `<tr><td>${esc(l.nombre)}</td><td class="num">${l.cant}</td><td class="num">${money(l.costo)}</td><td class="num">${money(l.cant * l.costo)}</td><td><button type="button" class="link bad" data-purdel="${i}">Quitar</button></td></tr>`).join('') || '<tr><td colspan="5" class="empty">Agrega los productos que compraste.</td></tr>';
  $('#purTotal').textContent = money(round2(L.reduce((s, l) => s + l.cant * l.costo, 0)));
}
$('#purSku').addEventListener('change', () => { const p = state.productos.find(x => String(x.SKU) === $('#purSku').value); if (p) $('#purCost').value = Number(p.Precio_Costo || 0).toFixed(2); });
$('#purAdd').onclick = () => {
  const sku = $('#purSku').value, p = state.productos.find(x => String(x.SKU) === sku), cant = Number($('#purQty').value), costo = Number($('#purCost').value);
  if (!p) return toast('Selecciona un producto.', false);
  if (!Number.isInteger(cant) || cant < 1) return toast('La cantidad debe ser un entero mayor a 0.', false);
  if (!isFinite(costo) || costo < 0 || $('#purCost').value === '') return toast('Indica el costo unitario.', false);
  state.purchaseLines.push({sku, nombre: p.Nombre, cant, costo}); $('#purQty').value = ''; renderPurLines();
};
$('#purLines').onclick = e => { const i = e.target.closest('[data-purdel]')?.dataset.purdel; if (i !== undefined) { state.purchaseLines.splice(Number(i), 1); renderPurLines(); } };
$('#purForm').onsubmit = async e => {
  e.preventDefault();
  if (!$('#purSup').value) return toast('Selecciona un proveedor.', false);
  if (!state.purchaseLines.length) return toast('Agrega al menos un producto.', false);
  await busy(submitBtn(e), async () => {
    try {
      await api.post({action: 'compraRegistrar', proveedor_id: $('#purSup').value, documento: $('#purDoc').value, nota: $('#purNota').value, pagadoCaja: $('#purCaja').checked, items: state.purchaseLines.map(l => ({sku: l.sku, cant: l.cant, costo: l.costo}))});
      state.purchaseLines = []; $('#purDoc').value = ''; $('#purNota').value = ''; $('#purCaja').checked = false; toast('Compra registrada: stock actualizado'); await refresh();
    } catch (err) { fail(err); }
  });
};
function openSupplier(s) {
  const f = $('#supplierForm'); f.reset(); ['ID', 'Nombre', 'RUC', 'Contacto', 'Telefono', 'Email'].forEach(k => { f.elements[k].value = s ? (s[k] ?? '') : ''; });
  $('#supplierTitle').textContent = s ? 'Editar proveedor' : 'Nuevo proveedor'; $('#supplierDlg').showModal();
}
$('#supNew').onclick = () => openSupplier(null);
$('#supBody').onclick = e => { const id = e.target.closest('[data-supedit]')?.dataset.supedit; if (id) openSupplier((state.proveedores || []).find(x => x.ID === id)); };
$('#supplierForm').onsubmit = async e => {
  e.preventDefault();
  await busy(submitBtn(e), async () => {
    try { await api.post({action: 'proveedorGuardar', proveedor: Object.fromEntries(new FormData(e.target))}); $('#supplierDlg').close(); toast('Proveedor guardado'); await refresh(); }
    catch (err) { fail(err); }
  });
};

(function init() {
  const today = dayKey(new Date()); $('#repTo').value = today; $('#repFrom').value = today.slice(0, 8) + '01';
  try {
    const t = sessionStorage.getItem('tp_token'), u = sessionStorage.getItem('tp_user');
    if (t && u) { state.token = t; state.user = JSON.parse(u); showApp(); }
  } catch (e) { sessionStorage.clear(); }
})();
window.__techposLoaded = true;
