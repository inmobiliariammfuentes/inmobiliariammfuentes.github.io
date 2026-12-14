// Cobranza Fuentes · Versión para el celular del sistema del equipo
// En el teléfono el sistema se abre en una versión básica: buscar un contrato, ver y mandar recibos,
// cobrar (generar el recibo) y liquidar. Se puede instalar como app y siempre se puede pasar a la versión completa.
import { esc, toast, LOGO_URL } from "./comun.js?v=202612141025";

const UA = navigator.userAgent;
export const esCelularReal = () => /Android|iPhone|iPod|Mobile/i.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1 && innerWidth < 900);
export function modoMovil() {
  let pref = null; try { pref = localStorage.getItem("gestion-version"); } catch {}
  if (pref === "completa") return false;
  if (pref === "movil") return true;
  return esCelularReal() && Math.min(innerWidth, screen.width) < 820;
}
export function elegirVersion(v) { try { localStorage.setItem("gestion-version", v); } catch {} location.reload(); }

export const VISTAS_MOVIL = new Set(["m-buscar", "m-recibos", "m-liq", "planilla", "liqprop"]);

/** Barra inferior: Buscar · Recibos · Liquidar. */
export function barraMovil(actual, nLiq) {
  const b = (v, l, ic, n) => `<button data-vista="${v}" ${actual === v ? 'aria-current="page"' : ""}>${ic}<span>${l}</span>${n ? `<i class="mt-n">${n}</i>` : ""}</button>`;
  const ICON = {
    buscar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    recibos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/></svg>',
    liquidar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg>',
  };
  return b("m-buscar", "Buscar", ICON.buscar) + b("m-recibos", "Recibos", ICON.recibos) + b("m-liq", "Liquidar", ICON.liquidar, nLiq);
}
const norm = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Buscar: un contrato y sus 4 acciones. */
export function vistaBuscar(ctx) {
  const { S, q, contratos, inq, prop, deuda, money } = ctx;
  const t = q.trim();
  const lista = t ? contratos.filter((c) => [c.direccion, inq(c), prop(c), c.carpeta, (S.personas.get(c.inquilino_id) || {}).dni, (S.personas.get(c.propietario_id) || {}).dni].some((x) => norm(x).includes(norm(t)))).slice(0, 30) : [];
  const tarjeta = (c) => {
    const d = deuda(c), saldo = d.reduce((s, x) => s + x.saldo, 0), venc = d.some((x) => x.vencido && !x.enTolerancia);
    return `<article class="m-card"><div class="m-card-h"><div><b>${esc(c.direccion)}</b><span>${esc(inq(c))}</span></div>${saldo ? `<span class="chip ${venc ? "bad" : "warn"}">${money(saldo, c)}</span>` : `<span class="chip ok">Al día</span>`}</div>
      <div class="m-card-d muted">Propietario: ${esc(prop(c))}${c.carpeta ? ` · Carpeta ${c.carpeta}` : ""}</div>
      <div class="m-acc2"><button class="btn primary" data-cobrar="${c.id}">Cobrar</button><button class="btn" data-recibosinq="${c.inquilino_id}">Recibos</button>
        <button class="btn" data-liqprop="${c.propietario_id}">Liquidar</button><button class="btn" data-liqsprop="${c.propietario_id}">Liquidaciones</button></div></article>`;
  };
  return `<div class="m-pag"><input type="search" id="q" class="m-q" placeholder="Buscar: dirección, inquilino, propietario, DNI…" value="${esc(q)}" autocomplete="off" enterkeyhint="search">
    ${t ? (lista.map(tarjeta).join("") || `<p class="m-vacio">No hay contratos con "${esc(q)}".</p>`) : `<p class="m-vacio">Escribí para buscar un contrato.<br>Desde la tarjeta cobrás, ves sus recibos, liquidás al dueño o ves sus liquidaciones.</p>`}</div>`;
}

/** Recibos: los últimos, con buscador. */
export function vistaRecibos(ctx) {
  const { q, recibos, inq, money, fecha, pad5, monPago } = ctx, t = q.trim();
  const xs = (t ? recibos.filter(({ p, c }) => [p.recibo_nro, c?.direccion, c && inq(c)].some((x) => norm(x).includes(norm(t)))) : recibos).slice(0, 60);
  return `<div class="m-pag"><input type="search" id="q" class="m-q" placeholder="Buscar recibo: número, dirección o inquilino" value="${esc(q)}" autocomplete="off" enterkeyhint="search">
    <div class="m-lista">${xs.map(({ p, c }) => `<button class="m-item" data-recibo="${p.id}"><span class="m-item-t"><b>N° ${pad5(p.recibo_nro)}</b><b>${money(p.total, monPago(p, c))}</b></span><span class="muted">${esc(c ? inq(c) : "")} · ${esc(c?.direccion || "")}</span><span class="muted">${fecha(p.fecha)}${p.liquidacion_id ? " · Liquidado" : ""}</span></button>`).join("") || `<p class="m-vacio">No hay recibos.</p>`}</div></div>`;
}

/** Liquidar: propietarios con cobros sin liquidar y las últimas liquidaciones. */
export function vistaLiquidar(ctx) {
  const { q, pendientes, liqs, P, money, fecha, pad5 } = ctx, t = q.trim();
  const f = (n) => !t || norm(n).includes(norm(t));
  const pend = pendientes.filter((g) => f(P(g.pid).nombre));
  const ult = liqs.filter((l) => !l.anulada && f(P(l.propietario_id).nombre)).slice(0, 30);
  return `<div class="m-pag"><input type="search" id="q" class="m-q" placeholder="Buscar propietario" value="${esc(q)}" autocomplete="off" enterkeyhint="search">
    <h2 class="m-sub">Para liquidar</h2>
    <div class="m-lista">${pend.map((g) => `<button class="m-item" data-liqprop="${g.pid}" data-liqmon="${g.moneda}"><span class="m-item-t"><b>${esc(P(g.pid).nombre)}</b><b>${money(g.neto, g.moneda)}</b></span><span class="muted">${g.items.length} cobro${g.items.length === 1 ? "" : "s"} sin liquidar · tocá para liquidar</span></button>`).join("") || `<p class="m-vacio">No hay cobros pendientes de liquidar.</p>`}</div>
    <h2 class="m-sub">Últimas liquidaciones</h2>
    <div class="m-lista">${ult.map((l) => `<div class="m-item m-item-liq"><span class="m-item-t"><b>N° ${pad5(l.nro)} · ${esc(P(l.propietario_id).nombre)}</b><b>${money(l.neto, l)}</b></span><span class="muted">${fecha(l.fecha)}</span>
      <span class="m-acc3"><button class="btn small" data-verliq="${l.id}">Ver</button><button class="btn small" data-liqimp="${l.id}">Imprimir</button>${l.token ? `<button class="btn small" data-liqlink="${l.id}">Mandar link</button>` : ""}<button class="btn small" data-liqpdf="${l.id}">PDF</button></span></div>`).join("") || `<p class="m-vacio">Todavía no hay liquidaciones.</p>`}</div></div>`;
}

/** Lista de recibos de un contrato (para ver, mandar por WhatsApp o descargar). */
export function htmlRecibos(c, pagos, { money, fecha, periodo, pad5 }) {
  return `<div class="mh"><div><h2>Recibos</h2><div class="muted">${esc(c.direccion)}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
    ${pagos.length ? `<div class="m-lista">${pagos.slice(0, 24).map((p) => `<button class="m-item" data-recibo="${p.id}"><span class="m-item-t"><b>N° ${pad5(p.recibo_nro)}</b><b>${money(p.total, c)}</b></span><span class="muted">${fecha(p.fecha)} · ${periodo(p.periodo)}${p.anulado ? " · Anulado" : ""}</span></button>`).join("")}</div>`
      : `<p class="muted">Este contrato todavía no tiene recibos.</p>`}`;
}

/* ---------- instalar como app ---------- */
let pedido = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); pedido = e; document.getElementById("instalar")?.remove(); mostrarInstalarGestion(); });
addEventListener("appinstalled", () => { document.getElementById("instalar")?.remove(); toast("¡Listo! El sistema ya está en tu celular"); });
const esApp = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const esIOS = () => /iphone|ipad|ipod/i.test(UA) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export function mostrarInstalarGestion(esperado) {
  if (esApp() || !esCelularReal() || document.getElementById("instalar") || !document.body.classList.contains("movil")) return;
  try { if (+localStorage.getItem("instalar-gestion-despues") > Date.now()) return; } catch {}
  if (!esIOS() && !pedido && !esperado) { setTimeout(() => mostrarInstalarGestion(true), 3500); return; }
  const d = document.createElement("div"); d.id = "instalar"; d.className = "instalar"; d.setAttribute("role", "dialog");
  const icono = `<img src="${new URL("icono-gestion-192.png", LOGO_URL).href}" alt="" width="48" height="48">`;
  d.innerHTML = pedido
    ? `${icono}<div class="ins-txt"><b>Instalá el sistema en tu celular</b><span>Un ícono para entrar con un toque: buscar contratos, cobrar, mandar recibos y liquidar.</span></div><div class="ins-acc"><button class="btn primary" data-ins="si">Instalar</button><button class="btn ghost" data-ins="no">Ahora no</button></div>`
    : esIOS()
      ? `${icono}<div class="ins-txt"><b>Instalá el sistema en tu celular</b><span>Tocá <b>Compartir</b> <svg class="ins-ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg> abajo y después <b>Agregar a inicio</b>.</span></div><div class="ins-acc"><button class="btn ghost" data-ins="no">Entendido</button></div>`
      : `${icono}<div class="ins-txt"><b>Instalá el sistema en tu celular</b><span>Tocá el menú <b>⋮</b> del navegador y después <b>Instalar app</b> o <b>Agregar a pantalla principal</b>.</span></div><div class="ins-acc"><button class="btn ghost" data-ins="no">Entendido</button></div>`;
  document.body.appendChild(d);
  d.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-ins]"); if (!b) return;
    if (b.dataset.ins === "si" && pedido) { pedido.prompt(); const r = await pedido.userChoice.catch(() => null); pedido = null; if (r?.outcome === "accepted") { d.remove(); return; } }
    try { localStorage.setItem("instalar-gestion-despues", String(Date.now() + 7 * 864e5)); } catch {}
    d.remove();
  });
}
