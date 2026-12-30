// Cobranza Fuentes · Sistema de gestión de la inmobiliaria
import {
  sb, money, r2, pad5, esc, isoHoy, ymHoy, ymDe, ymSumar, ymDif, periodo, fecha, diasEntre, MEDIOS,
  estadoContrato, ESTADOS, contratoActivo, ultimoPeriodo, ajustesValidos, montoEn, comisionDe, deuda, deudaCargos, divisionLineas, division, proximoAjuste,
  toast, abrirModal, cerrarModal, copiar, mensajeError, wa, normCel, fmtCel, rutaArchivo, achicarImagen, verArchivo, ETIQUETA_ARCHIVO, ARCHIVOS_OK,
  pdfRecibo, pdfLiquidacion, pdfAumentos, lineasRecibo, imprimirPdf, alternarTema, botonTema, LOGO_URL, esUSD, serviciosControl, SERVICIOS_SUG, FRECUENCIAS,
} from "./comun.js?v=202612301053";
import { iniciarChat } from "./chat.js?v=202612301053";
import { cargarCV, cargarImagen, detectarEsquinas, enderezar, editorEsquinas, pdfDnis } from "./dni.js?v=202612301053";
import { alternarFlotante, iniciarFlotante } from "./flotante.js?v=202612301053";
import { revisarDatos, vistaCalidad, corregiblesFormato, csvCalidad } from "./calidad.js?v=202612301053";
import { modoMovil, esCelularReal, VISTAS_MOVIL, barraMovil, vistaBuscar, vistaRecibos, vistaLiquidar, htmlRecibos, elegirVersion, mostrarInstalarGestion } from "./movil.js?v=202612301053";
import { iniciarIntercom, alternarIntercom } from "./intercom.js?v=202612301053";
import { cargarPerso, perso, persoTema, salirPerso, vistasVisibles, abrirPersonalizar } from "./personalizar.js?v=202612301053";
import { iniciarCalculadora } from "./calculadora.js?v=202612301053";
import { redondear, redondearCalculo, controlRedondeo, imagenAumento, imagenDetalle, textoDetalle, textoAumento, enviarImagen, modalImagenHtml, calculadoraHtml, progresion, resultadoHtml } from "./aumentos.js?v=202612301053";
import { vDocumentos, montarDocumentos, abrirRenovacion as docRenovacion, tabDocumentos } from "./documentos.js?v=202612301053";
import { leerTextoWord, detectarDatos, claveDireccion } from "./contrato-word.js?v=202612301053";
import { cargarIndices, calcularAumento, calcularDesdeInicio, indiceAutomatico, FUENTES } from "./indices.js?v=202612301053";

const $ = (s) => document.querySelector(s);
// usuarios del equipo sin email: "lucia" se guarda como lucia@equipo.inmobiliariammfuentes.com
const DOMINIO_EQUIPO = "equipo.inmobiliariammfuentes.com";
const emailDeUsuario = (u) => { u = String(u || "").trim().toLowerCase(); if (u.includes("@")) return u;
  return u.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, ".").replace(/[^a-z0-9._-]/g, "") + "@" + DOMINIO_EQUIPO; };
const usuarioDe = (email) => String(email || "").endsWith("@" + DOMINIO_EQUIPO) ? email.split("@")[0] : String(email || "");
const PORTAL_URL = new URL("./", location.href).href;
// link personal para ver y descargar un comprobante sin cuenta (lo abre el inquilino o el propietario)
const linkComprobante = (token) => token ? new URL("comprobante.html?c=" + token, PORTAL_URL).href : "";
const waMensaje = (tel, msg) => (wa(tel) || "https://wa.me/") + "?text=" + encodeURIComponent(msg);
const primerNombre = (n) => { const t = String(n || "").split(","); return (t.length > 1 ? t[1] : t[0]).trim().split(/\s+/)[0] || ""; };
// sumas que pueden mezclar contratos en pesos y en dólares: { ars, usd }
const sumaMon = (lista, monto, cont) => lista.reduce((t, x) => { const v = +monto(x) || 0; if (esUSD(cont(x))) t.usd += v; else t.ars += v; return t; }, { ars: 0, usd: 0 });
const dosMon = (t) => (t.usd && !t.ars ? money(t.usd, "USD") : money(t.ars) + (t.usd ? ` + ${money(t.usd, "USD")}` : ""));
const FORMA = { inmobiliaria: "Paga en la inmobiliaria", dividida: "Transferencia dividida", propietario: "Le paga todo al propietario" };
const formaDe = (c) => FORMA[c.forma_pago] || FORMA.inmobiliaria;
const chipUSD = (c) => (esUSD(c) ? ' <span class="chip acc">US$</span>' : "");
// monedas: un contrato tiene la suya, pero un concepto o un recibo puede ser en la otra (ej.: diferencia de depósito en US$)
const monC = (c) => (esUSD(c) ? "USD" : "ARS");
const monCargo = (g, c) => g.moneda || monC(c);
const monPago = (p, c) => p.moneda || monC(c || S.contratos.get(p.contrato_id));
const conMon = (c, m) => (m && m !== monC(c) ? { ...c, moneda: m } : c);   // el contrato "visto" en otra moneda, para money()
const chipMon = (m, c) => (m && m !== monC(c) ? ` <span class="chip acc">${m === "USD" ? "US$" : "$ pesos"}</span>` : "");
function campanaRegistro() { const h = isoHoy(); return !!(S.cfg.registro_desde && S.cfg.registro_hasta && h >= S.cfg.registro_desde && h <= S.cfg.registro_hasta); }
function lineaRegistro(pid) {
  if (!campanaRegistro()) return ""; const p = P(pid);
  return p.user_id ? "\nEn ese mismo link podés revisar que tus datos estén bien y corregirlos si hace falta."
    : "\nEn ese mismo link también podés crear tu usuario del portal de clientes y completar o corregir tus datos. ¡Tarda un minuto!";
}
function msgPortal(p) {
  const n = primerNombre(p.nombre), dni = (p.dni || "").replace(/\D/g, "");
  const link = new URL(dni ? "?dni=" + dni : "", PORTAL_URL).href;
  return `Hola${n ? " " + n : ""}! Te pasamos el portal de clientes de ${S.cfg.nombre || "la inmobiliaria"}: ahí ${p.tipo === "propietario" ? "ves los pagos de tus inquilinos y tus liquidaciones" : "ves cuánto pagar, nos avisás tus pagos y bajás tus recibos"}.\nEntrá desde acá (te queda abierto en el celular):\n${link}\nNo necesitás clave: si alguna vez te lo pide, es solo tu DNI.`;
}
function msgRecibo(p, c) {
  const n = primerNombre(inq(c));
  return `Hola${n ? " " + n : ""}! Te enviamos el recibo N° ${p.recibo_nro} de ${S.cfg.nombre} por ${money(p.total, monPago(p, c))} (${c.direccion}).\nLo podés ver y descargar cuando quieras en este link:\n${linkComprobante(p.token)}${lineaRegistro(c.inquilino_id)}`;
}
function msgLiq(l) {
  const n = primerNombre(P(l.propietario_id).nombre);
  return `Hola${n ? " " + n : ""}! Te enviamos la liquidación N° ${l.nro} de ${S.cfg.nombre} por ${money(l.neto, l)}.\nLa podés ver y descargar cuando quieras en este link:\n${linkComprobante(l.token)}${lineaRegistro(l.propietario_id)}`;
}
function botonesLinkLiq(l) {
  if (!l.token) return "";
  const pr = P(l.propietario_id);
  return `<button class="btn" data-copiarliq="${l.id}">Copiar mensaje con link</button><a class="btn" href="${esc(waMensaje(pr.telefono, msgLiq(l)))}" target="_blank" rel="noopener">Enviar link por WhatsApp${pr.telefono ? "" : " (elegir contacto)"}</a>`;
}

const S = {
  cfg: null, yo: null, contratos: new Map(), personas: new Map(), aj: new Map(), pg: new Map(), ov: new Map(),
  liqs: [], envios: [], archEnvio: new Map(), caja: [], staff: [],
  cg: new Map(), cf: new Map(), items: [], adel: [], pagosById: new Map(), pl: null, lp: null, plTab: "planilla",
  view: "contratos", filtro: "vigentes", orden: "direccion", q: "", limite: 150, cajaMes: ymHoy(), cajaDia: isoHoy(),
  tipoPersona: "inquilino", cargado: false,
};
try { S.orden = localStorage.getItem("orden") || S.orden; } catch {}

/* ================= carga de datos ================= */
async function traerTodo(tabla, armar = (q) => q) {
  const out = []; let desde = 0;
  for (;;) {
    const { data, error } = await armar(sb.from(tabla).select("*")).range(desde, desde + 999);
    if (error) throw error;
    out.push(...data); if (data.length < 1000) break; desde += 1000;
  }
  return out;
}
const agrupar = (filas, campo) => { const m = new Map(); for (const f of filas) { if (!m.has(f[campo])) m.set(f[campo], []); m.get(f[campo]).push(f); } return m; };

async function cargarTodo(liviano = false) {
  S.ultCarga = Date.now();
  // períodos adelantados que no se cobraron: se borran al abrir el sistema (no en cada recarga, para no borrar el que se acaba de adelantar)
  if (!S.cargado) await sb.rpc("limpiar_adelantados", { p_contrato: null });
  if (!liviano) await sb.rpc("generar_cargos", { p_contrato: null }); // crea los renglones del mes (cuotas y conceptos fijos)
  const [cfg, per, con, aj, ov, pg, liq, st, cg, cf, items, adel, csv, smk, bol, ped, difs] = await Promise.all([
    sb.from("config").select("*").eq("id", 1).single().then((r) => { if (r.error) throw r.error; return r.data; }),
    traerTodo("personas"), traerTodo("contratos"), traerTodo("ajustes"), traerTodo("punitorio_override"),
    traerTodo("pagos"), traerTodo("liquidaciones", (q) => q.order("nro", { ascending: false })), traerTodo("staff"),
    traerTodo("cargos", (q) => q.gt("saldo", 0).eq("anulado", false)), traerTodo("conceptos_fijos"),
    traerTodo("pago_items", (q) => q.is("liquidacion_id", null)), traerTodo("adelantos"),
    traerTodo("contrato_servicios").catch(() => []), traerTodo("servicio_marcas").catch(() => []), traerTodo("archivos", (q) => q.eq("categoria", "boleta")).catch(() => []),
    traerTodo("pedidos_datos").catch(() => []),
    traerTodo("pago_items", (q) => q.gt("adm_diferida", 0).is("adm_dif_liq", null)).catch(() => []),
    traerTodo("garantes", (q) => q.order("created_at", { ascending: false })).catch(() => []),
    traerTodo("solicitudes_reserva", (q) => q.eq("estado", "nueva")).catch(() => []),
  ]).then((r) => { S.nPedForm = r.pop().length; S.garantes = r.pop(); return r; });
  S.difs = difs;
  S.pedidos = new Map(); for (const x of ped) { const y = S.pedidos.get(x.persona_id); if (!y || x.created_at > y.created_at) S.pedidos.set(x.persona_id, x); }
  S.cs = agrupar(csv, "contrato_id"); S.sm = smk; S.boletas = agrupar(bol, "contrato_id");
  // lo que no va al dueño (honorarios, reserva…) no aparece en su liquidación: solo en el recibo del inquilino
  S.cg = agrupar(cg, "contrato_id"); S.cf = agrupar(cf, "contrato_id"); S.items = items.filter((i) => !i.excluido && !(+i.propietario === 0 && Math.abs(+i.neto_propietario || 0) < 0.005 && Math.abs(+i.honorarios || 0) < 0.005)); S.adel = adel;
  S.pagosById = new Map(pg.map((x) => [x.id, x]));
  S.cfg = cfg; S.personas = new Map(per.map((p) => [p.id, p]));
  S.contratos = new Map(con.map((c) => [c.id, c]));
  S.aj = agrupar(aj, "contrato_id"); S.pg = agrupar(pg, "contrato_id");
  S.ov = new Map(); for (const o of ov) { if (!S.ov.has(o.contrato_id)) S.ov.set(o.contrato_id, {}); S.ov.get(o.contrato_id)[o.periodo] = +o.monto; }
  S.liqs = liq; S.staff = st;
  for (const l of S.liqs) if (!l.moneda) l.moneda = (l.items || []).some((i) => esUSD(S.contratos.get(i.contrato_id))) ? "USD" : "ARS";
  await Promise.all([cargarEnvios(), cargarCaja()]);
  S.cargado = true;
}
async function cargarEnvios() {
  const desde = new Date(Date.now() - 120 * 864e5).toISOString();
  const { data, error } = await sb.from("envios").select("*").or(`estado.eq.pendiente,created_at.gte.${desde}`).order("created_at", { ascending: false }).limit(1000);
  if (error) throw error;
  S.envios = data;
  const ids = data.filter((e) => e.estado === "pendiente").map((e) => e.id);
  S.archEnvio = new Map();
  for (let i = 0; i < ids.length; i += 200) {
    const { data: a } = await sb.from("archivos").select("*").in("envio_id", ids.slice(i, i + 200));
    for (const f of a || []) { if (!S.archEnvio.has(f.envio_id)) S.archEnvio.set(f.envio_id, []); S.archEnvio.get(f.envio_id).push(f); }
  }
}
async function cargarCaja() {
  const [y, m] = S.cajaMes.split("-").map(Number);
  const fin = ymSumar(S.cajaMes, 1) + "-01";
  const { data } = await sb.from("caja_movimientos").select("*").gte("fecha", S.cajaMes + "-01").lt("fecha", fin).order("fecha");
  S.caja = data || [];
}
// si se adelantó un período y no se hizo recibo, al salir de la planilla se borra (queda solo el mes actual)
async function salirPlanilla(cid) {
  const c = S.contratos.get(cid); if (!c || !c.generado_hasta || c.generado_hasta <= ymHoy()) return;
  const { data } = await sb.rpc("limpiar_adelantados", { p_contrato: cid });
  if (data) { await cargarTodo(); render(); }
}
/* ---------- cambios hechos en otra computadora: se ven solos ---------- */
// Cuando alguien cobra, liquida o cambia algo en otra PC, esta se actualiza sola, sin avisos.
// Si justo se está cobrando, liquidando, escribiendo o hay una ventana abierta, se espera a que termine y se actualiza sola.
let tCambio = null, tEspera = null;
const ocupado = () => ["planilla", "liqprop", "nuevo"].includes(S.view) || !!document.querySelector("#modal .overlay")
  || (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && document.activeElement.id !== "q");
async function refrescarEnVivo() {
  if (!S.cargado) return;
  if (ocupado()) { clearTimeout(tEspera); tEspera = setTimeout(refrescarEnVivo, 3000); return; }
  clearTimeout(tEspera);
  const y = scrollY, foco = document.activeElement?.id, pos = document.activeElement?.selectionStart;
  try { await cargarTodo(true); render(); scrollTo(0, y); if (foco && $("#" + foco)) { const n = $("#" + foco); n.focus(); try { if (pos != null) n.setSelectionRange(pos, pos); } catch {} } } catch { /* se vuelve a intentar con el próximo cambio */ }
}
function cambioRemoto() { clearTimeout(tCambio); tCambio = setTimeout(refrescarEnVivo, 1500); }
function sincronizarEnVivo() {
  const ch = sb.channel("cambios-sistema");
  for (const t of ["pagos", "cargos", "liquidaciones", "contratos", "ajustes", "conceptos_fijos", "adelantos", "personas", "garantes"]) ch.on("postgres_changes", { event: "*", schema: "public", table: t }, cambioRemoto);
  ch.subscribe();
  // por si se corta la conexión: al volver a la pestaña y cada 3 minutos se revisa igual
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Date.now() - (S.ultCarga || 0) > 30000) refrescarEnVivo(); });
  setInterval(() => { if (document.visibilityState === "visible" && Date.now() - (S.ultCarga || 0) > 170000) refrescarEnVivo(); }, 60000);
}
async function recargar(msg) {
  try { await cargarTodo(); render(); if (msg) toast(msg); } catch (e) { toast(mensajeError(e), "bad"); }
}

/* ================= helpers de dominio ================= */
const P = (id) => S.personas.get(id) || { nombre: "(sin nombre)" };
const ajDe = (c) => S.aj.get(c.id) || [];
// contratos que solo redactamos: no se cobran ni se liquidan mes a mes por el sistema
const seCobra = (c) => contratoActivo(c) && c.administrado !== false;
const pgDe = (c) => S.pg.get(c.id) || [];
const ovDe = (c) => S.ov.get(c.id) || {};
const deudaTodo = (c, mon) => deudaCargos(c, (S.cg.get(c.id) || []).filter((g) => monCargo(g, c) === (mon || monC(c))), S.cfg, ovDe(c));
const deudaDe = (c, mon) => deudaTodo(c, mon).filter((x) => !x.soloInfo);   // la planilla usa deudaTodo: incluye lo que el dueño le debe a la inmobiliaria aunque no haya mes a pagar
const montoHoy = (c) => montoEn(c, ajDe(c), ymHoy());
const inq = (c) => P(c.inquilino_id).nombre, prop = (c) => P(c.propietario_id).nombre;
const chipEstado = (c) => { const [k, l] = ESTADOS[estadoContrato(c)]; return `<span class="chip ${k}">${l}</span>`; };
const pendientesRevisar = () => S.envios.filter((e) => e.estado === "pendiente");
const puedeAdmin = () => S.yo && S.yo.rol === "admin";
async function rpc(fn, args, ok) {
  const { data, error } = await sb.rpc(fn, args);
  if (error) { toast(mensajeError(error), "bad"); return null; }
  if (ok) toast(ok);
  return data ?? true;
}

/* ================= navegación ================= */
const VISTAS = [["contratos", "Contratos"], ["inicio", "Resumen del mes"], ["revisar", "Pagos a revisar"], ["morosos", "Morosos"],
  ["caja", "Caja"], ["documentos", "Reservas y renovaciones"], ["config", "Configuración"]];
function renderNav() {
  const cs = [...S.contratos.values()];
  const n = { revisar: pendientesRevisar().length,
    morosos: S.cargado ? cs.filter((c) => deudaDe(c).some((d) => d.vencido && !d.enTolerancia)).length : 0,
    ajustes: S.cargado ? cs.filter((c) => seCobra(c) && proximoAjuste(c, ajDe(c), S.cfg) === ymSumar(ymHoy(), 1)).length : 0,
    servicios: S.cargado && S.cs ? controlServicios().filter((x) => x.faltan.length).length : 0, documentos: S.nPedForm || 0 };
  const actual = S.view === "planilla" ? (S.pl?.volver && S.pl.volver !== "cobrar" ? S.pl.volver : "contratos") : S.view === "liqprop" ? (S.lpVolver || "contratos") : ["nuevo", "contrato", "ajustes", "personas", "servicios"].includes(S.view) ? "contratos" : S.view;
  $("#nav").innerHTML = vistasVisibles(VISTAS).map(([k, l]) => `<button data-vista="${k}" ${actual === k ? 'aria-current="page"' : ""}><span>${l}</span>${n[k] ? `<span class="n">${n[k]}</span>` : ""}</button>`).join("");
  $("#quien").textContent = S.yo ? S.yo.nombre : "";
  const bt = $("#tema"); if (bt) bt.innerHTML = botonTema();
  const bm = $("#b-vmovil"); if (bm) bm.hidden = !(esCelularReal() && !S.movil);
  if (S.movil) {
    const actualM = S.view === "planilla" ? "m-buscar" : S.view === "liqprop" ? "m-liq" : S.view;
    $("#mtabs").innerHTML = barraMovil(actualM, pendientesLiquidar().filter((g) => g.neto > 0).length);
    const mq = $("#mquien"); if (mq) mq.textContent = S.yo ? S.yo.nombre : "";
  }
}
/* versión para el celular */
function ultimosRecibos(n) {
  const xs = []; for (const lst of S.pg.values()) for (const p of lst) if (!p.anulado) xs.push(p);
  return xs.sort((a, b) => b.recibo_nro - a.recibo_nro).slice(0, n).map((p) => ({ p, c: S.contratos.get(p.contrato_id) }));
}
function vMBuscar() {
  const cs = [...S.contratos.values()].filter((c) => contratoActivo(c) || deudaDe(c).length).sort((a, b) => a.direccion.localeCompare(b.direccion, "es", { numeric: true }));
  return vistaBuscar({ S, q: S.q, contratos: cs, inq, prop, deuda: deudaDe, money, periodo, fecha, pad5, ultimosRecibos });
}
function vMRecibos() {
  const xs = []; for (const lst of S.pg.values()) for (const p of lst) if (!p.anulado) xs.push(p);
  const recibos = xs.sort((a, b) => b.recibo_nro - a.recibo_nro).slice(0, 400).map((p) => ({ p, c: S.contratos.get(p.contrato_id) }));
  return vistaRecibos({ q: S.q, recibos, inq, money, fecha, pad5, monPago });
}
function vMLiq() {
  return vistaLiquidar({ q: S.q, pendientes: pendientesLiquidar().filter((g) => g.neto > 0), liqs: S.liqs.slice().sort((a, b) => b.nro - a.nro), P, money, fecha, pad5 });
}
function render() {
  if (S.movil && !VISTAS_MOVIL.has(S.view)) S.view = "m-buscar";
  if (S._plAbierta && (S.view !== "planilla" || S.pl?.cid !== S._plAbierta)) salirPlanilla(S._plAbierta);
  S._plAbierta = S.view === "planilla" ? S.pl?.cid : null;
  renderNav();
  if (!S.cargado) { $("#main").innerHTML = `<div class="cargando">Cargando contratos…</div>`; return; }
  const v = { "m-buscar": vMBuscar, "m-recibos": vMRecibos, "m-liq": vMLiq, inicio: vInicio, revisar: vRevisar, contratos: vContratos, cobrar: vCobrar, morosos: vMorosos, ajustes: vAjustes,
    servicios: vServicios, caja: vCaja, personas: vPersonas, garantes: vGarantes, config: vConfig, planilla: vPlanilla, liqprop: vLiqProp, nuevo: vNuevo, contrato: vContrato, documentos: vDocumentos }[S.view] || vInicio;
  $("#main").innerHTML = v();
  if (S.view === "planilla" && (S.plTab === "planilla" || S.plTab === "particular")) {
    if (S.plTab === "particular") { const box = $("#pl-conceptos .filas"); if (box && !box.children.length) { box.insertAdjacentHTML("beforeend", filaConcepto()); box.lastElementChild.querySelector("input").focus(); box.closest(".conceptos")?.scrollIntoView({ block: "center" }); } }
    planillaTotal();
  }
  if (S.view === "planilla") { const g = $(".pl-guardar-c"); if (g) g.hidden = !document.querySelector("#pl-conceptos .concepto-fila"); }
  if (S.view === "planilla" && S.plTab === "envios") cargarDocsPlanilla();
  if (S.view === "planilla" && S.plTab === "spot") cargarHistorialSpot();
  if (S.view === "documentos") montarDocumentos(ctxDocs());
  if (S.view === "liqprop") liqPropTotal();
  if (S.view === "nuevo") nuevoResumen();
  if (S.view === "config") { mostrarNumeracion(); mostrarEspacio(); }
  if (S.view === "contratos" && (!document.activeElement || document.activeElement === document.body) && !$("#modal").innerHTML) $("#q")?.focus();
}

/* ================= vistas ================= */
function vInicio() {
  const cur = ymHoy(), hoy = isoHoy(), cs = [...S.contratos.values()];
  const act = cs.filter((c) => seCobra(c) && c.inicio <= hoy);
  const aCobrar = sumaMon(act, (c) => montoEn(c, ajDe(c), cur), (c) => c);
  const pagos = []; for (const lst of S.pg.values()) for (const p of lst) if (!p.anulado) pagos.push(p);
  const pc = (p) => monPago(p);
  const mes = sumaMon(pagos.filter((p) => ymDe(p.fecha) === cur), (p) => p.total, pc), dia = sumaMon(pagos.filter((p) => p.fecha === hoy), (p) => p.total, pc);
  const mor = cs.map((c) => ({ c, d: deudaDe(c).filter((x) => x.vencido && !x.enTolerancia) })).filter((x) => x.d.length)
    .map((x) => ({ ...x, tot: x.d.reduce((s, d) => s + d.saldo, 0) })).sort((a, b) => b.tot - a.tot);
  const rev = pendientesRevisar();
  const aj = act.map((c) => ({ c, p: proximoAjuste(c, ajDe(c), S.cfg) })).filter((x) => x.p && x.p <= ymSumar(cur, 1)).sort((a, b) => (a.p < b.p ? -1 : 1));
  const venc = cs.filter((c) => estadoContrato(c) === "porvencer").sort((a, b) => (a.fin < b.fin ? -1 : 1));
  const liq = pendientesLiquidar().filter((g) => g.neto > 0); const liqTot = sumaMon(liq, (g) => g.neto, (g) => g.moneda);
  const fila = (html) => `<div class="tw"><table><tbody>${html}</tbody></table></div>`;
  return `<div class="head"><div><h1>${periodo(cur)}</h1><p>${act.length} contratos vigentes · ${cs.length} en la base</p></div>
  <div class="row"><button class="btn primary" data-vista="contratos">Ir a contratos</button></div></div>
  ${cur < S.cfg.inicio_cobranza ? `<div class="banner">El control de cobros empieza en ${periodo(S.cfg.inicio_cobranza)}. Los meses anteriores se gestionaron en SPOT.</div>` : ""}
  <div class="kpis">
    <div class="kpi ${rev.length ? "alert" : ""}"><span class="l">Pagos a revisar</span><span class="v">${rev.length}</span><span class="s">enviados desde el portal</span></div>
    <div class="kpi"><span class="l">Cobrado este mes</span><span class="v">${dosMon(mes)}</span><span class="s">de ${dosMon(aCobrar)} · hoy ${dosMon(dia)}</span></div>
    <div class="kpi ${mor.length ? "alert" : ""}"><span class="l">Deuda vencida</span><span class="v">${dosMon(sumaMon(mor, (x) => x.tot, (x) => x.c))}</span><span class="s">${mor.length} inquilinos (pasada la tolerancia)</span></div>
    <div class="kpi"><span class="l">A liquidar a propietarios</span><span class="v">${dosMon(liqTot)}</span><span class="s">${liq.length} propietarios</span></div>
  </div>
  <div class="grid2">
    <section class="panel"><div class="ph"><h2>Pagos a revisar</h2><button class="btn ghost small" data-vista="revisar">Ver todos</button></div>
      ${rev.length ? fila(rev.slice(0, 6).map((e) => { const c = S.contratos.get(e.contrato_id); return `<tr class="click" data-vista="revisar"><td>${esc(inq(c))}<div class="muted">${esc(c.direccion)}</div></td><td><span class="chip ${e.tipo === "pago" ? "warn" : "acc"}">${e.tipo === "pago" ? "Pago" : "Servicios"}</span></td><td class="num">${periodo(e.periodo)}</td></tr>`; }).join("")) : `<div class="empty">No hay nada pendiente de revisión.</div>`}</section>
    <section class="panel"><div class="ph"><h2>Morosos</h2><button class="btn ghost small" data-vista="morosos">Ver todos</button></div>
      ${mor.length ? fila(mor.slice(0, 6).map((x) => `<tr class="click" data-ficha="${x.c.id}"><td>${esc(inq(x.c))}<div class="muted">${esc(x.c.direccion)}</div></td><td><span class="chip bad">${x.d.length} ${x.d.length > 1 ? "meses" : "mes"}</span></td><td class="num">${money(x.tot, x.c)}</td></tr>`).join("")) : `<div class="empty">No hay deudas vencidas.</div>`}</section>
    <section class="panel"><div class="ph"><h2>Ajustes de precio próximos</h2><button class="btn ghost small" data-vista="ajustes">Ver todos</button></div>
      ${aj.length ? fila(aj.slice(0, 6).map((x) => `<tr class="click" data-ficha="${x.c.id}"><td>${esc(x.c.direccion)}<div class="muted">${esc(inq(x.c))}</div></td><td><span class="chip ${x.p <= cur ? "warn" : "acc"}">${periodo(x.p)}</span></td><td class="mono">${esc(x.c.indice)}</td></tr>`).join("")) : `<div class="empty">No hay ajustes este mes ni el próximo.</div>`}</section>
    <section class="panel"><div class="ph"><h2>Vencen en 90 días</h2><button class="btn ghost small" data-vista="contratos" data-filtro="porvencer">Ver todos</button></div>
      ${venc.length ? fila(venc.slice(0, 6).map((c) => `<tr class="click" data-ficha="${c.id}"><td>${esc(c.direccion)}<div class="muted">${esc(inq(c))}</div></td><td class="num">${fecha(c.fin)}</td></tr>`).join("")) : `<div class="empty">Ningún contrato vence en los próximos 90 días.</div>`}</section>
  </div>`;
}

function vRevisar() {
  const pend = pendientesRevisar().slice().sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  const hist = S.envios.filter((e) => e.estado !== "pendiente").slice(0, 40);
  return `<div class="head"><div><h1>Pagos a revisar</h1><p>Comprobantes y boletas que enviaron los inquilinos desde el portal. Revisá en el banco y aprobá: el recibo sale solo.</p></div>
  <button class="btn" data-a="refrescar">Actualizar</button></div>
  ${pend.length ? pend.map(tarjetaEnvio).join("") : `<div class="panel empty">No hay envíos pendientes.</div>`}
  <h2>Revisados en los últimos meses</h2>
  <div class="tw"><table><thead><tr><th>Enviado</th><th>Inquilino</th><th>Dirección</th><th>Período</th><th>Tipo</th><th>Estado</th></tr></thead><tbody>
  ${hist.map((e) => { const c = S.contratos.get(e.contrato_id) || {}; return `<tr class="click" data-ficha="${c.id}"><td class="num">${fecha(e.created_at)}</td><td>${esc(inq(c))}</td><td>${esc(c.direccion)}</td><td>${periodo(e.periodo)}</td><td>${e.tipo === "pago" ? "Pago" : "Servicios"}</td><td>${e.estado === "aprobado" ? `<span class="chip ok">Aprobado</span>` : `<span class="chip bad" title="${esc(e.motivo_rechazo)}">Rechazado</span>`}</td></tr>`; }).join("") || `<tr><td colspan="6"><div class="empty">Sin historial.</div></td></tr>`}
  </tbody></table></div>`;
}
function tarjetaEnvio(e) {
  const c = S.contratos.get(e.contrato_id); if (!c) return "";
  const d = deudaDe(c).find((x) => x.p === e.periodo);
  const pun = deudaDe(c).filter((x) => x.p <= e.periodo).reduce((s, x) => s + x.punitorio, 0);
  const esp0 = divisionLineas(c, S.cfg, lineasEsperadas(c, e.periodo));
  const esp = c.forma_pago === "propietario" ? { ...esp0, propietario: esp0.total, inmobiliaria: 0 } : esp0;
  const arch = S.archEnvio.get(e.id) || [];
  const declarado = r2((+e.monto_propietario || 0) + (+e.monto_inmobiliaria || 0));
  return `<section class="panel"><div class="ph"><div><b>${esc(inq(c))}</b> · ${esc(c.direccion)}<div class="muted">${e.tipo === "pago" ? "Pago" : "Boletas de servicios"} de ${periodo(e.periodo)} · enviado el ${fecha(e.created_at)} ${new Date(e.created_at).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" })}</div></div>
    <span class="chip ${c.forma_pago !== "inmobiliaria" ? "acc" : ""}">${formaDe(c)}</span></div>
    ${e.tipo === "pago" ? `<div class="tw"><table><thead><tr><th></th><th class="num">Declaró</th><th class="num">Esperado</th></tr></thead><tbody>
      <tr><td>Al propietario</td><td class="num">${money(e.monto_propietario, c)}</td><td class="num">${money(esp.propietario, c)}</td></tr>
      <tr><td>A la inmobiliaria (honorarios ${comisionDe(c, S.cfg)}%)</td><td class="num">${money(e.monto_inmobiliaria, c)}</td><td class="num">${money(esp.inmobiliaria, c)}</td></tr>
      <tr><td><b>Total pendiente hasta ${periodo(e.periodo)}</b>${pun ? ` <span class="muted">(incluye punitorio sugerido ${money(pun, c)}${d && d.bonificado ? ", bonificado" : ""})</span>` : ""}</td><td class="num"><b>${money(declarado, c)}</b></td><td class="num"><b>${money(esp.total, c)}</b></td></tr>
    </tbody></table></div>${Math.abs(declarado - esp.total) > 1 ? `<div class="banner">Lo declarado no coincide con lo esperado. Revisalo antes de aprobar.</div>` : ""}` : ""}
    ${e.observaciones ? `<div><span class="muted">Observaciones del inquilino:</span> ${esc(e.observaciones)}</div>` : ""}
    <div class="files">${arch.map((a) => `<button class="file" data-archivo="${esc(a.path)}">📄 ${esc(ETIQUETA_ARCHIVO[a.categoria])}${a.servicio ? " · " + esc(a.servicio) : ""}</button>`).join("") || `<span class="muted">Sin archivos adjuntos.</span>`}</div>
    <div class="row">${e.tipo === "pago" ? `<button class="btn primary" data-aprobar="${e.id}">Revisar en la planilla y aprobar</button>` : `<button class="btn primary" data-servicios="${e.id}">Marcar revisado y avisar al propietario</button>`}
    <button class="btn danger" data-rechazar="${e.id}">Rechazar</button> <button class="btn ghost" data-ficha="${c.id}">Ver ficha</button></div></section>`;
}

const norm = (v) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
// busca todas las palabras escritas (sin importar tildes ni mayúsculas) en dirección, carpeta, inquilino, propietario, DNI y teléfono
function coincide(c, q) {
  if (!q) return true;
  const I = P(c.inquilino_id), Pr = P(c.propietario_id);
  const txt = norm([c.carpeta, c.direccion, inq(c), prop(c), I.dni, I.telefono, Pr.dni, Pr.telefono].join(" "));
  return norm(q).split(/\s+/).filter(Boolean).every((w) => txt.includes(w));
}
function pasaFiltro(c, filtro) {
  const e = estadoContrato(c);
  if (filtro === "vigentes") return ["vigente", "porvencer", "futuro"].includes(e);
  if (filtro === "porvencer") return e === "porvencer";
  if (filtro === "vencidos") return ["vencido", "rescindido"].includes(e);
  return true;
}
function filtrarContratos() {
  const q = S.q.trim();
  const cmp = S.orden === "vencimiento" ? (a, b) => a.fin.localeCompare(b.fin) || a.direccion.localeCompare(b.direccion, "es", { numeric: true })
    : S.orden === "reciente" ? (a, b) => b.inicio.localeCompare(a.inicio)
    : (a, b) => a.direccion.localeCompare(b.direccion, "es", { numeric: true, sensitivity: "base" });
  return [...S.contratos.values()].filter((c) => pasaFiltro(c, S.filtro) && coincide(c, q)).sort(cmp);
}
function vContratos() {
  const list = filtrarContratos(), shown = list;  // todos: sin "Mostrar más"
  const prox = ymSumar(ymHoy(), 1), proxAj = (c) => seCobra(c) ? proximoAjuste(c, ajDe(c), S.cfg) : null;
  const nServ = S.cs ? controlServicios().filter((x) => x.faltan.length).length : 0;
  const nAum = [...S.contratos.values()].filter((c) => proxAj(c) === prox).length;
  const aLiq = new Map(); for (const g of pendientesLiquidar()) if (g.items.length || g.neto) aLiq.set(g.pid, (aLiq.get(g.pid) || []).concat(g));
  const f = (k, l) => `<button data-filtro="${k}" aria-pressed="${S.filtro === k}">${l}</button>`;
  const o = (k, l) => `<button data-orden="${k}" aria-pressed="${S.orden === k}">${l}</button>`;
  const titulo = { vigentes: "Contratos vigentes", porvencer: "Contratos por vencer", vencidos: "Contratos vencidos y rescindidos", todos: "Todos los contratos" }[S.filtro] || "Contratos";
  const fuera = S.q.trim() && S.filtro !== "todos" ? [...S.contratos.values()].filter((c) => !pasaFiltro(c, S.filtro) && coincide(c, S.q.trim())).length : 0;
  return `<div class="head"><div><h1>${titulo}</h1><p>${list.length} ${list.length === 1 ? "contrato" : "contratos"}${S.q.trim() ? " encontrados" : ""}</p></div><div class="row"><button class="btn" data-vista="ajustes" title="Aumentos del mes, aumento por grupo, calculadora y exportar">Aumentos del mes${nAum ? ` <span class="n-btn">${nAum}</span>` : ""}</button><button class="btn" data-vista="servicios" title="Control de las boletas de servicios (luz, gas, agua, ABL) que mandan los inquilinos">Boletas de servicios${nServ ? ` <span class="n-btn">${nServ}</span>` : ""}</button><button class="btn" data-vista="personas" title="Lista de inquilinos y propietarios, datos faltantes, control de calidad y nueva persona">Inquilinos y propietarios</button><button class="btn" data-vista="garantes" title="Garantes que completaron la ficha, link del formulario y fotos del DNI">Garantes${garNuevos() ? ` <span class="n-btn">${garNuevos()}</span>` : ""}</button><button class="btn primary" data-a="nuevo-contrato">Nuevo contrato</button></div></div>
  <label class="buscador"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
  <input type="search" id="q" placeholder="Buscar contrato por dirección, inquilino, propietario, DNI o carpeta" value="${esc(S.q)}" aria-label="Buscar contratos" autocomplete="off"></label>
  ${fuera ? `<div class="buscador-ayuda">También hay ${fuera} ${fuera === 1 ? "coincidencia" : "coincidencias"} en otros estados · <button class="link" data-filtro="todos">Ver todos</button></div>` : ""}
  <div class="row"><div class="seg">${f("vigentes", "Vigentes")}${f("porvencer", "Por vencer")}${f("vencidos", "Vencidos y rescindidos")}${f("todos", "Todos")}</div></div>
  <div class="row"><span class="muted">Ordenar por</span><div class="seg">${o("direccion", "Dirección (A–Z)")}${o("vencimiento", "Vencimiento (más próximo primero)")}${o("reciente", "Más recientes")}</div></div>
  <div class="tw"><table><thead><tr><th>Carpeta</th><th>Vence</th><th>Dirección</th><th>Cobranza</th><th>Liquidación</th><th class="num">Saldo pendiente</th><th>Estado</th><th></th></tr></thead><tbody>
  ${shown.map((c) => { const dd = deudaDe(c), sal = dd.reduce((s, x) => s + x.saldo, 0), venc = dd.some((x) => x.vencido && !x.enTolerancia);
    return `<tr><td class="mono"><button class="carpeta" data-contrato="${c.id}" title="Ver y editar el contrato y sus aumentos">${c.carpeta || "—"}</button>${(() => { const pa = proxAj(c); return pa && pa <= prox && pa >= ymHoy() ? `<span class="chip ${pa < prox ? "bad" : "warn"} aum-chip" title="${pa < prox ? "Aumenta este mes y todavía no está cargado" : "Aumenta el mes que viene"}">↑ ${mesCorto(pa)}</span>` : ""; })()}</td><td class="num">${fecha(c.fin)}</td><td>${esc(c.direccion)}${chipUSD(c)}${c.administrado === false ? ' <span class="chip" title="Solo hicimos el contrato: no lo cobramos todos los meses">Solo contrato</span>' : ""}${c.forma_pago === "dividida" ? ' <span class="chip acc">Dividida</span>' : c.forma_pago === "propietario" ? ' <span class="chip acc">Al propietario</span>' : ""}</td>
    <td><span class="con-hist"><button class="hist-btn" data-persona="${c.inquilino_id}" title="Ver y modificar los datos del inquilino" aria-label="Datos de ${esc(inq(c))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="7" r="4"/><path d="M3 21v-1a6 6 0 0 1 9-5.2"/><path d="M16.5 13.5l4 4L16 22h-4v-4z"/></svg></button><button class="link" data-planilla="${c.id}">${esc(inq(c))}</button><button class="hist-btn" data-recibosinq="${c.inquilino_id}" title="Recibos anteriores del inquilino" aria-label="Recibos anteriores de ${esc(inq(c))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/></svg></button></span></td><td><span class="con-hist"><button class="hist-btn" data-persona="${c.propietario_id}" title="Ver y modificar los datos del propietario" aria-label="Datos de ${esc(prop(c))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="7" r="4"/><path d="M3 21v-1a6 6 0 0 1 9-5.2"/><path d="M16.5 13.5l4 4L16 22h-4v-4z"/></svg></button><button class="link" data-liqprop="${c.propietario_id}" title="Liquidar al propietario">${esc(prop(c))}</button>${aLiq.has(c.propietario_id) ? `<span class="chip warn lq-pend" title="Tiene cobros sin liquidar: ${aLiq.get(c.propietario_id).map((g) => money(g.neto, g)).join(" + ")}">A liquidar</span>` : ""}<button class="hist-btn" data-liqsprop="${c.propietario_id}" title="Liquidaciones anteriores del propietario" aria-label="Liquidaciones anteriores de ${esc(prop(c))}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg></button></span></td>
    <td class="num ${venc ? "saldo-venc" : ""}" ${venc ? 'title="Tiene períodos vencidos"' : ""}>${sal ? money(sal, c) : "—"}</td><td>${chipEstado(c)}</td><td class="num">${puedeRenovar(c) ? `<button class="btn small primary" data-renorapida="${c.id}" title="Renovación rápida: mismos inquilino, propietario y conceptos fijos">Renovar</button> ` : ""}<button class="btn small" data-contrato="${c.id}">Contrato</button></td></tr>`; }).join("") || `<tr><td colspan="8"><div class="empty">No hay contratos con ese filtro.</div></td></tr>`}
  </tbody></table></div>`;
}

function vCobrar() {
  const q = S.q.trim();
  const act = [...S.contratos.values()].filter((c) => contratoActivo(c) || deudaDe(c).length);
  const list = (q ? act.filter((c) => coincide(c, q)) : act)
    .map((c) => ({ c, d: deudaDe(c) })).sort((a, b) => b.d.length - a.d.length || a.c.direccion.localeCompare(b.c.direccion, "es", { numeric: true })).slice(0, 80);
  return `<div class="head"><div><h1>Cobrar en oficina</h1><p>Para pagos en efectivo o transferencias recibidas por la inmobiliaria.</p></div></div>
  <input type="search" id="q" class="search" placeholder="Inquilino, dirección o carpeta" value="${esc(S.q)}" autofocus>
  <div class="tw"><table><thead><tr><th>Inquilino</th><th>Dirección</th><th>Pendiente</th><th class="num">Saldo</th><th></th></tr></thead><tbody>
  ${list.map(({ c, d }) => `<tr><td>${esc(inq(c))}</td><td>${esc(c.direccion)}${chipUSD(c)}</td><td>${d.length ? d.map((x) => `<span class="chip ${x.vencido && !x.enTolerancia ? "bad" : "warn"}">${periodo(x.p)}</span>`).join(" ") : `<span class="chip ok">Al día</span>`}</td><td class="num">${money(d.reduce((s, x) => s + x.saldo, 0), c)}</td><td class="num"><button class="btn small primary" data-cobrar="${c.id}">Cobrar</button> <button class="btn small" data-ficha="${c.id}">Ficha</button></td></tr>`).join("") || `<tr><td colspan="5"><div class="empty">Sin resultados.</div></td></tr>`}
  </tbody></table></div>`;
}

function vMorosos() {
  const mor = [...S.contratos.values()].map((c) => ({ c, d: deudaDe(c).filter((x) => x.vencido) })).filter((x) => x.d.length)
    .map((x) => ({ ...x, tot: x.d.reduce((s, d) => s + d.saldo, 0), dias: Math.max(...x.d.map((d) => d.dias)) })).sort((a, b) => b.dias - a.dias || b.tot - a.tot);
  return `<div class="head"><div><h1>Morosos</h1><p>${mor.length} inquilinos con períodos vencidos · ${dosMon(sumaMon(mor, (x) => x.tot, (x) => x.c))}. Los que están dentro de los ${S.cfg.dias_gracia} días de tolerancia figuran en amarillo.</p></div></div>
  <div class="tw"><table><thead><tr><th>Inquilino</th><th>Dirección</th><th>Celular</th><th>Períodos</th><th class="num">Días</th><th class="num">Deuda</th><th class="num">Punitorio sugerido</th><th></th></tr></thead><tbody>
  ${mor.map((x) => `<tr><td>${esc(inq(x.c))}</td><td>${esc(x.c.direccion)}</td><td class="mono">${esc(P(x.c.inquilino_id).telefono || "—")}</td><td>${x.d.map((d) => `<span class="chip ${d.enTolerancia ? "warn" : "bad"}">${periodo(d.p)}</span>`).join(" ")}</td><td class="num">${x.dias}</td><td class="num">${money(x.tot, x.c)}</td><td class="num">${money(x.d.reduce((s, d) => s + d.punitorio, 0), x.c)}</td>
  <td class="num"><button class="btn small" data-recordar="${x.c.id}">Copiar aviso</button> <button class="btn small primary" data-cobrar="${x.c.id}">Cobrar</button></td></tr>`).join("") || `<tr><td colspan="8"><div class="empty">No hay inquilinos con deuda vencida.</div></td></tr>`}
  </tbody></table></div>`;
}

function vAjustes() {
  const cur = ymHoy();
  const act = [...S.contratos.values()].filter(seCobra).map((c) => ({ c, a: aumentoDe(c) })).filter((x) => x.a).sort((x, y) => (x.a.p < y.a.p ? -1 : x.a.p > y.a.p ? 1 : 0));
  const revisar = [...S.contratos.values()].filter((c) => seCobra(c) && c.ajuste_revisar).length;
  const prox = ymSumar(cur, 1), delMes = act.filter((x) => x.a.p === prox);
  const listos = delMes.filter((x) => !x.c.ajuste_revisar && x.a.calc && !x.a.calc.error && !x.a.calc.estimado);
  const autos = [...S.aj.values()].flat().filter((a) => a.automatico && !a.anulado && a.desde >= ymSumar(cur, -1)).sort((a, b) => (a.desde < b.desde ? 1 : -1));
  const tabla = (arr) => `<div class="tw"><table><thead><tr><th>Dirección</th><th>Inquilino</th><th>Índice</th><th>Aumenta en</th><th class="num">Alquiler actual</th><th>Calculado</th><th></th></tr></thead><tbody>
  ${arr.map(({ c, a }) => `<tr><td><button class="carpeta" data-contrato="${c.id}">${c.carpeta || "—"}</button> ${esc(c.direccion)}</td><td>${esc(inq(c))}</td><td class="mono">${esc(c.indice)} · ${c.ajuste_meses}m ${c.ajuste_revisar ? `<span class="chip warn" title="La periodicidad vino de SPOT sin confirmar">Revisar</span>` : ""}</td>
    <td><span class="chip ${a.p <= cur ? "warn" : "acc"}">${periodo(a.p)}</span></td><td class="num">${money(a.base, c)}</td><td>${celdaCalculo(a, c)}</td>
    <td class="num acciones">${c.ajuste_revisar ? `<button class="btn small" data-contrato="${c.id}" title="Revisá cada cuántos meses ajusta y el primer ajuste">Confirmar periodicidad</button>` : `${a.calc && !a.calc.error ? `<button class="btn small primary" data-aplicaraumento="${c.id}">Aplicar</button> <button class="btn small" data-aumimg="${c.id}" title="Imagen del aumento para mandarle al inquilino">Imagen</button> ` : ""}<button class="btn small" data-ajustar="${c.id}">${a.calc && !a.calc.error ? "Modificar" : "Cargar"}</button>`}</td></tr>`).join("") || `<tr><td colspan="7"><div class="empty">No hay aumentos en este período.</div></td></tr>`}</tbody></table></div>`;
  const ultimo = S.indices ? Object.entries(FUENTES).map(([k]) => S.indices[k] ? `${k}: ${S.indices[k].tipo === "diario" ? fecha(S.indices[k].ultima) : periodo(S.indices[k].ultimoMes.slice(0, 7))}` : "").filter(Boolean).join(" · ") : "bajando…";
  return `<div class="head"><div><h1>Aumentos del mes</h1><p>El sistema calcula cada aumento con los índices oficiales (BCRA e INDEC), con las mismas reglas que la Calculadora de Alquileres. Cuando el índice ya está publicado, el aumento se carga solo el mes que corresponde; siempre se puede modificar.</p></div>
    <div class="row"><button class="btn" data-vista="contratos">Volver a contratos</button><button class="btn" data-a="aumento-grupo">Aumento por grupo</button><button class="btn" data-a="calc-aumentos">Calculadora de aumentos</button><button class="btn" data-a="indices">Actualizar índices</button>${delMes.length ? `<button class="btn" data-a="exportar-aumentos">Exportar a Excel</button><button class="btn" data-a="exportar-aumentos-pdf">Exportar a PDF</button>` : ""}${listos.length ? `<button class="btn primary" data-a="aplicar-listos">Aplicar los ${listos.length} calculados</button>` : ""}</div></div>
  ${controlRedondeo(S.cfg)}
  <p class="muted" style="margin:0">Último dato publicado · ${esc(ultimo)}. "Estimado" = el índice de algún mes todavía no salió: se repite la última variación hasta que se publique.</p>
  ${revisar ? `<div class="banner">${revisar} contratos vigentes vinieron de SPOT con la periodicidad sin confirmar: a esos no se les carga el aumento solo. Confirmala en la carpeta del contrato.</div>` : ""}
  <h2>Aumentan en ${periodo(prox)} (${delMes.length})</h2>${tabla(delMes)}
  ${autos.length ? `<h2>Cargados automáticamente</h2><div class="tw"><table><thead><tr><th>Dirección</th><th>Desde</th><th class="num">Anterior</th><th class="num">Nuevo</th><th>Detalle</th><th></th></tr></thead><tbody>
    ${autos.map((a) => { const c = S.contratos.get(a.contrato_id); return c ? `<tr><td>${esc(c.direccion)}</td><td>${periodo(a.desde)}</td><td class="num">${money(a.monto_anterior, c)}</td><td class="num"><b>${money(a.monto, c)}</b> <span class="chip ok">+${String(a.pct ?? "").replace(".", ",")}%</span></td><td class="muted">${esc(a.detalle || "")}</td><td class="num"><button class="btn small" data-ajimg="${a.id}" title="Imagen del aumento para mandarle al inquilino">Imagen</button> <button class="btn small" data-contrato="${c.id}">Ver / modificar</button></td></tr>` : ""; }).join("")}</tbody></table></div>` : ""}`;
}

function aumentoDe(c) {
  const aj = ajDe(c), p = proximoAjuste(c, aj, S.cfg); if (!p) return null;
  const n = +c.ajuste_meses || 12, ini = ymDe(c.inicio), dia = c.inicio.slice(8, 10);
  const base = montoEn(c, aj, ymSumar(p, -1));
  const prevYM = ymSumar(p, -n) > ini ? ymSumar(p, -n) : ini;
  const desde = prevYM === ini ? c.inicio : prevYM + "-" + dia, hasta = p + "-" + dia;
  const calc = esUSD(c) ? { error: "Contrato en dólares: el aumento se carga a mano" } : base < 1000 ? { error: "Falta el alquiler actual (vino de SPOT con $ 1)" } : !indiceAutomatico(c.indice) ? { error: `${c.indice}: se calcula a mano` }
    : S.indices ? redondearCalculo(calculoDesdeInicio(c, base, desde, hasta), base, S.cfg) : null;
  return { p, base, desde, hasta, calc };
}
// El aumento se calcula SIEMPRE desde el primer mes del contrato: alquiler inicial × el índice acumulado desde el inicio
// (así no arrastra redondeos ni valores puestos a mano). El % se muestra contra lo que viene pagando.
// Si el índice no tiene datos tan viejos o falta el alquiler inicial, se calcula sobre el alquiler actual (como antes).
function calculoDesdeInicio(c, base, desde, hasta) {
  const tramo = calcularAumento(S.indices, c.indice, base, desde, hasta), ini = +c.monto_base || 0;
  if (ini < 1000 || desde === c.inicio) return tramo;
  const total = calcularDesdeInicio(S.indices, c.indice, ini, c.inicio, c.ajuste_meses, hasta);
  if (total.error) return tramo.error ? tramo : { ...tramo, detalle: tramo.detalle + " · sobre el alquiler actual (el índice no tiene datos desde el inicio)" };
  return { ...total, pct: Math.round((total.nuevo / base - 1) * 10000) / 100, sobreActual: tramo.error ? null : tramo.nuevo,
    detalle: `Desde el primer mes: ${money(ini, c)} · ${total.detalle}` };
}
function celdaCalculo(a, c) {
  if (!a.calc) return `<span class="muted">Bajando índices…</span>`;
  if (a.calc.error) return `<span class="muted">${esc(a.calc.error)}</span>`;
  return `<b class="mono">${money(a.calc.nuevo, c)}</b> <span class="chip ${a.calc.estimado ? "warn" : "ok"}" title="${esc(a.calc.detalle)}">+${String(a.calc.pct).replace(".", ",")}%${a.calc.estimado ? " · estimado" : ""}</span>${a.calc.redondeado ? `<div class="muted aum-det">Redondeado ${a.calc.redondeado === "arriba" ? "para arriba" : "para abajo"} · antes ${money(a.calc.original, c)}</div>` : ""}<div class="muted aum-det">${esc(a.calc.detalle)}</div>${a.calc.sobreActual && Math.abs(a.calc.sobreActual - (a.calc.original ?? a.calc.nuevo)) >= 1000 ? `<div class="muted aum-det">Sobre el alquiler actual daría ${money(a.calc.sobreActual, c)}</div>` : ""}`;
}
async function mostrarImagenAumento(c, x) {
  const pi = P(c.inquilino_id), nom = (pi.nombre || "").includes(",") ? pi.nombre.split(",").reverse().map((s) => s.trim()).join(" ") : pi.nombre;
  const datos = { inquilino: nom, direccion: c.direccion, indice: c.indice, meses: c.ajuste_meses, anterior: x.anterior, nuevo: x.nuevo, pct: x.pct, desde: x.desde, estimado: x.estimado, usd: esUSD(c), indiceMonto: x.indiceMonto || null, proximo: ymSumar(x.desde, +c.ajuste_meses || 12) <= ymDe(c.fin) ? ymSumar(x.desde, +c.ajuste_meses || 12) : null };
  const cv = await imagenAumento(datos, S.cfg);
  S.aumImg = { cv, tel: pi.telefono, texto: textoAumento(datos), nombre: "Aumento " + c.direccion };
  abrirModal(modalImagenHtml("Aumento de " + esc(c.direccion)));
  const box = $("#aum-cv"); cv.style.cssText = "width:100%;height:auto;display:block"; box.appendChild(cv);
}
/* ================= imagen con el detalle a pagar (desde la planilla de cobro) ================= */
const natural = (n) => { const x = String(n || "").trim(); if (!x.includes(",")) return x; const [a, b] = x.split(","); return `${b.trim()} ${a.trim()}`.trim(); };
async function mostrarDetalleAPagar() {
  const f = $("#f-planilla"); if (!f) return; const c = S.contratos.get(+f.dataset.cid); const usd = esUSD(c);
  const grupos = new Map(), infos = []; let total = 0, bonif = false, vence = "", vencido = false;
  const g = (p) => { if (!grupos.has(p)) grupos.set(p, { p, label: periodo(p), filas: [] }); return grupos.get(p); };
  for (const r of f.querySelectorAll("tr[data-cargo]")) {
    if (!r.querySelector(".pl-sel").checked) continue;
    const si = +(r.dataset.inq ?? 1);
    if (si === 0) {   // no lo paga el inquilino: solo se muestra si es algo que el dueño le debe a la inmobiliaria (cambia a quién se transfiere)
      if (+r.dataset.prop === -1) { const m0 = r2(r.querySelector(".pl-monto").value), d0 = (S.cg.get(c.id) || []).find((x) => x.id === +r.dataset.cargo)?.descripcion || "Concepto";
        if (m0 > 0) infos.push({ p: r.dataset.per, fila: { desc: d0.replace(/\s*[-–·]\s*\d{4}-\d{2}\s*$/, "").trim(), monto: m0, info: true, para: "inmo" } }); }
      continue;
    }
    const m = r2(r.querySelector(".pl-monto").value), pu = r2(r.querySelector(".pl-pun").value), p = r.dataset.per;
    const desc = (S.cg.get(c.id) || []).find((x) => x.id === +r.dataset.cargo)?.descripcion || "Concepto";
    const limpio = desc.replace(new RegExp("\\s*[-–·]\\s*" + p + "\\s*$"), "").trim();
    const gp = +(r.dataset.prop ?? 1), adm = r.querySelector(".pl-adm")?.checked;
    const para = gp === 0 ? "inmo" : gp === 1 && !adm ? "prop" : "";
    if (m > 0) { g(p).filas.push({ desc: limpio, monto: m, menos: si === -1, para }); total += si * m; }
    if (pu > 0) { g(p).filas.push({ desc: `Intereses por mora${+r.dataset.dias ? ` (${r.dataset.dias} días)` : ""}`, monto: pu, mora: true }); total += pu; }
    else if (r.dataset.tipo === "alquiler" && r.hasAttribute("data-bonif")) bonif = true;
    if (!vence || p >= vence.p) { vence = { p, vto: r.dataset.vto }; vencido = +r.dataset.dias > 0; }
  }
  const ult = vence ? vence.p : ymHoy();
  // lo que el dueño le debe a la inmobiliaria no se detalla al inquilino (confunde): solo cambia el reparto de las transferencias
  for (const k of leerConceptos(f)) { if (!k.inquilino) continue; g(ult).filas.push({ desc: k.concepto, monto: k.monto, menos: k.inquilino === -1, para: k.propietario === 0 ? "inmo" : k.propietario === 1 && !k.admin ? "prop" : "" }); total += k.inquilino * k.monto; }
  if (!grupos.size) { toast("Tildá al menos un renglón de la planilla", "bad"); return; }
  const pi = P(c.inquilino_id), nom = (pi.nombre || "").includes(",") ? pi.nombre.split(",").reverse().map((x) => x.trim()).join(" ") : pi.nombre;
  const datos = { inquilino: nom, direccion: c.direccion, grupos: [...grupos.values()].sort((a, b) => a.p.localeCompare(b.p)), total: r2(total), usd, vence: vence && !vencido ? vence.vto : "", bonificado: bonif, obs: $("#pl-obs")?.value.trim() || "" };
  // cuánto va al dueño y cuánto a la inmobiliaria (administración + conceptos que son de la inmobiliaria):
  // siempre en la transferencia dividida, y en los demás contratos cuando hay de las dos partes (ej.: diferencia de depósito + honorarios).
  // Si el inquilino le paga todo al dueño, la administración se la descuenta el dueño al liquidar: a la inmobiliaria van solo sus conceptos.
  const t = totalesPlanilla(), pp = P(c.propietario_id);
  if (t) {
    const alDueno = c.forma_pago === "propietario";
    const inmo = r2(alDueno ? t.total - t.prop - t.hon : t.total - t.prop), prop = r2(t.total - inmo), hon = alDueno ? 0 : t.hon;
    if (c.forma_pago === "dividida" || (alDueno && inmo > 0.009))
      datos.reparto = { prop, inmo, hon, otros: r2(inmo - hon), propNombre: pp.nombre ? natural(pp.nombre) : "el propietario", propCuenta: pp.alias || pp.cbu || "", inmoNombre: S.cfg.nombre || "la inmobiliaria", inmoCuenta: S.cfg.alias || S.cfg.cbu || "" };
  }
  const cv = await imagenDetalle(datos, S.cfg);
  S.aumImg = { cv, tel: pi.telefono, texto: textoDetalle(datos), nombre: "Detalle a pagar " + c.direccion };
  abrirModal(modalImagenHtml("Detalle a pagar · " + esc(c.direccion)));
  const box = $("#aum-cv"); cv.style.cssText = "width:100%;height:auto;display:block"; box.appendChild(cv);
}
/* ================= aumento por grupo (cocheras: moto, auto, camioneta) ================= */
const CATS = [["moto", "Moto"], ["auto", "Auto"], ["camioneta", "Camioneta"]];
function categoriaPorPrecio(precio, tipico) {
  if (!(tipico > 0)) return "auto";
  return precio < tipico * 0.6 ? "moto" : precio > tipico * 1.08 ? "camioneta" : "auto";
}
function grupoContratos(pid, calle) {
  const q = String(calle || "").trim().toLowerCase();
  const cs = [...S.contratos.values()].filter((c) => seCobra(c) && c.propietario_id === pid && (!q || c.direccion.toLowerCase().includes(q)))
    .sort((a, b) => a.direccion.localeCompare(b.direccion, "es", { numeric: true }));
  const precios = cs.map((c) => montoHoy(c)), cuenta = {};
  for (const x of precios) cuenta[x] = (cuenta[x] || 0) + 1;
  const tipico = +Object.entries(cuenta).sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] || 0;   // el precio más repetido = auto
  return cs.map((c) => ({ c, actual: montoHoy(c), cat: ["moto", "auto", "camioneta"].includes(c.categoria) ? c.categoria : categoriaPorPrecio(montoHoy(c), tipico) }));
}
function modalGrupo() {
  const g = S.grupo || {};
  abrirModal(`<div class="mh"><div><h2>Aumento por grupo</h2><div class="muted">Por ejemplo, todas las cocheras de un mismo dueño: el sistema separa moto, auto y camioneta según el precio</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <form class="form" id="f-grupo-buscar">
    <label>Propietario<input type="text" name="propietario" list="dl-gprop" value="${esc(g.propTxt || "")}" required placeholder="Ej.: Goldbaum" autocomplete="off"><datalist id="dl-gprop">${opcionesPersonas("propietario")}</datalist></label>
    <label>Dirección que contenga (opcional)<input type="text" name="calle" value="${esc(g.calle || "")}" placeholder="Ej.: Fresco"></label>
    <div class="full row"><button class="btn primary" type="submit">Buscar contratos</button></div>
  </form><div id="grupo-res"></div>`, true);
  if (g.pid) pintarGrupo();
}
function pintarGrupo() {
  const g = S.grupo, el = $("#grupo-res"); if (!el) return;
  if (!g.filas.length) { el.innerHTML = `<div class="empty">No hay contratos vigentes de ese propietario${g.calle ? ` en "${esc(g.calle)}"` : ""}.</div>`; return; }
  const resumen = CATS.map(([k, l]) => { const fs = g.filas.filter((f) => f.cat === k); const pr = [...new Set(fs.map((f) => f.actual))];
    return `<div class="kpi"><span class="lbl">${l} · ${fs.length}</span><b>${fs.length ? pr.map((x) => money(x)).join(" / ") : "—"}</b>
      <label class="row" style="gap:6px;align-items:center;margin-top:6px"><span class="muted">Nuevo precio</span><input type="text" inputmode="decimal" autocomplete="off" data-gnuevo="${k}" value="${esc(g.nuevo?.[k] || "")}" style="max-width:150px" ${fs.length ? "" : "disabled"}></label>
      <label class="row" style="gap:6px;align-items:center"><span class="muted">o aumento %</span><input type="text" inputmode="decimal" autocomplete="off" data-gpct="${k}" value="${esc(g.pct?.[k] || "")}" style="max-width:100px" ${fs.length ? "" : "disabled"}></label></div>`; }).join("");
  el.innerHTML = `<div class="kpis" style="grid-template-columns:repeat(3,minmax(0,1fr));margin-top:14px">${resumen}</div>
  <div class="form" style="margin-top:10px"><label>Rige desde<input type="month" id="g-desde" value="${esc(g.desde || ymSumar(ymHoy(), 1))}"></label>
    <div class="muted" style="align-self:end">Si algún contrato está mal clasificado, cambiale la categoría en la lista. Lo que elijas queda guardado para la próxima vez.</div></div>
  <div class="tw" style="margin-top:10px"><table><thead><tr><th>Dirección</th><th>Inquilino</th><th>Categoría</th><th class="num">Actual</th><th class="num">Nuevo</th></tr></thead><tbody>
  ${g.filas.map((f, i) => { const n = nuevoGrupo(f); return `<tr><td>${esc(f.c.direccion)}</td><td>${esc(inq(f.c))}</td><td><select data-gcat="${i}" style="width:auto">${CATS.map(([k, l]) => `<option value="${k}" ${f.cat === k ? "selected" : ""}>${l}</option>`).join("")}</select></td>
    <td class="num">${money(f.actual, f.c)}</td><td class="num">${ultimoPeriodo(f.c) < (g.desde || ymSumar(ymHoy(), 1)) ? `<span class="chip">Termina antes: no lleva aumento</span>` : n ? `<b>${money(n, f.c)}</b> <span class="chip ${n >= f.actual ? "ok" : "warn"}">${n >= f.actual ? "+" : ""}${String(Math.round((n / f.actual - 1) * 10000) / 100).replace(".", ",")}%</span>` : '<span class="muted">sin cambio</span>'}</td></tr>`; }).join("")}
  </tbody></table></div>
  <div class="row" style="margin-top:12px"><button class="btn primary" data-gaplicar>Aplicar a ${g.filas.filter((f) => nuevoGrupo(f)).length} contratos</button><span class="muted">Se carga un ajuste en cada contrato desde el mes elegido (se puede anular desde la ficha).</span></div>`;
}
function nuevoGrupo(f) {
  const g = S.grupo, nv = Math.round(+String(g.nuevo?.[f.cat] || "0").replace(/[$\s.]/g, "").replace(",", ".") || 0), pc = String(g.pct?.[f.cat] ?? "").replace("%", "").replace(",", ".").trim();
  const n = nv > 0 ? nv : pc !== "" && !isNaN(+pc) ? Math.round(f.actual * (1 + +pc / 100)) : 0;
  return n > 0 && Math.abs(n - f.actual) >= 1 ? n : 0;
}
async function aplicarGrupo() {
  const g = S.grupo, desde = $("#g-desde")?.value || g.desde; if (!/^\d{4}-\d{2}$/.test(desde || "")) { toast("Elegí desde qué mes rige", "bad"); return; }
  const terminan = g.filas.filter((f) => nuevoGrupo(f) && ultimoPeriodo(f.c) < desde);
  const filas = g.filas.filter((f) => nuevoGrupo(f) && ultimoPeriodo(f.c) >= desde); if (!filas.length) { toast(terminan.length ? `Esos contratos terminan antes de ${periodo(desde)}: no llevan aumento` : "Cargá el nuevo precio o el % de al menos una categoría", "bad"); return; }
  let n = 0, err = 0;
  for (const f of filas) {
    const monto = nuevoGrupo(f), ant = montoEn(f.c, ajDe(f.c), ymSumar(desde, -1));
    const ya = (S.aj.get(f.c.id) || []).find((a) => a.desde === desde && !a.anulado);
    const fila = { monto_anterior: r2(ant), monto: r2(monto), pct: Math.round((monto / ant - 1) * 10000) / 100, detalle: "Aumento por grupo (" + f.cat + ")" };
    const { error } = ya ? await sb.from("ajustes").update(fila).eq("id", ya.id) : await sb.from("ajustes").insert({ contrato_id: f.c.id, desde, ...fila });
    if (error) err++; else n++;
  }
  for (const f of g.filas) if (f.c.categoria !== f.cat) await sb.from("contratos").update({ categoria: f.cat }).eq("id", f.c.id);
  cerrarModal(); S.grupo = null; await recargar(`Aumento aplicado a ${n} contratos desde ${periodo(desde)}${terminan.length ? ` · ${terminan.length} no lo llevan porque el contrato termina antes` : ""}${err ? ` · ${err} con error` : ""}`);
}
async function guardarAumento(c, a, monto, auto) {
  const { error } = await sb.from("ajustes").insert({ contrato_id: c.id, desde: a.p, monto_anterior: r2(a.base), monto: r2(monto),
    pct: Math.round((monto / a.base - 1) * 10000) / 100, automatico: !!auto, detalle: a.calc && !a.calc.error ? a.calc.detalle : null,
    monto_indice: a.calc && !a.calc.error ? r2(a.calc.original ?? a.calc.nuevo) : null });
  if (error && !/duplicate|unique/i.test(error.message)) throw error;
  return !error;
}
// Al entrar: se cargan solos los aumentos del mes cuyo índice ya está publicado (contratos con periodicidad confirmada)
let autoHecho = false;
async function autoAplicarAumentos() {
  if (autoHecho || !S.indices) return; autoHecho = true;
  const cur = ymHoy(); let n = 0;
  for (const c of S.contratos.values()) {
    if (!seCobra(c) || c.ajuste_revisar || !indiceAutomatico(c.indice)) continue;
    const a = aumentoDe(c);
    if (!a || a.p > cur || !a.calc || a.calc.error || a.calc.estimado) continue;
    try { if (await guardarAumento(c, a, a.calc.nuevo, true)) n++; } catch {}
  }
  if (n) { await cargarTodo(); render(); toast(`Se calcularon y cargaron ${n} ${n === 1 ? "aumento" : "aumentos"} con los índices oficiales. Revisalos en Contratos → Aumentos del mes.`); }
}
async function iniciarIndices(forzar) {
  try { S.indices = await cargarIndices(forzar); if (S.indices.errores?.length) toast("No se pudieron actualizar algunos índices: " + S.indices.errores.join(" · "), "bad"); }
  catch (e) { toast("No se pudieron bajar los índices: " + mensajeError(e), "bad"); }
  render(); autoAplicarAumentos();
}

function pendientesLiquidar() {
  // un grupo por propietario y moneda (los alquileres en dólares se liquidan aparte)
  const by = new Map(); const g0 = (pid, moneda) => { const k = pid + "|" + moneda; if (!by.has(k)) by.set(k, { pid, moneda, items: [], adel: [] }); return by.get(k); };
  for (const i of S.items) { const c = S.contratos.get(i.contrato_id), p = S.pagosById.get(i.pago_id);
    if (!c || !p || p.anulado || !["inmobiliaria", "propietario"].includes(p.modalidad)) continue; g0(c.propietario_id, monPago(p, c)).items.push(i); }
  for (const a of S.adel) if (!a.liquidacion_id && !a.anulado) g0(a.propietario_id, "ARS").adel.push(a);
  for (const i of S.difs || []) { const c = S.contratos.get(i.contrato_id), p = S.pagosById.get(i.pago_id);
    if (!c || !p || p.anulado || cargoAbierto(i)) continue; const k = c.propietario_id + "|" + monPago(p, c); if (by.has(k)) by.get(k).difs = (by.get(k).difs || []).concat(i); }
  return [...by.values()].map((g) => { const dif = r2((g.difs || []).reduce((s, i) => s + +i.adm_diferida, 0)), com = r2(g.items.reduce((s, i) => s + +i.honorarios, 0) + dif), neto = r2(g.items.reduce((s, i) => s + +i.neto_propietario, 0) - dif), ade = r2(g.adel.reduce((s, a) => s + +a.monto, 0));
    return { ...g, bruto: r2(neto + com), com, ade, neto: r2(neto - ade) }; }).sort((a, b) => b.neto - a.neto);
}
function movsCaja() {
  const ym = S.cajaMes, out = [];
  for (const c of S.contratos.values()) for (const p of pgDe(c)) {
    if (p.anulado || ymDe(p.fecha) !== ym) continue;
    if (p.modalidad === "propietario") continue;                 // lo cobró el propietario: la administración entra cuando liquida
    if (p.modalidad === "dividida") out.push({ fecha: p.fecha, tipo: "ingreso", concepto: `Honorarios · Recibo ${pad5(p.recibo_nro)} · ${inq(c)} · ${periodo(p.periodo)}`, monto: +p.honorarios, medio: "Transferencia", moneda: monPago(p, c) });
    else out.push({ fecha: p.fecha, tipo: "ingreso", concepto: `Recibo ${pad5(p.recibo_nro)} · ${inq(c)} · ${periodo(p.periodo)}`, monto: +p.total, medio: p.medio, moneda: monPago(p, c) });
  }
  for (const l of S.liqs) if (!l.anulada && l.modalidad === "inmobiliaria" && ymDe(l.fecha) === ym) out.push(+l.neto < 0
    ? { fecha: l.fecha, tipo: "ingreso", concepto: `Administración abonada por el propietario · Liquidación ${pad5(l.nro)} · ${P(l.propietario_id).nombre}`, monto: -l.neto, medio: l.medio || "Transferencia", moneda: l.moneda }
    : { fecha: l.fecha, tipo: "egreso", concepto: `Liquidación ${pad5(l.nro)} · ${P(l.propietario_id).nombre}`, monto: +l.neto, medio: l.medio || "Transferencia", moneda: l.moneda });
  for (const a of S.adel) if (!a.anulado && ymDe(a.fecha) === ym) out.push({ fecha: a.fecha, tipo: "egreso", concepto: `${a.concepto} · ${P(a.propietario_id).nombre}`, monto: +a.monto, medio: a.medio });
  for (const m of S.caja) if (!m.anulado) out.push({ ...m, monto: +m.monto, manual: true });
  return out.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
}
function vCaja() {
  const movs = movsCaja(), dia = S.cajaDia;
  // pesos y dólares se suman por separado
  const mon = (m) => m.moneda, sm = (l) => sumaMon(l, (m) => m.monto, mon);
  const porDia = {}; for (const m of movs) (porDia[m.fecha] = porDia[m.fecha] || []).push(m);
  const dias = Object.keys(porDia).sort(), ingDia = (d) => sm(porDia[d].filter((m) => m.tipo === "ingreso")), egrDia = (d) => sm(porDia[d].filter((m) => m.tipo === "egreso"));
  const max = Math.max(1, ...dias.map((d) => ingDia(d).ars));
  const tI = sm(movs.filter((m) => m.tipo === "ingreso")), tE = sm(movs.filter((m) => m.tipo === "egreso")), tS = { ars: tI.ars - tE.ars, usd: tI.usd - tE.usd };
  const delDia = movs.filter((m) => m.fecha === dia); const medios = {};
  for (const m of delDia) { const k = m.medio + (esUSD(m.moneda) ? " (US$)" : ""); medios[k] = (medios[k] || 0) + (m.tipo === "ingreso" ? m.monto : -m.monto); }
  return `<div class="head"><div><h1>Caja</h1><p>Solo lo que entra y sale de la inmobiliaria: en los pagos divididos cuentan únicamente los honorarios.</p></div>
  <div class="row"><input type="month" id="caja-mes" value="${S.cajaMes}" style="width:auto"><button class="btn primary" data-a="mov-nuevo">Nuevo movimiento</button></div></div>
  <div class="kpis"><div class="kpi"><span class="l">Ingresos</span><span class="v">${dosMon(tI)}</span></div><div class="kpi"><span class="l">Egresos</span><span class="v">${dosMon(tE)}</span></div><div class="kpi"><span class="l">Saldo</span><span class="v">${dosMon(tS)}</span></div><div class="kpi"><span class="l">Días con movimiento</span><span class="v">${dias.length}</span></div></div>
  <div class="grid2"><section class="panel"><h2>Ingreso por día</h2><div class="tw"><table><thead><tr><th>Día</th><th style="width:40%"></th><th class="num">Ingresos</th><th class="num">Egresos</th></tr></thead><tbody>
  ${dias.map((d) => `<tr class="click" data-dia="${d}" ${d === dia ? 'style="background:var(--accent-soft)"' : ""}><td class="num">${fecha(d)}</td><td><div class="bar" style="width:${Math.round(ingDia(d).ars / max * 100)}%"></div></td><td class="num">${dosMon(ingDia(d))}</td><td class="num">${dosMon(egrDia(d))}</td></tr>`).join("") || `<tr><td colspan="4"><div class="empty">Sin movimientos en ${periodo(S.cajaMes)}.</div></td></tr>`}
  </tbody></table></div></section>
  <section class="panel"><div class="ph"><h2>Detalle del ${fecha(dia)}</h2><input type="date" id="caja-dia" value="${dia}" style="width:auto"></div>
  ${Object.keys(medios).length ? `<div class="row">${Object.entries(medios).map(([k, v]) => `<span class="chip acc">${esc(k)}: ${money(v, k.endsWith("(US$)") ? "USD" : "ARS")}</span>`).join("")}</div>` : ""}
  <div class="tw"><table><tbody>${delDia.map((m) => `<tr><td>${esc(m.concepto)}<div class="muted">${esc(m.medio)}</div></td><td class="num" style="color:var(--${m.tipo === "ingreso" ? "ok" : "bad"})">${m.tipo === "ingreso" ? "+" : "−"} ${money(m.monto, m.moneda)}</td><td class="num">${m.manual ? `<button class="btn small danger" data-movanular="${m.id}">Anular</button>` : ""}</td></tr>`).join("") || `<tr><td><div class="empty">Sin movimientos este día.</div></td></tr>`}</tbody></table></div>
  </section></div>`;
}

/* ================= control de boletas de servicios ================= */
const servDe = (c) => serviciosControl(S.cs.get(c.id) || [], S.sm, S.boletas.get(c.id) || [], S.envios.filter((e) => e.contrato_id === c.id), S.cfg);
const tieneServicios = (c) => (S.cs.get(c.id) || []).some((s) => s.activo);
const conPortal = (c) => !!P(c.inquilino_id).user_id;
function controlServicios() {
  return [...S.contratos.values()].filter((c) => seCobra(c) && tieneServicios(c)).map((c) => {
    const ctrl = servDe(c);
    return { c, ctrl, faltan: ctrl.flatMap((x) => x.faltan.map((i) => ({ ...i, s: x.s }))), pend: ctrl.flatMap((x) => x.pendientes.map((i) => ({ ...i, s: x.s }))) };
  });
}
const chipServ = (i) => `<span class="chip ${i.estado === "falta" ? "bad" : i.estado === "pendiente" ? "warn" : i.estado === "exento" ? "" : "ok"}" title="${esc(i.s.servicio)} · ${periodo(i.p)}">${esc(i.s.servicio)} · ${mesCorto(i.p)}</span>`;
function vServicios() {
  const todos = controlServicios(), f = S.servFiltro || "deben";
  const lista = (f === "deben" ? todos.filter((x) => x.faltan.length) : todos).sort((a, b) => b.faltan.length - a.faltan.length || a.c.direccion.localeCompare(b.c.direccion, "es", { numeric: true }));
  const q = S.q.trim(), vis = q ? lista.filter((x) => coincide(x.c, q)) : lista;
  const sinConfig = [...S.contratos.values()].filter((c) => seCobra(c) && !tieneServicios(c)).length;
  const b = (k, l) => `<button data-servfiltro="${k}" aria-pressed="${f === k}">${l}</button>`;
  return `<div class="head"><div><h1>Boletas de servicios</h1><p>Los inquilinos suben al portal las boletas pagadas que les pedimos. Si un mes no la suben, a los ${S.cfg.servicios_plazo || 10} días del mes siguiente figura como adeudada y el portal se lo recuerda (una vez por semana).</p></div><div class="row"><button class="btn" data-vista="contratos">Volver a contratos</button></div>
    <button class="btn primary" data-a="serv-masivo">Pedir boletas a varios contratos</button></div>
  <div class="kpis"><div class="kpi ${todos.some((x) => x.faltan.length) ? "alert" : ""}"><span class="l">Con boletas adeudadas</span><span class="v">${todos.filter((x) => x.faltan.length).length}</span><span class="s">${todos.reduce((s, x) => s + x.faltan.length, 0)} boletas</span></div>
    <div class="kpi"><span class="l">Contratos con control</span><span class="v">${todos.length}</span><span class="s">${todos.filter((x) => conPortal(x.c)).length} con acceso al portal</span></div>
    <div class="kpi"><span class="l">Sin servicios pedidos</span><span class="v">${sinConfig}</span><span class="s">contratos vigentes</span></div></div>
  <div class="row"><input type="search" id="q" class="search" placeholder="Inquilino, dirección o carpeta" value="${esc(S.q)}" style="flex:1"><div class="seg">${b("deben", "Deben boletas")}${b("todos", "Todos")}</div></div>
  <div class="tw"><table><thead><tr><th>Inquilino</th><th>Dirección</th><th>Adeudadas</th><th>A presentar este mes</th><th></th></tr></thead><tbody>
  ${vis.map((x) => `<tr><td>${esc(inq(x.c))} ${conPortal(x.c) ? '<span class="chip ok">Portal</span>' : '<span class="chip" title="Sin acceso al portal: no le llegan los recordatorios">Sin portal</span>'}</td><td>${esc(x.c.direccion)}</td>
    <td>${x.faltan.map(chipServ).join(" ") || '<span class="chip ok">Al día</span>'}</td><td>${x.pend.map(chipServ).join(" ") || "—"}</td>
    <td class="num acciones">${x.faltan.length ? `<button class="btn small" data-servaviso="${x.c.id}">Copiar aviso</button> ` : ""}<button class="btn small primary" data-servver="${x.c.id}">Ver</button></td></tr>`).join("")
    || `<tr><td colspan="5"><div class="empty">${f === "deben" ? "Nadie debe boletas de servicios." : "Todavía no se pidieron boletas a ningún contrato. Usá «Pedir boletas a varios contratos» o el botón Servicios en la página de cada contrato."}</div></td></tr>`}
  </tbody></table></div>`;
}
function modalServicios(cid) {
  const c = S.contratos.get(+cid), servs = (S.cs.get(c.id) || []).filter((s) => s.activo), ctrl = servDe(c);
  const filaEstado = (s, i) => `<tr><td>${periodo(i.p)}</td><td>${chipServ({ ...i, s })}${i.marca?.nota ? `<div class="muted">${esc(i.marca.nota)}</div>` : ""}</td>
    <td class="files">${i.arch.map((a) => `<button class="file" data-archivo="${esc(a.path)}">📄 ${esc(a.nombre)}</button>`).join("") || (i.estado === "pendiente" ? `<span class="muted">Hasta el ${fecha(i.limite)}</span>` : "")}</td>
    <td class="num acciones">${i.marca ? `<button class="btn small" data-servdesmarca="${s.id}|${i.p}">Quitar marca</button>` : !i.arch.length ? `<button class="btn small" data-servmarca="${s.id}|${i.p}|presentado" title="La trajo a la oficina o la mandó por otro medio">Marcar presentada</button> <button class="btn small" data-servmarca="${s.id}|${i.p}|exento" title="Ese mes no corresponde">No corresponde</button>` : ""}</td></tr>`;
  abrirModal(`<div class="mh"><div><h2>Boletas de servicios</h2><div class="muted">${esc(inq(c))} · ${esc(c.direccion)} ${conPortal(c) ? '<span class="chip ok">Portal</span>' : '<span class="chip">Sin portal</span>'}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <h2>Qué le pedimos</h2>
  <div class="tw"><table><thead><tr><th>Servicio</th><th>Cada</th><th>Desde</th><th></th></tr></thead><tbody>
  ${servs.map((s) => `<tr><td>${esc(s.servicio)}</td><td>${FRECUENCIAS[s.frecuencia] || s.frecuencia + " meses"}</td><td>${periodo(s.desde)}</td><td class="num"><button class="btn small danger" data-servquitar="${s.id}">Dejar de pedir</button></td></tr>`).join("") || `<tr><td colspan="4"><div class="empty">No se le pide ninguna boleta.</div></td></tr>`}
  </tbody></table></div>
  <form class="form tres" id="f-servagregar" data-cid="${c.id}">
    <label>Servicio<input type="text" name="servicio" list="dl-servicios" required placeholder="Ej.: Luz"><datalist id="dl-servicios">${SERVICIOS_SUG.map((x) => `<option value="${esc(x)}"></option>`).join("")}</datalist></label>
    <label>Cada<select name="frecuencia">${Object.entries(FRECUENCIAS).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label>
    <label>Desde el período<input type="month" name="desde" value="${ymHoy()}" required></label>
    <div class="full row"><button class="btn primary" type="submit">Agregar</button></div></form>
  ${ctrl.map((x) => `<h2>${esc(x.s.servicio)}</h2><div class="tw"><table><tbody>${x.items.slice().reverse().slice(0, 12).map((i) => filaEstado(x.s, i)).join("") || `<tr><td><div class="empty">Todavía no hay períodos.</div></td></tr>`}</tbody></table></div>`).join("")}
  <div class="row">${ctrl.some((x) => x.faltan.length) ? `<button class="btn" data-servaviso="${c.id}">Copiar aviso para el inquilino</button>` : ""}<button class="btn" data-cerrar>Cerrar</button></div>`, true);
}
function avisoServicios(c) {
  const f = servDe(c).flatMap((x) => x.faltan.map((i) => `${x.s.servicio} (${periodo(i.p)})`));
  return `Hola ${inq(c).split(",").pop().trim()}, te escribimos de ${S.cfg.nombre}. Nos falta la boleta pagada de: ${f.join(", ")} de ${c.direccion}. La podés subir desde el portal (${PORTAL_URL}) en «Enviar boletas de servicios». ¡Gracias!`;
}
function modalServMasivo() {
  const vig = [...S.contratos.values()].filter(seCobra);
  abrirModal(`<div class="mh"><h2>Pedir boletas a varios contratos</h2><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <form class="form" id="f-servmasivo">
    <fieldset class="full"><legend>Servicios</legend><div class="row">${SERVICIOS_SUG.map((x) => `<label class="check"><input type="checkbox" name="sv" value="${esc(x)}"> ${esc(x)}</label>`).join("")}</div>
      <label>Otro<input type="text" name="otro" placeholder="Ej.: Seguro"></label></fieldset>
    <label>Cada<select name="frecuencia">${Object.entries(FRECUENCIAS).map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select></label>
    <label>Desde el período<input type="month" name="desde" value="${ymHoy()}" required></label>
    <label class="full">A qué contratos<select name="alcance">
      <option value="portal">Vigentes con inquilino con acceso al portal (${vig.filter(conPortal).length})</option>
      <option value="todos">Todos los vigentes (${vig.length})</option></select></label>
    <p class="full muted" style="margin:0">A los contratos que ya tienen pedido ese servicio no se les cambia nada. Después se puede ajustar cada uno desde «Ver».</p>
    <div class="full row"><button class="btn primary" type="submit">Pedir</button><button class="btn" type="button" data-cerrar>Cancelar</button></div></form>`);
}

function ayudaCel(t) {
  const n = normCel(t); if (n.vacio) return "Con código de área, sin 0 ni 15. Ej.: 11 2345-6789";
  if (!n.ok) return "⚠ No parece un celular válido";
  return n.varios ? `⚠ Hay más de un número: se usa ${fmtCel(n.cel)}` : n.supuesto ? `⚠ Falta el código de área: ¿es ${fmtCel(n.cel)}?` : `✓ Se guarda como ${fmtCel(n.cel)}`;
}
function calidadActual() { return revisarDatos({ personas: S.personas, contratos: S.contratos.values(), activo: contratoActivo, cfg: S.cfg }); }
function vCalidad() {
  S.cal ||= { filtro: "todos", rol: "ambos" };
  return `<div class="head"><div><h1>Control de calidad de los datos</h1><p>Revisa a los inquilinos y propietarios con contrato vigente. Para conectar el WhatsApp del sistema, cada persona tiene que tener su propio celular bien escrito: así el sistema la reconoce cuando escribe.</p></div><div class="row"><button class="btn" data-a="calidad">Volver a la lista</button></div></div>
  ${vistaCalidad(calidadActual(), { ...S.cal, limite: S.limite })}`;
}
function vPersonas() {
  if (S.calidad) return vCalidad();
  const q = S.q.trim().toLowerCase();
  const cuenta = new Map(); for (const c of S.contratos.values()) if (contratoActivo(c)) for (const id of [c.inquilino_id, c.propietario_id]) cuenta.set(id, (cuenta.get(id) || 0) + 1);
  const falta = (p) => [!(p.dni || "").trim() && "DNI", !(p.telefono || "").trim() && "celular", !(p.email || "").trim() && "email", p.tipo === "propietario" && !(p.cbu || "").trim() && !(p.alias || "").trim() && "CBU/alias",
    p.tipo === "propietario" && ((p.cbu || "").trim() || (p.alias || "").trim()) && (p.titular || "").trim() && !similares(p.titular, p.nombre) && "revisar cuenta"].filter(Boolean);
  const list = [...S.personas.values()].filter((p) => p.tipo === S.tipoPersona && (!q || [p.nombre, p.dni, p.telefono, p.email].join(" ").toLowerCase().includes(q))
      && (!S.soloFaltan || (cuenta.get(p.id) && falta(p).length)))
    .sort((a, b) => (cuenta.get(b.id) || 0) - (cuenta.get(a.id) || 0) || a.nombre.localeCompare(b.nombre, "es"));
  const t = (k, l) => `<button data-tipo="${k}" aria-pressed="${S.tipoPersona === k}">${l}</button>`;
  const conAcceso = list.filter((p) => p.user_id).length;
  return `<div class="head"><div><h1>Inquilinos y propietarios</h1><p>Cargá DNI, email y datos bancarios, y creá el acceso al portal. ${conAcceso} de ${list.length} con acceso.</p></div><div class="row"><button class="btn" data-vista="contratos">Volver a contratos</button><button class="btn" data-a="leer-comprobantes" title="Elegí varias capturas de transferencias y se completan CBU y alias de los propietarios">Leer comprobantes</button><button class="btn primary" data-a="nueva-persona">Nueva persona</button></div></div>
  <div class="row"><input type="search" id="q" class="search" placeholder="Nombre, DNI, celular o email" value="${esc(S.q)}"><div class="seg">${t("inquilino", "Inquilinos")}${t("propietario", "Propietarios")}</div><div class="seg"><button data-a="solo-faltan" aria-pressed="${!!S.soloFaltan}">Vigentes con datos faltantes</button><button data-a="calidad" aria-pressed="${!!S.calidad}">Control de calidad</button></div></div>
  ${S.soloFaltan ? `<p class="muted" style="margin:0">${list.length} ${S.tipoPersona === "propietario" ? "propietarios" : "inquilinos"} con contrato vigente a los que les falta algún dato o hay que revisar la cuenta. Abrí cada uno y completalo${S.tipoPersona === "propietario" ? "; el CBU y el alias se pueden leer pegando la captura de una transferencia" : ""}.</p>` : ""}
  <div class="tw"><table><thead><tr><th>Nombre</th><th>DNI</th><th>Celular</th><th>Email</th>${S.tipoPersona === "propietario" ? "<th>CBU / alias</th>" : ""}<th class="num">Contratos vigentes</th><th>${S.soloFaltan ? "Falta" : "Portal"}</th></tr></thead><tbody>
  ${list.slice(0, S.limite).map((p) => `<tr class="click" data-persona="${p.id}"><td>${esc(p.nombre)}</td><td class="mono">${esc(p.dni || "—")}</td><td class="mono">${esc(p.telefono || "—")}</td><td>${esc(p.email || "—")}</td>${S.tipoPersona === "propietario" ? `<td class="mono">${esc(p.alias || p.cbu || "—")}</td>` : ""}<td class="num">${cuenta.get(p.id) || 0}</td><td>${S.soloFaltan ? falta(p).map((x) => x === "revisar cuenta" ? `<span class="chip bad" title="El titular de la cuenta (${esc(p.titular)}) no se parece al nombre del propietario: puede ser la cuenta del inquilino">Revisar cuenta</span>` : `<span class="chip warn">Falta ${x}</span>`).join(" ") + ` ${(() => { const x = S.pedidos?.get(p.id); return !x ? "" : x.completado_en ? `<span class="chip ok" title="Completó el formulario">Completó ${fecha(String(x.completado_en).slice(0, 10))}</span>` : `<span class="chip" title="Ya se le generó el link">Link pedido ${fecha(String(x.created_at).slice(0, 10))}</span>`; })()} <button class="btn small" data-pedirdatos="${p.id}" title="Mandarle el link para que complete sus datos">${S.pedidos?.get(p.id) ? "Volver a pedir" : "Pedir por WhatsApp"}</button>` : p.user_id ? `<span class="chip ok">Con acceso</span>` : p.dni ? `<span class="chip">Sin acceso</span>` : `<span class="chip warn">Falta DNI</span>`}</td></tr>`).join("") || `<tr><td colspan="7"><div class="empty">Sin resultados.</div></td></tr>`}
  </tbody></table></div>${list.length > S.limite ? `<div class="row"><button class="btn" data-a="mas">Mostrar más</button></div>` : ""}`;
}

function vConfig() {
  const c = S.cfg, dis = puedeAdmin() ? "" : "disabled";
  const campo = (k, l, tipo = "text", extra = "") => `<label>${l}<input type="${tipo}" id="cfg-${k}" name="${k}" value="${esc(c[k])}" ${extra} ${dis}></label>`;
  return `<div class="head"><div><h1>Configuración</h1><p>${puedeAdmin() ? "Datos que aparecen en recibos, liquidaciones y en el portal." : "Solo un administrador puede cambiar la configuración."}</p></div></div>
  <section class="panel cfg-mio"><div><h2>Mi usuario${S.yo ? " · " + esc(S.yo.nombre) : ""}</h2><p class="muted">Solo para vos: cómo ves el sistema y tu clave de ingreso.</p></div>
    <div class="row"><button type="button" class="btn primary" data-a="personalizar">Personalizar</button><button type="button" class="btn" data-a="mi-clave">Cambiar mi clave</button></div></section>
  <form class="panel form" id="f-config">
    <label class="full">Nombre de la inmobiliaria<input type="text" id="cfg-nombre" name="nombre" value="${esc(c.nombre)}" ${dis}></label>
    ${campo("domicilio", "Domicilio")}${campo("telefono", "Teléfono")}${campo("whatsapp", "WhatsApp")}${campo("cuit", "CUIT")}${campo("email", "Email de contacto", "email")}
    <h2 class="full">Cuenta de la inmobiliaria (para que los inquilinos transfieran los honorarios)</h2>
    ${campo("banco", "Banco")}${campo("titular", "Titular")}${campo("cbu", "CBU / CVU")}${campo("alias", "Alias")}
    <h2 class="full">Reglas de cobro</h2>
    ${campo("comision", "Honorarios de administración por defecto (%)", "number", 'step="0.01"')}${campo("dia_vto", "Se paga hasta el día", "number", 'min="1" max="28"')}
    ${campo("dias_gracia", "Días de tolerancia sin punitorio", "number", 'min="0" max="31"')}${campo("interes_diario", "Punitorio diario (%) desde el día siguiente al vencimiento", "number", 'step="0.01"')}
    <label class="full">Controlar cobros desde el período<input type="month" id="cfg-inicio" name="inicio_cobranza" value="${esc(c.inicio_cobranza)}" ${dis}><span class="muted">Los meses anteriores no se cuentan como deuda.</span></label>
    ${campo("servicios_plazo", "Boletas de servicios: días del mes siguiente para presentarlas antes de figurar adeudadas", "number", 'min="1" max="28"')}
    <h2 class="full">Campaña de registro al portal</h2>
    <p class="full muted" style="margin:0">Entre estas fechas, el link de cada recibo y de cada liquidación le muestra al inquilino o propietario su link personal para crear el usuario del portal y completar o corregir sus datos. El mensaje de WhatsApp también lo avisa.${campanaRegistro() ? ' <span class="chip ok">Activa ahora</span>' : ""}</p>
    ${campo("registro_desde", "Desde", "date")}${campo("registro_hasta", "Hasta", "date")}
    ${puedeAdmin() ? `<div class="full row"><button class="btn primary" type="submit">Guardar configuración</button></div>` : ""}
  </form>
  <section class="panel" id="respaldo"><div class="ph"><h2>Copias de seguridad y espacio</h2><button class="btn small primary" data-a="descargar-copia">Descargar copia de seguridad (Excel)</button></div>
    <p class="muted" style="margin:0">Todas las noches se guarda sola una copia completa en GitHub. Además conviene bajar esta copia en Excel una vez por semana y guardarla en la computadora. ${(() => { const u = ultimaCopia(); return u ? `Última copia bajada en esta computadora: <b>${fecha(u.slice(0, 10))}</b>.` : "Todavía no se bajó ninguna copia en esta computadora."; })()}</p>
    <div id="espacio" class="uso-lista"><span class="muted">Calculando el espacio usado…</span></div></section>
  <section class="panel"><div class="ph"><h2>Numeración</h2>${puedeAdmin() ? `<button class="btn small" data-a="numeracion">Cambiar</button>` : ""}</div><div id="numeracion" class="muted">${textoNumeracion(S.num)}</div></section>
  <section class="panel"><div class="ph"><h2>Equipo</h2>${puedeAdmin() ? `<button class="btn small primary" data-a="nuevo-staff">Sumar persona</button>` : ""}</div>
  <div class="tw"><table><tbody>${S.staff.map((s) => `<tr><td>${esc(s.nombre)}<div class="muted">Usuario: ${esc(usuarioDe(s.email))}</div></td><td>${s.rol === "admin" ? "Administrador" : "Operador"}</td><td>${s.activo ? `<span class="chip ok">Activo</span>` : `<span class="chip">Inactivo</span>`}</td><td class="num">${puedeAdmin() && s.user_id !== S.yo.user_id ? `<button class="btn small" data-staffclave="${s.user_id}">Nueva clave</button> <button class="btn small" data-staffactivo="${s.user_id}">${s.activo ? "Desactivar" : "Activar"}</button>` : ""}</td></tr>`).join("")}</tbody></table></div></section>`;
}


/* ================= copias de seguridad y espacio ================= */
const LIMITES = { base: 500 * 1048576, archivos: 1024 * 1048576 };   // plan gratis de Supabase
const mb = (b) => (b / 1048576).toLocaleString("es-AR", { maximumFractionDigits: b < 10 * 1048576 ? 1 : 0 }) + " MB";
const ultimaCopia = () => { try { return localStorage.getItem("ultima-copia") || ""; } catch { return ""; } };
async function mostrarEspacio() {
  const el = $("#espacio"); if (!el) return;
  const { data: u, error } = await sb.rpc("uso_espacio");
  if (error || !u) { el.innerHTML = `<span class="muted">No se pudo calcular el espacio usado.</span>`; return; }
  const fila = (t, usado, lim, extra) => { const pct = Math.min(100, Math.round(usado / lim * 100));
    return `<div class="uso ${pct >= 90 ? "bad" : pct >= 75 ? "warn" : ""}"><div class="uso-t"><b>${t}</b><span>${mb(usado)} de ${mb(lim)} · ${pct}%</span></div>
      <div class="uso-barra" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${t}"><span style="width:${Math.max(pct, 1)}%"></span></div>${extra ? `<div class="muted uso-s">${extra}</div>` : ""}</div>`; };
  const tipos = Object.entries(u.por_tipo || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${ETIQUETA_ARCHIVO[k] || k}: ${mb(v)}`).join(" · ");
  const pa = u.archivos / LIMITES.archivos;
  el.innerHTML = fila("Datos (contratos, pagos, recibos…)", u.base, LIMITES.base) + fila("Archivos (boletas, comprobantes, fotos)", u.archivos, LIMITES.archivos, `${(u.n_archivos || 0).toLocaleString("es-AR")} archivos${tipos ? " · " + esc(tipos) : ""}`)
    + (pa >= 0.75 ? `<div class="banner">El espacio para archivos se está llenando. Hay que bajar a la computadora las boletas más viejas y borrarlas del sistema (pedíselo a Claude), o pasar a un plan pago de Supabase.</div>` : "");
}
function cargarXLSX() {
  if (window.XLSX) return Promise.resolve();
  return new Promise((ok, mal) => { const sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"; sc.onload = ok; sc.onerror = () => mal(new Error("No se pudo cargar el generador de Excel. Revisá la conexión.")); document.head.appendChild(sc); });
}
// Excel con los aumentos del mes próximo, listo para imprimir en A4 vertical.
// Una columna vacía para anotar el valor final acordado.
function cargarExcelJS() {
  if (window.ExcelJS) return Promise.resolve();
  return new Promise((ok, mal) => { const sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js"; sc.onload = ok; sc.onerror = () => mal(new Error("No se pudo cargar el generador de Excel. Revisá la conexión.")); document.head.appendChild(sc); });
}
function datosAumentos() {
  const prox = ymSumar(ymHoy(), 1);
  const filas = [...S.contratos.values()].filter(seCobra).map((c) => ({ c, a: aumentoDe(c) })).filter((x) => x.a && x.a.p === prox)
    .sort((x, y) => x.c.direccion.localeCompare(y.c.direccion, "es", { numeric: true }));
  let hayEst = false, hayManual = false;
  const rows = filas.map(({ c, a }) => {
    const ok = a.calc && !a.calc.error, est = !!(ok && a.calc.estimado); if (est) hayEst = true; if (!ok) hayManual = true;
    const paso = +c.ajuste_meses || 12, ini = ymDe(c.inicio), p1 = c.ajuste_desde && c.ajuste_desde > ini ? c.ajuste_desde : ymSumar(ini, paso);
    // cuántas veces aumentó: el primer aumento del contrato es el 1°
    const nro = Math.round(ymDif(p1, a.p) / paso) + 1, total = Math.floor(ymDif(p1, ultimoPeriodo(c)) / paso) + 1;
    return { c, carp: c.carpeta || "", dir: c.direccion, inq: inq(c), inicio: fecha(c.inicio).replace(/^(\d\d\/\d\d\/)\d\d(\d\d)$/, "$1$2"), nro: nro >= 1 ? `${nro}°` : "", ind: `${c.indice || ""} ${c.ajuste_meses ? c.ajuste_meses + "m" : ""}`.trim(), base: r2(a.base),
      nuevo: ok ? Math.round(a.calc.nuevo) : null, pct: ok ? a.calc.pct : null, est, manual: !ok, usd: esUSD(c) };
  });
  const notas = [hayEst && "* estimado (falta publicar el índice)", hayManual && "«A mano»: se calcula a mano"].filter(Boolean);
  return { prox, rows, notas, titulo: `Aumentos de ${periodo(prox)}`, subtitulo: `${S.cfg.nombre || ""} · generado el ${fecha(isoHoy())} · ${rows.length} contratos. Anotá en «Valor final» el precio que se cierre.` };
}
function descargarBlob(blob, nombre) {
  const url = URL.createObjectURL(blob), lnk = document.createElement("a"); lnk.href = url; lnk.download = nombre; document.body.appendChild(lnk); lnk.click(); lnk.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
const TIT_AUMENTOS = ["Dirección", "Inquilino", "Inicio", "Índice", "Aum.", "Venía pagando", "Con aumento", "Valor final"];
// Medidas del Excel de aumentos para que ocupe toda la hoja A4 (vertical, márgenes de 0,35" y 0,4"/0,45")
function layoutExcelAumentos(D) {
  // Hoja vertical: filas lo más altas posible, números con la letra más grande que entre
  const n = Math.max(D.rows.length, 1);
  const cv = document.createElement("canvas").getContext("2d");
  const ancho = (t, neg) => { cv.font = `${neg ? "bold " : ""}${(11 * 96) / 72}px Tahoma, Verdana, "DejaVu Sans", sans-serif`; return cv.measureText(String(t ?? "")).width / 7; }; // en caracteres a 11 pt
  const enDos = (t) => { const w = String(t ?? "").split(" "); if (w.length < 2) return ancho(t); let m = Infinity; for (let i = 1; i < w.length; i++) m = Math.min(m, Math.max(ancho(w.slice(0, i).join(" ")), ancho(w.slice(i).join(" ")))); return m; };
  const plata = (v, usd) => (usd ? "U$S " : "$") + Math.round(+v || 0).toLocaleString("es-AR");
  const may = (t) => String(t ?? "").toLocaleUpperCase("es-AR"), val = (f) => [may(f.dir), may(f.inq), f.inicio, f.ind, f.nro, plata(f.base, f.usd), f.manual ? "A mano" : plata(f.nuevo, f.usd) + (f.est ? " *" : ""), ""];
  const tit = TIT_AUMENTOS.map((t) => Math.max(...t.split(" ").map((w) => ancho(w, true))));
  const nat1 = tit.map((t, i) => Math.max(t, ...D.rows.map((f) => ancho(val(f)[i], i === 6)), 0));
  const nat2 = nat1.map((w, i) => (i <= 1 ? Math.max(tit[i], ...D.rows.map((f) => enDos(val(f)[i])), 0) : w));
  const CAJA = 23;                                                          // "Valor final" (se escribe a mano): ~42 mm de ancho como mínimo
  for (const a of [nat1, nat2]) a[7] = 0;
  const PAD = 1.6, fijo = 20, ANCHO_CH = 99, ALTO_PT = 800;   // hoja vertical; un solo renglón de título arriba y sin pie
  // filas tan altas como entren; dirección e inquilino van en 2 renglones con una letra que entre en esa altura,
  // y los números (lo importante) con la letra más grande que entre a lo ancho
  const cab = 30, fila = Math.min((ALTO_PT - fijo - cab) / n, 36);
  const nf = Math.min(fila / 2.55, 14), otros = nat1.slice(2, 7).reduce((a, b) => a + b, 0);
  const anchoNombres = (nat2[0] + nat2[1]) * nf / 11 + 2 * PAD;
  let letra = Math.min(11 * (ANCHO_CH - CAJA - 6 * PAD - anchoNombres) / otros, fila / 1.4, 20);
  letra = Math.max(7, Math.floor(letra * 2) / 2);
  const letraNombres = Math.min(nf, letra);
  let anchos = nat1.map((w) => w * letra / 11 + PAD); anchos[0] = nat2[0] * letraNombres / 11 + PAD; anchos[1] = nat2[1] * letraNombres / 11 + PAD; anchos[7] = CAJA;
  const sobra = ANCHO_CH - anchos.reduce((a, b) => a + b, 0);
  if (sobra >= 0) { anchos[0] += sobra * 0.3; anchos[1] += sobra * 0.2; anchos[7] += sobra * 0.5; }
  else { const resto = anchos.reduce((a, w, i) => a + (i <= 1 ? 0 : w), 0), libre = ANCHO_CH - resto, dI = anchos[0] + anchos[1]; anchos[0] = libre * anchos[0] / dI; anchos[1] = libre * anchos[1] / dI; }
  return { letra, letraNombres, cab, fila: Math.round(fila * 4) / 4, anchos: anchos.map((w) => Math.round(w * 10) / 10), orient: "portrait", envolver: true };
}
async function exportarAumentos(boton, formato = "excel") {
  const txt = boton.textContent; boton.disabled = true; boton.textContent = formato === "pdf" ? "Armando el PDF…" : "Armando el Excel…";
  try {
    if (formato !== "pdf") await cargarExcelJS();
    if (!S.indices) { boton.textContent = "Bajando índices…"; await iniciarIndices(false); }
    const D = datosAumentos(), n = D.rows.length;
    if (formato === "pdf") {
      const doc = await pdfAumentos(S.cfg, D.titulo, D.subtitulo, D.rows, D.notas);
      descargarBlob(doc.output("blob"), `Aumentos ${periodo(D.prox)}.pdf`);
      toast(`PDF con ${n} aumentos descargado: todo en una hoja A4`); return;
    }
    // Excel: todo en UNA hoja A4, con la letra más grande que entre (a lo ancho y a lo alto)
    const L = layoutExcelAumentos(D), altoFila = L.fila, letra = L.letra, envolver = L.envolver;
    const wb = new ExcelJS.Workbook(); wb.creator = S.cfg.nombre || "Cobranza";
    const ws = wb.addWorksheet("Aumentos", {
      pageSetup: { paperSize: 9, orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 1, horizontalCentered: true,
        margins: { left: 0.3, right: 0.3, top: 0.25, bottom: 0.25, header: 0, footer: 0 } },
      views: [{ state: "frozen", ySplit: 2 }],
    });
    ws.columns = L.anchos.map((width) => ({ width }));
    const bordo = "FF7A1F2E", gris = "FF6C5E61", linea = { style: "thin", color: { argb: "FFD9CBCD" } };
    // arriba, un solo renglón: título a la izquierda; inmobiliaria, fecha y aclaraciones a la derecha
    ws.mergeCells("A1:C1"); ws.getCell("A1").value = D.titulo;
    ws.getCell("A1").font = { name: "Tahoma", bold: true, size: 13, color: { argb: bordo } }; ws.getCell("A1").alignment = { vertical: "middle" };
    ws.mergeCells("D1:H1"); ws.getCell("D1").value = [`${S.cfg.nombre || ""} · impreso el ${fecha(isoHoy())}`, ...D.notas].join("  ·  ");
    ws.getCell("D1").font = { name: "Tahoma", size: 8, color: { argb: "FF463C3E" } }; ws.getCell("D1").alignment = { vertical: "middle", horizontal: "right", shrinkToFit: true };
    ws.getRow(1).height = 18;
    const cab = ws.getRow(2);
    cab.values = TIT_AUMENTOS;
    cab.height = L.cab;
    cab.eachCell((cell) => { cell.font = { name: "Tahoma", bold: true, color: { argb: "FFFFFFFF" }, size: Math.min(letra, 13) }; cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: bordo } };
      cell.alignment = { vertical: "middle", horizontal: "center", wrapText: true }; cell.border = { top: linea, left: linea, bottom: linea, right: linea }; });
    D.rows.forEach((f, k) => {
      const fmt = f.usd ? '"U$S" #,##0' : '"$"#,##0';
      const r = ws.addRow([String(f.dir || "").toLocaleUpperCase("es-AR"), String(f.inq || "").toLocaleUpperCase("es-AR"), f.inicio, f.ind, f.nro, f.base, f.manual ? "A mano" : f.nuevo, ""]);
      r.height = altoFila;
      r.eachCell({ includeEmpty: true }, (cell, c) => {
        cell.border = { top: linea, left: linea, bottom: linea, right: linea };
        cell.alignment = { vertical: "middle", wrapText: envolver && (c === 1 || c === 2), shrinkToFit: !envolver && (c === 1 || c === 2), horizontal: c >= 3 && c <= 5 ? "center" : c >= 6 ? "right" : "left" };
        cell.font = { name: "Tahoma", size: c <= 2 ? L.letraNombres : letra, color: { argb: "FF0F0C0D" }, ...(c === 7 && !f.manual ? { bold: true } : {}) };
        if (k % 2) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8F2F3" } };
      });
      r.getCell(6).numFmt = fmt; if (!f.manual) r.getCell(7).numFmt = f.est ? fmt + '" *"' : fmt;
      r.getCell(8).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFFFF" } };
      { const caja = { style: "medium", color: { argb: bordo } }; r.getCell(8).border = { top: caja, left: caja, bottom: caja, right: caja }; }
    });
    ws.pageSetup.printArea = `A1:H${ws.rowCount}`;
    const buf = await wb.xlsx.writeBuffer();
    descargarBlob(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }), `Aumentos ${periodo(D.prox)}.xlsx`);
    toast(`Excel con ${n} aumentos descargado: se imprime todo en una hoja A4`);
  } catch (e) { toast(mensajeError(e), "bad"); }
  finally { boton.disabled = false; boton.textContent = txt; }
}
async function descargarCopia(boton) {
  const tablas = [["contratos", "Contratos"], ["personas", "Personas"], ["ajustes", "Ajustes"], ["cargos", "Cargos"], ["conceptos_fijos", "Conceptos fijos"], ["historial_spot", "Historial SPOT"],
    ["pagos", "Recibos"], ["pago_items", "Recibos detalle"], ["liquidaciones", "Liquidaciones"], ["adelantos", "Adelantos"], ["caja_movimientos", "Caja"],
    ["envios", "Envíos del portal"], ["archivos", "Archivos"], ["contrato_servicios", "Servicios pedidos"], ["servicio_marcas", "Servicios marcas"],
    ["punitorio_override", "Punitorios a mano"], ["notificaciones", "Avisos"], ["chat_mensajes", "Chat"], ["staff", "Equipo"], ["config", "Configuración"]];
  const txt = boton.textContent; boton.disabled = true;
  try {
    await cargarXLSX();
    const libro = XLSX.utils.book_new(), resumen = [["Tabla", "Filas"]], fallas = [];
    for (let t = 0; t < tablas.length; t++) {
      const [tabla, hoja] = tablas[t]; boton.textContent = `Bajando ${hoja.toLowerCase()} (${t + 1} de ${tablas.length})…`;
      const filas = [];
      for (let desde = 0; ; desde += 1000) {
        let { data, error } = await sb.from(tabla).select("*").order("id", { ascending: true }).range(desde, desde + 999);
        if (error && /id/.test(error.message || "")) ({ data, error } = await sb.from(tabla).select("*").range(desde, desde + 999));
        if (error) { fallas.push(hoja); break; }
        filas.push(...data); if (data.length < 1000) break;
      }
      const limpias = filas.map((f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v !== null && typeof v === "object" ? JSON.stringify(v).slice(0, 32000) : typeof v === "string" ? v.slice(0, 32000) : v])));
      XLSX.utils.book_append_sheet(libro, limpias.length ? XLSX.utils.json_to_sheet(limpias) : XLSX.utils.aoa_to_sheet([["(sin datos)"]]), hoja.slice(0, 31));
      resumen.push([hoja, filas.length]);
    }
    resumen.push([], ["Copia generada", new Date().toLocaleString("es-AR")]);
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet(resumen), "Resumen");
    libro.SheetNames.unshift(libro.SheetNames.pop());
    XLSX.writeFile(libro, `Copia Cobranza Fuentes ${isoHoy()}.xlsx`, { compression: true });
    try { localStorage.setItem("ultima-copia", new Date().toISOString()); } catch {}
    toast(fallas.length ? `Copia descargada, salvo: ${fallas.join(", ")}` : "Copia de seguridad descargada", fallas.length ? "bad" : undefined);
    if (S.view === "config") render();
  } catch (e) { toast(mensajeError(e), "bad"); }
  finally { boton.disabled = false; boton.textContent = txt; }
}
async function avisosRespaldo() {
  if (!puedeAdmin()) return;
  const { data: u } = await sb.rpc("uso_espacio"); if (!u) return;
  const pct = Math.max(u.base / LIMITES.base, u.archivos / LIMITES.archivos);
  const u0 = ultimaCopia(), dias = u0 ? Math.floor((Date.now() - new Date(u0)) / 864e5) : null;
  setTimeout(() => {
    if (pct >= 0.75) toast(`El espacio del sistema está al ${Math.round(pct * 100)}%. Mirá Configuración → Copias de seguridad.`, "bad");
    else if (dias === null || dias >= 7) toast(dias === null ? "Recordá bajar una copia de seguridad en Configuración." : `Hace ${dias} días que no se baja una copia de seguridad (Configuración).`);
  }, 9000);
}

/* ================= planilla de cobranza (como SPOT) ================= */
const fechaPer = (p) => "01-" + p.slice(5, 7) + "-" + p.slice(0, 4);
function lineasEsperadas(c, hastaPer) {
  const out = [];
  for (const x of deudaDe(c)) {
    if (hastaPer && x.p > hastaPer) continue;
    let puesto = false;
    for (const g of x.cargos) { const pu = !puesto && g.tipo === "alquiler" ? x.punitorio : 0; if (pu) puesto = true; out.push({ monto: +g.saldo, punitorio: pu, admin: g.admin, propietario: g.propietario, inquilino: g.inquilino }); }
  }
  return out;
}
function abrirPlanilla(cid, eid) {
  S.pl = { cid: +cid, eid: eid ? +eid : null, volver: S.view, mon: null }; S.plTab = "planilla"; S.view = "planilla"; cerrarModal(); render(); scrollTo(0, 0);
}
// celular: planilla mínima para cobrar (mismos campos que la de la computadora, así se confirma igual)
// lo que se tildó o destildó en la planilla se recuerda mientras se trabaja en ese contrato (al guardar un concepto,
// cambiar un importe o actualizar, no se pierde la selección). Los renglones nuevos vienen tildados.
function plSel(id, def) { const m = S.pl?.sel; return m && m.has(id) ? m.get(id) : (S.pl?.eid ? def : true); }
function recordarSel() { const f = $("#f-planilla"); if (!f || !S.pl) return; S.pl.sel = S.pl.sel || new Map();
  for (const r of f.querySelectorAll("tr[data-cargo]")) S.pl.sel.set(+r.dataset.cargo, r.querySelector(".pl-sel").checked); }
function vPlanillaMovil() {
  const c = S.contratos.get(S.pl.cid); if (!c) return `<div class="empty">Contrato no encontrado.</div>`;
  const e = S.pl.eid ? S.envios.find((x) => x.id === S.pl.eid) : null;
  const mon = !e && S.pl.mon ? S.pl.mon : monC(c), otra = mon === "USD" ? "ARS" : "USD", cm = conMon(c, mon);
  const d = deudaTodo(c, mon), hasta = e ? e.periodo : ymHoy(), nOtra = deudaDe(c, otra).reduce((s, x) => s + x.cargos.length, 0);
  const filas = [];
  for (const x of d) { let puesto = false;
    for (const g of x.cargos) {
      const pu = !puesto && g.tipo === "alquiler" ? x.punitorio : 0; if (g.tipo === "alquiler") puesto = true;
      const si = g.inquilino ?? 1, parcial = +g.saldo < +g.monto - 0.009;
      filas.push(`<tr data-cargo="${g.id}" data-prop="${g.propietario}" data-inq="${si}" data-per="${x.p}" data-vto="${x.vto}" data-dias="${x.vencido && !x.enTolerancia ? x.dias : 0}" data-tipo="${g.tipo}"${x.bonificado ? " data-bonif" : ""}>
        <td><input type="checkbox" class="pl-sel" aria-label="Cobrar este renglón" ${plSel(g.id, x.p <= hasta || (si === 0 && +g.propietario === -1)) ? "checked" : ""}></td>
        <td><b>${parcial ? "Saldo s/" : ""}${esc(g.descripcion)}</b>${si === -1 ? ' <span class="chip acc">Descuento</span>' : ""}
          <span class="muted">${periodo(x.p)}${x.vencido && g.tipo === "alquiler" && !x.enTolerancia ? ` · <span style="color:var(--bad)">${x.dias} días de atraso</span>` : ""}</span>
          <input type="number" class="pl-monto" value="${g.saldo}" hidden><input type="checkbox" class="pl-adm" ${g.admin ? "checked" : ""} hidden>
          <span class="m-pun" ${+pu > 0 ? "" : "hidden"}>Punitorio <input type="number" class="pl-pun" step="0.01" min="0" value="${pu}" inputmode="decimal"><input type="checkbox" class="pl-punchk" ${+pu > 0 ? "checked" : ""} aria-label="Cobrar punitorio"></span></td>
        <td class="num"><span class="pl-tot"></span><button type="button" class="pl-lapiz" data-editcargo="${g.id}" aria-label="Cambiar el importe">✎</button></td></tr>`);
    } }
  const ps = pgDe(c), hace30 = ymSumar(ymHoy(), -1) + isoHoy().slice(7);
  const el = ps.filter((p) => p.anulado && +p.recibo_nro >= 1000 && +p.recibo_nro < 1000000 && p.fecha >= hace30).sort((a, b) => b.recibo_nro - a.recibo_nro)[0];
  const reusar = el && !ps.some((p) => !p.anulado && +p.recibo_nro > +el.recibo_nro) ? `<label class="check"><input type="checkbox" name="reusar" value="${el.recibo_nro}" checked> Usar el N° ${pad5(el.recibo_nro)} del recibo eliminado</label>` : "";
  return `<div class="m-pag m-pl"><button class="btn ghost m-back" data-volver>← Volver</button>
    <h1 class="m-pl-t">${esc(inq(c))}</h1><p class="muted m-pl-s">${esc(c.direccion)}${c.carpeta ? ` · Carpeta ${c.carpeta}` : ""} · ${formaDe(c)}</p>
    <form id="f-planilla" data-cid="${c.id}" data-mon="${mon}">
      ${!e && (nOtra || mon !== monC(c)) ? `<div class="m-chips"><label class="check"><input type="checkbox" data-plmon="ARS" ${mon === "ARS" ? "checked" : ""}> Pesos</label><label class="check"><input type="checkbox" data-plmon="USD" ${mon === "USD" ? "checked" : ""}> Dólares</label>${nOtra ? `<span class="chip warn">${nOtra} en ${otra === "USD" ? "US$" : "pesos"}</span>` : ""}</div>` : ""}
      <div class="m-card m-pl-card">
        <div class="m-pl-cab"><label class="check"><input type="checkbox" id="pl-todos"> Todos</label><label class="check"><input type="checkbox" id="pl-cobrapun" checked> Cobrar punitorios</label></div>
        <table class="m-pl-tabla"><tbody>${filas.join("") || `<tr><td colspan="3"><p class="m-vacio">No debe nada.</p></td></tr>`}</tbody></table>
        ${bloqueConceptos("pl", true)}
      </div>
      <div class="m-card m-pl-tot">
        <div class="m-fila"><span>Total a abonar</span><b id="pl-t-abonar"></b></div>
        <div class="m-fila muted" hidden><span>Punitorios</span><span id="pl-t-pun"></span></div>
        <label class="m-fila"><span>Abonó</span><input type="number" step="0.01" min="0" id="pl-acuenta" name="acuenta" inputmode="decimal" class="m-abono"></label>
        <div class="m-fila"><span>Queda debiendo</span><span id="pl-t-saldo"></span></div>
        <div class="m-dos"><label>Fecha<input type="date" id="pl-fecha" name="fecha" value="${e ? e.created_at.slice(0, 10) : isoHoy()}" required></label>
          <label>Medio<select id="pl-medio" name="medio">${MEDIOS.map((m) => `<option ${(e || c.forma_pago === "propietario") && m === "Transferencia" ? "selected" : ""}>${m}</option>`).join("")}</select></label></div>
        ${!e && c.forma_pago === "propietario" ? `<label>¿Quién recibió el pago?<select id="pl-modalidad" name="modalidad"><option value="propietario">El propietario</option><option value="inmobiliaria">La inmobiliaria</option></select></label>` : ""}
        <label>Notas (salen en el recibo)<input type="text" id="pl-obs" name="obs" maxlength="200" value="${esc(e?.observaciones || "")}"></label>
        ${reusar}
        <div class="resumen m-res" id="pl-resumen"></div>
        <button class="btn primary m-ok" type="submit" id="pl-ok">${e ? "Aprobar y enviar recibo" : "Confirmar pago"}</button>
        <div class="m-dos"><button class="btn" type="button" data-a="detalle-img">Detalle para mandar</button><button class="btn" type="button" data-adelantar="${c.id}">Adelantar mes</button></div>
      </div>
    </form></div>`;
}
function vPlanilla() {
  if (S.movil) return vPlanillaMovil();
  // pantalla de cobro con el mismo orden que SPOT: datos del inquilino arriba, renglones, notas y la barra de totales abajo
  const c = S.contratos.get(S.pl.cid); if (!c) return `<div class="empty">Contrato no encontrado.</div>`;
  const e = S.pl.eid ? S.envios.find((x) => x.id === S.pl.eid) : null;
  const t = (k, l, extra = "") => `<button data-pltab="${k}" aria-selected="${S.plTab === k}"${extra}>${l}</button>`;
  const aum = (() => { const a = aumentoDe(c); if (!a || a.p > ymHoy()) return "";
      return `<div class="banner aum-banner"><b>Corresponde aumento desde ${periodo(a.p)}</b> (${esc(c.indice)} cada ${c.ajuste_meses} meses) y todavía no está cargado. ${a.calc && !a.calc.error ? `Calculado: <b>${money(a.calc.nuevo, c)}</b> (+${String(a.calc.pct).replace(".", ",")}%${a.calc.estimado ? ", estimado" : ""}).` : ""}
        <span class="row" style="margin-top:6px">${a.calc && !a.calc.error ? `<button class="btn small primary" data-aplicaraumento="${c.id}">Aplicar aumento</button>` : ""}<button class="btn small" data-ajustar="${c.id}">Modificar</button></span></div>`; })();
  const cab = `<div class="row sp-top"><button class="btn" data-volver>← Volver</button><span class="grow"></span><button class="btn small" data-ficha="${c.id}">Ficha del contrato</button><button class="btn small" data-liqprop="${c.propietario_id}">Liquidación de ${esc(prop(c).split(",")[0])}</button></div>
    ${aum}
    <div class="sp-tabs" role="tablist">${t("planilla", "Datos Principales")}${t("conceptos", "Conceptos Extras")}${t("envios", "Comprobantes")}${t("particular", "Concepto Particular")}${t("spot", "Historial de SPOT")}</div>`;
  if (S.plTab === "spot") return cab + `<section class="panel" id="hist-spot"><h2>Historial de SPOT</h2><p class="muted">Recibos y liquidaciones de este contrato hechos en SPOT (copia guardada al dejar SPOT).</p><div class="empty">Cargando…</div></section>`;
  if (S.plTab === "conceptos") return cab + vConceptosFijos(c);
  if (S.plTab === "envios") return cab + vEnviosContrato(c);
  // un recibo es de una sola moneda: si hay conceptos en la otra moneda, se cobran aparte
  const mon = !e && S.pl.mon ? S.pl.mon : monC(c), otra = mon === "USD" ? "ARS" : "USD", cm = conMon(c, mon);
  const d = deudaTodo(c, mon), hasta = e ? e.periodo : ymHoy(), nOtra = deudaDe(c, otra).reduce((s, x) => s + x.cargos.length, 0);
  const sim = mon === "USD" ? "US$" : "ARS";
  const filas = [];
  for (const x of d) {
    let puesto = false;
    for (const g of x.cargos) {
      const pu = !puesto && g.tipo === "alquiler" ? x.punitorio : 0; if (g.tipo === "alquiler") puesto = true;
      const parcial = +g.saldo < +g.monto - 0.009;
      const si = g.inquilino ?? 1;
      const cuenta = g.tipo === "alquiler" ? "Alquiler" : g.tipo === "concepto" ? "Concepto" : "Particular";
      filas.push(`<tr data-cargo="${g.id}" data-prop="${g.propietario}" data-inq="${si}" data-per="${x.p}" data-vto="${x.vto}" data-dias="${x.vencido && !x.enTolerancia ? x.dias : 0}" data-tipo="${g.tipo}"${x.bonificado ? " data-bonif" : ""}>
        <td><button type="button" class="pl-borrar" data-borrarcargo="${g.id}" title="Borrar este renglón (si está mal cargado)" aria-label="Borrar ${esc(g.descripcion)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4zM6 9h12l-1 12H7z" fill="currentColor"/></svg></button></td>
        <td class="num">${fechaPer(x.p)}</td>
        <td>${cuenta}</td>
        <td>${parcial ? "Saldo s/" : ""}${esc(g.descripcion)}${g.tipo !== "alquiler" ? ` <button type="button" class="pl-lapiz" data-editcargo="${g.id}" title="Cambiar el importe de este concepto (también los meses que siguen)" aria-label="Editar ${esc(g.descripcion)}">✎</button>` : ""}${si === -1 ? ' <span class="chip acc">Resta al inquilino</span>' : si === 0 ? ' <span class="chip">No afecta al inquilino</span>' : ""}${g.propietario === 0 ? ' <span class="chip">No va al propietario</span>' : g.propietario === -1 ? ' <span class="chip">Resta al propietario</span>' : ""}${x.vencido && g.tipo === "alquiler" ? (x.enTolerancia ? ' <span class="chip warn">En tolerancia</span>' : ` <span class="chip bad">${x.dias} días</span>`) : ""}</td>
        <td style="text-align:center"><input type="checkbox" disabled ${parcial ? "checked" : ""} aria-label="Es saldo de un pago anterior" title="${parcial ? "Saldo de un pago parcial anterior (total original " + money(g.monto, cm) + ")" : ""}"></td>
        <td class="pl-mcel">${si === -1 ? "− " : ""}<span class="pl-mtxt">${money(g.saldo, cm)}</span><input type="number" class="pl-monto" step="0.01" min="0" max="${g.saldo}" value="${g.saldo}" hidden aria-label="Importe a cobrar"><button type="button" class="pl-lapiz" data-editcargo="${g.id}" title="Cambiar el importe (este mes o también los siguientes)" aria-label="Cambiar el importe">✎</button></td>
        <td class="pl-pcel"><input type="number" class="pl-pun" step="0.01" min="0" value="${pu}" aria-label="Punitorio" title="${x.punitorioSugerido ? "Sugerido " + money(x.punitorioSugerido, cm) : ""}"><input type="checkbox" class="pl-punchk" ${+pu > 0 ? "checked" : ""} aria-label="Cobrar punitorio de este renglón"></td>
        <td style="text-align:center"><input type="checkbox" class="pl-adm" aria-label="Aplica administración" ${g.admin ? "checked" : ""}></td>
        <td class="num"><span class="pl-tot"></span> <input type="checkbox" class="pl-sel" aria-label="Cobrar este renglón" ${plSel(g.id, x.p <= hasta || (si === 0 && +g.propietario === -1)) ? "checked" : ""}></td></tr>`);
    }
  }
  const banner = e ? `<section class="panel"><div class="ph"><div><b>Envío del portal · ${periodo(e.periodo)}</b><div class="muted">Enviado el ${fecha(e.created_at)} · declaró ${money(e.monto_propietario, c)} al propietario y ${money(e.monto_inmobiliaria, c)} a la inmobiliaria</div></div><button class="btn danger" data-rechazar="${e.id}">Rechazar</button></div>
      ${e.observaciones ? `<div><span class="muted">Observaciones:</span> ${esc(e.observaciones)}</div>` : ""}
      <div class="files">${(S.archEnvio.get(e.id) || []).map((a) => `<button class="file" data-archivo="${esc(a.path)}">📄 ${esc(ETIQUETA_ARCHIVO[a.categoria])}${a.servicio ? " · " + esc(a.servicio) : ""}</button>`).join("") || `<span class="muted">Sin archivos.</span>`}</div></section>` : "";
  const reusar = (() => { const ps = pgDe(c), hace30 = ymSumar(ymHoy(), -1) + isoHoy().slice(7);
      // el recibo eliminado hace poco (y todavía no regenerado) cuyo número se puede volver a usar
      const el = ps.filter((p) => p.anulado && +p.recibo_nro >= 1000 && +p.recibo_nro < 1000000 && p.fecha >= hace30).sort((a, b) => b.recibo_nro - a.recibo_nro)[0];
      return el && !ps.some((p) => !p.anulado && +p.recibo_nro > +el.recibo_nro) ? `<label class="check pl-reusar"><input type="checkbox" name="reusar" value="${el.recibo_nro}" checked> Usar el número <b>N° ${pad5(el.recibo_nro)}</b> del recibo eliminado (${fecha(el.fecha)} · ${money(el.total, c)})</label>` : ""; })();
  return cab + banner + `
  <form id="f-planilla" class="sp-form" data-cid="${c.id}" data-mon="${mon}">
    <section class="panel sp-datos">
      <div class="sp-datos-izq">
        <p><b>Inquilino:</b> ${esc(inq(c))} <span class="sp-sep">|</span> <b>Carpeta:</b> ${c.carpeta || "—"} <span class="sp-sep">|</span> <b>Propiedad:</b> ${esc(c.direccion)}${chipUSD(c)}</p>
        <p><b>Días de gracia:</b> ${S.cfg.dias_gracia} <span class="sp-sep">|</span> <b>Paga hasta el día:</b> ${c.dia_vto || S.cfg.dia_vto} <span class="sp-sep">|</span> <b>Honorarios:</b> ${comisionDe(c, S.cfg)}% <span class="sp-sep">|</span> ${formaDe(c)}</p>
        ${nOtra ? `<p><span class="chip warn">${nOtra} concepto${nOtra === 1 ? "" : "s"} pendiente${nOtra === 1 ? "" : "s"} en ${otra === "USD" ? "dólares" : "pesos"}</span></p>` : ""}
        <div class="sp-checks">
          ${e ? "" : `<label class="check"><input type="checkbox" data-plmon="ARS" ${mon === "ARS" ? "checked" : ""}> Conceptos en Pesos</label>
          <label class="check"><input type="checkbox" data-plmon="USD" ${mon === "USD" ? "checked" : ""}> Conceptos en Dólares</label>`}
          <label class="check"><input type="checkbox" id="pl-cobrapun" checked> Seleccionar todos los punitorios</label>
          <label class="check"><input type="checkbox" id="pl-todos"> Seleccionar todos</label>
        </div>
      </div>
      <div class="sp-datos-der">
        <label>Fecha de alta<input type="date" id="pl-fecha" name="fecha" value="${e ? e.created_at.slice(0, 10) : isoHoy()}" required></label>
        <label>Medio de pago<select id="pl-medio" name="medio">${MEDIOS.map((m) => `<option ${(e || c.forma_pago === "propietario") && m === "Transferencia" ? "selected" : ""}>${m}</option>`).join("")}</select></label>
        ${!e && c.forma_pago === "propietario" ? `<label>¿Quién recibió el pago?<select id="pl-modalidad" name="modalidad"><option value="propietario">El propietario</option><option value="inmobiliaria">La inmobiliaria</option></select></label>` : ""}
      </div>
    </section>
    <section class="panel sp-tabla">
      <div class="tw"><table class="planilla sp-planilla"><thead><tr><th></th><th>Fecha</th><th>Cuenta</th><th>Descripción</th><th>Saldo</th><th>Monto</th><th>Punitorios</th><th>Adm.</th><th class="num">Total</th></tr></thead>
      <tbody>${filas.join("") || `<tr><td colspan="9"><div class="empty">No hay renglones pendientes. Podés adelantar el período si el inquilino paga por adelantado.</div></td></tr>`}</tbody></table></div>
      ${bloqueConceptos("pl", true)}
    </section>
    <section class="panel sp-notas">
      <label>NOTAS<input type="text" id="pl-obs" name="obs" maxlength="200" value="${esc(e?.observaciones || "")}"></label>
      <p class="muted">Hasta 200 caracteres. Salen en el recibo.</p>
      ${reusar}
    </section>
    <div class="sp-barra">
      <div class="sp-tots">
        <label>TOTAL A ABONAR (${sim})<output id="pl-t-abonar" class="sp-caja"></output></label>
        <label>TOTAL PUNITORIOS (${sim})<output id="pl-t-pun" class="sp-caja"></output></label>
        <label>TOTAL ABONADO (${sim})<input type="number" step="0.01" min="0" id="pl-acuenta" name="acuenta" class="sp-caja sp-abonado" inputmode="decimal" title="Si trae menos del total, poné lo que trajo: queda a cuenta y el resto como saldo"></label>
        <label>SALDO (${sim})<output id="pl-t-saldo" class="sp-caja"></output></label>
      </div>
      <div class="resumen sp-resumen" id="pl-resumen"></div>
      <div class="row sp-botones">
        <button class="btn" type="button" data-volver>⌂ Volver al Menú</button><span class="grow"></span>
        <button type="button" class="btn" data-atrasar="${c.id}">← Atrasar Período</button>
        <button class="btn" type="button" data-a="detalle-img" title="Detalle de lo que tiene que pagar, para imprimir o mandar por WhatsApp">🖨 Solo Imprimir</button>
        <button type="button" class="btn" data-adelantar="${c.id}">Adelantar Período →</button>
        <button class="btn primary" type="submit" id="pl-ok">✓ ${e ? "Aprobar y enviar recibo" : "Confirmar Pago"}</button>
      </div>
    </div>
  </form>`;
}
// Lee la planilla. Si en "Total abonado" se puso menos que el total, lo que trajo se aplica en orden a los renglones
// tildados (primero el punitorio, después el importe; los descuentos siempre) y el recibo sale "a cuenta".
function leerPlanilla() {
  const f = $("#f-planilla"); if (!f) return null;
  const cm = conMon(S.contratos.get(+f.dataset.cid), f.dataset.mon);
  const rows = [...f.querySelectorAll("tr[data-cargo]")].map((r) => ({ r, sel: r.querySelector(".pl-sel").checked, si: +(r.dataset.inq ?? 1),
    m: r2(r.querySelector(".pl-monto").value), pu: r2(r.querySelector(".pl-pun").value), adm: r.querySelector(".pl-adm").checked }));
  const extras = leerConceptos(f);
  const full = r2(rows.filter((x) => x.sel).reduce((s, x) => s + x.si * x.m + (x.si === 1 ? x.pu : 0), 0) + extras.reduce((s, k) => s + k.inquilino * k.monto, 0));
  const ab = f.querySelector("#pl-acuenta"), tocado = ab && ab.dataset.tocado === "1" && ab.value !== "";
  const aCuenta = tocado && +ab.value < full - 0.009;
  if (aCuenta) {
    let resto = r2(+ab.value || 0) - extras.reduce((s, k) => s + k.inquilino * k.monto, 0);
    for (const x of rows) if (x.sel && x.si === -1) resto += x.m;
    for (const x of rows) { if (!x.sel || x.si !== 1) continue; const pu = Math.min(x.pu, Math.max(0, resto)); resto = r2(resto - pu); const m = Math.min(x.m, Math.max(0, resto)); resto = r2(resto - m); x.m = m; x.pu = pu; }
  }
  const items = rows.map((x) => {
    x.r.querySelector(".pl-tot").textContent = x.sel ? (x.si === -1 ? "− " : "") + money(x.si === 0 ? x.pu : x.m + x.pu, cm) : "—"; x.r.classList.toggle("apagado", !x.sel);
    return x.sel ? { cargo_id: +x.r.dataset.cargo, monto: x.m, punitorio: x.pu, admin: x.adm, propietario: +x.r.dataset.prop, inquilino: x.si, ...(aCuenta ? { mostrar: true } : {}) } : null;
  }).filter(Boolean);
  return { f, items, extras, full, aCuenta, punFull: r2(rows.filter((x) => x.sel && x.si === 1).reduce((s, x) => s + +x.r.querySelector(".pl-pun").value, 0)) };
}
// totales de lo tildado en la planilla: total que paga el inquilino, lo que le toca al propietario y los honorarios
function totalesPlanilla() {
  const x = leerPlanilla(); if (!x) return null; const c = conMon(S.contratos.get(+x.f.dataset.cid), x.f.dataset.mon);
  const base = divisionLineas(c, S.cfg, x.items);
  let total = base.total, prop = base.propietario, hon = base.honorarios;
  for (const k of x.extras) { const h = k.admin ? r2(k.monto * base.pct / 100) * (k.propietario === -1 ? -1 : 1) : 0; total += k.inquilino * k.monto; prop += k.propietario * k.monto - h; hon += h; }
  return { x, c, base, total: r2(total), prop: r2(prop), hon: r2(hon) };
}
function planillaTotal() {
  { const ss = [...document.querySelectorAll("#f-planilla .pl-sel")], td = $("#pl-todos"); if (td && ss.length) td.checked = ss.every((x) => x.checked); }
  { const g = $(".pl-guardar-c"); if (g) g.hidden = !document.querySelector("#pl-conceptos .concepto-fila"); }
  const t = totalesPlanilla(); if (!t) return; const { x, c, base, total, prop, hon } = t;
  const num = (n) => money(n, c);
  const ab = $("#pl-acuenta"); if (ab && ab.dataset.tocado !== "1") ab.value = x.full;
  if ($("#pl-t-abonar")) $("#pl-t-abonar").textContent = num(x.full);
  if ($("#pl-t-pun")) $("#pl-t-pun").textContent = num(x.punFull);
  if ($("#pl-t-saldo")) $("#pl-t-saldo").textContent = num(Math.max(0, x.full - total));
  const alProp = S.pl.eid ? c.forma_pago === "propietario" : $("#pl-modalidad")?.value === "propietario";
  const extra = ab && ab.dataset.tocado === "1" && +ab.value > x.full + 0.009 ? ` · <b style="color:var(--bad)">Trae más de lo que debe: el excedente no se cobra (agregalo como concepto o adelantá el período)</b>` : "";
  $("#pl-resumen").innerHTML = alProp
    ? `<span class="muted">Lo cobró el propietario: la inmobiliaria hace el recibo y la administración (${base.pct}% · ${num(hon)}) se le descuenta cuando liquida.</span>${extra}`
    : `<span class="muted">${x.aCuenta ? "Pago a cuenta · " : ""}Honorarios de administración (${base.pct}%): <b>${num(hon)}</b> · Le corresponde al propietario: <b>${num(prop)}</b></span>${extra}`;
}

const MESES_CORTOS = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const textoMeses = (m) => (Array.isArray(m) && m.length && m.length < 12 ? "Solo " + m.slice().sort((a, b) => a - b).map((x) => MESES_CORTOS[x - 1]).join(", ") : "");
function vConceptosFijos(c) {
  const cs = (S.cf.get(c.id) || []).slice().sort((a, b) => (b.activo - a.activo) || a.nombre.localeCompare(b.nombre));
  const efecto = (n) => (n === 1 ? "Suma" : n === -1 ? "Resta" : "No afecta");
  return `<section class="panel"><div class="ph"><div><h2>Conceptos extras</h2><p class="muted" style="margin:4px 0 0">Se agregan solos a la planilla todos los meses (TSG, Aysa, Expensas…). Si cambiás el importe, se actualizan los meses que todavía no se cobraron.</p></div><button class="btn primary small" data-concepto-nuevo="${c.id}">Agregar un nuevo concepto</button></div>
  <div class="tw"><table><thead><tr><th>Concepto</th><th class="num">Monto</th><th class="num">Porcentual</th><th>Adm.</th><th>Inquilino</th><th>Propietario</th><th>Desde</th><th>Hasta</th><th></th></tr></thead><tbody>
  ${cs.map((k) => `<tr class="${k.activo ? "" : "apagado"}"><td>${esc(k.nombre)}${k.activo ? "" : ' <span class="chip">De baja</span>'}${textoMeses(k.meses) ? `<div class="muted" style="font-size:.85em">${textoMeses(k.meses)}</div>` : ""}</td><td class="num">${+k.porcentaje > 0 ? "—" : money(k.monto, conMon(c, k.moneda))}${chipMon(k.moneda, c)}</td><td class="num">${+k.porcentaje > 0 ? (+k.porcentaje).toLocaleString("es-AR") + "% del alquiler" : "0%"}</td><td>${k.admin ? "Sí" : "No"}</td><td>${efecto(k.inquilino ?? 1)}</td><td>${efecto(k.propietario)}</td><td>${k.desde ? periodo(k.desde) : "—"}</td><td>${k.hasta ? periodo(k.hasta) : "—"}</td>
    <td class="num">${k.activo ? `<button class="btn small" data-concepto-editar="${k.id}">Editar</button> <button class="btn small danger" data-concepto-baja="${k.id}">Dar de baja</button>` : ""}</td></tr>`).join("") || `<tr><td colspan="9"><div class="empty">Este contrato no tiene conceptos extras.</div></td></tr>`}
  </tbody></table></div></section>`;
}
function modalConceptoFijo(cid, kid) {
  const k = kid ? [...S.cf.values()].flat().find((x) => x.id === +kid) : { nombre: "", monto: "", porcentaje: 0, admin: false, propietario: 1, inquilino: 1, desde: ymHoy() };
  abrirModal(`<div class="mh"><h2>${kid ? "Editar concepto" : "Nuevo concepto extra"}</h2><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <form class="form" id="f-concepto" data-cid="${cid}" data-kid="${kid || ""}">
    <label class="full">Concepto<input type="text" id="cf-nombre" name="nombre" list="dl-conceptos-f" value="${esc(k.nombre)}" required autofocus placeholder="Ej.: TSG, Aysa, Expensas Comunes">
      <datalist id="dl-conceptos-f">${CONCEPTOS_SUG.concat(["TSG", "Aysa", "Expensas Comunes"]).map((x) => `<option value="${x}"></option>`).join("")}</datalist></label>
    <label>Monto fijo<input type="number" step="0.01" min="0" id="cf-monto" name="monto" value="${esc(k.monto)}"></label>
    <label>O porcentaje del alquiler (%)<input type="number" step="0.001" min="0" id="cf-pct" name="porcentaje" value="${esc(k.porcentaje || 0)}"></label>
    <label>Para el inquilino<select id="cf-inq" name="inquilino"><option value="1" ${(k.inquilino ?? 1) === 1 ? "selected" : ""}>Suma al inquilino</option><option value="-1" ${k.inquilino === -1 ? "selected" : ""}>Resta al inquilino</option><option value="0" ${k.inquilino === 0 ? "selected" : ""}>No afecta al inquilino</option></select></label>
    <label>Para el propietario<select id="cf-prop" name="propietario"><option value="1" ${k.propietario === 1 ? "selected" : ""}>Suma al propietario</option><option value="0" ${k.propietario === 0 ? "selected" : ""}>No afecta al propietario</option><option value="-1" ${k.propietario === -1 ? "selected" : ""}>Resta al propietario</option></select></label>
    <label class="check" style="align-self:end"><input type="checkbox" id="cf-admin" name="admin" ${k.admin ? "checked" : ""}> Aplica administración</label>
    <label>Moneda<select id="cf-moneda" name="moneda"><option value="ARS" ${(k.moneda || monC(S.contratos.get(+cid))) === "ARS" ? "selected" : ""}>Pesos</option><option value="USD" ${(k.moneda || monC(S.contratos.get(+cid))) === "USD" ? "selected" : ""}>Dólares (US$)</option></select></label>
    <label>Desde el período<input type="month" id="cf-desde" name="desde" value="${esc(k.desde || ymHoy())}"></label>
    <label>Hasta el período (opcional)<input type="month" id="cf-hasta" name="hasta" value="${esc(k.hasta || "")}"></label>
    <fieldset class="full meses-cf"><legend>Meses en que se cobra</legend><div class="row" style="flex-wrap:wrap;gap:6px 14px">${MESES_CORTOS.map((m, i) => `<label class="check"><input type="checkbox" name="mes" value="${i + 1}" ${!Array.isArray(k.meses) || !k.meses.length || k.meses.includes(i + 1) ? "checked" : ""}> ${m}</label>`).join("")}</div><p class="muted" style="margin:6px 0 0">Dejá todos marcados si se cobra todos los meses (por ej. honorarios solo en enero: marcá solo Ene).</p></fieldset>
    <div class="full row"><button class="btn primary" type="submit">Guardar</button><button class="btn" type="button" data-cerrar>Cancelar</button></div>
  </form>`);
}
function vEnviosContrato(c) {
  const es = S.envios.filter((e) => e.contrato_id === c.id);
  return `<section class="panel"><h2>Comprobantes enviados desde el portal</h2><div class="tw"><table><thead><tr><th>Fecha</th><th>Período</th><th>Tipo</th><th class="num">Declarado</th><th>Estado</th><th></th></tr></thead><tbody>
  ${es.map((e) => `<tr><td class="num">${fecha(e.created_at)}</td><td>${periodo(e.periodo)}</td><td>${e.tipo === "pago" ? "Pago" : "Servicios"}</td><td class="num">${e.tipo === "pago" ? money(+e.monto_propietario + +e.monto_inmobiliaria, c) : "—"}</td>
    <td>${e.estado === "pendiente" ? `<span class="chip warn">Pendiente</span>` : e.estado === "aprobado" ? `<span class="chip ok">Aprobado</span>` : `<span class="chip bad">Rechazado</span>`}</td>
    <td class="num">${e.estado === "pendiente" && e.tipo === "pago" ? `<button class="btn small primary" data-aprobar="${e.id}">Revisar</button>` : ""}</td></tr>`).join("") || `<tr><td colspan="6"><div class="empty">No hay envíos de los últimos meses.</div></td></tr>`}
  </tbody></table></div><div id="docs-planilla" class="files"><span class="muted">Cargando documentos…</span></div></section>`;
}

/* ================= planilla de liquidación por propietario ================= */
function abrirLiqProp(pid, mon) { if (S.view !== "liqprop") S.lpVolver = S.view; S.lp = +pid; S.lpMon = mon || null; S.view = "liqprop"; cerrarModal(); render(); scrollTo(0, 0); }
const cargoAbierto = (i) => !!i.cargo_id && (S.cg.get(i.contrato_id) || []).some((g) => g.id === i.cargo_id && +g.saldo > 0.009);
// administración de pagos parciales que se dejó para descontar más adelante
function difsPendientes(pid) {
  return (S.difs || []).filter((i) => { const c = S.contratos.get(i.contrato_id), p = S.pagosById.get(i.pago_id); return c && c.propietario_id === pid && p && !p.anulado; })
    .sort((a, b) => (S.pagosById.get(a.pago_id).fecha < S.pagosById.get(b.pago_id).fecha ? -1 : 1) || a.id - b.id);
}
function itemsPendientes(pid) {
  return S.items.filter((i) => { const c = S.contratos.get(i.contrato_id), p = S.pagosById.get(i.pago_id);
    return c && c.propietario_id === pid && p && !p.anulado && ["inmobiliaria", "propietario"].includes(p.modalidad); })
    .sort((a, b) => (S.pagosById.get(a.pago_id).fecha < S.pagosById.get(b.pago_id).fecha ? -1 : 1) || a.id - b.id);
}
const adelantosPendientes = (pid) => S.adel.filter((a) => a.propietario_id === pid && !a.liquidacion_id && !a.anulado);
function vLiqProp() {
  // pesos y dólares se liquidan por separado: si el propietario tiene de las dos, se elige cuál
  const pid = S.lp, per = P(pid), todos = itemsPendientes(pid), monDe = (i) => monPago(S.pagosById.get(i.pago_id) || {}, S.contratos.get(i.contrato_id));
  const hayUSD = todos.some((i) => monDe(i) === "USD"), hayARS = todos.some((i) => monDe(i) === "ARS") || adelantosPendientes(pid).length;
  const mon = S.lpMon && ((S.lpMon === "USD" && hayUSD) || (S.lpMon === "ARS" && hayARS)) ? S.lpMon : hayARS ? "ARS" : hayUSD ? "USD" : "ARS";
  const its = todos.filter((i) => monDe(i) === mon), ads = mon === "ARS" ? adelantosPendientes(pid) : [], dfs = difsPendientes(pid).filter((i) => monDe(i) === mon);
  return `<div class="head"><div><h1>Liquidación</h1><p><b>${esc(per.nombre)}</b>${per.alias || per.cbu ? ` · ${esc(per.alias || per.cbu)}` : " · sin datos bancarios cargados"}</p></div>
    <div class="row"><button class="btn" data-volver>Volver</button><button class="btn" data-liqsprop="${pid}">Liquidaciones anteriores</button><button class="btn" data-persona="${pid}">Datos del propietario</button><button class="btn" data-adelanto="${pid}">Adelantar pago (a cuenta)</button></div></div>
  ${hayUSD && hayARS ? `<div class="row"><div class="seg"><button data-lpmon="ARS" aria-pressed="${mon === "ARS"}">En pesos</button><button data-lpmon="USD" aria-pressed="${mon === "USD"}">En dólares</button></div><span class="muted">Se hace una liquidación para cada moneda.</span></div>` : mon === "USD" ? `<div class="banner">Importes en dólares: la liquidación sale en US$.</div>` : ""}
  <form id="f-liqprop" class="panel" data-pid="${pid}" data-mon="${mon}">
    <label class="check"><input type="checkbox" id="lp-todos" checked> Seleccionar todos</label>
    <div class="tw"><table class="planilla"><thead><tr><th></th><th>Cuenta</th><th>Fecha</th><th>Descripción</th><th class="num">Monto</th><th class="num">Punitorios</th><th class="num">Administración</th><th class="num">Total</th><th></th></tr></thead><tbody>
    ${its.map((i) => { const c = conMon(S.contratos.get(i.contrato_id), mon), p = S.pagosById.get(i.pago_id);
      return `<tr data-item="${i.id}" data-neto="${i.neto_propietario}" data-hon="${i.honorarios}"><td><input type="checkbox" class="lp-sel" checked aria-label="Liquidar este renglón"></td><td>Liquidación</td><td class="num">${fecha(p.fecha)}</td>
      <td><span class="acc-t">${esc(c.direccion)}</span>${p.modalidad === "propietario" ? ' <span class="chip warn">Lo cobró el propietario</span>' : ""}<div class="muted">Inquilino: ${esc(inq(c))} · Carpeta: ${c.carpeta || "—"} · Honorarios: ${+i.comision_pct ? +i.comision_pct + "%" : "0"} · Rec. ${pad5(p.recibo_nro)}</div>${esc(i.descripcion)}</td>
      <td class="num">${money(i.propietario * i.monto, c)}</td><td class="num">${money(i.propietario * i.punitorio, c)}</td><td class="num"><span class="lp-hon">${+i.honorarios < 0 ? "+ " + money(-i.honorarios, c) : "− " + money(i.honorarios, c)}</span>${+i.honorarios > 0 && (i.parcial || cargoAbierto(i)) ? `<label class="check lp-dif-l" title="La administración de este pago parcial se descuenta toda junta cuando el inquilino traiga el saldo"><input type="checkbox" class="lp-dif"> Descontar con el saldo</label>` : ""}</td><td class="num"><b class="lp-neto">${money(i.neto_propietario, c)}</b></td><td><button type="button" class="x lp-quitar" data-excluiritem="${i.id}" title="Sacar este renglón de la liquidación (si está mal)" aria-label="Sacar de la liquidación">×</button></td></tr>`; }).join("")}
    ${dfs.map((i) => { const c = conMon(S.contratos.get(i.contrato_id), mon), p = S.pagosById.get(i.pago_id), abierto = cargoAbierto(i);
      return `<tr data-dif="${i.id}" data-neto="${-i.adm_diferida}" data-hon="${i.adm_diferida}"><td><input type="checkbox" class="lp-sel" ${abierto ? "" : "checked"} aria-label="Descontar esta administración"></td><td>Liquidación</td><td class="num">${fecha(p.fecha)}</td>
      <td><span class="acc-t">${esc(c.direccion)}</span> <span class="chip warn">Administración pendiente</span><div class="muted">Inquilino: ${esc(inq(c))} · Rec. ${pad5(p.recibo_nro)}${abierto ? " · el inquilino todavía no trajo el saldo" : " · el inquilino ya completó el pago"}</div>Administración del pago parcial · ${esc(i.descripcion)}</td>
      <td></td><td></td><td class="num">− ${money(i.adm_diferida, c)}</td><td class="num"><b>${money(-i.adm_diferida, c)}</b></td></tr>`; }).join("")}
    ${ads.map((a) => `<tr data-adel="${a.id}" data-neto="${-a.monto}" data-hon="0"><td><input type="checkbox" class="lp-sel" checked aria-label="Descontar este adelanto"></td><td>Liquidación</td><td class="num">${fecha(a.fecha)}</td><td>${esc(a.concepto)} <span class="chip">Adelanto</span></td><td></td><td></td><td></td><td class="num"><b>${money(-a.monto)}</b></td></tr>`).join("")}
    ${!its.length && !ads.length && !dfs.length ? `<tr><td colspan="8"><div class="empty">No hay renglones pendientes de liquidar para este propietario.</div></td></tr>` : ""}
    </tbody></table></div>
    <div class="conceptos" id="lp-particulares"><div class="ph"><h2>Conceptos particulares</h2><button type="button" class="btn small" data-addparticular>+ Agregar concepto</button></div><div class="filas"></div></div>
    <div class="form">
      <label>Fecha<input type="date" id="lp-fecha" name="fecha" value="${isoHoy()}"></label>
      <label>Forma de pago<select id="lp-medio" name="medio">${MEDIOS.map((m) => `<option ${m === "Transferencia" ? "selected" : ""}>${m}</option>`).join("")}</select></label>
      <label class="full">Comprobante de la transferencia (opcional)<input type="file" id="lp-comp" accept="${ARCHIVOS_OK}"></label>
    </div>
    <div class="resumen" id="lp-resumen"></div>
    <div class="row"><button class="btn primary" type="submit" id="lp-ok">Confirmar liquidación</button><button class="btn" type="button" data-volver>Cancelar</button><button class="btn pl-detimg" type="button" data-a="detalle-img" title="Imagen con todo lo que tiene que pagar, para mandar por WhatsApp">Imagen del detalle a pagar</button></div>
  </form>`;
}
function filaParticular() {
  return `<div class="concepto-fila particular"><input type="text" data-c="concepto" placeholder="Concepto (ej.: Reparación, ABL)" aria-label="Concepto" required>
    <input type="number" step="0.01" min="0.01" data-c="monto" placeholder="Importe" aria-label="Importe" required>
    <select data-c="signo" aria-label="Suma o resta"><option value="-1">Resta al propietario</option><option value="1">Suma al propietario</option></select>
    <button type="button" class="x" data-quitarconcepto aria-label="Quitar">×</button></div>`;
}
function leerLiqProp() {
  const f = $("#f-liqprop"); if (!f) return null;
  const rows = [...f.querySelectorAll("tr[data-item],tr[data-adel],tr[data-dif]")];
  for (const r of rows) r.classList.toggle("apagado", !r.querySelector(".lp-sel").checked);
  const sel = rows.filter((r) => r.querySelector(".lp-sel").checked);
  const dif = (r) => !!r.querySelector(".lp-dif")?.checked;
  for (const r of rows.filter((x) => x.dataset.item)) { r.classList.toggle("difer", dif(r)); const b = r.querySelector(".lp-neto"); if (b) b.textContent = money(+r.dataset.neto + (dif(r) ? +r.dataset.hon : 0), f.dataset.mon); }
  const part = [...f.querySelectorAll(".particular")].map((r) => ({ concepto: r.querySelector('[data-c="concepto"]').value.trim(), monto: r2(r.querySelector('[data-c="monto"]').value), signo: +r.querySelector('[data-c="signo"]').value })).filter((x) => x.concepto && x.monto > 0);
  return { f, items: sel.filter((r) => r.dataset.item).map((r) => +r.dataset.item), adel: sel.filter((r) => r.dataset.adel).map((r) => +r.dataset.adel),
    diferir: sel.filter((r) => r.dataset.item && dif(r)).map((r) => +r.dataset.item), cobrarDif: sel.filter((r) => r.dataset.dif).map((r) => +r.dataset.dif),
    neto: r2(sel.reduce((s, r) => s + +r.dataset.neto + (dif(r) ? +r.dataset.hon : 0), 0) + part.reduce((s, x) => s + x.signo * x.monto, 0)), hon: r2(sel.reduce((s, r) => s + (dif(r) ? 0 : +r.dataset.hon), 0)), part };
}
function liqPropTotal() { const x = leerLiqProp(); if (!x) return; $("#lp-resumen").innerHTML = `<div class="linea"><span>Administración descontada</span><span class="mono">${money(x.hon, x.f.dataset.mon)}</span></div>${x.neto < 0 ? `<div class="total-line"><span>El propietario le debe a la inmobiliaria</span><span class="mono">${money(-x.neto, x.f.dataset.mon)}</span></div><div class="linea muted"><span>Al confirmar, queda registrado que el propietario abonó este importe (entra en la caja).</span><span></span></div>` : `<div class="total-line"><span>Total a liquidar</span><span class="mono">${money(x.neto, x.f.dataset.mon)}</span></div>`}`; }


/* ================= alta rápida de contratos (y renovación) ================= */
const AJUSTE_DEF = { IPC: 3, ICL: 12, CAC: 3, "Casa Propia": 12, UVA: 12, RIPTE: 6, Fijo: 36 };
const isoMas = (iso, meses, dias = 0) => { const d = new Date(iso + "T12:00"); d.setMonth(d.getMonth() + meses); d.setDate(d.getDate() + dias); return d.toISOString().slice(0, 10); };
const nombrePersona = (id) => (id ? P(id).nombre + (P(id).dni ? " · DNI " + P(id).dni : "") : "");
/* ================= dirección en partes: calle, número, depto, localidad, provincia ================= */
function partesDireccion(x) {
  if (x && (x.calle || x.numero)) return { calle: x.calle || "", numero: x.numero || "", depto: x.depto || "", localidad: x.localidad || "", provincia: x.provincia || "" };
  const d = String(typeof x === "string" ? x : x?.direccion || "").trim().replace(/\s+(N\s*[°º]|Nº|N\.|Nro\.?|N)\s*(?=\d)/i, " ");
  const m = d.match(/^\s*((?:\d+\s+de\s+)?[^0-9]+)\s(\d{1,3}(?:\.\d{3})+|\d+[A-Za-z]?(?:\s*\/\s*\d+)?)(?:\s+|,|$)(.*)$/i);
  if (!m || /\b(dto|depto|dpto|uf|coch|cochera|piso|local)\b/i.test(m[1])) return { calle: d, numero: "", depto: "", localidad: x?.localidad || "", provincia: x?.provincia || "" };
  return { calle: m[1].replace(/[\s,.]+$/, "").replace(/\s+/g, " "), numero: m[2].replace(/\s*\/\s*/, "/").replace(/\./g, ""), depto: m[3].replace(/^[\s,]+|[\s,]+$/g, ""), localidad: x?.localidad || "", provincia: x?.provincia || "" };
}
const componerDireccion = (v) => `${String(v.calle || "").trim().replace(/\s+/g, " ")}${String(v.numero || "").trim() ? " N° " + String(v.numero).trim().replace(/^N\s*[°º]?\s*/i, "") : ""}${String(v.depto || "").trim() ? " " + String(v.depto).trim() : ""}`;
const datosDireccion = (v) => ({ direccion: componerDireccion(v), calle: String(v.calle || "").trim() || null, numero: String(v.numero || "").trim().replace(/^N\s*[°º]?\s*/i, "") || null,
  depto: String(v.depto || "").trim() || null, localidad: String(v.localidad || "").trim() || null, provincia: String(v.provincia || "").trim() || null });
function camposDireccion(pref, x, conAyuda) {
  const d = partesDireccion(x || {}), calles = [...new Set([...S.contratos.values()].map((c) => c.calle).filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"));
  const loc = d.localidad || (x && (x.calle || x.direccion) ? "" : "Haedo"), prov = d.provincia || (x && (x.calle || x.direccion) ? "" : "Buenos Aires");
  return `<label class="dir-calle">Calle<input type="text" id="${pref}-calle" name="calle" list="dl-calles" value="${esc(d.calle)}" required placeholder="Ej.: Carlos Gardel" autocomplete="off"></label>
    <label class="dir-num">Número<input type="text" id="${pref}-numero" name="numero" value="${esc(d.numero)}" inputmode="numeric" placeholder="Ej.: 2436" autocomplete="off"></label>
    <label class="dir-depto">Departamento / unidad <span class="muted">(opcional)</span><input type="text" id="${pref}-depto" name="depto" value="${esc(d.depto)}" placeholder="Ej.: 3° B · Cochera 4 · Local 2" autocomplete="off"></label>
    <label>Localidad<input type="text" id="${pref}-localidad" name="localidad" list="dl-localidades" value="${esc(loc)}" placeholder="Ej.: Haedo"></label>
    <label>Provincia<input type="text" id="${pref}-provincia" name="provincia" value="${esc(prov)}" placeholder="Ej.: Buenos Aires"></label>
    <datalist id="dl-calles">${calles.map((c) => `<option value="${esc(c)}"></option>`).join("")}</datalist>
    <datalist id="dl-localidades">${["Haedo", "Morón", "Castelar", "Ituzaingó", "Ramos Mejía", "El Palomar", "Villa Sarmiento", "Ciudadela", "Hurlingham", "San Justo", "Villa Luzuriaga", "Merlo", "Padua"].map((l) => `<option value="${l}"></option>`).join("")}</datalist>
    ${conAyuda ? `<div class="full muted dir-vista" id="${pref}-vista">Se va a ver así: <b>${esc(componerDireccion(d) || "—")}</b></div>` : ""}`;
}
function abrirNuevo(pref) {
  const hoy = new Date(); const ini = new Date(hoy.getFullYear(), hoy.getMonth() + 1, 1).toISOString().slice(0, 10);
  const maxCarp = Math.max(0, ...[...S.contratos.values()].map((c) => +c.carpeta || 0));
  S.nc = Object.assign({ inicio: ini, duracion: 24, indice: "IPC", ajuste_meses: 3, forma_pago: "inmobiliaria", comision: "", dia_vto: "", carpeta: maxCarp + 1, conceptos: [] }, pref || {});
  if (!S.nc.fin) S.nc.fin = isoMas(S.nc.inicio, +S.nc.duracion, -1);
  S.ncArchivo = null;
  S.view = "nuevo"; cerrarModal(); render(); scrollTo(0, 0); setTimeout(() => $("#nc-calle")?.focus(), 50);
}
/* ================= renovación rápida (contratos por vencer o vencidos) ================= */
const yaRenovado = (c) => [...S.contratos.values()].some((x) => x.renovacion_de === c.id);
function puedeRenovar(c) {
  const e = estadoContrato(c);
  return (e === "porvencer" || (e === "vencido" && c.fin >= isoMas(isoHoy(), -6))) && !yaRenovado(c);
}
function modalRenovacionRapida(cid) {
  const c = S.contratos.get(cid); if (!c) return;
  const ini = isoMas(c.fin, 0, 1), actual = montoEn(c, ajDe(c), ymDe(c.fin)), meses = Math.max(1, Math.round((new Date(c.fin) - new Date(c.inicio)) / (30.44 * 864e5)));
  const ks = (S.cf.get(c.id) || []).filter((k) => k.activo && !(k.hasta && k.hasta === k.desde));
  abrirModal(`<div class="mh"><div><h2>Renovación rápida</h2><div class="muted">${esc(c.direccion)} · ${esc(inq(c))} · ${estadoContrato(c) === "vencido" ? "venció" : "vence"} el ${fecha(c.fin)}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <form id="f-renorap" class="form" data-cid="${c.id}" data-dep-ant="${+c.deposito || 0}">
    <label>Inicio de la renovación<input type="date" name="inicio" id="rr-ini" value="${ini}" required></label>
    <label>Duración<select name="duracion" id="rr-dur">${[12, 24, 36].map((m) => `<option value="${m}" ${m === ([12, 24, 36].includes(meses) ? meses : 24) ? "selected" : ""}>${m} meses</option>`).join("")}</select></label>
    <div class="full muted" id="rr-fin"></div>
    <label>Alquiler del primer mes <span class="muted">(hoy paga ${money(actual, c)})</span><input type="number" step="0.01" min="1" name="monto_base" id="rr-monto" value="" placeholder="${actual}" required autofocus></label>
    <label>Índice<select name="indice">${Object.keys(AJUSTE_DEF).map((i) => `<option ${c.indice === i ? "selected" : ""}>${i}</option>`).join("")}</select></label>
    <label>Ajusta cada (meses)<input type="number" min="1" max="36" name="ajuste_meses" value="${esc(c.ajuste_meses || 4)}" required></label>
    <label>Depósito <span class="muted">(antes ${money(+c.deposito || 0, c)})</span><input type="number" step="0.01" min="0" name="deposito" id="rr-dep" value="${esc(c.deposito || "")}"></label>
    <label class="check full"><input type="checkbox" name="cobrar_dif" id="rr-dif" checked> Cobrar la diferencia de depósito en el primer mes <span class="muted" id="rr-dif-txt"></span></label>
    <label>Honorarios de la renovación <span class="muted">(opcional, se cobran el primer mes)</span><input type="number" step="0.01" min="0" name="honorarios" placeholder="0"></label>
    <div class="full"><h3 style="margin:8px 0 4px">Conceptos fijos que siguen</h3>
      ${ks.length ? `<div class="rr-conc">${ks.map((k) => `<label class="check rr-k" data-kid="${k.id}"><input type="checkbox" checked> <span>${esc(k.nombre)}</span>
        ${+k.porcentaje > 0 ? `<span class="muted">${String(+k.porcentaje).replace(".", ",")}% del alquiler</span>` : `<input type="number" step="0.01" min="0" value="${+k.monto}" aria-label="Monto de ${esc(k.nombre)}" style="width:140px">`}</label>`).join("")}</div>`
        : `<p class="muted" style="margin:0">Este contrato no tiene conceptos fijos.</p>`}</div>
    <p class="full muted" style="margin:0">Se mantienen el inquilino, el propietario, la dirección, la carpeta, la forma de pago, los honorarios de administración y el día de pago.</p>
    <div class="full row"><button class="btn primary" type="submit">Guardar renovación</button><button class="btn" type="button" data-renovar="${c.id}">Abrir el formulario completo</button></div>
  </form>`);
  const f = $("#f-renorap");
  const act = () => {
    const i = f.inicio.value, m = +f.duracion.value; $("#rr-fin").textContent = i ? `Vence el ${fecha(isoMas(i, m, -1))} · ${m} cuotas` : "";
    const dif = r2((+f.deposito.value || 0) - (+f.dataset.depAnt || 0));
    $("#rr-dif-txt").textContent = dif > 0 ? `(${money(dif, c)})` : "(no hay diferencia)"; f.cobrar_dif.disabled = !(dif > 0);
  };
  f.monto_base.addEventListener("input", () => { if (!f.deposito.dataset.tocado) { f.deposito.value = f.monto_base.value; } act(); });
  f.deposito.addEventListener("input", () => { f.deposito.dataset.tocado = "1"; act(); });
  f.addEventListener("change", act); act();
}
async function guardarRenovacionRapida(f) {
  const c = S.contratos.get(+f.dataset.cid), v = Object.fromEntries(new FormData(f).entries());
  const monto = r2(+v.monto_base || 0); if (!(monto > 0)) { toast("Cargá el alquiler del primer mes", "bad"); return; }
  const ks = (S.cf.get(c.id) || []), conceptos = [...f.querySelectorAll(".rr-k")].filter((l) => l.querySelector("input[type=checkbox]").checked).map((l) => {
    const k = ks.find((x) => x.id === +l.dataset.kid), inp = l.querySelector("input[type=number]");
    return { nombre: k.nombre, monto: inp ? +inp.value || 0 : k.monto, porcentaje: k.porcentaje, admin: k.admin, propietario: k.propietario, inquilino: k.inquilino };
  });
  const fin = isoMas(v.inicio, +v.duracion, -1);
  const p = { inquilino_id: c.inquilino_id, propietario_id: c.propietario_id, carpeta: c.carpeta, direccion: c.direccion, inicio: v.inicio, fin, monto_base: monto, deposito: v.deposito || 0,
    indice: v.indice, ajuste_meses: v.ajuste_meses, forma_pago: c.forma_pago, comision: c.comision ?? "", dia_vto: c.dia_vto ?? "", notas: c.notas || "", renovacion_de: c.id, conceptos };
  const id = await rpc("crear_contrato", { p }, "Renovación guardada"); if (!id) return;
  await sb.from("contratos").update({ calle: c.calle || null, numero: c.numero || null, depto: c.depto || null, localidad: c.localidad || null, provincia: c.provincia || null, moneda: c.moneda || "ARS", administrado: c.administrado !== false }).eq("id", id);
  // lo que se cobra una sola vez, en el primer mes
  const p1 = ymDe(v.inicio), dif = r2((+v.deposito || 0) - (+c.deposito || 0)), unaVez = [];
  if (v.cobrar_dif && dif > 0) unaVez.push({ nombre: "Diferencia de depósito", monto: dif, propietario: 1, inquilino: 1, admin: false });
  if (+v.honorarios > 0) unaVez.push({ nombre: "Honorarios de renovación", monto: r2(+v.honorarios), propietario: 0, inquilino: 1, admin: false });
  if (unaVez.length) {
    const { error } = await sb.from("conceptos_fijos").insert(unaVez.map((k) => ({ ...k, contrato_id: id, porcentaje: 0, desde: p1, hasta: p1 })));
    if (error) toast("La renovación se guardó, pero no se pudieron cargar los importes del primer mes: " + mensajeError(error), "bad"); else await sb.rpc("generar_cargos", { p_contrato: id });
  }
  cerrarModal(); await cargarTodo(); render(); fichaTab = "cuenta"; await abrirFicha(id);
}
function abrirRenovacion(cid) {
  const c = S.contratos.get(+cid);
  const meses = Math.max(1, Math.round((new Date(c.fin) - new Date(c.inicio)) / (30.44 * 864e5)));
  const ini = isoMas(c.fin, 0, 1);
  abrirNuevo({ renovacion_de: c.id, direccion: c.direccion, calle: c.calle, numero: c.numero, depto: c.depto, localidad: c.localidad, provincia: c.provincia, carpeta: c.carpeta, inquilino_id: c.inquilino_id, propietario_id: c.propietario_id,
    inicio: ini, duracion: [12, 24, 36].includes(meses) ? meses : "otra", fin: isoMas(ini, meses, -1), monto_base: montoEn(c, ajDe(c), ymDe(c.fin)), deposito: c.deposito, moneda: c.moneda,
    indice: c.indice, ajuste_meses: c.ajuste_meses, forma_pago: c.forma_pago, comision: c.comision ?? "", dia_vto: c.dia_vto ?? "",
    conceptos: (S.cf.get(c.id) || []).filter((k) => k.activo).map((k) => ({ nombre: k.nombre, monto: k.monto, porcentaje: k.porcentaje, admin: k.admin, propietario: k.propietario, inquilino: k.inquilino })) });
}
function filaConceptoNuevo(k = {}, cls = "nc-concepto") {
  return `<div class="concepto-fila ${cls}">
    <input type="text" data-c="nombre" list="dl-conceptos-f" value="${esc(k.nombre || "")}" placeholder="Concepto" aria-label="Concepto">
    <input type="number" step="0.01" min="0" data-c="monto" value="${esc(k.monto || "")}" placeholder="${cls === "nc-unavez" ? "Monto" : "Monto por mes"}" aria-label="Monto">
    <select data-c="inquilino" aria-label="Para el inquilino"><option value="1" ${k.inquilino === 0 || k.inquilino === -1 ? "" : "selected"}>Inquilino: suma</option><option value="-1" ${k.inquilino === -1 ? "selected" : ""}>Inquilino: resta</option><option value="0" ${k.inquilino === 0 ? "selected" : ""}>Inquilino: no afecta</option></select>
    <select data-c="propietario" aria-label="Para el propietario"><option value="1" ${k.propietario === 0 || k.propietario === -1 ? "" : "selected"}>Propietario: suma</option><option value="0" ${k.propietario === 0 ? "selected" : ""}>Propietario: no afecta</option><option value="-1" ${k.propietario === -1 ? "selected" : ""}>Propietario: resta</option></select>
    <label class="check"><input type="checkbox" data-c="admin" ${k.admin ? "checked" : ""}> Aplica administración</label>
    <button type="button" class="x" data-quitarconcepto aria-label="Quitar">×</button></div>`;
}
function vNuevo() {
  const n = S.nc, ren = n.renovacion_de ? S.contratos.get(n.renovacion_de) : null;
  const dirs = [...new Set([...S.contratos.values()].map((c) => c.direccion))].sort((a, b) => a.localeCompare(b, "es", { numeric: true }));
  const persona = (tipo, idSel) => { const nuevo = !idSel && n[tipo + "_txt"]; return `
    <label class="full">${tipo === "inquilino" ? "Inquilino" : "Propietario"}<input type="text" id="nc-${tipo}" name="${tipo}" list="dl-${tipo}" value="${esc(idSel ? nombrePersona(idSel) : n[tipo + "_txt"] || "")}" required autocomplete="off" placeholder="Escribí apellido o DNI y elegí de la lista; si no está, se crea nuevo"></label>
    <datalist id="dl-${tipo}">${opcionesPersonas(tipo)}</datalist>
    <div class="full nc-nueva" id="nc-${tipo}-nuevo" ${idSel || !nuevo ? "hidden" : ""}>
      <span class="chip acc">Nuevo ${tipo}</span>
      <input type="text" inputmode="numeric" name="${tipo}_dni" placeholder="DNI" aria-label="DNI" value="${esc(n[tipo + "_dni"] || "")}">
      <input type="tel" name="${tipo}_tel" placeholder="Celular" aria-label="Celular" value="${esc(n[tipo + "_tel"] || "")}">
      <input type="email" name="${tipo}_email" placeholder="Email" aria-label="Email" value="${esc(n[tipo + "_email"] || "")}">
      ${tipo === "propietario" ? `<input type="text" name="propietario_alias" placeholder="Alias o CBU" aria-label="Alias o CBU" value="${esc(n.propietario_alias || "")}">` : ""}
    </div>`; };
  return `<div class="head"><div><h1>${ren ? "Renovar contrato" : "Nuevo contrato"}</h1><p>${ren ? `Renovación de ${esc(ren.direccion)} (vence el ${fecha(ren.fin)}). Revisá el nuevo alquiler y las fechas.` : "Completá de arriba hacia abajo. Con Ctrl + Enter se guarda."}</p></div>
    <div class="row"><button class="btn" data-vista="contratos">Cancelar</button></div></div>
  ${panelWord(n)}
  <form id="f-nuevo" class="nuevo-grid" autocomplete="off">
    <section class="panel form">
      <h2 class="full">1 · Propiedad</h2>
      ${camposDireccion("nc", n.calle || n.direccion ? n : null, true)}
      <label>Carpeta<input type="number" id="nc-carpeta" name="carpeta" value="${esc(n.carpeta || "")}"></label>
      <div class="muted" id="nc-dir-ayuda" style="align-self:end;font-size:14.5px"></div>
      <h2 class="full">2 · Partes</h2>
      ${persona("propietario", n.propietario_id)}
      ${persona("inquilino", n.inquilino_id)}
    </section>
    <section class="panel form">
      <h2 class="full">3 · Condiciones</h2>
      <label>Inicio<input type="date" id="nc-inicio" name="inicio" value="${esc(n.inicio)}" required></label>
      <label>Duración<select id="nc-duracion" name="duracion">${[12, 24, 36].map((m) => `<option value="${m}" ${+n.duracion === m ? "selected" : ""}>${m} meses</option>`).join("")}<option value="otra" ${n.duracion === "otra" ? "selected" : ""}>Otra (elegí el fin)</option></select></label>
      <label>Fin<input type="date" id="nc-fin" name="fin" value="${esc(n.fin)}" required></label>
      <label>Se paga hasta el día<input type="number" min="1" max="28" id="nc-diavto" name="dia_vto" value="${esc(n.dia_vto)}" placeholder="${S.cfg.dia_vto}"></label>
      <label>Moneda<select id="nc-moneda" name="moneda"><option value="ARS">Pesos</option><option value="USD" ${n.moneda === "USD" ? "selected" : ""}>Dólares (US$)</option></select></label>
      <label>Alquiler inicial<input type="number" step="0.01" min="0" id="nc-monto" name="monto_base" value="${esc(n.monto_base || "")}" required></label>
      <label>Depósito <button type="button" class="link" data-deposito-igual>= 1 mes</button><input type="number" step="0.01" min="0" id="nc-deposito" name="deposito" value="${esc(n.deposito || "")}"></label>
      <label>Índice<select id="nc-indice" name="indice">${Object.keys(AJUSTE_DEF).map((i) => `<option ${n.indice === i ? "selected" : ""}>${i}</option>`).join("")}</select></label>
      <label>Ajusta cada (meses)<input type="number" min="1" max="36" id="nc-ajuste" name="ajuste_meses" value="${esc(n.ajuste_meses)}"></label>
      <label>Honorarios (%)<input type="number" step="0.01" id="nc-comision" name="comision" value="${esc(n.comision)}" placeholder="${S.cfg.comision}"></label>
      <div class="full"><span class="muted" style="font-size:14px;font-weight:500">Forma de pago</span>
        <div class="seg" role="radiogroup">${[["inmobiliaria", "Paga en la inmobiliaria"], ["dividida", "Transferencia dividida"], ["propietario", "Le paga todo al propietario"]].map(([v, l]) => `<label class="segopt"><input type="radio" name="forma_pago" value="${v}" ${n.forma_pago === v ? "checked" : ""}> ${l}</label>`).join("")}</div></div>
      <h2 class="full">4 · Conceptos fijos de cada mes</h2>
      <div class="full row">${["TSG", "Aysa", "Expensas Comunes", "Municipal (ABL)"].map((k) => `<button type="button" class="btn small" data-ncconcepto="${k}">+ ${k}</button>`).join("")}<button type="button" class="btn small" data-ncconcepto="">+ Otro</button></div>
      <datalist id="dl-conceptos-f">${CONCEPTOS_SUG.concat(["TSG", "Aysa", "Expensas Comunes"]).map((x) => `<option value="${x}"></option>`).join("")}</datalist>
      <div class="full filas" id="nc-conceptos">${(n.conceptos || []).map((k) => filaConceptoNuevo(k)).join("")}</div>
      ${n.unaVez ? `<h2 class="full">5 · Se cobran solo en el primer mes <span class="muted" style="text-transform:none;letter-spacing:0;font-weight:500">(de la reserva)</span></h2>
      <p class="full muted" style="margin:0">Quedan cargados para cobrar junto con el primer alquiler. La reserva ya abonada se descuenta al inquilino y no afecta al propietario, porque la recibió la inmobiliaria. Podés cambiar los importes o quitar renglones.</p>
      <div class="full filas" id="nc-unavez">${n.unaVez.map((k) => filaConceptoNuevo(k, "nc-unavez")).join("")}</div>
      <div class="full row"><button type="button" class="btn small" data-ncunavez>+ Otro importe del primer mes</button></div>` : ""}
      <label class="full">Notas<input type="text" id="nc-notas" name="notas" value="${esc(n.notas || "")}"></label>
    </section>
    <section class="panel nc-resumen"><h2>Resumen</h2><div id="nc-resumen"></div>
      <div class="row"><button class="btn primary" type="submit" id="nc-ok" data-modo="ver">${ren ? "Guardar renovación" : "Guardar contrato"}</button>${ren ? "" : `<button class="btn" type="submit" data-modo="otro">Guardar y cargar otro</button>`}</div></section>
  </form>`;
}
function nuevoResumen() {
  const f = $("#f-nuevo"); if (!f) return;
  const v = Object.fromEntries(new FormData(f).entries());
  const ini = v.inicio, fin = v.fin, monto = +v.monto_base || 0;
  const meses = ini && fin ? Math.max(1, Math.round((new Date(fin) - new Date(ini)) / (30.44 * 864e5))) : 0;
  const prim = ini ? ymSumar(ymDe(ini), +v.ajuste_meses || 12) : "";
  const conc = [...f.querySelectorAll(".nc-concepto")].map((r) => ({ n: r.querySelector('[data-c="nombre"]').value.trim(), m: +r.querySelector('[data-c="monto"]').value || 0 })).filter((x) => x.n && x.m);
  const pct = v.comision === "" ? +S.cfg.comision : +v.comision;
  for (const t of ["inquilino", "propietario"]) { const nuevo = !idPersonaDesdeTexto(v[t] || "", t) && (v[t] || "").trim(); const box = $(`#nc-${t}-nuevo`); if (box) box.hidden = !nuevo; }
  $("#nc-resumen").innerHTML = `<dl class="dl" style="grid-template-columns:minmax(0,1fr)">
    <div><dt>Duración</dt><dd>${meses} cuotas · ${fecha(ini)} al ${fecha(fin)}</dd></div>
    <div><dt>Primer mes</dt><dd class="mono">${money(monto + conc.reduce((s, x) => s + x.m, 0), v.moneda)}</dd><dd class="muted">Alquiler ${money(monto, v.moneda)}${conc.map((x) => ` + ${esc(x.n)} ${money(x.m, v.moneda)}`).join("")}</dd></div>
    <div><dt>Ajuste</dt><dd>${esc(v.indice)} cada ${v.ajuste_meses || "?"} meses · primero en ${periodo(prim)}</dd></div>
    <div><dt>Honorarios</dt><dd>${pct}% · ${money(monto * pct / 100, v.moneda)} por mes</dd></div>
    <div><dt>Depósito</dt><dd class="mono">${money(v.deposito, v.moneda)}</dd></div></dl>`;
}
function nuevoDireccionCambio() {
  const f = $("#f-nuevo"); const v = { calle: f.calle.value, numero: f.numero.value, depto: f.depto.value };
  const vista = $("#nc-vista"); if (vista) vista.innerHTML = `Se va a ver así: <b>${esc(componerDireccion(v) || "—")}</b>`;
  if (!v.calle.trim() || !v.numero.trim()) return;
  const clave = claveDireccion(componerDireccion(v));
  const prev = [...S.contratos.values()].filter((c) => claveDireccion(c.direccion) === clave).sort((a, b) => b.inicio.localeCompare(a.inicio))[0];
  if (!prev) { $("#nc-dir-ayuda").textContent = ""; return; }
  if (!f.propietario.value) f.propietario.value = nombrePersona(prev.propietario_id);
  if (prev.carpeta) f.carpeta.value = prev.carpeta;
  if (!$("#nc-conceptos").children.length) for (const k of (S.cf.get(prev.id) || []).filter((x) => x.activo)) $("#nc-conceptos").insertAdjacentHTML("beforeend", filaConceptoNuevo(k));
  $("#nc-dir-ayuda").textContent = `Completamos propietario y carpeta con el último contrato de esta dirección (${fecha(prev.inicio)} al ${fecha(prev.fin)}).`;
  nuevoResumen();
}
async function guardarNuevo(f, modo) {
  const v = Object.fromEntries(new FormData(f).entries());
  const persona = (t) => { const id = idPersonaDesdeTexto(v[t] || "", t); if (id) return { [t + "_id"]: id };
    const o = { nombre: (v[t] || "").replace(/ · DNI .*$/, "").trim(), dni: v[t + "_dni"], telefono: v[t + "_tel"], email: v[t + "_email"] };
    if (t === "propietario" && v.propietario_alias) { const a = v.propietario_alias.trim(); if (/^\d{22}$/.test(a.replace(/\D/g, ""))) o.cbu = a.replace(/\D/g, ""); else o.alias = a; }
    return { [t]: o }; };
  const p = { ...persona("inquilino"), ...persona("propietario"), carpeta: v.carpeta, direccion: componerDireccion(v), inicio: v.inicio, fin: v.fin, monto_base: v.monto_base, deposito: v.deposito,
    indice: v.indice, ajuste_meses: v.ajuste_meses, forma_pago: v.forma_pago, comision: v.comision, dia_vto: v.dia_vto, notas: v.notas, renovacion_de: S.nc.renovacion_de || null,
    conceptos: [...f.querySelectorAll(".nc-concepto")].map((r) => ({ nombre: r.querySelector('[data-c="nombre"]').value, monto: r.querySelector('[data-c="monto"]').value,
      propietario: r.querySelector('[data-c="propietario"]').value, inquilino: r.querySelector('[data-c="inquilino"]').value, admin: r.querySelector('[data-c="admin"]').checked })) };
  if (!String(v.calle || "").trim() || !String(v.numero || "").trim()) { toast("Completá la calle y el número de la propiedad", "bad"); return; }
  const id = await rpc("crear_contrato", { p }, S.nc.renovacion_de ? "Renovación guardada" : "Contrato guardado");
  if (!id) return;
  { const { error } = await sb.from("contratos").update(datosDireccion(v)).eq("id", id); if (error) toast("No se pudo guardar la dirección en partes: " + mensajeError(error), "bad"); }
  if (v.moneda === "USD") { const { error } = await sb.from("contratos").update({ moneda: "USD" }).eq("id", id); if (error) toast("No se pudo marcar el contrato en dólares: " + mensajeError(error), "bad"); }
  // importes que se cobran una sola vez, en el primer mes (depósito, honorarios, sellado… y la reserva que se descuenta)
  const unaVez = [...f.querySelectorAll(".nc-unavez")].map((r) => ({ nombre: r.querySelector('[data-c="nombre"]').value.trim(), monto: r2(+r.querySelector('[data-c="monto"]').value || 0),
    propietario: +r.querySelector('[data-c="propietario"]').value, inquilino: +r.querySelector('[data-c="inquilino"]').value, admin: r.querySelector('[data-c="admin"]').checked })).filter((k) => k.nombre && k.monto > 0);
  if (unaVez.length) {
    const p1 = ymDe(v.inicio);
    const { error } = await sb.from("conceptos_fijos").insert(unaVez.map((k) => ({ ...k, contrato_id: id, porcentaje: 0, desde: p1, hasta: p1 })));
    if (error) toast("El contrato se guardó, pero no se pudieron cargar los importes del primer mes: " + mensajeError(error), "bad");
    else await sb.rpc("generar_cargos", { p_contrato: id });
  }
  await cargarTodo();
  if (S.ncArchivo) { await guardarArchivoContrato(id); await cargarTodo(); }
  if (modo === "otro") abrirNuevo(); else { S.view = "contratos"; render(); fichaTab = "cuenta"; await abrirFicha(id); }
}
/* ================= cargar contrato desde el Word ================= */
function panelWord(n) {
  const w = n.word;
  return `<section class="panel nc-word">
    <div class="ph"><div><h2>Cargar desde el contrato en Word</h2><p class="muted" style="margin:4px 0 0">Subí el .doc o .docx del contrato y completamos solos las partes, la dirección, fechas, precio, depósito, índice y cada cuánto ajusta. Después revisás y guardás.</p></div>
    <label class="btn primary nc-word-btn">${w ? "Elegir otro archivo" : "Elegir archivo Word"}<input type="file" id="nc-word" accept=".doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" hidden></label></div>
    ${w ? `<div class="nc-word-res"><div class="muted">${/^Reserva de /.test(w.archivo) ? "🔖" : "📄"} ${esc(w.archivo)}</div><ul>${w.items.map(([l, v, ok]) => `<li class="${ok ? "ok" : "falta"}"><span>${ok ? "✓" : "!"}</span><b>${esc(l)}:</b> ${ok ? esc(v) : `<span class="muted">${esc(v || "no lo encontré, completalo a mano")}</span>`}</li>`).join("")}</ul>
      ${w.notas.length ? `<div class="banner">${w.notas.map(esc).join("<br>")}</div>` : ""}
      ${/^Reserva de /.test(w.archivo) ? "" : `<p class="muted" style="margin:0">El archivo del contrato se guarda junto al contrato cuando lo confirmes.</p>`}</div>` : ""}
  </section>`;
}
const claveNombre = (s) => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z ]+/g, " ").split(/\s+/).filter(Boolean).sort().join(" ");
function buscarPersona(tipo, x) {
  if (!x) return null;
  const todos = [...S.personas.values()];
  if (x.dni) { const p = todos.find((q) => q.dni && q.dni.replace(/\D/g, "") === x.dni && q.tipo === tipo) || todos.find((q) => q.dni && q.dni.replace(/\D/g, "") === x.dni); if (p) return p; }
  const k = claveNombre(x.nombre);
  return todos.find((q) => q.tipo === tipo && claveNombre(q.nombre) === k) || null;
}
async function aplicarWord(file) {
  let d;
  try { toast("Leyendo el contrato…"); d = detectarDatos(await leerTextoWord(file)); }
  catch (e) { toast("No se pudo leer el archivo: " + mensajeError(e), "bad"); return; }
  if (!d.monto_base && !d.inicio && !d.propietario && !d.direccion) { toast("No encontré datos en ese archivo. ¿Es un contrato de alquiler en Word?", "bad"); return; }
  aplicarDatosContrato(d, file.name, file);
}
// completa el formulario de contrato nuevo con datos leídos (de un Word o de una reserva guardada)
function aplicarDatosContrato(d, origen, file = null) {
  const n = { ...S.nc, conceptos: S.nc.conceptos || [] }; const items = [];
  // propiedad: si ya existe en el sistema, se usa esa dirección (y su carpeta y conceptos)
  const prev = d.direccion ? [...S.contratos.values()].filter((c) => claveDireccion(c.direccion) === claveDireccion(d.direccion)).sort((a, b) => b.inicio.localeCompare(a.inicio))[0] : null;
  if (prev) {
    Object.assign(n, { direccion: prev.direccion, calle: prev.calle, numero: prev.numero, depto: prev.depto, localidad: prev.localidad, provincia: prev.provincia, carpeta: prev.carpeta || n.carpeta, forma_pago: prev.forma_pago, comision: prev.comision ?? "",
      conceptos: n.conceptos.length ? n.conceptos : (S.cf.get(prev.id) || []).filter((k) => k.activo).map((k) => ({ nombre: k.nombre, monto: k.monto, porcentaje: k.porcentaje, admin: k.admin, propietario: k.propietario, inquilino: k.inquilino })) });
    if (d.renovacion || prev.inquilino_id === buscarPersona("inquilino", d.inquilino)?.id) n.renovacion_de = prev.id;
    items.push(["Propiedad", `${prev.direccion} (ya estaba en el sistema, carpeta ${prev.carpeta || "—"})`, true]);
  } else if (d.direccion) { n.direccion = d.direccion; delete n.calle; delete n.numero; delete n.depto; items.push(["Propiedad", d.direccion + " (nueva)", true]); }
  else items.push(["Propiedad", "", false]);
  // partes
  for (const [tipo, et] of [["propietario", "Propietario (locador)"], ["inquilino", "Inquilino (locatario)"]]) {
    const x = d[tipo]; delete n[tipo + "_id"]; delete n[tipo + "_txt"];
    if (!x && tipo === "propietario" && prev) { n.propietario_id = prev.propietario_id; items.push([et, `${P(prev.propietario_id).nombre} (el dueño de esa propiedad)`, true]); continue; }
    if (!x) { items.push([et, "", false]); continue; }
    const p = buscarPersona(tipo, x);
    if (p) { n[tipo + "_id"] = p.id; items.push([et, `${p.nombre}${x.dni ? " · DNI " + x.dni : ""} (ya estaba cargado)`, true]); }
    else { Object.assign(n, { [tipo + "_txt"]: x.nombre, [tipo + "_dni"]: x.dni, [tipo + "_email"]: x.email, [tipo + "_tel"]: x.telefono }); items.push([et, `${x.nombre}${x.dni ? " · DNI " + x.dni : ""} (nuevo)`, true]); }
  }
  // condiciones
  if (d.inicio) n.inicio = d.inicio;
  if (d.fin) n.fin = d.fin;
  if (d.inicio && d.fin) { const m = Math.round((new Date(d.fin) - new Date(d.inicio)) / (30.44 * 864e5)); n.duracion = [12, 24, 36].includes(m) ? m : "otra"; }
  items.push(["Plazo", d.inicio && d.fin ? `${fecha(d.inicio)} al ${fecha(d.fin)}` : d.inicio ? "Desde " + fecha(d.inicio) + " (falta el fin)" : "", !!(d.inicio && d.fin)]);
  if (d.monto_base) n.monto_base = d.monto_base;
  items.push(["Alquiler inicial", d.monto_base ? money(d.monto_base) : "", !!d.monto_base]);
  if (d.indice && AJUSTE_DEF[d.indice]) n.indice = d.indice;
  if (d.ajuste_meses) n.ajuste_meses = d.ajuste_meses;
  const per = { 1: "mensual", 2: "bimestral", 3: "trimestral", 4: "cuatrimestral", 6: "semestral", 12: "anual" }[d.ajuste_meses] || (d.ajuste_meses ? `cada ${d.ajuste_meses} meses` : "");
  items.push(["Actualización", d.indice || d.ajuste_meses ? `${d.indice || "índice no encontrado"}${per ? ", " + per : ""}` : "", !!(d.indice && d.ajuste_meses)]);
  if (d.indice && !AJUSTE_DEF[d.indice]) d.notas.push(`El contrato ajusta por ${d.indice}: elegí el índice a mano.`);
  if (d.deposito) n.deposito = d.deposito;
  items.push(["Depósito", d.deposito ? money(d.deposito) : "", !!d.deposito]);
  if (d.dia_vto) { n.dia_vto = d.dia_vto === +S.cfg.dia_vto ? "" : d.dia_vto; items.push(["Se paga", `del 1 al ${d.dia_vto} de cada mes`, true]); }
  if (d.renovacion) d.notas.unshift(prev ? "Es una renovación: quedó vinculada al contrato anterior de esta propiedad." : "El contrato dice que es una renovación, pero no encontré el contrato anterior de esa dirección.");
  n.word = { archivo: origen, items, notas: d.notas, personas: { propietario: d.propietario, inquilino: d.inquilino } };
  S.nc = n; S.ncArchivo = file;
  render(); nuevoResumen();
  const faltan = items.filter((x) => !x[2]).length;
  toast(faltan ? `Contrato leído. Revisá ${faltan === 1 ? "1 dato que falta" : faltan + " datos que faltan"}.` : "Contrato leído: revisá los datos y guardá.");
}
// Contrato nuevo a partir de una reserva guardada (Reservas y renovaciones → Guardados)
const numTxt = (v) => { const n = parseFloat(String(v ?? "").replace(/\./g, "").replace(",", ".")); return Number.isFinite(n) ? n : 0; };
function apellidoPrimero(nom) { const s = String(nom || "").trim().replace(/\s+/g, " "); if (!s || s.includes(",")) return s; const w = s.split(" "); return w.length < 2 ? s : `${w[w.length - 1]}, ${w.slice(0, -1).join(" ")}`; }
function contratoDesdeReserva(r, fechaRes) {
  abrirNuevo();
  const meses = Math.max(1, Math.round(numTxt(r.anios) * 12) || 24);
  const loc = (String(r.ubicacion || "").match(/^\s*de\s+([^,]+)/i) || [])[1] || "";
  const d = { notas: [], direccion: String(r.direccion || "").trim() || null, propietario: null,
    inquilino: (r.nombre || "").trim() ? { nombre: apellidoPrimero(r.nombre), dni: String(r.dni || "").replace(/\D/g, "") || null, email: (r.email || "").trim() || null, telefono: (r.telefono || "").trim() || null } : null,
    inicio: S.nc.inicio, fin: isoMas(S.nc.inicio, meses, -1), monto_base: numTxt(r.alquiler) || null, indice: r.indice || null, ajuste_meses: +r.ajuste || null, deposito: numTxt(r.deposito) || null };
  d.notas.push(`Datos tomados de la reserva${fechaRes ? " del " + fecha(fechaRes) : ""}. Revisá la fecha de inicio (puse el 1° del mes que viene)${d.propietario ? "" : " y elegí el propietario si no aparece"}.`);
  aplicarDatosContrato(d, `Reserva de ${r.nombre || "—"}${r.direccion ? " · " + r.direccion : ""}`);
  // lo que figura en la liquidación de la reserva se cobra en el primer mes (el "mes adelantado" es el primer alquiler, que ya se genera solo)
  const uv = [["Depósito", r.deposito, 1, 1], ["Honorarios", r.honorarios, 1, 0], ["Sellado del contrato", r.sellado, 1, 0], ["Informes / certificaciones", r.informes, 1, 0], ["Reserva abonada", r.reserva, -1, 0]]
    .map(([nombre, m, inquilino, propietario]) => ({ nombre, monto: numTxt(m), inquilino, propietario, admin: false })).filter((k) => k.monto > 0);
  const mes = numTxt(r.mes);
  if (mes > 0 && Math.abs(mes - numTxt(r.alquiler)) >= 1) S.nc.word.notas.push(`En la reserva el mes adelantado figura ${money(mes)} y el alquiler ${money(numTxt(r.alquiler))}: se cobra el alquiler del contrato. Si corresponde otra cosa, corregilo al cobrar.`);
  S.nc.unaVez = uv; render(); nuevoResumen();
  if (loc && !S.nc.calle) { S.nc.localidad = loc.trim(); render(); nuevoResumen(); }
}
// después de guardar: adjuntar el Word al contrato y completar DNI/email/CUIT que falten en las personas
async function guardarArchivoContrato(id) {
  const file = S.ncArchivo, w = S.nc?.word; S.ncArchivo = null; if (!file) return;
  try {
    const ext = (file.name.match(/\.(docx?|pdf)$/i) || [, "doc"])[1].toLowerCase();
    const path = `c/${id}/contrato-${Date.now()}.${ext}`;
    const mime = ext === "docx" ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document" : "application/msword";
    const { error } = await sb.storage.from("documentos").upload(path, file, { contentType: mime });
    if (error) throw error;
    const { error: e2 } = await sb.from("archivos").insert({ contrato_id: id, categoria: "otro", servicio: "Contrato", path, nombre: file.name, mime, tamano: file.size });
    if (e2) throw e2;
  } catch (e) { toast("El contrato se guardó, pero no se pudo adjuntar el Word: " + mensajeError(e), "bad"); }
  const c = S.contratos.get(id);
  for (const tipo of ["propietario", "inquilino"]) {
    const x = w?.personas?.[tipo]; if (!x || !c) continue;
    const per = P(c[tipo + "_id"]); const cambios = {};
    if (x.dni && !per.dni) cambios.dni = x.dni;
    if (x.email && !per.email) cambios.email = x.email;
    if (x.cuit && !(per.notas || "").includes(x.cuit)) cambios.notas = ((per.notas ? per.notas + " · " : "") + "CUIT/CUIL " + x.cuit).slice(0, 500);
    if (Object.keys(cambios).length) await sb.from("personas").update(cambios).eq("id", per.id);
  }
}
function modalRescindir(cid) {
  const c = S.contratos.get(+cid);
  abrirModal(`<div class="mh"><div><h2>Rescindir contrato</h2><div class="muted">${esc(c.direccion)} · ${esc(inq(c))}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <form class="form" id="f-rescindir" data-id="${c.id}">
    <label>No se cobra desde el período<input type="month" id="rs-desde" name="desde" value="${ymSumar(ymHoy(), 1)}" required></label>
    <label>Motivo (opcional)<input type="text" id="rs-motivo" name="motivo" placeholder="Ej.: rescisión anticipada del inquilino"></label>
    <p class="full muted" style="margin:0">Se anulan los renglones sin cobrar desde ese mes. Lo que se debe de antes queda pendiente para cobrar. Podés elegir un mes pasado si la rescisión fue antes.</p>
    <div class="full row"><button class="btn danger" type="submit">Rescindir</button><button class="btn" type="button" data-cerrar>Cancelar</button></div>
  </form>`);
}

/* ================= ficha de contrato ================= */
let fichaTab = "cuenta";
async function abrirFicha(id) {
  const c = S.contratos.get(+id); if (!c) return;
  const d = deudaDe(c), pagos = pgDe(c).slice().sort((a, b) => b.recibo_nro - a.recibo_nro), aj = ajustesValidos(ajDe(c)), pa = proximoAjuste(c, aj, S.cfg);
  const pi = P(c.inquilino_id), pp = P(c.propietario_id);
  const tab = (k, l) => `<button data-fichatab="${k}" data-id="${c.id}" aria-selected="${fichaTab === k}">${l}</button>`;
  let cuerpo = "";
  if (fichaTab === "cuenta") {
    cuerpo = `<h2>Períodos pendientes</h2>${d.length ? `<div class="tw"><table><thead><tr><th>Período</th><th>Vence</th><th class="num">Saldo</th><th class="num">Punitorio</th><th></th></tr></thead><tbody>${d.map((x) => `<tr><td>${periodo(x.p)}</td><td class="num">${fecha(x.vto)}</td><td class="num">${money(x.saldo, c)}</td><td class="num">${x.bonificado ? `${money(x.punitorio, c)} <span class="chip ok">Bonificado</span>` : x.punitorio ? money(x.punitorio, c) : x.enTolerancia ? `<span class="chip warn">En tolerancia</span>` : "—"}</td>
      <td class="num">${x.bonificado ? `<button class="btn small" data-desbonificar="${c.id}|${x.p}">Quitar bonificación</button>` : x.punitorio ? `<button class="btn small" data-bonificar="${c.id}|${x.p}">Bonificar punitorio</button>` : ""}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">Al día.</div>`}
      <h2>Cobros</h2>${pagos.length ? `<div class="tw"><table><thead><tr><th>Recibo</th><th>Fecha</th><th>Período</th><th>Forma</th><th class="num">Total</th><th></th></tr></thead><tbody>${pagos.map((p) => `<tr><td class="mono">${pad5(p.recibo_nro)}</td><td class="num">${fecha(p.fecha)}</td><td>${periodo(p.periodo)}</td><td>${p.modalidad === "dividida" ? "Dividida" : p.modalidad === "propietario" ? "Al propietario" : esc(p.medio)}</td><td class="num">${money(p.total, monPago(p, c))}</td><td class="num">${p.anulado ? `<span class="chip bad">Anulado</span>` : `${p.liquidacion_id ? `<span class="chip ok">Liquidado</span>` : ""} <button class="btn small" data-recibo="${p.id}">Recibo</button> <button class="btn small danger" data-anularpago="${p.id}">Anular</button>`}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">Sin cobros registrados.</div>`}
      <h2>Documentos</h2><div id="docs-ficha" class="files"><span class="muted">Cargando…</span></div>`;
  } else if (fichaTab === "ajustes") {
    cuerpo = `<div class="row"><span>Ajusta por <b>${esc(c.indice)}</b> cada <b>${c.ajuste_meses} meses</b>.</span>${c.ajuste_revisar ? `<span class="chip warn">Periodicidad sin confirmar</span>` : ""}${pa ? `<span class="chip acc">Próximo: ${periodo(pa)}</span> <button class="btn small primary" data-ajustar="${c.id}">Aplicar ajuste</button>` : ""}</div>
    <div class="tw"><table><thead><tr><th>Desde</th><th class="num">Anterior</th><th class="num">%</th><th class="num">Nuevo alquiler</th><th>Cargado</th><th></th></tr></thead><tbody>
    <tr><td>Monto base${c.origen === "SPOT" ? " (importado de SPOT)" : ""}</td><td></td><td></td><td class="num">${money(c.monto_base, c)}</td><td></td><td></td></tr>
    ${aj.map((a) => `<tr><td>${periodo(a.desde)}</td><td class="num">${money(a.monto_anterior, c)}</td><td class="num">${a.pct != null ? (+a.pct).toFixed(2) + "%" : "—"}</td><td class="num">${money(a.monto, c)}</td><td class="num">${fecha(a.created_at)}</td><td class="num"><button class="btn small" data-ajimg="${a.id}">Imagen</button> <button class="btn small danger" data-anularajuste="${a.id}">Anular</button></td></tr>`).join("")}</tbody></table></div>`;
  } else if (fichaTab === "garantes") {
    const gs = garDe(c.id);
    cuerpo = `<p class="muted">Mandá el link del formulario: cada garante completa sus datos y saca las fotos del DNI, y queda cargado en este contrato.</p>
      <div class="row"><button class="btn primary" data-garlink="${c.id}">Mandar link a los garantes</button><button class="btn" data-garasig="${c.id}">Asignar uno que ya completó</button></div>
      ${gs.length ? tablaGarantes(gs, false) : `<div class="empty">Todavía no hay garantes cargados en este contrato.</div>`}
      <h2>DNI del inquilino</h2>
      <div class="row">${["frente", "dorso"].map((l) => { const f = (pi.dni_fotos || []).find((x) => x.lado === l);
        return `<label class="btn">${f ? `✓ ${l === "frente" ? "Frente" : "Dorso"} cargado · cambiar` : `Cargar ${l}`}<input type="file" accept="image/*" hidden data-dnisubir="${pi.id}" data-lado="${l}"></label>${f ? `<button class="btn small" data-archivo="${esc(f.path)}">Ver ${l}</button>` : ""}`; }).join("")}</div>
      <h2>Para la firma</h2>
      <p class="muted">Una hoja A4 con el DNI del inquilino y de los garantes a tamaño real, frente y dorso, y lugar para la firma. Las fotos se enderezan y recortan solas; si alguna queda mal, se ajusta a mano.</p>
      <div class="row"><button class="btn primary" data-dniimprimir="${c.id}">Imprimir DNI para la firma</button></div>`;
  } else cuerpo = formContrato(c);
  abrirModal(`<div class="mh"><div><h2>${esc(c.direccion)}</h2><div class="row muted">${c.carpeta ? `Carpeta ${c.carpeta} ·` : ""} ${fecha(c.inicio)} al ${fecha(c.fin)} ${chipEstado(c)}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <dl class="dl">
    <div><dt>Inquilino</dt><dd><button class="link" data-persona="${pi.id}">${esc(pi.nombre)}</button> <button class="hist-btn" data-recibosinq="${pi.id}" title="Recibos anteriores" aria-label="Recibos anteriores"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2h12v20l-3-2-3 2-3-2-3 2z"/><path d="M9 7h6M9 11h6M9 15h4"/></svg></button> ${pi.user_id ? `<span class="chip ok">Portal</span>` : ""}</dd></div><div><dt>Celular</dt><dd class="mono">${esc(pi.telefono || "—")}</dd></div><div><dt>Alquiler ${periodo(ymHoy())}</dt><dd class="mono">${money(montoHoy(c), c)}</dd></div>
    <div><dt>Propietario</dt><dd><button class="link" data-persona="${pp.id}">${esc(pp.nombre)}</button> <button class="hist-btn" data-liqsprop="${pp.id}" title="Liquidaciones anteriores" aria-label="Liquidaciones anteriores"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h5"/></svg></button> ${pp.user_id ? `<span class="chip ok">Portal</span>` : ""}</dd></div><div><dt>Celular</dt><dd class="mono">${esc(pp.telefono || "—")}</dd></div><div><dt>Depósito</dt><dd class="mono">${money(c.deposito, c)}</dd></div>
    <div><dt>Forma de pago</dt><dd>${formaDe(c)}</dd></div><div><dt>Honorarios</dt><dd>${comisionDe(c, S.cfg)}%</dd></div><div><dt>Índice</dt><dd>${esc(c.indice)} cada ${c.ajuste_meses} meses</dd></div>
  </dl>
  <div class="row"><button class="btn primary" data-cobrar="${c.id}">Cobrar en oficina</button>${wa(pi.telefono) ? `<a class="btn" href="${wa(pi.telefono)}" target="_blank" rel="noopener">WhatsApp inquilino</a>` : ""}${wa(pp.telefono) ? `<a class="btn" href="${wa(pp.telefono)}" target="_blank" rel="noopener">WhatsApp propietario</a>` : ""}</div>
  <div class="tabs" role="tablist">${tab("cuenta", "Estado de cuenta")}${tab("ajustes", "Ajustes de precio")}${tab("datos", "Datos del contrato")}${tab("garantes", `Garantes y DNI${garDe(c.id).length ? " (" + garDe(c.id).length + ")" : ""}`)}</div>${cuerpo}`, true);
  if (fichaTab === "cuenta") {
    const { data } = await sb.from("archivos").select("*").eq("contrato_id", c.id).order("created_at", { ascending: false }).limit(60);
    const el = document.getElementById("docs-ficha");
    if (el) el.innerHTML = (data || []).map((a) => `<button class="file" data-archivo="${esc(a.path)}">📄 ${esc(ETIQUETA_ARCHIVO[a.categoria])}${a.servicio ? " · " + esc(a.servicio) : ""} · ${periodo(a.periodo)}</button>`).join("") || `<span class="muted">Sin documentos.</span>`;
  }
}
function opcionesPersonas(tipo) {
  return [...S.personas.values()].filter((p) => p.tipo === tipo).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map((p) => `<option value="${esc(p.nombre)}${p.dni ? " · DNI " + esc(p.dni) : ""}" data-id="${p.id}"></option>`).join("");
}
function formContrato(c) {
  const nuevo = !c; c = c || { indice: "IPC", ajuste_meses: 3, forma_pago: "inmobiliaria" };
  const nom = (id) => (id ? P(id).nombre + (P(id).dni ? " · DNI " + P(id).dni : "") : "");
  return `<form class="form" id="f-contrato" data-id="${nuevo ? "" : c.id}">
    <label>Carpeta<input type="number" id="fc-carpeta" name="carpeta" value="${esc(c.carpeta || "")}"></label>
    ${camposDireccion("fc", nuevo ? null : c)}
    <label>Inquilino<input type="text" id="fc-inq" name="inquilino" list="dl-inq" value="${esc(nom(c.inquilino_id))}" required placeholder="Elegí de la lista o escribí un nombre nuevo"></label>
    <label>Propietario<input type="text" id="fc-prop" name="propietario" list="dl-prop" value="${esc(nom(c.propietario_id))}" required></label>
    <datalist id="dl-inq">${opcionesPersonas("inquilino")}</datalist><datalist id="dl-prop">${opcionesPersonas("propietario")}</datalist>
    <label>Inicio<input type="date" id="fc-inicio" name="inicio" value="${esc(c.inicio || "")}" required></label>
    <label>Fin<input type="date" id="fc-fin" name="fin" value="${esc(c.fin || "")}" required></label>
    <label>Moneda<select id="fc-moneda" name="moneda"><option value="ARS">Pesos</option><option value="USD" ${c.moneda === "USD" ? "selected" : ""}>Dólares (US$)</option></select></label>
    <label>${nuevo ? "Alquiler inicial" : "Alquiler base"}<input type="number" step="0.01" id="fc-monto" name="monto_base" value="${esc(c.monto_base || "")}" required></label>
    <label>Depósito<input type="number" step="0.01" id="fc-deposito" name="deposito" value="${esc(c.deposito || "")}"></label>
    <label>Índice<select id="fc-indice" name="indice">${["ICL", "IPC", "Casa Propia", "CAC", "UVA", "RIPTE", "Fijo"].map((i) => `<option ${c.indice === i ? "selected" : ""}>${i}</option>`).join("")}</select></label>
    <label>Ajusta cada (meses)<input type="number" min="1" max="36" id="fc-ajuste" name="ajuste_meses" value="${esc(c.ajuste_meses)}"></label>
    <label>Forma de pago<select id="fc-forma" name="forma_pago"><option value="inmobiliaria" ${c.forma_pago === "inmobiliaria" ? "selected" : ""}>Paga en la inmobiliaria</option><option value="dividida" ${c.forma_pago === "dividida" ? "selected" : ""}>Transferencia dividida (propietario + honorarios)</option><option value="propietario" ${c.forma_pago === "propietario" ? "selected" : ""}>Le paga todo al propietario (la administración se le cobra al propietario)</option></select></label>
    <label>Honorarios (%)<input type="number" step="0.01" id="fc-comision" name="comision" value="${esc(c.comision ?? "")}" placeholder="${S.cfg.comision} (por defecto)"></label>
    <label>Se paga hasta el día<input type="number" min="1" max="28" id="fc-diavto" name="dia_vto" value="${esc(c.dia_vto || "")}" placeholder="${S.cfg.dia_vto}"></label>
    <label class="full">Notas<textarea id="fc-notas" name="notas" rows="2">${esc(c.notas || "")}</textarea></label>
    <div class="full row"><button class="btn primary" type="submit">${nuevo ? "Crear contrato" : "Guardar cambios"}</button>${!nuevo && !c.rescindido ? `<button class="btn danger" type="button" data-rescindir="${c.id}">Rescindir</button>` : ""}${!nuevo && c.rescindido ? `<button class="btn" type="button" data-reactivar="${c.id}">Quitar rescisión</button>` : ""}${!nuevo ? `<button class="btn" type="button" data-renovar="${c.id}">Renovar contrato</button>` : ""}</div>
  </form>`;
}
function idPersonaDesdeTexto(txt, tipo) {
  const t = txt.trim(); if (!t) return null;
  for (const p of S.personas.values()) if (p.tipo === tipo && (p.nombre + (p.dni ? " · DNI " + p.dni : "")) === t) return p.id;
  for (const p of S.personas.values()) if (p.tipo === tipo && p.nombre.toLowerCase() === t.toLowerCase()) return p.id;
  return null;
}

/* ================= contrato (pantalla completa, como la carpeta de SPOT) ================= */
const INDICES = [["ICL", "ICL (Banco Central)"], ["IPC", "IPC"], ["Casa Propia", "Casa Propia"], ["CAC", "CAC"], ["ICC", "ICC"], ["CER", "CER"], ["IS", "IS"],
  ["IPIM", "IPIM"], ["UVA", "UVA"], ["RIPTE", "RIPTE"], ["Fijo", "Valor nominal (sin ajuste)"]];
const PERIODICIDAD = [[1, "Mensual"], [2, "Bimestral"], [3, "Trimestral"], [4, "Cuatrimestral"], [6, "Semestral"], [12, "Anual"]];
const MES3 = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
const mesCorto = (ym) => MES3[+ym.slice(5, 7) - 1] + " " + ym.slice(0, 4);
const finDeMes = (ym) => { const [y, m] = ym.split("-").map(Number); return ym + "-" + String(new Date(y, m, 0).getDate()).padStart(2, "0"); };
function cuotasDe(inicio, fin) {                                      // meses entre inicio y fin (24 para 01/11/2025 → 31/10/2027)
  const d = new Date(fin + "T12:00:00"); d.setDate(d.getDate() + 1);
  const [yi, mi, di] = inicio.split("-").map(Number);
  return Math.max(1, (d.getFullYear() - yi) * 12 + (d.getMonth() + 1 - mi) + (d.getDate() >= di ? 0 : -1));
}
function finDesdeCuotas(inicio, cuotas) {
  const [y, m, dd] = inicio.split("-").map(Number); const d = new Date(y, m - 1 + +cuotas, dd, 12); d.setDate(d.getDate() - 1);
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}
// períodos de ajuste: Período 1 = alquiler inicial; los siguientes salen de los ajustes cargados
// primer: mes del primer ajuste (si el primer tramo es distinto, como "3 cuotas y después cada 4")
function periodosDe(c, inicio, cuotas, meses, primer) {
  const aj = ajustesValidos(ajDe(c)), ini = ymDe(inicio), hoy = ymHoy(), out = [];
  const n = Math.max(1, +meses || 12), ultimo = ymSumar(ini, cuotas - 1);
  let p1 = primer && primer > ini ? primer : ymSumar(ini, n);
  const inicios = [ini]; for (let m = p1; m <= ultimo; m = ymSumar(m, n)) inicios.push(m);
  let previo = +c.monto_base || 0;
  inicios.forEach((desde, i) => {
    const k = i + 1, hasta = i + 1 < inicios.length ? ymSumar(inicios[i + 1], -1) : ultimo;
    const a = k === 1 ? null : aj.filter((x) => x.desde === desde).pop();
    const monto = k === 1 ? +c.monto_base || 0 : a ? +a.monto : null;
    out.push({ k, desde, hasta, cuotaDesde: ymDif(ini, desde) + 1, cuotaHasta: ymDif(ini, hasta) + 1, monto, ajuste: a, previo: k === 1 ? null : previo,
      estado: desde > hoy ? "futuro" : hasta < hoy ? "pasado" : "actual" });
    if (monto) previo = monto;
  });
  return out;
}
function filaPeriodo(x) {
  const pct = x.monto && x.previo ? Math.round((x.monto / x.previo - 1) * 10000) / 100 : "";
  const falta = !x.monto && x.estado !== "futuro";
  return `<tr class="${x.estado === "actual" ? "per-actual" : ""}" data-k="${x.k}">
    <td><b>Período ${x.k}</b>${x.estado === "actual" ? ' <span class="chip acc">Vigente</span>' : ""}</td>
    <td class="mono">${x.cuotaDesde === x.cuotaHasta ? x.cuotaDesde : x.cuotaDesde + " a " + x.cuotaHasta}</td>
    <td>${mesCorto(x.desde)}${x.desde !== x.hasta ? " a " + mesCorto(x.hasta) : ""}<div class="muted">Fin: ${fecha(finDeMes(x.hasta))}</div></td>
    <td>${x.k === 1 ? `<span class="muted">Inicial</span>` : `<input type="number" step="0.01" class="ct-pct" name="pct${x.k}" value="${pct}" placeholder="%" aria-label="Porcentaje de aumento del período ${x.k}">`}</td>
    <td><input type="number" step="0.01" class="ct-monto" name="monto${x.k}" value="${x.monto ?? ""}" placeholder="${x.k === 1 ? "" : "Sin cargar"}" ${x.k === 1 ? "required" : ""} aria-label="Alquiler del período ${x.k}"></td>
    <td>${!x.monto && x.k > 1 && x.estado !== "pasado" ? `<button type="button" class="btn small" data-calcper="${x.k}">Calcular</button> ` : ""}${falta ? `<span class="chip bad">Falta cargar</span>` : !x.monto ? `<span class="chip">A calcular</span>` : x.estado === "pasado" ? `<span class="chip ok">Cumplido</span>` : x.estado === "futuro" ? `<span class="chip">Cargado</span>` : ""}</td></tr>`;
}
function panelAumento(c) {
  if (c.administrado === false) return `<p class="muted">No lo administramos: los aumentos los maneja el propietario con el inquilino.</p>`;
  const a = seCobra(c) ? aumentoDe(c) : null, cur = ymHoy();
  const hechos = (S.aj.get(c.id) || []).filter((x) => !x.anulado).sort((x, y) => (x.desde < y.desde ? 1 : -1)).slice(0, 3);
  const prox = a ? `<div class="ct-aum ${a.p <= cur ? "atrasado" : ""}"><div><span class="muted">Próximo aumento</span> <span class="chip ${a.p <= cur ? "warn" : "acc"}">${periodo(a.p)}</span>${a.p <= cur ? ' <span class="muted">· corresponde y todavía no está cargado</span>' : ""}
      <div>Alquiler actual <b class="mono">${money(a.base, c)}</b> → ${celdaCalculo(a, c)}</div></div>
    <div class="row">${c.ajuste_revisar ? `<span class="muted">Confirmá la periodicidad y guardá</span>` : a.calc && !a.calc.error ? `<button type="button" class="btn small primary" data-aplicaraumento="${c.id}">Aplicar</button><button type="button" class="btn small" data-aumimg="${c.id}">Imagen para el inquilino</button>` : ""}<button type="button" class="btn small" data-ajustar="${c.id}">${a.calc && !a.calc.error ? "Modificar" : "Cargar aumento"}</button></div></div>`
    : `<p class="muted">${contratoActivo(c) ? "No tiene más aumentos antes de terminar el contrato." : "El contrato no está vigente."}</p>`;
  return prox + (hechos.length ? `<div class="muted ct-aum-h">Últimos aumentos: ${hechos.map((x) => `${periodo(x.desde)} ${money(x.monto, c)}${x.pct != null ? ` (+${String(x.pct).replace(".", ",")}%)` : ""} <button type="button" class="link" data-ajimg="${x.id}">imagen</button>`).join(" · ")}</div>` : "");
}
function abrirContrato(id) { S.ct = +id; S.view = "contrato"; cerrarModal(); render(); scrollTo(0, 0); }
function vContrato() {
  const c = S.contratos.get(S.ct); if (!c) return `<div class="empty">Contrato no encontrado.</div>`;
  const pi = P(c.inquilino_id), pp = P(c.propietario_id), cuotas = cuotasDe(c.inicio, c.fin);
  const nom = (p) => p.nombre + (p.dni ? " · DNI " + p.dni : "");
  const per = periodosDe(c, c.inicio, cuotas, c.ajuste_meses, c.ajuste_desde);
  const sal = deudaDe(c).reduce((s, x) => s + x.saldo, 0);
  return `<form id="f-ct" data-id="${c.id}" class="ct">
  <div class="head"><div><h1>${c.carpeta ? `<span class="muted">Carpeta ${c.carpeta} ·</span> ` : ""}${esc(c.direccion)}${chipUSD(c)}</h1>
    <p>${chipEstado(c)} ${c.administrado === false ? '<span class="chip acc">Solo contrato</span> ' : ""}${c.renovacion_de ? '<span class="chip">Renovación</span>' : ""} Alquiler actual <b class="mono">${money(montoHoy(c), c)}</b> · Saldo pendiente <b class="mono">${money(sal, c)}</b></p></div>
    <div class="muted">Fecha de alta ${fecha(String(c.created_at || "").slice(0, 10))}</div></div>

  ${c.administrado === false ? `<div class="banner ct-noadm"><span><b>Solo hicimos el contrato, no lo administramos.</b> Lo cobramos hasta ${periodo(c.administrado_hasta)}; desde ahí el inquilino le paga al propietario: no genera deuda, morosos, aumentos ni boletas.</span><button type="button" class="btn small" data-administrar="${c.id}|1">Volver a administrarlo</button></div>` : ""}
  <section class="panel"><div class="form">
    ${camposDireccion("ct", c)}
    <label>Carpeta<input type="number" name="carpeta" value="${esc(c.carpeta || "")}"></label>
    <label><span class="lbl">Inquilino <button type="button" class="link" data-persona="${pi.id}">ver datos</button></span><input type="text" name="inquilino" list="dl-inq" value="${esc(nom(pi))}" required></label>
    <label><span class="lbl">Propietario <button type="button" class="link" data-persona="${pp.id}">ver datos</button></span><input type="text" name="propietario" list="dl-prop" value="${esc(nom(pp))}" required></label>
    <datalist id="dl-inq">${opcionesPersonas("inquilino")}</datalist><datalist id="dl-prop">${opcionesPersonas("propietario")}</datalist>
  </div></section>

  <div class="ct-grid">
    <section class="panel"><h2>Duración del contrato</h2><div class="form uno">
      <label>Desde<input type="date" name="inicio" id="ct-inicio" value="${esc(c.inicio)}" required></label>
      <label>Cuotas (meses)<input type="number" min="1" max="120" name="cuotas" id="ct-cuotas" value="${cuotas}" required></label>
      <label>Hasta<input type="date" id="ct-hasta" value="${esc(c.fin)}" disabled></label>
    </div></section>

    <section class="panel"><div class="ph"><h2>Montos y períodos de ajuste</h2></div>
      ${panelAumento(c)}
      <div class="form">
        <label>Índice<select name="indice" id="ct-indice">${INDICES.map(([v, l]) => `<option value="${v}" ${c.indice === v ? "selected" : ""}>${l}</option>`).join("")}${INDICES.some(([v]) => v === c.indice) ? "" : `<option selected>${esc(c.indice)}</option>`}</select></label>
        <label>Ajusta<select name="ajuste_meses" id="ct-meses">${PERIODICIDAD.map(([v, l]) => `<option value="${v}" ${+c.ajuste_meses === v ? "selected" : ""}>${l} (cada ${v} ${v === 1 ? "mes" : "meses"})</option>`).join("")}${PERIODICIDAD.some(([v]) => v === +c.ajuste_meses) ? "" : `<option value="${c.ajuste_meses}" selected>Cada ${c.ajuste_meses} meses</option>`}</select></label>
        <label>Primer ajuste<input type="month" name="ajuste_desde" id="ct-primer" data-auto="${c.ajuste_desde ? "0" : "1"}" value="${esc(c.ajuste_desde || ymSumar(ymDe(c.inicio), +c.ajuste_meses || 12))}"><span class="muted">Si el primer tramo es distinto (ej.: 3 meses y después cada 4), poné acá el mes del primer aumento.</span></label>
      </div>
      ${c.ajuste_revisar ? `<div class="banner">La periodicidad vino de SPOT sin confirmar: revisala y guardá.</div>` : ""}
      <div class="tw"><table class="ct-per"><thead><tr><th>Período</th><th>Cuotas</th><th>Meses</th><th>Aumento %</th><th>Alquiler</th><th></th></tr></thead>
      <tbody id="ct-periodos">${per.map(filaPeriodo).join("")}</tbody></table></div>
      <p class="muted">Escribí el % de aumento o el monto nuevo: el otro se calcula solo. Los meses ya cobrados no cambian.</p>
    </section>
  </div>

  <section class="panel"><h2>Gestión de cobranza</h2><div class="form tres">
    <label>Se paga hasta el día<input type="number" min="1" max="28" name="dia_vto" value="${esc(c.dia_vto || "")}" placeholder="${S.cfg.dia_vto} (general)"></label>
    <label>Honorarios de administración (%)<input type="number" step="0.01" name="comision" value="${esc(c.comision ?? "")}" placeholder="${S.cfg.comision} (general)"></label>
    <label>Depósito<input type="number" step="0.01" name="deposito" value="${esc(c.deposito || "")}"></label>
    <label>Moneda del contrato<select name="moneda"><option value="ARS">Pesos</option><option value="USD" ${c.moneda === "USD" ? "selected" : ""}>Dólares (US$)</option></select></label>
    <label>Forma de pago<select name="forma_pago"><option value="inmobiliaria" ${c.forma_pago === "inmobiliaria" ? "selected" : ""}>Paga en la inmobiliaria</option><option value="dividida" ${c.forma_pago === "dividida" ? "selected" : ""}>Transferencia dividida (propietario + honorarios)</option><option value="propietario" ${c.forma_pago === "propietario" ? "selected" : ""}>Le paga todo al propietario (la administración se le cobra al propietario)</option></select></label>
    <label class="full">Notas<textarea name="notas" rows="2">${esc(c.notas || "")}</textarea></label>
  </div>${c.rescindido ? `<div class="banner">Rescindido desde ${periodo(c.rescision_desde)}${c.rescision_motivo ? " · " + esc(c.rescision_motivo) : ""}</div>` : ""}</section>

  <div class="ct-barra">
    <button type="button" class="btn" data-vista="contratos">Volver</button>
    <button type="submit" class="btn primary">Guardar cambios</button>
    <button type="button" class="btn" data-planilla="${c.id}">Cobranza</button>
    <button type="button" class="btn" data-servver="${c.id}">Boletas de servicios</button>
    <button type="button" class="btn" data-liqprop="${c.propietario_id}">Liquidación</button>
    <button type="button" class="btn" data-ficha="${c.id}">Estado de cuenta</button>
    <button type="button" class="btn" data-renovar="${c.id}">Renovación</button>
    <button type="button" class="btn" data-docren="${c.id}">Imagen de renovación</button>
    ${c.administrado === false ? "" : `<button type="button" class="btn" data-administrar="${c.id}|0" title="Para contratos que solo redactamos: deja de cobrarse mes a mes">No lo administramos</button>`}
    ${c.rescindido ? `<button type="button" class="btn" data-reactivar="${c.id}">Quitar rescisión</button>` : `<button type="button" class="btn danger" data-rescindir="${c.id}">Rescindir</button>`}
  </div></form>`;
}
// recalcula las filas de períodos cuando cambian inicio, cuotas o periodicidad (conserva lo escrito)
function ctRefrescar() {
  const f = $("#f-ct"); if (!f) return; const c = S.contratos.get(+f.dataset.id);
  const inicio = f.inicio.value, cuotas = +f.cuotas.value; if (!inicio || !cuotas) return;
  $("#ct-hasta").value = finDesdeCuotas(inicio, cuotas);
  if (f.ajuste_desde.dataset.auto === "1") f.ajuste_desde.value = ymSumar(ymDe(inicio), +f.ajuste_meses.value || 12);   // sin tramo especial: primer ajuste = inicio + periodicidad
  const escritos = {}; f.querySelectorAll(".ct-monto").forEach((i) => { escritos[i.name] = i.value; });
  const per = periodosDe(c, inicio, cuotas, f.ajuste_meses.value, f.ajuste_desde.value);
  $("#ct-periodos").innerHTML = per.map(filaPeriodo).join("");
  if (+f.ajuste_meses.value === +c.ajuste_meses && inicio === c.inicio && (f.ajuste_desde.value || null) === (c.ajuste_desde || null)) f.querySelectorAll(".ct-monto").forEach((i) => { if (i.name in escritos) i.value = escritos[i.name]; });
  ctPorcentajes();
}
function ctPorcentajes() {                                           // recalcula los % según los montos
  let prev = null;
  document.querySelectorAll("#ct-periodos tr").forEach((tr) => {
    const m = +tr.querySelector(".ct-monto").value || 0, p = tr.querySelector(".ct-pct");
    if (p && document.activeElement !== p) p.value = m && prev ? Math.round((m / prev - 1) * 10000) / 100 : "";
    if (m) prev = m;
  });
}
function ctDesdePct(input) {                                         // escribió un %: calcula el monto
  const tr = input.closest("tr"); let prev = null;
  for (const t of document.querySelectorAll("#ct-periodos tr")) { if (t === tr) break; const m = +t.querySelector(".ct-monto").value; if (m) prev = m; }
  if (prev && input.value !== "") tr.querySelector(".ct-monto").value = r2(prev * (1 + +input.value / 100));
}
async function guardarContrato(f, v) {
  const c = S.contratos.get(+f.dataset.id);
  const inqId = idPersonaDesdeTexto(v.inquilino, "inquilino"), propId = idPersonaDesdeTexto(v.propietario, "propietario");
  if (!inqId || !propId) { toast("Elegí el inquilino y el propietario de la lista (para uno nuevo usá Inquilinos y propietarios).", "bad"); return; }
  const fin = finDesdeCuotas(v.inicio, +v.cuotas);
  const data = { carpeta: +v.carpeta || 0, ...datosDireccion(v), inicio: v.inicio, fin, monto_base: r2(v.monto1), deposito: r2(v.deposito), moneda: v.moneda === "USD" ? "USD" : "ARS",
    indice: v.indice, ajuste_meses: +v.ajuste_meses || 12, ajuste_revisar: false, forma_pago: v.forma_pago, comision: v.comision === "" ? null : +v.comision,
    dia_vto: v.dia_vto ? +v.dia_vto : null, notas: (v.notas || "").trim() || null, inquilino_id: inqId, propietario_id: propId,
    ajuste_desde: v.ajuste_desde && v.ajuste_desde !== ymSumar(ymDe(v.inicio), +v.ajuste_meses || 12) ? v.ajuste_desde : null };
  if (!(data.monto_base > 0)) { toast("Cargá el alquiler del Período 1", "bad"); return; }
  const { error } = await sb.from("contratos").update(data).eq("id", c.id); if (error) throw error;
  // ajustes por período: alta, cambio o baja
  const cAct = { ...c, ...data }, per = periodosDe(cAct, data.inicio, +v.cuotas, data.ajuste_meses, data.ajuste_desde);
  let prev = data.monto_base, cambios = 0;
  for (const x of per) {
    if (x.k === 1) continue;
    const nuevo = v["monto" + x.k] === "" || v["monto" + x.k] == null ? null : r2(v["monto" + x.k]);
    const pct = nuevo && prev ? Math.round((nuevo / prev - 1) * 10000) / 100 : null;
    if (x.ajuste && nuevo === null) { const { error: e } = await sb.from("ajustes").update({ anulado: true }).eq("id", x.ajuste.id); if (e) throw e; cambios++; }
    else if (x.ajuste && nuevo !== +x.ajuste.monto) { const { error: e } = await sb.from("ajustes").update({ monto: nuevo, monto_anterior: prev, pct }).eq("id", x.ajuste.id); if (e) throw e; cambios++; }
    else if (!x.ajuste && nuevo) { const { error: e } = await sb.from("ajustes").insert({ contrato_id: c.id, desde: x.desde, monto_anterior: prev, monto: nuevo, pct }); if (e) throw e; cambios++; }
    if (nuevo) prev = nuevo;
  }
  await rpc("generar_cargos", { p_contrato: c.id });
  await recargar("Contrato guardado" + (cambios ? ` · ${cambios} ${cambios === 1 ? "período actualizado" : "períodos actualizados"}` : ""));
}

/* ================= modales de operaciones ================= */
function modalCobro(id) {
  const c = S.contratos.get(+id); const d = deudaDe(c); const cur = ymHoy();
  const opts = d.map((x) => x.p); for (const p of [cur, ymSumar(cur, 1)]) if (!opts.includes(p) && p <= ymDe(c.fin) && p >= ymDe(c.inicio)) opts.push(p);
  abrirModal(`<div class="mh"><div><h2>Cobrar en oficina</h2><div class="muted">${esc(inq(c))} · ${esc(c.direccion)}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <form class="form" id="f-cobro" data-id="${c.id}">
    <label>Período<select id="co-periodo" name="periodo">${opts.map((p) => { const x = d.find((y) => y.p === p); return `<option value="${p}">${periodo(p)}${x ? " · debe " + money(x.saldo, c) : ""}</option>`; }).join("")}</select></label>
    <label>Fecha de cobro<input type="date" id="co-fecha" name="fecha" value="${isoHoy()}" required></label>
    <label>Alquiler<input type="number" step="0.01" id="co-alquiler" name="alquiler" required></label>
    <label>Punitorio <span id="co-punit-ayuda"></span><input type="number" step="0.01" id="co-punitorio" name="punitorio" value="0"></label>
    ${bloqueConceptos("co")}
    <label>Medio de pago<select id="co-medio" name="medio">${MEDIOS.map((m) => `<option>${m}</option>`).join("")}</select></label>
    <label>Observaciones<input type="text" id="co-obs" name="obs"></label>
    <div class="full resumen" id="co-resumen"></div>
    <div class="full row"><button class="btn primary" type="submit" id="co-ok">Registrar y enviar recibo</button><button class="btn" type="button" data-cerrar>Cancelar</button></div>
  </form>`, true);
  cobroPeriodo();
}
function cobroPeriodo() {
  const f = $("#f-cobro"); if (!f) return; const c = S.contratos.get(+f.dataset.id);
  const x = deudaDe(c).find((y) => y.p === f.periodo.value);
  f.alquiler.value = x ? x.saldo : montoEn(c, ajDe(c), f.periodo.value);
  f.punitorio.value = x ? x.punitorio : 0;
  $("#co-punit-ayuda").textContent = x && x.punitorioSugerido ? `(sugerido ${money(x.punitorioSugerido, c)} por ${x.dias} días; 0 para bonificar)` : x && x.enTolerancia ? "(en tolerancia)" : "";
  cobroTotal();
}
function cobroTotal() { const f = $("#f-cobro"); if (f) $("#co-resumen").innerHTML = resumenCobro(f, S.contratos.get(+f.dataset.id)); }

/* ---------- conceptos adicionales (municipal, agua, expensas…) ---------- */
const CONCEPTOS_SUG = ["Municipal (ABL)", "Agua", "Expensas", "Luz", "Gas", "Seguro", "Reparación", "Gastos de contrato"];
function bloqueConceptos(pref, sinAdmAlquiler) {
  return `<div class="full conceptos" id="${pref}-conceptos">
    <div class="ph"><h2>${pref === "pl" ? "Concepto particular" : "Conceptos adicionales (solo este cobro)"}</h2><button type="button" class="btn small" data-addconcepto="${pref}">+ Agregar concepto</button></div>
    <div class="filas"></div>
    ${pref === "pl" ? `<div class="row pl-guardar-c" hidden><button type="button" class="btn primary small" data-guardarparticular>Guardar concepto (sin hacer recibo)</button><span class="muted">Queda pendiente en la planilla y se cobra cuando venga. Si lo cobrás ahora, tocá Confirmar Pago.</span></div>` : ""}
    <datalist id="dl-conceptos">${CONCEPTOS_SUG.map((c) => `<option value="${c}"></option>`).join("")}</datalist>
    ${sinAdmAlquiler ? "" : `<label class="check"><input type="checkbox" id="${pref}-admalq" name="admin_alquiler" checked> Cobrar administración sobre el alquiler</label>`}
  </div>`;
}
function filaConcepto() {
  return `<div class="concepto-fila">
    <input type="text" list="dl-conceptos" data-c="concepto" placeholder="Concepto (ej.: Expensas)" aria-label="Concepto" required>
    <input type="number" step="0.01" min="0.01" data-c="monto" placeholder="Importe" aria-label="Importe" required>
    <select data-c="inquilino" aria-label="Efecto para el inquilino"><option value="1">Inquilino: suma</option><option value="-1">Inquilino: resta</option><option value="0">Inquilino: no afecta</option></select>
    <select data-c="propietario" aria-label="Efecto para el propietario"><option value="1">Propietario: suma</option><option value="-1">Propietario: resta</option><option value="0">Propietario: no afecta</option></select>
    <label class="check"><input type="checkbox" data-c="admin"> Aplica administración</label>
    <button type="button" class="x" data-quitarconcepto aria-label="Quitar concepto">×</button></div>`;
}
function leerConceptos(f) {
  return [...f.querySelectorAll(".concepto-fila")].map((r) => ({
    concepto: r.querySelector('[data-c="concepto"]').value.trim(), monto: r2(r.querySelector('[data-c="monto"]').value),
    inquilino: +r.querySelector('[data-c="inquilino"]').value, propietario: +r.querySelector('[data-c="propietario"]').value,
    admin: r.querySelector('[data-c="admin"]').checked })).filter((k) => k.concepto && k.monto > 0);
}
function calcularCobro(f, c) {
  const pct = comisionDe(c, S.cfg), alq = +f.alquiler.value || 0, pun = +f.punitorio.value || 0, admAlq = f.admin_alquiler ? f.admin_alquiler.checked : true;
  let total = alq + pun, neto = alq + pun, hon = admAlq ? r2(alq * pct / 100) : 0;
  for (const k of leerConceptos(f)) { total += k.inquilino * k.monto; neto += k.propietario * k.monto; if (k.admin) hon += r2(k.monto * pct / 100) * (k.propietario === -1 ? -1 : 1); }
  return { total: r2(total), hon: r2(hon), neto: r2(neto - hon), pct };
}
function resumenCobro(f, c) {
  const x = calcularCobro(f, c);
  return `<div class="total-line"><span>Total a cobrar al inquilino</span><span class="mono">${money(x.total, c)}</span></div>
    <div class="linea"><span>Honorarios de administración (${x.pct}%)</span><span class="mono">${money(x.hon, c)}</span></div>
    <div class="linea"><span>Le corresponde al propietario</span><span class="mono">${money(x.neto, c)}</span></div>`;
}

function modalAprobar(eid) {
  const e = S.envios.find((x) => x.id === +eid); const c = S.contratos.get(e.contrato_id);
  const d = deudaDe(c).find((x) => x.p === e.periodo);
  const alq = d ? d.saldo : montoEn(c, ajDe(c), e.periodo);
  // punitorio que efectivamente transfirió: lo que mandó al propietario por encima de su parte del alquiler
  const parteProp = division(c, S.cfg, alq, 0).propietario;
  const pagado = Math.max(0, r2((+e.monto_propietario || 0) - parteProp));
  const pun = c.forma_pago === "dividida" ? pagado : (d ? d.punitorio : 0);
  abrirModal(`<div class="mh"><div><h2>Aprobar pago</h2><div class="muted">${esc(inq(c))} · ${esc(c.direccion)} · ${periodo(e.periodo)}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <form class="form" id="f-aprobar" data-id="${e.id}">
    <label>Alquiler<input type="number" step="0.01" id="ap-alquiler" name="alquiler" value="${alq}" required></label>
    <label>Punitorio ${d && d.punitorioSugerido ? `(sugerido ${money(d.punitorioSugerido, c)}; 0 = bonificado)` : ""}<input type="number" step="0.01" id="ap-punitorio" name="punitorio" value="${pun}"></label>
    <label>Fecha del pago<input type="date" id="ap-fecha" name="fecha" value="${ymDe(e.created_at) ? e.created_at.slice(0, 10) : isoHoy()}"></label>
    <label>Observaciones para el recibo<input type="text" id="ap-obs" name="obs" value="${esc(e.observaciones || "")}"></label>
    ${bloqueConceptos("ap")}
    <div class="full resumen" id="ap-resumen"></div>
    <p class="full muted" style="margin:0">Al aprobar se genera el recibo${c.forma_pago === "dividida" ? ", la liquidación del propietario" : ""} y se avisa al inquilino y al propietario.</p>
    <div class="full row"><button class="btn primary" type="submit" id="ap-ok">Aprobar</button><button class="btn" type="button" data-cerrar>Cancelar</button></div>
  </form>`, true);
  aprobarTotal();
}
function aprobarTotal() { const f = $("#f-aprobar"); if (!f) return; const e = S.envios.find((x) => x.id === +f.dataset.id); $("#ap-resumen").innerHTML = resumenCobro(f, S.contratos.get(e.contrato_id)); }

function modalRechazar(eid) {
  abrirModal(`<div class="mh"><h2>Rechazar envío</h2><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <form class="form" id="f-rechazar" data-id="${eid}"><label class="full">Motivo (lo ve el inquilino)<textarea id="re-motivo" name="motivo" rows="3" required autofocus placeholder="Ej.: No vemos acreditada la transferencia de honorarios."></textarea></label>
  <div class="full row"><button class="btn danger" type="submit">Rechazar y avisar</button><button class="btn" type="button" data-cerrar>Cancelar</button></div></form>`);
}

/* historial: todos los recibos de un inquilino y todas las liquidaciones de un propietario */
function modalRecibosInquilino(pid) {
  const per = P(pid), cs = [...S.contratos.values()].filter((c) => c.inquilino_id === pid);
  const pagos = cs.flatMap((c) => pgDe(c).map((p) => ({ p, c }))).sort((a, b) => b.p.recibo_nro - a.p.recibo_nro);
  const total = pagos.filter((x) => !x.p.anulado).length;
  abrirModal(`<div class="mh"><div><h2>Recibos de ${esc(per.nombre)}</h2><div class="muted">${total} recibo${total === 1 ? "" : "s"}${cs.length > 1 ? ` · ${cs.length} contratos` : cs[0] ? " · " + esc(cs[0].direccion) : ""}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
    ${pagos.length ? `<div class="tw hist-tw"><table><thead><tr><th>Recibo</th><th>Fecha</th><th>Período</th>${cs.length > 1 ? "<th>Propiedad</th>" : ""}<th>Forma</th><th class="num">Total</th><th></th></tr></thead><tbody>
      ${pagos.map(({ p, c }) => `<tr class="${p.anulado ? "anulada" : ""}"><td class="mono">${pad5(p.recibo_nro)}</td><td class="num">${fecha(p.fecha)}</td><td>${periodo(p.periodo)}</td>${cs.length > 1 ? `<td>${esc(c.direccion)}</td>` : ""}
        <td>${p.modalidad === "dividida" ? "Dividida" : p.modalidad === "propietario" ? "Al propietario" : esc(p.medio || "")}</td><td class="num">${money(p.total, monPago(p, c))}</td>
        <td class="num acciones">${p.anulado ? `<span class="chip bad">Eliminado</span>` : `${p.liquidacion_id ? `<span class="chip ok">Liquidado</span> ` : ""}<button class="btn small" data-recibo="${p.id}">Ver</button><button class="btn small" data-reciboimp="${p.id}">Imprimir</button><button class="btn small" data-recibopdf="${p.id}">PDF</button><button class="btn small danger" data-borrarrecibo="${p.id}" data-pid="${pid}" title="Elimina el recibo: la deuda vuelve a quedar pendiente y al generarlo de nuevo sale con el mismo número">Eliminar</button>`}</td></tr>`).join("")}
    </tbody></table></div><p class="muted" style="margin:0;font-size:13px">Al eliminar un recibo, lo que pagó vuelve a figurar como deuda. Cuando lo vuelvas a generar desde la planilla de cobro, sale con el mismo número. Si ya se liquidó al propietario, primero hay que eliminar esa liquidación.</p>`
    : `<div class="empty">Este inquilino todavía no tiene recibos en el sistema nuevo.</div>`}`, true);
}
// ver una liquidación en pantalla (como el recibo): detalle, total y botones para imprimir, PDF o mandar el link
function modalVerLiq(id) {
  const l = S.liqs.find((x) => x.id === +id); if (!l) return;
  const per = P(l.propietario_id), its = Array.isArray(l.items) ? l.items : [];
  const fila = (i) => i.tipo === "adelanto" || i.tipo === "particular"
    ? `<tr><td>${esc(i.descripcion || (i.tipo === "adelanto" ? "Adelanto" : "Concepto"))}</td><td class="num">${money(i.neto, l)}</td></tr>`
    : `<tr><td><b>${esc(i.direccion || "")}</b><div class="muted">${esc(i.descripcion || "Alquiler " + periodo(i.periodo))}${i.inquilino ? " · " + esc(i.inquilino) : ""}${i.recibo ? " · Rec. " + pad5(i.recibo) : ""}</div>
        <div class="muted">Cobrado ${money(i.cobrado ?? (i.monto || 0) + (i.punitorio || 0), l)}${+i.comision ? ` · Administración ${+i.comision < 0 ? "+" : "−"} ${money(Math.abs(i.comision), l)}` : ""}</div></td><td class="num">${money(i.neto, l)}</td></tr>`;
  abrirModal(`<div class="mh"><div><h2>Liquidación N° ${pad5(l.nro)}</h2><div class="muted">${esc(per.nombre)} · ${fecha(l.fecha)}${l.medio ? " · " + esc(l.medio) : ""}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
    ${l.anulada ? `<div class="banner" style="background:var(--bad-soft);color:var(--bad)">Esta liquidación fue eliminada.</div>` : ""}
    <div class="tw"><table><tbody>${its.map(fila).join("") || `<tr><td colspan="2" class="muted">Sin detalle.</td></tr>`}
      ${+l.comision ? `<tr><td>Total administración</td><td class="num">${money(l.comision, l)}</td></tr>` : ""}
      ${+l.deducciones ? `<tr><td>Deducciones</td><td class="num">− ${money(l.deducciones, l)}</td></tr>` : ""}
      <tr><td><b>${l.modalidad === "directa" ? "Transferido por el inquilino" : "Neto liquidado"}</b></td><td class="num"><b>${money(l.neto, l)}</b></td></tr></tbody></table></div>
    <div class="row"><button class="btn primary" data-liqimp="${l.id}">🖨 Imprimir</button>${l.token && !l.anulada ? botonesLinkLiq(l) : ""}<button class="btn" data-liqpdf="${l.id}">Descargar PDF</button><button class="btn" data-liqsprop="${l.propietario_id}">← Liquidaciones anteriores</button></div>`, true);
}
function modalLiqsPropietario(pid) {
  const per = P(pid), ls = S.liqs.filter((l) => l.propietario_id === pid).sort((a, b) => b.nro - a.nro);
  const total = ls.filter((l) => !l.anulada).length;
  abrirModal(`<div class="mh"><div><h2>Liquidaciones de ${esc(per.nombre)}</h2><div class="muted">${total} liquidaci${total === 1 ? "ón" : "ones"}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
    ${ls.length ? `<div class="tw hist-tw"><table><thead><tr><th>N°</th><th>Fecha</th><th>Tipo</th><th class="num">Cobrado</th><th class="num">Honorarios</th><th class="num">Neto</th><th></th></tr></thead><tbody>
      ${ls.map((l) => `<tr class="${l.anulada ? "anulada" : ""}"><td class="mono">${pad5(l.nro)}</td><td class="num">${fecha(l.fecha)}</td><td>${l.modalidad === "directa" ? "Transferencia directa" : l.medio === "Liquidado en SPOT" ? "SPOT" : "Oficina"}</td>
        <td class="num">${money(l.bruto, l)}</td><td class="num">${money(l.comision, l)}</td><td class="num"><b>${money(l.neto, l)}</b></td>
        <td class="num acciones">${l.anulada ? `<span class="chip bad">Eliminada</span>` : `<button class="btn small" data-verliq="${l.id}">Ver</button>${l.token ? `<button class="btn small" data-liqlink="${l.id}">Link</button>` : ""}<button class="btn small" data-liqimp="${l.id}">Imprimir</button><button class="btn small" data-liqpdf="${l.id}">PDF</button>${l.modalidad === "directa" ? `<span class="muted" title="Para eliminarla, eliminá el recibo del inquilino">Se elimina con el recibo</span>` : `<button class="btn small" data-liqcomp="${l.id}" title="Adjuntar o ver el comprobante de la transferencia">Comprobante</button><button class="btn small danger" data-borrarliq="${l.id}" data-pid="${pid}" title="Anula la liquidación: los cobros vuelven a quedar pendientes de liquidar">Eliminar</button>`}`}</td></tr>`).join("")}
    </tbody></table></div><p class="muted" style="margin:0;font-size:13px">Al eliminar una liquidación, los cobros que incluía vuelven a quedar pendientes de liquidar y el número queda registrado como eliminado.</p>`
    : `<div class="empty">Este propietario todavía no tiene liquidaciones en el sistema nuevo.</div>`}`, true);
}
function modalEditarCargo(id) {
  let g = null; for (const lst of S.cg.values()) { g = lst.find((x) => x.id === id); if (g) break; } if (!g) return;
  const c = S.contratos.get(g.contrato_id), k = g.concepto_id ? (S.cf.get(g.contrato_id) || []).find((x) => x.id === g.concepto_id) : null;
  const pagado = r2(+g.monto - +g.saldo), fijo = k && !(+k.porcentaje > 0);
  abrirModal(`<div class="mh"><div><h2>Cambiar el importe</h2><div class="muted">${esc(g.descripcion)} · ${esc(c?.direccion || "")}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
    <form class="form" id="f-editcargo" data-id="${g.id}">
      <label class="full">Importe de este mes<input type="text" inputmode="decimal" name="monto" value="${esc(String(+g.monto).replace(".", ","))}" required autofocus autocomplete="off"></label>
      <p class="full muted" style="margin:0">Importe actual: ${money(g.monto, c)}${pagado > 0 ? ` · ya se cobraron ${money(pagado, c)}` : ""}.</p>
      ${fijo || g.tipo === "alquiler" ? `<fieldset class="full ec-alc"><legend>¿Para qué meses?</legend>
        <label class="check"><input type="radio" name="alcance" value="mes" checked> Solo ${periodo(g.periodo)}</label>
        <label class="check"><input type="radio" name="alcance" value="siguientes"> ${periodo(g.periodo)} y los meses siguientes${g.tipo === "alquiler" ? " (hasta el próximo aumento, que se sigue calculando desde el primer mes)" : k?.monto ? ` (hoy: ${money(k.monto, c)})` : ""}</label></fieldset>`
        : k ? `<p class="full muted" style="margin:0">Este concepto se calcula como porcentaje del alquiler: el cambio vale solo para este mes.</p>` : `<p class="full muted" style="margin:0">Es un concepto de este mes solamente.</p>`}
      <div class="full row"><button class="btn primary" type="submit">Guardar</button><button class="btn" type="button" data-cerrar>Cancelar</button></div>
    </form>`);
  setTimeout(() => { const i = document.querySelector("#f-editcargo [name=monto]"); i?.focus(); i?.select(); }, 30);
}
function modalRecibo(pid) {
  let p = null, c = null; for (const [cid, l] of S.pg) { const f = l.find((x) => x.id === +pid); if (f) { p = f; c = S.contratos.get(cid); break; } }
  if (!p) return; c = conMon(c, monPago(p, c));
  const i = P(c.inquilino_id);
  abrirModal(`<div class="mh"><h2>Recibo ${pad5(p.recibo_nro)}</h2><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <div class="recibo"><div class="rt"><div><b>${esc(S.cfg.nombre)}</b><div class="muted">${esc(S.cfg.domicilio)}</div></div><div class="num"><b>N° ${pad5(p.recibo_nro)}</b><div class="muted">${fecha(p.fecha)}</div></div></div>
  <p>Recibimos de <b>${esc(i.nombre)}</b> la suma de <b>${money(p.total, c)}</b> en concepto de alquiler del período <b>${periodo(p.periodo)}</b> de <b>${esc(c.direccion)}</b>.</p>
  ${(() => { const R0 = lineasRecibo(p);
    const fl = R0.lineas.map((k) => `<tr><td>${esc(k.concepto)}${k.inquilino < 0 ? ' <span class="muted">(se descuenta)</span>' : k.inquilino === 0 ? ' <span class="muted">(informativo, no suma)</span>' : ""}</td><td class="num">${k.inquilino < 0 ? "− " : ""}${money(k.monto, c)}</td></tr>${+k.punitorio ? `<tr><td class="muted">&nbsp;&nbsp;Punitorios</td><td class="num">${money(k.punitorio, c)}</td></tr>` : ""}`).join("");
    const pie = R0.aCuenta ? `<tr><td>Monto a abonar</td><td class="num">${money(R0.aAbonar, c)}</td></tr><tr><td><b>Total abonado (a cuenta)</b> · ${esc(p.medio)}</td><td class="num"><b>${money(p.total, c)}</b></td></tr><tr><td>Saldo deudor</td><td class="num">${money(R0.saldo, c)}</td></tr>`
      : `<tr><td><b>Total</b> · ${esc(p.medio)}</td><td class="num"><b>${money(p.total, c)}</b></td></tr>`;
    return `<div class="tw"><table><tbody>${fl}${pie}</tbody></table></div>`; })()}
  ${p.anulado ? `<span class="chip bad">Anulado</span>` : ""}</div>
  <div class="row">${p.token ? `<a class="btn primary" href="${esc(waMensaje(i.telefono, msgRecibo(p, c)))}" target="_blank" rel="noopener">Enviar link por WhatsApp${i.telefono ? "" : " (elegir contacto)"}</a><button class="btn" data-recibotxt="${p.id}">Copiar mensaje con link</button>` : ""}<button class="btn primary" data-reciboimp="${p.id}">🖨 Imprimir</button><button class="btn" data-recibopdf="${p.id}">Descargar PDF</button></div>
  <p class="muted" style="margin:0">Con el link, el inquilino ve y descarga el recibo cuando quiera, sin cuenta y sin que ustedes tengan que mandar archivos. ${p.token ? `<button class="link" data-abrirlink="${esc(linkComprobante(p.token))}">Ver cómo lo ve el inquilino</button>` : ""}</p>`);
}
function filasConceptos(p, c) {
  const det = Array.isArray(p.detalle) && p.detalle.length ? p.detalle : null;
  if (det) return det.map((k) => `<tr><td>${esc(k.concepto)}${k.inquilino < 0 ? ' <span class="muted">(se descuenta)</span>' : k.inquilino === 0 ? ' <span class="muted">(informativo, no suma)</span>' : ""}</td><td class="num">${k.inquilino < 0 ? "− " : ""}${money(k.monto, c)}</td></tr>${+k.punitorio ? `<tr><td class="muted">&nbsp;&nbsp;Punitorios</td><td class="num">${money(k.punitorio, c)}</td></tr>` : ""}`).join("");
  const cs = Array.isArray(p.conceptos) ? p.conceptos : [];
  if (!cs.length) return +p.otros ? `<tr><td>${esc(p.otros_detalle || "Otros")}</td><td class="num">${money(p.otros, c)}</td></tr>` : "";
  return cs.map((k) => `<tr><td>${esc(k.concepto)}${k.inquilino < 0 ? ' <span class="muted">(se descuenta)</span>' : k.inquilino === 0 ? ' <span class="muted">(informativo, no suma)</span>' : ""}</td><td class="num">${k.inquilino < 0 ? "− " : ""}${money(k.monto, c)}</td></tr>`).join("");
}
function buscarPago(pid) { for (const [cid, l] of S.pg) { const f = l.find((x) => x.id === +pid); if (f) { const c = S.contratos.get(cid); return { p: f, c: conMon(c, monPago(f, c)) }; } } return {}; }

function modalAjuste(id) {
  const c = S.contratos.get(+id); const a = aumentoDe(c); const p = a?.p || ymHoy(); const ant = a ? a.base : montoEn(c, ajDe(c), ymSumar(p, -1));
  const ok = a && a.calc && !a.calc.error;
  abrirModal(`<div class="mh"><div><h2>Aplicar ajuste</h2><div class="muted">${esc(c.direccion)} · ${esc(c.indice)} cada ${c.ajuste_meses} meses</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <form class="form" id="f-ajuste" data-id="${c.id}" data-ant="${ant}" data-indice="${ok ? (a.calc.original ?? a.calc.nuevo) : ""}" data-estimado="${ok && a.calc.estimado ? 1 : ""}">
    <label>Rige desde<input type="month" id="aj-desde" name="desde" value="${p}" required></label>
    <label>Alquiler anterior<input type="text" value="${money(ant, c)}" disabled id="aj-ant"></label>
    <label>Variación del índice (%)<input type="number" step="0.0001" id="aj-pct" name="pct" value="${ok ? a.calc.pct : ""}" autofocus></label>
    <label>Nuevo alquiler<input type="number" step="0.01" id="aj-monto" name="monto" value="${ok ? a.calc.nuevo : ""}" required></label>
    <div class="full row" style="gap:8px;align-items:center"><span class="muted">Redondear a mano:</span>${[1000, 5000, 10000].map((p) => `<button type="button" class="btn small" data-redmonto="arriba|${p}">▲ $ ${p.toLocaleString("es-AR")}</button><button type="button" class="btn small" data-redmonto="abajo|${p}">▼ $ ${p.toLocaleString("es-AR")}</button>`).join("")}</div>
    ${ok ? `<p class="full muted" style="margin:0">Calculado con ${esc(a.calc.detalle)}${a.calc.estimado ? " (estimado)" : ""}. Podés modificar el % o el monto (por ejemplo para redondear).</p>` : a?.calc?.error ? `<p class="full muted" style="margin:0">${esc(a.calc.error)}: cargá el % o el monto.</p>` : ""}
    <div class="full row"><button class="btn primary" type="submit">Guardar ajuste</button><button class="btn" type="button" data-ajcompartir="${c.id}" title="Imagen para el inquilino con el valor según el índice y el valor final">Compartir imagen</button><button class="btn" type="button" data-cerrar>Cancelar</button></div>
  </form><div id="aj-img"></div>`);
}

function modalLiquidar(pid) {
  const g = pendientesLiquidar().find((x) => x.pid === +pid); if (!g) return;
  abrirModal(`<div class="mh"><div><h2>Liquidar a ${esc(P(g.pid).nombre)}</h2><div class="muted">${esc(P(g.pid).alias || P(g.pid).cbu || "Sin datos bancarios cargados")}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <form id="f-liq" data-pid="${g.pid}" class="form">
  <div class="full tw"><table><thead><tr><th></th><th>Propiedad</th><th>Período</th><th>Recibo</th><th class="num">Cobrado</th><th class="num">Honorarios</th><th class="num">Neto</th></tr></thead><tbody>
  ${g.items.map((i) => `<tr><td><input type="checkbox" id="lq-${i.p.id}" data-pago="${i.p.id}" checked></td><td>${esc(i.c.direccion)}</td><td>${periodo(i.p.periodo)}</td><td class="mono">${pad5(i.p.recibo_nro)}</td><td class="num">${money(+i.p.neto_propietario + +i.p.honorarios)}</td><td class="num">${money(i.p.honorarios)}</td><td class="num">${money(i.p.neto_propietario)}</td></tr>`).join("")}</tbody></table></div>
  <label>Otras deducciones<input type="number" step="0.01" id="lq-ded" name="ded" value="0"></label>
  <label>Detalle<input type="text" id="lq-det" name="det" placeholder="Ej.: Reparación de canilla"></label>
  <label>Fecha<input type="date" id="lq-fecha" name="fecha" value="${isoHoy()}"></label>
  <label>Medio<select id="lq-medio" name="medio">${MEDIOS.map((m) => `<option ${m === "Transferencia" ? "selected" : ""}>${m}</option>`).join("")}</select></label>
  <label class="full">Comprobante de la transferencia (opcional, también se puede subir después)<input type="file" id="lq-comp" accept="${ARCHIVOS_OK}"></label>
  <div class="full total-line"><span>Neto a pagar</span><span class="mono" id="lq-total"></span></div>
  <div class="full row"><button class="btn primary" type="submit" id="lq-ok">Confirmar liquidación</button><button class="btn" type="button" data-cerrar>Cancelar</button></div></form>`, true);
  liqTotal();
}
function liqSel() { const f = $("#f-liq"); return [...f.querySelectorAll("[data-pago]")].filter((x) => x.checked).map((x) => +x.dataset.pago); }
function liqTotal() {
  const f = $("#f-liq"); if (!f) return; const ids = liqSel(); let n = 0;
  for (const l of S.pg.values()) for (const p of l) if (ids.includes(p.id)) n += +p.neto_propietario;
  $("#lq-total").textContent = money(n - (+f.ded.value || 0));
}
async function subirComprobanteLiquidacion(liq, file) {
  file = await achicarImagen(file);
  const cid = (liq.items && liq.items[0] && liq.items[0].contrato_id); if (!cid) return;
  const path = rutaArchivo(cid, "liq-" + liq.id, file.name);
  const up = await sb.storage.from("documentos").upload(path, file, { contentType: file.type || undefined });
  if (up.error) throw up.error;
  const { error } = await sb.from("archivos").insert({ contrato_id: cid, periodo: ymDe(liq.fecha), liquidacion_id: liq.id, categoria: "comp_liquidacion", path, nombre: file.name, mime: file.type, tamano: file.size });
  if (error) throw error;
}

function modalPersona(id) {
  const p = id ? S.personas.get(+id) : { tipo: S.tipoPersona };
  const contratos = id ? [...S.contratos.values()].filter((c) => c.inquilino_id === p.id || c.propietario_id === p.id) : [];
  abrirModal(`<div class="mh"><div><h2>${id ? esc(p.nombre) : "Nueva persona"}</h2><div class="muted">${p.tipo === "inquilino" ? "Inquilino" : "Propietario"}${id ? ` · ${contratos.length} contratos` : ""}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <form class="form" id="f-persona" data-id="${id || ""}">
    ${id ? "" : `<label>Tipo<select id="pe-tipo" name="tipo"><option value="inquilino" ${p.tipo === "inquilino" ? "selected" : ""}>Inquilino</option><option value="propietario" ${p.tipo === "propietario" ? "selected" : ""}>Propietario</option></select></label>`}
    <label class="${id ? "full" : ""}">Nombre (Apellido, Nombre)<input type="text" id="pe-nombre" name="nombre" value="${esc(p.nombre || "")}" required></label>
    <label>DNI (es el usuario del portal)<input type="text" inputmode="numeric" id="pe-dni" name="dni" value="${esc(p.dni || "")}"></label>
    <label>Celular<input type="tel" id="pe-tel" name="telefono" value="${esc(p.telefono || "")}"><span class="muted pe-tel-ayuda" id="pe-tel-ayuda">${ayudaCel(p.telefono)}</span></label>
    <label class="full">Email (para recibos y avisos)<input type="email" id="pe-email" name="email" value="${esc(p.email || "")}"></label>
    ${p.tipo === "propietario" ? `<div class="full ocr-zona" id="pe-ocr-zona"><div><b>Completar con un comprobante</b><div class="muted">Pegá acá (Ctrl+V), arrastrá o elegí la captura de una transferencia hecha a este propietario (por ejemplo, la que manda el inquilino por WhatsApp). Se completan CBU, alias, titular y banco. La imagen no se guarda.</div></div>
      <label class="btn small">Elegir imagen<input type="file" id="pe-ocr" accept="image/*" hidden></label><div class="full" id="pe-ocr-res" aria-live="polite"></div></div>
    <label>Banco<input type="text" id="pe-banco" name="banco" value="${esc(p.banco || "")}"></label><label>Titular de la cuenta<input type="text" id="pe-titular" name="titular" value="${esc(p.titular || "")}"></label>
    <label>CBU / CVU<input type="text" id="pe-cbu" name="cbu" value="${esc(p.cbu || "")}"></label><label>Alias<input type="text" id="pe-alias" name="alias" value="${esc(p.alias || "")}"></label>` : ""}
    <label class="full">Notas<textarea id="pe-notas" name="notas" rows="2">${esc(p.notas || "")}</textarea></label>
    <div class="full row"><button class="btn primary" type="submit">Guardar</button></div>
  </form>
  ${id ? `<section class="panel"><div class="ph"><h2>Que complete sus datos</h2><button class="btn small primary" data-pedirdatos="${p.id}">Mandar link por WhatsApp</button></div>
    <p class="muted" style="margin:0">Le llega un link personal para cargar DNI, celular, email${p.tipo === "propietario" ? ", CBU y alias" : ""} y entrar al portal. Vence a los 60 días.</p>
    <div id="pedido-estado" class="muted"></div></section>
  <section class="panel"><div class="ph"><h2>Acceso al portal</h2>${p.user_id ? `<span class="chip ok">Con acceso</span>` : `<span class="chip">Sin acceso</span>`}</div>
    <p class="muted" style="margin:0">${p.portal_bloqueado ? "El acceso está pausado: aunque escriba su DNI, no puede entrar." : "Entra solo con su DNI, sin clave. La primera vez que entra desde el celular le queda abierto."}</p>
    <div class="row">${p.portal_bloqueado ? `<button class="btn primary" data-permitiracceso="${p.id}">Permitir el acceso de nuevo</button>`
      : `<a class="btn primary ${p.dni ? "" : "disabled"}" ${p.dni ? `href="${esc(waMensaje(p.telefono, msgPortal(p)))}" target="_blank" rel="noopener"` : 'aria-disabled="true"'}>Mandar el portal por WhatsApp</a><button class="btn" data-copiarportal="${p.id}" ${p.dni ? "" : "disabled"}>Copiar mensaje</button><button class="btn danger" data-quitaracceso="${p.id}">Pausar acceso</button>`}
      ${p.dni ? "" : `<span class="muted">Cargá el DNI y guardá para que pueda entrar.</span>`}</div>
    <div id="acceso-resultado"></div></section>
  <h2>Contratos</h2><div class="tw"><table><tbody>${contratos.map((c) => `<tr class="click" data-ficha="${c.id}"><td>${esc(c.direccion)}</td><td class="num">${fecha(c.inicio)} – ${fecha(c.fin)}</td><td>${chipEstado(c)}</td></tr>`).join("")}</tbody></table></div>` : ""}`, true);
  if (id) estadoPedido(p.id);
}

/* ================= garantes (ficha que completa el garante en garante.html) ================= */
const garDe = (cid) => (S.garantes || []).filter((g) => g.contrato_id === cid);
const garNuevos = () => (S.garantes || []).filter((g) => !g.contrato_id && !g.revisado).length;
const LINK_GARANTE = () => new URL("garante.html", PORTAL_URL).href;
const textoContrato = (c) => `${c.direccion} · ${inq(c)}`;
function tablaGarantes(gs, conContrato = true) {
  return `<div class="tw"><table><thead><tr><th>Garante</th><th>DNI / CUIT</th><th>Contacto</th>${conContrato ? "<th>Garante de</th>" : ""}<th>DNI</th><th></th></tr></thead><tbody>
  ${gs.map((g) => { const c = g.contrato_id ? S.contratos.get(g.contrato_id) : null;
    return `<tr><td><b>${esc(g.nombre)}</b>${!g.contrato_id && !g.revisado ? ' <span class="chip warn">Nuevo</span>' : ""}<div class="muted">${esc(g.estado_civil || "")}${g.domicilio ? " · " + esc(g.domicilio) : ""}</div><div class="muted">Completó el ${fecha(g.created_at.slice(0, 10))}</div></td>
      <td class="mono">${esc(g.dni || "—")}<div class="muted">${esc(fmtCuit(g.cuit))}</div></td>
      <td>${esc(g.telefono || "")}<div class="muted">${esc(g.email || "")}</div></td>
      ${conContrato ? `<td>${c ? `<button class="link" data-ficha="${c.id}">${esc(c.direccion)}</button><div class="muted">${esc(inq(c))}</div>` : `<span class="muted">${esc([g.inquilino_texto, g.propiedad_texto].filter(Boolean).join(" · ") || "Sin asignar")}</span>`}</td>` : ""}
      <td>${(g.fotos || []).length ? `<span class="chip ok">${g.fotos.length} foto${g.fotos.length > 1 ? "s" : ""}</span>` : '<span class="chip bad">Sin fotos</span>'}</td>
      <td class="num"><button class="btn small" data-garver="${g.id}">Ver</button></td></tr>`; }).join("")}</tbody></table></div>`;
}
const fmtCuit = (x) => { const d = String(x || "").replace(/\D/g, ""); return d.length === 11 ? `${d.slice(0, 2)}-${d.slice(2, 10)}-${d.slice(10)}` : d; };
function vGarantes() {
  const q = S.q.trim().toLowerCase(), todos = S.garantes || [];
  const list = todos.filter((g) => { const c = g.contrato_id ? S.contratos.get(g.contrato_id) : null;
    return !q || [g.nombre, g.dni, g.cuit, g.telefono, g.email, g.inquilino_texto, g.propiedad_texto, c && textoContrato(c)].join(" ").toLowerCase().includes(q); });
  const sinAsignar = list.filter((g) => !g.contrato_id), asignados = list.filter((g) => g.contrato_id);
  return `<div class="head"><div><h1>Garantes</h1><p>${todos.length} cargados · los completan ellos mismos con el link del formulario (datos y fotos del DNI).</p></div>
    <div class="row"><button class="btn" data-vista="contratos">Volver a contratos</button><button class="btn" data-a="garante-copiar">Copiar link del formulario</button><button class="btn primary" data-a="garante-wa">Mandar link por WhatsApp</button></div></div>
  <label class="buscador"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
  <input type="search" id="q" placeholder="Buscar garante por nombre, DNI, CUIT, inquilino o dirección" value="${esc(S.q)}" aria-label="Buscar garantes" autocomplete="off"></label>
  <section class="panel"><h2>Sin asignar a un contrato${sinAsignar.length ? ` (${sinAsignar.length})` : ""}</h2>${sinAsignar.length ? tablaGarantes(sinAsignar) : `<div class="empty">No hay garantes sin asignar.</div>`}</section>
  <section class="panel"><h2>Asignados a contratos${asignados.length ? ` (${asignados.length})` : ""}</h2>${asignados.length ? tablaGarantes(asignados) : `<div class="empty">Todavía no hay garantes asignados.</div>`}</section>`;
}
function opcionesContratos() {
  return [...S.contratos.values()].filter((c) => !c.rescindido && c.fin >= isoHoy().slice(0, 7)).sort((a, b) => a.direccion.localeCompare(b.direccion, "es"))
    .map((c) => `<option value="${esc(textoContrato(c))}" data-id="${c.id}"></option>`).join("");
}
async function modalGarante(id) {
  const g = (S.garantes || []).find((x) => x.id === id); if (!g) return;
  const c = g.contrato_id ? S.contratos.get(g.contrato_id) : null;
  const campo = (k, l, extra = "") => `<label>${l}<input type="text" name="${k}" value="${esc(g[k] || "")}" ${extra}></label>`;
  abrirModal(`<div class="mh"><div><h2>${esc(g.nombre)}</h2><div class="muted">Garante · completó la ficha el ${fecha(g.created_at.slice(0, 10))}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <div class="g-fotos" id="gar-fotos">${(g.fotos || []).length ? '<span class="muted">Cargando fotos…</span>' : '<span class="chip bad">No subió fotos del DNI</span>'}</div>
  <form class="form" id="f-garante" data-id="${g.id}">
    <label class="full">Garante del contrato<input type="text" name="contrato" list="dl-gar-c" value="${esc(c ? textoContrato(c) : "")}" placeholder="Elegí el contrato (dirección · inquilino)"></label>
    <datalist id="dl-gar-c">${opcionesContratos()}</datalist>
    ${!c && (g.inquilino_texto || g.propiedad_texto) ? `<p class="full muted" style="margin:0">El garante escribió: ${esc([g.inquilino_texto && "inquilino " + g.inquilino_texto, g.propiedad_texto && "propiedad " + g.propiedad_texto].filter(Boolean).join(" · "))}</p>` : ""}
    <label class="full">Nombre completo<input type="text" name="nombre" value="${esc(g.nombre)}" required></label>
    ${campo("dni", "DNI", 'inputmode="numeric"')}${campo("cuit", "CUIT / CUIL", 'inputmode="numeric"')}
    ${campo("estado_civil", "Estado civil")}${campo("telefono", "Teléfono")}
    <label class="full">Domicilio real actual<input type="text" name="domicilio" value="${esc(g.domicilio || "")}"></label>
    <label class="full">Email<input type="email" name="email" value="${esc(g.email || "")}"></label>
    <label class="full">Notas internas<textarea name="notas" rows="2">${esc(g.notas || "")}</textarea></label>
    <div class="full row"><button class="btn primary" type="submit">Guardar</button>${wa(g.telefono) ? `<a class="btn" href="${wa(g.telefono)}" target="_blank" rel="noopener">WhatsApp</a>` : ""}<span class="grow"></span><button class="btn danger" type="button" data-garborrar="${g.id}">Borrar garante</button></div>
  </form>`, true);
  if (!g.revisado) { await sb.from("garantes").update({ revisado: true }).eq("id", g.id); g.revisado = true; }
  const box = $("#gar-fotos"); if (!box || !(g.fotos || []).length) return;
  const urls = await Promise.all(g.fotos.map((f) => sb.storage.from("documentos").createSignedUrl(f.path, 3600).then((r) => [f, r.data?.signedUrl])));
  if (box.isConnected) box.innerHTML = urls.map(([f, u]) => u ? `<a href="${esc(u)}" target="_blank" rel="noopener" title="Abrir ${f.lado} en grande"><img src="${esc(u)}" alt="DNI ${esc(f.lado)}"><div class="muted">DNI ${esc(f.lado)}</div></a>` : `<span class="chip bad">No se pudo abrir el ${esc(f.lado)}</span>`).join("");
}
async function guardarGarante(f, v) {
  const id = f.dataset.id, g = (S.garantes || []).find((x) => x.id === id); if (!g) return;
  let contrato_id = null;
  if (v.contrato.trim()) { const o = [...f.querySelectorAll("#dl-gar-c option")].find((x) => x.value === v.contrato.trim());
    contrato_id = o ? +o.dataset.id : g.contrato_id && textoContrato(S.contratos.get(g.contrato_id) || { direccion: "" }) === v.contrato.trim() ? g.contrato_id : undefined;
    if (contrato_id === undefined) { toast("Elegí el contrato de la lista", "bad"); return; } }
  const cambios = { contrato_id, nombre: v.nombre.trim(), dni: v.dni.replace(/\D/g, ""), cuit: v.cuit.replace(/\D/g, ""), estado_civil: v.estado_civil.trim(), telefono: v.telefono.trim(),
    domicilio: v.domicilio.trim(), email: v.email.trim().toLowerCase(), notas: v.notas.trim() || null, revisado: true };
  const { error } = await sb.from("garantes").update(cambios).eq("id", id);
  if (error) { toast(mensajeError(error), "bad"); return; }
  Object.assign(g, cambios); toast("Garante guardado"); cerrarModal(); render();
}
/* ---- DNI: hoja A4 para firmar ---- */
async function fotoDe(path) {
  const { data, error } = await sb.storage.from("documentos").download(path); if (error) throw error;
  return cargarImagen(URL.createObjectURL(data));
}
async function modalDnis(cid) {
  const c = S.contratos.get(+cid); if (!c) return;
  const pi = P(c.inquilino_id), gs = garDe(c.id);
  const ps = [{ rol: "Inquilino", nombre: natural(pi.nombre), dni: pi.dni || "", fotos: pi.dni_fotos || [] },
    ...gs.map((g) => ({ rol: "Garante", nombre: g.nombre, dni: g.dni || "", fotos: g.fotos || [] }))];
  S.dni = { c, ps, items: [] };
  abrirModal(`<div class="mh"><div><h2>DNI para la firma</h2><div class="muted">${esc(c.direccion)} · revisá cada foto antes de imprimir</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  <div id="dni-lista">${ps.map((p, i) => `<section class="dni-persona"><h3>${esc(p.rol)}: ${esc(p.nombre)}${p.dni ? ` <span class="muted">DNI ${esc(p.dni)}</span>` : ""}</h3>
    <div class="dni-par">${["frente", "dorso"].map((l) => `<div class="dni-caja" id="dni-${i}-${l}"><span class="muted">${(p.fotos || []).some((f) => f.lado === l) ? "Acomodando la foto…" : `Sin foto del ${l}`}</span></div>`).join("")}</div></section>`).join("")}</div>
  <div class="row" style="margin-top:12px"><button class="btn primary" data-dniaccion="imprimir">Imprimir</button><button class="btn" data-dniaccion="pdf">Descargar PDF</button></div>`, true);
  cargarCV().catch(() => {});
  for (const [i, p] of ps.entries()) for (const l of ["frente", "dorso"]) {
    const f = p.fotos.find((x) => x.lado === l); if (!f) continue;
    const it = { i, l, img: null, esq: null, giro: 0, canvas: null }; S.dni.items.push(it);
    try { it.img = await fotoDe(f.path); try { it.esq = await detectarEsquinas(it.img); } catch {} it.canvas = await enderezar(it.img, it.esq); }
    catch (e) { const b = $(`#dni-${i}-${l}`); if (b) b.innerHTML = `<span class="chip bad">No se pudo abrir la foto</span>`; continue; }
    pintarDni(it);
  }
}
function pintarDni(it) {
  const b = $(`#dni-${it.i}-${it.l}`); if (!b) return;
  b.innerHTML = ""; it.canvas.className = "dni-card"; b.appendChild(it.canvas);
  const k = S.dni.items.indexOf(it);
  b.insertAdjacentHTML("beforeend", `<div class="row dni-btns">${it.esq ? "" : '<span class="chip warn">No encontré los bordes: ajustala</span>'}<button class="btn small" data-dnigirar="${k}">Girar</button><button class="btn small" data-dniajustar="${k}">Ajustar a mano</button><button class="btn small ghost" data-dnioriginal="${k}">Foto entera</button></div>`);
}
async function accionDni(d) {
  const it = S.dni?.items[+(d.dnigirar ?? d.dniajustar ?? d.dnioriginal ?? d.dniaplicar)];
  if (d.dnigirar != null) { it.giro = (it.giro + 180) % 360; it.canvas = await enderezar(it.img, it.esq, it.giro); return pintarDni(it); }
  if (d.dnioriginal != null) { it.esq = null; it.canvas = await enderezar(it.img, null, it.giro); return pintarDni(it); }
  if (d.dniajustar != null) {
    const b = $(`#dni-${it.i}-${it.l}`); it.ed = editorEsquinas(it.img, it.esq);
    b.innerHTML = '<p class="muted" style="margin:0">Mové los 4 puntos a las esquinas de la tarjeta.</p>'; b.appendChild(it.ed.canvas);
    b.insertAdjacentHTML("beforeend", `<div class="row dni-btns"><button class="btn small primary" data-dniaplicar="${S.dni.items.indexOf(it)}">Listo</button></div>`); return;
  }
  if (d.dniaplicar != null) { it.esq = it.ed.esquinas(); it.canvas = await enderezar(it.img, it.esq, it.giro); return pintarDni(it); }
  if (d.dniaccion) {
    const pers = S.dni.ps.map((p, i) => ({ ...p, frente: S.dni.items.find((x) => x.i === i && x.l === "frente")?.canvas || null, dorso: S.dni.items.find((x) => x.i === i && x.l === "dorso")?.canvas || null }));
    const doc = pdfDnis(pers, `${S.dni.c.direccion} - Contrato de locación`);
    if (d.dniaccion === "imprimir") imprimirPdf(doc); else doc.save(`DNI ${S.dni.c.direccion}.pdf`.replace(/[\\/:*?"<>|]+/g, " "));
  }
}
async function subirDniInquilino(inp) {
  const pid = +inp.dataset.dnisubir, lado = inp.dataset.lado, file = inp.files[0]; if (!file) return;
  const p = S.personas.get(pid); if (!p) return;
  toast("Subiendo la foto…");
  const f = await achicarImagen(file, 2000), ext = (f.type || "").includes("png") ? "png" : "jpg";
  const path = `p/${pid}/dni-${lado}-${Date.now()}.${ext}`;
  const { error } = await sb.storage.from("documentos").upload(path, f, { contentType: f.type || "image/jpeg" });
  if (error) { toast(mensajeError(error), "bad"); return; }
  const fotos = [...(p.dni_fotos || []).filter((x) => x.lado !== lado), { lado, path }];
  const { error: e2 } = await sb.from("personas").update({ dni_fotos: fotos }).eq("id", pid);
  if (e2) { toast(mensajeError(e2), "bad"); return; }
  p.dni_fotos = fotos; toast("Foto del DNI guardada");
  const c = [...S.contratos.values()].find((x) => x.inquilino_id === pid && document.querySelector(`[data-dniimprimir="${x.id}"]`));
  if (c) { fichaTab = "garantes"; await abrirFicha(c.id); }
}
function mensajeLinkGarante(link, c) {
  return `Hola! Te escribimos de ${S.cfg.nombre || "la inmobiliaria"}. Para la garantía${c ? ` del alquiler de ${c.direccion}` : " del alquiler"}, cada garante tiene que completar sus datos y adjuntar las fotos del DNI (frente y dorso) en este formulario: ${link}\nSe completa desde el celular en un par de minutos.`;
}
async function linkGaranteContrato(cid) {
  const c = S.contratos.get(+cid); if (!c) return;
  const t = await rpc("crear_link_garante", { p_contrato: c.id }); if (!t || t === true) return;
  const msg = mensajeLinkGarante(new URL("garante.html?c=" + t, PORTAL_URL).href, c), tel = P(c.inquilino_id).telefono;
  copiar(msg);
  if (wa(tel)) { window.open(waMensaje(tel, msg), "_blank", "noopener"); toast("Se abrió el WhatsApp del inquilino para que se lo pase a sus garantes (el mensaje también quedó copiado)"); }
  else toast("Mensaje copiado: pegalo en el WhatsApp del garante o del inquilino");
}
function modalAsignarGarante(cid) {
  const c = S.contratos.get(+cid), libres = (S.garantes || []).filter((g) => !g.contrato_id);
  abrirModal(`<div class="mh"><div><h2>Asignar garante</h2><div class="muted">${esc(c.direccion)} · ${esc(inq(c))}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
  ${libres.length ? `<div class="tw"><table><tbody>${libres.map((g) => `<tr><td><b>${esc(g.nombre)}</b><div class="muted">DNI ${esc(g.dni || "—")} · completó el ${fecha(g.created_at.slice(0, 10))}${g.inquilino_texto || g.propiedad_texto ? " · escribió: " + esc([g.inquilino_texto, g.propiedad_texto].filter(Boolean).join(" · ")) : ""}</div></td>
    <td class="num"><button class="btn small primary" data-garasignar="${g.id}|${c.id}">Asignar</button></td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">No hay garantes sin asignar. Mandá el link del formulario desde la ficha del contrato.</div>`}`);
}

/* ================= link para que la persona complete sus datos ================= */
async function estadoPedido(pid) {
  const el = $("#pedido-estado"); if (!el) return;
  const { data } = await sb.from("pedidos_datos").select("created_at, completado_en, vence").eq("persona_id", pid).order("created_at", { ascending: false }).limit(1);
  const x = data && data[0]; if (!el.isConnected) return;
  el.innerHTML = !x ? "Todavía no se le mandó el link." : x.completado_en ? `<span class="chip ok">Completó sus datos el ${fecha(x.completado_en.slice(0, 10))}</span>`
    : `Link generado el ${fecha(x.created_at.slice(0, 10))} · todavía no lo completó${new Date(x.vence) < new Date() ? " (venció)" : ""}.`;
}
async function pedirDatos(pid) {
  const p = S.personas.get(+pid); if (!p) return;
  const token = await rpc("crear_pedido_datos", { p_persona: p.id }); if (!token || token === true) return;
  const link = new URL("datos.html?t=" + token, PORTAL_URL).href;
  const n0 = (p.nombre.split(",")[1] || p.nombre).trim().split(" ")[0] || "";
  const nombre = n0.charAt(0).toUpperCase() + n0.slice(1).toLowerCase();
  const msg = `¡Hola ${nombre}! Te escribimos de ${S.cfg.nombre || "la inmobiliaria"}. Para tener tus datos al día${p.tipo === "propietario" ? " (incluida la cuenta donde te transferimos los alquileres)" : ""} y entrar al portal de clientes, completá este formulario: ${link}\nEs personal, no lo compartas. ¡Gracias!`;
  copiar(msg);
  if (wa(p.telefono)) { window.open(waMensaje(p.telefono, msg), "_blank", "noopener"); toast("Se abrió WhatsApp con el mensaje (también quedó copiado)"); }
  else toast("No tiene celular cargado: el mensaje quedó copiado para pegarlo donde quieras");
  estadoPedido(p.id);
  if (S.pedidos && !S.pedidos.has(p.id)) S.pedidos.set(p.id, { persona_id: p.id, created_at: new Date().toISOString() });
  const b = document.querySelector(`tr [data-pedirdatos="${p.id}"]`); if (b) b.textContent = "Volver a pedir";
}

/* ================= leer muchos comprobantes de una vez ================= */
const tokensNombre = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !["del", "los", "las"].includes(w));
function propietarioDe(r) {
  const props = [...S.personas.values()].filter((p) => p.tipo === "propietario");
  const cbu = (r.cbu || "").replace(/\D/g, ""), alias = (r.alias || "").toLowerCase();
  const ya = props.find((p) => (cbu && (p.cbu || "").replace(/\D/g, "") === cbu) || (alias && (p.alias || "").toLowerCase() === alias));
  if (ya) return { p: ya, ya: true };
  const t = new Set(tokensNombre(r.titular)); if (!t.size) return {};
  const cands = props.map((p) => { const pt = tokensNombre(p.nombre), ap = tokensNombre(p.nombre.split(",")[0]); const n = pt.filter((w) => t.has(w)).length; return { p, n, ap: ap.some((w) => t.has(w)) }; })
    .filter((x) => x.n >= 2 || (x.n === 1 && x.ap)).sort((a, b) => b.n - a.n);
  if (!cands.length || (cands[1] && cands[1].n === cands[0].n)) return {};
  return { p: cands[0].p, seguro: cands[0].n >= 2 };
}
function modalLeerComprobantes() {
  abrirModal(`<div class="mh"><div><h2>Leer comprobantes</h2><div class="muted">Elegí varias capturas de transferencias hechas a propietarios (por ejemplo, las que mandan los inquilinos por WhatsApp). Se leen en esta computadora, se busca a qué propietario corresponde cada una por el titular y se completan los CBU y alias que falten.</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
    <div class="ocr-zona" id="lc-zona"><div><b>Elegí o arrastrá las imágenes</b><div class="muted">Podés elegir muchas a la vez. Los PDF no se pueden leer.</div></div><label class="btn small primary">Elegir imágenes<input type="file" id="lc-archivos" accept="image/*" multiple hidden></label></div>
    <div id="lc-res"></div>`, true);
}
async function leerComprobantes(files) {
  const res = $("#lc-res"); if (!res) return;
  const imgs = [...files].filter((f) => f.type.startsWith("image/")); if (!imgs.length) { toast("Elegí imágenes (capturas o fotos)", "bad"); return; }
  const props = [...S.personas.values()].filter((p) => p.tipo === "propietario").sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  S.lc = imgs.map((f, i) => ({ i, f, url: URL.createObjectURL(f), estado: "espera" }));
  const fila = (x) => {
    if (x.estado !== "listo") return `<tr><td><img class="lc-img" src="${x.url}" alt=""></td><td colspan="4" class="muted">${x.estado === "leyendo" ? "Leyendo…" : x.estado === "error" ? esc(x.error) : "En espera"}</td></tr>`;
    const r = x.r, sel = x.prop?.p?.id;
    const falta = x.prop?.p && !(x.prop.p.cbu || "").trim() && !(x.prop.p.alias || "").trim();
    return `<tr data-lc="${x.i}"><td><a href="${x.url}" target="_blank" rel="noopener"><img class="lc-img" src="${x.url}" alt="Comprobante ${x.i + 1}"></a></td>
      <td class="lc-datos"><label>Titular<input type="text" data-k="titular" value="${esc(r.titular)}"></label><label>CBU / CVU<input type="text" data-k="cbu" value="${esc(r.cbu)}"></label><label>Alias<input type="text" data-k="alias" value="${esc(r.alias)}"></label><label>Banco<input type="text" data-k="banco" value="${esc(r.banco)}"></label>
        ${!r.seguro && (r.opciones || []).length > 1 ? `<div class="error">No estoy seguro de cuál es la cuenta de quien recibe: revisalo.</div>` : ""}
        ${(r.opciones || []).filter((o) => (o.cbu || o.alias) !== (r.cbu || r.alias)).map((o) => `<button type="button" class="btn small lc-otra" data-lcotra="${x.i}|${r.opciones.indexOf(o)}">Usar la otra cuenta: ${esc(o.titular || "")} ${esc(o.alias || "…" + (o.cbu || "").slice(-6))}</button>`).join("")}
        ${r.cbu && !r.cbuOk ? `<div class="error">Revisá el CBU contra la imagen.</div>` : ""}${!r.cbu && !r.alias ? `<div class="error">No se encontró CBU ni alias.</div>` : ""}</td>
      <td><select data-k="prop"><option value="">— Elegí el propietario —</option>${props.map((p) => `<option value="${p.id}" ${p.id === sel ? "selected" : ""}>${esc(p.nombre)}${p.cbu || p.alias ? " ✓" : ""}</option>`).join("")}</select>
        <div class="muted lc-nota">${x.prop?.ya ? "Ya tiene esta cuenta cargada." : x.prop?.seguro ? "Coincide con el titular." : x.prop?.p ? "Coincide solo el apellido: revisalo." : "No encontré a quién corresponde."}</div></td>
      <td><label class="check"><input type="checkbox" data-k="ok" ${falta && x.prop?.seguro && r.seguro !== false && (r.cbu || r.alias) ? "checked" : ""}> Guardar</label></td></tr>`;
  };
  const pintar = () => {
    if (!$("#lc-res")) return;
    const hechos = S.lc.filter((x) => x.estado === "listo" || x.estado === "error").length;
    $("#lc-res").innerHTML = `<p class="muted">${hechos < S.lc.length ? `Leyendo ${hechos + 1} de ${S.lc.length}…` : `Listo: ${S.lc.length} comprobantes. Revisá cada fila, corregí lo que haga falta y tocá Guardar.`}</p>
      <div class="tw"><table class="lc"><thead><tr><th>Imagen</th><th>Datos leídos</th><th>Propietario</th><th></th></tr></thead><tbody>${S.lc.map(fila).join("")}</tbody></table></div>
      ${hechos === S.lc.length ? `<div class="row"><button class="btn primary" data-a="lc-guardar">Guardar los marcados</button><span class="muted">Solo se completan los datos que el propietario no tiene cargados.</span></div>` : ""}`;
  };
  pintar();
  const { leerComprobante } = await import("./comprobante-ocr.js?v=202612301053");
  const nombresProp = props.map((p) => p.nombre);
  for (const x of S.lc) {
    if (!$("#lc-res")) return;
    x.estado = "leyendo"; pintar();
    try {
      x.r = await leerComprobante(x.f, null, nombresProp);
      // si el comprobante tiene varias cuentas, se queda con la que coincide con un propietario
      const conProp = (x.r.opciones || []).map((o) => ({ o, m: propietarioDe(o) })).find((z) => z.m.p && (z.m.seguro || z.m.ya));
      if (conProp && (conProp.o.cbu || conProp.o.alias) !== (x.r.cbu || x.r.alias)) Object.assign(x.r, { cbu: conProp.o.cbu, alias: conProp.o.alias, titular: conProp.o.titular, banco: conProp.o.banco, cbuOk: conProp.o.cbuOk, seguro: true });
      x.prop = propietarioDe(x.r); x.estado = "listo";
    }
    catch (e) { x.estado = "error"; x.error = mensajeError(e); }
    // conservar lo que ya se editó en filas anteriores
    pintarConEdiciones(pintar);
  }
}
function pintarConEdiciones(pintar) {
  const ed = [...document.querySelectorAll("#lc-res tr[data-lc]")].map((tr) => [tr.dataset.lc, Object.fromEntries([...tr.querySelectorAll("[data-k]")].map((e) => [e.dataset.k, e.type === "checkbox" ? e.checked : e.value]))]);
  pintar();
  for (const [i, v] of ed) { const tr = document.querySelector(`#lc-res tr[data-lc="${i}"]`); if (!tr) continue; for (const e of tr.querySelectorAll("[data-k]")) if (e.dataset.k in v) { if (e.type === "checkbox") e.checked = v[e.dataset.k]; else e.value = v[e.dataset.k]; } }
}
async function guardarComprobantesLeidos() {
  let n = 0, saltados = 0;
  for (const tr of document.querySelectorAll("#lc-res tr[data-lc]")) {
    const v = Object.fromEntries([...tr.querySelectorAll("[data-k]")].map((e) => [e.dataset.k, e.type === "checkbox" ? e.checked : e.value.trim()]));
    if (!v.ok) continue;
    const p = S.personas.get(+v.prop); if (!p) { saltados++; continue; }
    const cambios = {};
    const cbu = v.cbu.replace(/\D/g, "");
    if (cbu.length === 22 && !(p.cbu || "").trim()) cambios.cbu = cbu;
    if (v.alias && !(p.alias || "").trim()) cambios.alias = v.alias.toLowerCase();
    if (v.banco && !(p.banco || "").trim()) cambios.banco = v.banco;
    if (v.titular && !(p.titular || "").trim()) cambios.titular = v.titular;
    if (!Object.keys(cambios).length) { saltados++; continue; }
    const { error } = await sb.from("personas").update(cambios).eq("id", p.id);
    if (error) { toast(mensajeError(error), "bad"); return; }
    Object.assign(p, cambios); n++;
  }
  for (const x of S.lc || []) URL.revokeObjectURL(x.url);
  S.lc = null; cerrarModal(); render();
  toast(`Se completaron los datos de ${n} propietario${n === 1 ? "" : "s"}${saltados ? ` (${saltados} sin cambios: ya tenían esos datos o faltaba elegir el propietario)` : ""}`);
}
document.addEventListener("change", (e) => { if (e.target.id === "lc-archivos" && e.target.files.length) { leerComprobantes(e.target.files); } });
document.addEventListener("dragover", (e) => { const z = e.target.closest?.("#lc-zona"); if (z) { e.preventDefault(); z.classList.add("sobre"); } });
document.addEventListener("drop", (e) => { const z = e.target.closest?.("#lc-zona"); if (!z) return; e.preventDefault(); z.classList.remove("sobre"); leerComprobantes(e.dataTransfer.files); });

/* ================= leer datos bancarios de un comprobante ================= */
async function ocrPersona(file) {
  const res = $("#pe-ocr-res"), f = $("#f-persona"); if (!res || !f) return;
  res.innerHTML = `<span class="muted">Leyendo el comprobante…</span>`;
  try {
    const { leerComprobante } = await import("./comprobante-ocr.js?v=202612301053");
    const r = await leerComprobante(file, (p) => { if (res.isConnected) res.innerHTML = `<span class="muted">Leyendo el comprobante… ${p}%</span>`; }, [f.elements.nombre?.value || ""]);
    S.ocrOpc = r.opciones || [];
    const campos = [["cbu", "CBU / CVU", r.cbu], ["alias", "Alias", r.alias], ["titular", "Titular", r.titular], ["banco", "Banco", r.banco]];
    const hechos = [], distintos = [];
    for (const [k, l, v] of campos) {
      if (!v) continue; const inp = f.elements[k]; if (!inp) continue;
      const actual = inp.value.trim();
      if (!actual) { inp.value = v; inp.classList.add("ocr-nuevo"); hechos.push(`${l}: <b>${esc(v)}</b>`); }
      else if (actual.replace(/\s/g, "").toLowerCase() !== v.replace(/\s/g, "").toLowerCase()) distintos.push(`${l}: el comprobante dice <b>${esc(v)}</b> <button type="button" class="link" data-ocrusar="${k}" data-v="${esc(v)}">Usar este</button>`);
    }
    const aviso = r.cbu && !r.cbuOk ? `<div class="error">Ojo: el CBU leído no da bien los dígitos de control; revisalo contra la imagen.</div>` : "";
    const nombre = r.titular && f.elements.nombre && !similares(r.titular, f.elements.nombre.value) ? `<div class="muted">El titular del comprobante (${esc(r.titular)}) no coincide con el nombre del propietario: confirmá que sea su cuenta.</div>` : "";
    res.innerHTML = (hechos.length ? `<div class="banner ok-b">Completé ${hechos.join(" · ")}. Revisalo y tocá <b>Guardar</b>.</div>` : distintos.length ? "" : `<div class="banner">No encontré CBU ni alias en la imagen. Probá con una captura más nítida.</div>`)
      + (distintos.length ? `<div class="muted">${distintos.join("<br>")}</div>` : "") + aviso + nombre + otrasCuentas(r);
  } catch (e) { res.innerHTML = `<div class="error">${esc(mensajeError(e))}</div>`; }
}
// otras cuentas que aparecen en el comprobante (por ejemplo, la de quien transfirió), para elegir la correcta
function otrasCuentas(r) {
  const otras = (r.opciones || []).map((o, i) => [o, i]).filter(([o]) => (o.cbu || o.alias) !== (r.cbu || r.alias));
  if (!otras.length) return "";
  return `<div class="ocr-otras">${r.seguro ? "En el comprobante también aparece otra cuenta (la de quien transfirió):" : "<b>No estoy seguro de cuál es la cuenta de quien recibe.</b> Elegí la del propietario:"}
    ${otras.map(([o, i]) => `<button type="button" class="btn small" data-ocrcuenta="${i}">Usar ${esc(o.titular || "cuenta")} · ${esc(o.alias || "…" + (o.cbu || "").slice(-6))}${o.rol === "origen" ? " (figura como origen)" : ""}</button>`).join(" ")}</div>`;
}
function similares(a, b) {
  const t = (s) => new Set(String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2));
  const A = t(a), B = t(b); let n = 0; for (const w of A) if (B.has(w)) n++; return n >= 1;
}
document.addEventListener("change", (e) => { if (e.target.id === "pe-ocr" && e.target.files[0]) { ocrPersona(e.target.files[0]); e.target.value = ""; } });
document.addEventListener("paste", (e) => {
  if (!$("#pe-ocr-zona")) return;
  const it = [...(e.clipboardData?.items || [])].find((i) => i.type.startsWith("image/"));
  if (it) { e.preventDefault(); ocrPersona(it.getAsFile()); }
});
document.addEventListener("dragover", (e) => { const z = e.target.closest?.("#pe-ocr-zona"); if (z) { e.preventDefault(); z.classList.add("sobre"); } });
document.addEventListener("dragleave", (e) => { e.target.closest?.("#pe-ocr-zona")?.classList.remove("sobre"); });
document.addEventListener("drop", (e) => { const z = e.target.closest?.("#pe-ocr-zona"); if (!z) return; e.preventDefault(); z.classList.remove("sobre"); const fl = [...e.dataTransfer.files].find((x) => x.type.startsWith("image/")); if (fl) ocrPersona(fl); });

/* ================= eventos ================= */
document.addEventListener("click", async (ev) => {
  const el = ev.target.closest("button,[data-vista],[data-ficha],[data-dia],[data-persona],a"); if (!el) return;
  const d = el.dataset;
  const confirmar = (texto) => { if (d.confirmado === "1") return true; d.confirmado = "1"; el.dataset.txt = el.textContent; el.textContent = texto || "¿Confirmar?"; setTimeout(() => { if (el.isConnected) { d.confirmado = ""; el.textContent = el.dataset.txt; } }, 4000); return false; };
  try {
    if (d.vista) { S.view = d.vista; if (d.filtro) S.filtro = d.filtro; S.q = ""; S.limite = 150; cerrarModal(); render(); scrollTo(0, 0); if (S.view === "config") mostrarNumeracion(); return; }
    if (d.filtro) { S.filtro = d.filtro; S.limite = 150; render(); return; }
    if (d.orden) { S.orden = d.orden; try { localStorage.setItem("orden", d.orden); } catch {} render(); return; }
    if (d.lcotra) {
      const [i, k] = d.lcotra.split("|").map(Number), x = (S.lc || [])[i], o = x?.r?.opciones?.[k]; if (!o) return;
      const tr = document.querySelector(`#lc-res tr[data-lc="${i}"]`);
      for (const c of ["cbu", "alias", "titular", "banco"]) { const e = tr?.querySelector(`[data-k="${c}"]`); if (e) e.value = o[c] || ""; }
      const m = propietarioDe(o); if (m.p && tr) tr.querySelector('[data-k="prop"]').value = m.p.id;
      el.remove(); return;
    }
    if (d.a === "leer-comprobantes") { modalLeerComprobantes(); return; }
    if (d.a === "lc-guardar") { el.disabled = true; await guardarComprobantesLeidos(); return; }
    if (d.pedirdatos) { await pedirDatos(d.pedirdatos); return; }
    if (d.a === "calidad") { S.calidad = !S.calidad; S.soloFaltan = false; S.limite = 150; render(); scrollTo(0, 0); return; }
    if (d.calrol) { S.cal.rol = d.calrol; S.limite = 150; render(); return; }
    if (d.calfiltro) { S.cal.filtro = d.calfiltro; S.limite = 150; render(); return; }
    if (d.calfix) {
      const { error } = await sb.from("personas").update({ telefono: d.v }).eq("id", +d.calfix); if (error) throw error;
      const p = S.personas.get(+d.calfix); if (p) p.telefono = d.v; render(); toast(`Celular guardado: ${fmtCel(d.v)}`); return;
    }
    if (d.a === "cal-fix-todos") {
      const xs = corregiblesFormato(calidadActual()); if (!xs.length) return;
      abrirModal(`<div class="mh"><div><h2>Corregir el formato de ${xs.length} celulares</h2><div class="muted">Son los mismos números, solo se escriben igual para todos: código de área y número, sin 0, sin 15, sin espacios ni guiones.</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
        <div class="tw"><table><thead><tr><th>Persona</th><th>Antes</th><th>Queda</th></tr></thead><tbody>${xs.slice(0, 12).map((x) => `<tr><td>${esc(x.nombre)}</td><td class="mono">${esc(x.antes)}</td><td class="mono">${esc(fmtCel(x.cel))}</td></tr>`).join("")}</tbody></table></div>
        ${xs.length > 12 ? `<p class="muted">… y ${xs.length - 12} más.</p>` : ""}<div class="row"><button class="btn primary" data-a="cal-fix-ok">Corregir los ${xs.length}</button><button class="btn" data-cerrar>Cancelar</button></div>`); return;
    }
    if (d.a === "cal-fix-ok") {
      const xs = corregiblesFormato(calidadActual()); el.disabled = true; let n = 0;
      for (const x of xs) { el.textContent = `Guardando ${++n} de ${xs.length}…`; const { error } = await sb.from("personas").update({ telefono: x.cel }).eq("id", x.id); if (error) throw error; const p = S.personas.get(x.id); if (p) p.telefono = x.cel; }
      cerrarModal(); render(); toast(`Listo: ${xs.length} celulares con el formato correcto`); return;
    }
    if (d.a === "cal-csv") {
      const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csvCalidad(calidadActual())], { type: "text/csv;charset=utf-8" }));
      a.download = `control-de-datos-${isoHoy()}.csv`; document.body.appendChild(a); a.click(); a.remove(); return;
    }
    if (d.a === "solo-faltan") { S.soloFaltan = !S.soloFaltan; S.limite = 150; render(); return; }
    if (d.tipo) { S.tipoPersona = d.tipo; S.limite = 150; render(); return; }
    if (d.a === "mas") { S.limite += 150; render(); return; }
    if (d.a === "refrescar") { await cargarEnvios(); render(); toast("Actualizado"); return; }
    if (d.a === "tema") { alternarTema(); persoTema(); renderNav(); return; }
    if (d.a === "web-flotante") { alternarFlotante(); return; }
    if (d.a === "intercom") { alternarIntercom(); return; }
    if (d.a === "personalizar") { abrirPersonalizar(VISTAS, renderNav); return; }
    if (d.a === "mi-clave") { abrirModal(`<div class="mh"><h2>Cambiar mi clave</h2><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
      <form class="form" id="f-miclave"><label>Clave nueva<input type="password" name="c1" minlength="6" required autocomplete="new-password"></label><label>Repetir clave nueva<input type="password" name="c2" minlength="6" required autocomplete="new-password"></label>
      <div class="full row"><button class="btn primary" type="submit">Guardar clave</button><button class="btn" type="button" data-cerrar>Cancelar</button></div></form>`); return; }
    if (d.a === "salir") { salirPerso(); await sb.auth.signOut(); location.reload(); return; }
    if (d.a === "nuevo-contrato") { abrirNuevo(); return; }
    if (d.renovar) { abrirRenovacion(d.renovar); return; }
    if (d.ncunavez !== undefined) { $("#nc-unavez").insertAdjacentHTML("beforeend", filaConceptoNuevo({ propietario: 0 }, "nc-unavez")); $("#nc-unavez").lastElementChild.querySelector("input").focus(); return; }
    if (d.ncconcepto !== undefined) { $("#nc-conceptos").insertAdjacentHTML("beforeend", filaConceptoNuevo({ nombre: d.ncconcepto })); const r = $("#nc-conceptos").lastElementChild; r.querySelector(d.ncconcepto ? '[data-c="monto"]' : "input").focus(); nuevoResumen(); return; }
    if (d.depositoIgual !== undefined) { const f = $("#f-nuevo"); f.deposito.value = f.monto_base.value; nuevoResumen(); return; }
    if (d.a === "nueva-persona") { modalPersona(null); return; }
    if (d.a === "mov-nuevo") { abrirModal(`<div class="mh"><h2>Nuevo movimiento de caja</h2><button class="x" data-cerrar aria-label="Cerrar">×</button></div><form class="form" id="f-mov"><label>Tipo<select id="mv-tipo" name="tipo"><option value="ingreso">Ingreso</option><option value="egreso">Egreso</option></select></label><label>Fecha<input type="date" id="mv-fecha" name="fecha" value="${S.cajaDia}" required></label><label class="full">Concepto<input type="text" id="mv-concepto" name="concepto" required autofocus></label><label>Monto<input type="number" step="0.01" id="mv-monto" name="monto" required></label><label>Medio<select id="mv-medio" name="medio">${MEDIOS.map((m) => `<option>${m}</option>`).join("")}</select></label><div class="full row"><button class="btn primary" type="submit">Guardar</button></div></form>`); return; }
    if (d.ocrcuenta !== undefined && $("#f-persona")) {
      const o = (S.ocrOpc || [])[+d.ocrcuenta], f = $("#f-persona"); if (!o) return;
      for (const k of ["cbu", "alias", "titular", "banco"]) if (f.elements[k]) { f.elements[k].value = o[k] || ""; f.elements[k].classList.add("ocr-nuevo"); }
      toast("Se cambió la cuenta: revisala y tocá Guardar"); return;
    }
    if (d.ocrusar) { const inp = $("#f-persona")?.elements[d.ocrusar]; if (inp) { inp.value = d.v; inp.classList.add("ocr-nuevo"); el.replaceWith(document.createTextNode("✓")); } return; }
    if (d.a === "descargar-copia") { descargarCopia(el); return; }
    if (d.a === "numeracion") { const n = await rpc("ver_numeracion", {}); abrirModal(`<div class="mh"><h2>Numeración</h2><button class="x" data-cerrar aria-label="Cerrar">×</button></div><form class="form" id="f-num"><label>Próximo recibo<input type="number" min="1" id="nu-rec" name="rec" value="${n?.recibo || 1}"></label><label>Próxima liquidación<input type="number" min="1" id="nu-liq" name="liq" value="${n?.liquidacion || 1}"></label><p class="full muted" style="margin:0">Usalo para continuar la numeración que venían usando en SPOT. No pongas un número ya usado.</p><div class="full row"><button class="btn primary" type="submit">Guardar</button></div></form>`); return; }
    if (d.a === "nuevo-staff") { abrirModal(`<div class="mh"><h2>Sumar persona al equipo</h2><button class="x" data-cerrar aria-label="Cerrar">×</button></div><form class="form" id="f-staff"><label>Nombre<input type="text" id="st-nombre" name="nombre" required></label><label>Usuario<input type="text" id="st-email" name="email" required autocomplete="off" autocapitalize="none" placeholder="Ej.: lucia (sin espacios)"><span class="muted">No hace falta email. Si prefieren, pueden poner un email.</span></label><label>Rol<select id="st-rol" name="rol"><option value="operador">Operador (cobra, aprueba, liquida)</option><option value="admin">Administrador (además configura y gestiona el equipo)</option></select></label><div class="full row"><button class="btn primary" type="submit">Crear usuario</button></div><div class="full" id="st-res"></div></form>`); return; }
    if (d.contrato) { abrirContrato(d.contrato); return; }
    if (d.ficha) { fichaTab = "cuenta"; await abrirFicha(d.ficha); return; }
    if (d.garver) { await modalGarante(d.garver); return; }
    if (d.dniimprimir) { await modalDnis(d.dniimprimir); return; }
    if (d.dnigirar != null || d.dniajustar != null || d.dnioriginal != null || d.dniaplicar != null || d.dniaccion) { await accionDni(d); return; }
    if (d.garlink) { await linkGaranteContrato(d.garlink); return; }
    if (d.garasig) { modalAsignarGarante(d.garasig); return; }
    if (d.garasignar) { const [gid, cid] = d.garasignar.split("|"); const { error } = await sb.from("garantes").update({ contrato_id: +cid, revisado: true }).eq("id", gid);
      if (error) { toast(mensajeError(error), "bad"); return; } const g = S.garantes.find((x) => x.id === gid); if (g) { g.contrato_id = +cid; g.revisado = true; }
      toast("Garante asignado"); fichaTab = "garantes"; await abrirFicha(cid); return; }
    if (d.garborrar) { if (!confirmar("¿Borrar? Tocá de nuevo")) return; const g = S.garantes.find((x) => x.id === d.garborrar);
      const { error } = await sb.from("garantes").delete().eq("id", d.garborrar); if (error) { toast(mensajeError(error), "bad"); return; }
      if (g && (g.fotos || []).length) await sb.storage.from("documentos").remove(g.fotos.map((f) => f.path));
      S.garantes = S.garantes.filter((x) => x.id !== d.garborrar); toast("Garante borrado"); cerrarModal(); render(); return; }
    if (d.a === "garante-copiar") { copiar(LINK_GARANTE()); toast("Link copiado: " + LINK_GARANTE()); return; }
    if (d.a === "garante-wa") { const m = mensajeLinkGarante(LINK_GARANTE()); copiar(m); window.open("https://wa.me/?text=" + encodeURIComponent(m), "_blank", "noopener"); return; }
    if (d.fichatab) { fichaTab = d.fichatab; await abrirFicha(d.id); return; }
    if (d.persona) { modalPersona(d.persona); return; }
    if (d.administrar) { const [cid, si] = d.administrar.split("|"), c = S.contratos.get(+cid);
      if (si === "0") { const gs = (S.cg.get(c.id) || []).filter((g) => !g.anulado), hasta = gs.filter((g) => +g.saldo < +g.monto).map((g) => g.periodo).sort().pop() || ymDe(c.inicio);
        const pend = [...new Set(gs.filter((g) => g.periodo > hasta && +g.saldo === +g.monto).map((g) => g.periodo))].sort().map((p) => ({ p }));
        if (!confirm(`¿Dejar de administrar ${c.direccion}?\n\nSe deja de cobrar mes a mes: no figura en deudas, morosos, aumentos ni boletas.${pend.length ? `\nSe borran los períodos sin cobrar (${pend.map((x) => periodo(x.p)).join(", ")}).` : ""}\nLos recibos ya hechos quedan igual.`)) return; }
      if (await rpc("marcar_administrado", { p_contrato: +cid, p_administrado: si === "1" }, si === "1" ? "Listo: el contrato se vuelve a cobrar todos los meses" : "Listo: el contrato quedó como «solo contrato»")) { await cargarTodo(); render(); }
      return; }
    if (d.renorapida) { modalRenovacionRapida(+d.renorapida); return; }
    if (d.cobrar) { abrirPlanilla(d.cobrar); return; }
    if (d.planilla) { abrirPlanilla(d.planilla); return; }
    if (d.liqprop) { abrirLiqProp(d.liqprop, d.liqmon); return; }
    if (d.lpmon) { S.lpMon = d.lpmon; render(); return; }
    if (d.plmon) { S.pl.mon = d.plmon; render(); return; }
    if (d.borrarcargo) { const g = [...S.cg.values()].flat().find((x) => x.id === +d.borrarcargo);
      if (!confirmar("¿Borrar?")) return;
      if (await rpc("borrar_cargo", { p_cargo: +d.borrarcargo }, "Renglón borrado")) await recargar(); return; }
    if (d.excluiritem) { if (!confirmar("¿Sacar?")) return;
      if (await rpc("excluir_item_liquidacion", { p_item: +d.excluiritem }, "Renglón quitado de la liquidación")) await recargar(); return; }
    if (d.volver !== undefined) { S.view = (S.view === "planilla" && S.pl?.volver && S.pl.volver !== "planilla") ? S.pl.volver : S.view === "liqprop" ? (S.lpVolver || (S.movil ? "m-buscar" : "contratos")) : S.movil ? "cobrar" : "contratos"; render(); return; }
    if (d.pltab) { S.plTab = d.pltab; render(); return; }
    if (d.dtab) { tabDocumentos(d.dtab); render(); return; }
    if (d.docren) { docRenovacion(ctxDocs(), S.contratos.get(+d.docren)); S.view = "documentos"; cerrarModal(); render(); scrollTo(0, 0); return; }
    if (d.adelantar || d.atrasar) { const r = await rpc(d.adelantar ? "adelantar_periodo" : "atrasar_periodo", { p_contrato: +(d.adelantar || d.atrasar) }); if (r) { await recargar(`Período generado hasta ${periodo(r)}`); } return; }
    if (d.conceptoNuevo) { modalConceptoFijo(d.conceptoNuevo); return; }
    if (d.conceptoEditar) { modalConceptoFijo(S.pl.cid, d.conceptoEditar); return; }
    if (d.conceptoBaja) { if (!confirmar("¿Dar de baja?")) return; const { error } = await sb.from("conceptos_fijos").update({ activo: false }).eq("id", +d.conceptoBaja); if (error) throw error; await recargar("Concepto dado de baja. Se quitó de los meses sin cobrar."); return; }
    if (d.adelanto) { abrirModal(`<div class="mh"><h2>Adelantar pago a ${esc(P(+d.adelanto).nombre)}</h2><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
      <form class="form" id="f-adelanto" data-pid="${d.adelanto}"><label>Importe<input type="number" step="0.01" min="0.01" id="ad-monto" name="monto" required autofocus></label><label>Fecha<input type="date" id="ad-fecha" name="fecha" value="${isoHoy()}"></label>
      <label>Concepto<input type="text" id="ad-concepto" name="concepto" value="A cuenta"></label><label>Medio<select id="ad-medio" name="medio">${MEDIOS.map((m) => `<option ${m === "Transferencia" ? "selected" : ""}>${m}</option>`).join("")}</select></label>
      <p class="full muted" style="margin:0">Se descuenta en la próxima liquidación de este propietario.</p><div class="full row"><button class="btn primary" type="submit">Registrar adelanto</button></div></form>`); return; }
    if (d.addparticular !== undefined) { const box = $("#lp-particulares .filas"); box.insertAdjacentHTML("beforeend", filaParticular()); box.lastElementChild.querySelector("input").focus(); liqPropTotal(); return; }
    if (d.guardarparticular !== undefined) {
      const f = $("#f-planilla"), ks = leerConceptos(f); if (!ks.length) { toast("Completá el concepto y el importe", "bad"); return; }
      const c = S.contratos.get(+f.dataset.cid), mon = f.dataset.mon !== monC(c) ? f.dataset.mon : null;
      for (const k of ks) { const id = await rpc("agregar_cargo_particular", { p_contrato: c.id, p_descripcion: k.concepto, p_monto: k.monto, p_inquilino: k.inquilino, p_propietario: k.propietario, p_admin: k.admin, p_periodo: ymHoy(), p_moneda: mon }); if (!id) return; }
      S.plTab = "planilla"; await recargar(ks.length === 1 ? "Concepto guardado en la planilla" : `${ks.length} conceptos guardados en la planilla`); return; }
    if (d.addconcepto) { const box = $(`#${d.addconcepto}-conceptos .filas`); box.insertAdjacentHTML("beforeend", filaConcepto()); box.lastElementChild.querySelector("input").focus(); planillaTotal(); return; }
    if (d.quitarconcepto !== undefined) { el.closest(".concepto-fila").remove(); planillaTotal(); liqPropTotal(); nuevoResumen(); return; }
    if (d.aprobar) { const e = S.envios.find((x) => x.id === +d.aprobar); abrirPlanilla(e.contrato_id, e.id); return; }
    if (d.rechazar) { modalRechazar(d.rechazar); return; }
    if (d.servicios) { if (await rpc("revisar_servicios", { p_envio: +d.servicios }, "Revisado. Le avisamos al propietario.")) await recargar(); return; }
    if (d.archivo) { await verArchivo(d.archivo); return; }
    if (d.recibo) { modalRecibo(d.recibo); return; }
    if (d.editcargo) { modalEditarCargo(+d.editcargo); return; }
    if (d.recibosinq) { modalRecibosInquilino(+d.recibosinq); return; }
    if (d.liqsprop) { modalLiqsPropietario(+d.liqsprop); return; }
    if (d.borrarrecibo) { if (!confirmar("¿Seguro? Tocá de nuevo")) return; const pg = S.pagosById.get(+d.borrarrecibo);
      if (await rpc("anular_pago", { p_pago: +d.borrarrecibo }, `Recibo N° ${pad5(pg?.recibo_nro)} eliminado. Al volver a cobrarlo sale con el mismo número.`)) { await cargarTodo(); render(); modalRecibosInquilino(+d.pid); } return; }
    if (d.borrarliq) { if (!confirmar("¿Seguro? Tocá de nuevo")) return; const l = S.liqs.find((x) => x.id === +d.borrarliq);
      if (await rpc("anular_liquidacion", { p_liq: +d.borrarliq }, `Liquidación N° ${pad5(l?.nro)} eliminada`)) { await cargarTodo(); render(); modalLiqsPropietario(+d.pid); } return; }
    if (d.mrecibos) { const c = S.contratos.get(+d.mrecibos); if (c) abrirModal(htmlRecibos(c, pgDe(c).slice().sort((a, b) => b.recibo_nro - a.recibo_nro), { money: (n) => money(n, c), fecha, periodo, pad5 })); return; }
    if (d.a === "version-completa") { elegirVersion("completa"); return; }
    if (d.a === "version-movil") { elegirVersion("movil"); return; }
    if (d.recibopdf || d.reciboimp) { const { p, c } = buscarPago(d.recibopdf || d.reciboimp); const r = pdfRecibo(S.cfg, { direccion: c.direccion, inquilino: inq(c), carpeta: c.carpeta, propietario: P(c.propietario_id).nombre, propietario_doc: P(c.propietario_id).dni, moneda: c.moneda }, p); if (d.reciboimp) imprimirPdf(r.doc); else r.doc.save(r.nombre); return; }
    if (d.recibotxt) { const { p, c } = buscarPago(d.recibotxt); copiar(msgRecibo(p, c)); return; }
    if (d.copiarlink) { copiar(d.copiarlink); return; }
    if (d.copiarliq) { const l = S.liqs.find((x) => x.id === +d.copiarliq) || S.ultLiq; if (l) copiar(msgLiq(l)); return; }
    if (d.abrirlink) { window.open(d.abrirlink, "_blank", "noopener"); return; }
    if (d.verliq) { modalVerLiq(d.verliq); return; }
    if (d.liqlink) { const l = S.liqs.find((x) => x.id === +d.liqlink); abrirModal(`<div class="mh"><div><h2>Liquidación N° ${l.nro}</h2><div class="muted">${esc(P(l.propietario_id).nombre)} · ${money(l.neto, l)}</div></div><button class="x" data-cerrar aria-label="Cerrar">×</button></div>
      <p>Mandale al propietario este link: ve y descarga la liquidación cuando quiera, sin cuenta.</p><div class="row">${botonesLinkLiq(l)}<button class="btn" data-abrirlink="${esc(linkComprobante(l.token))}">Ver cómo lo ve</button></div>`); return; }
    if (d.anularpago) { if (!confirmar("¿Anular el cobro?")) return; if (await rpc("anular_pago", { p_pago: +d.anularpago }, "Cobro anulado")) { cerrarModal(); await recargar(); } return; }
    if (d.ajustar) { modalAjuste(d.ajustar); return; }
    if (d.calcper) { const f = $("#f-ct"), c = S.contratos.get(+f.dataset.id), k = +d.calcper;
      const per = periodosDe(c, f.inicio.value, +f.cuotas.value, f.ajuste_meses.value, f.ajuste_desde.value), x = per[k - 1], ant = per[k - 2];
      const filas = [...document.querySelectorAll("#ct-periodos tr")], prevMonto = +filas[k - 2]?.querySelector(".ct-monto").value;
      if (!prevMonto) { toast("Primero tiene que estar el monto del período anterior", "bad"); return; }
      if (!S.indices) { toast("Todavía se están bajando los índices", "bad"); return; }
      // siempre desde el primer mes: alquiler inicial × índice acumulado desde el inicio (como la Calculadora de Alquileres)
      const dia = f.inicio.value.slice(8, 10), m1 = +filas[0]?.querySelector(".ct-monto").value || prevMonto;
      const t = calcularDesdeInicio(S.indices, f.indice.value, m1, f.inicio.value, +f.ajuste_meses.value || 12, x.desde + "-" + dia);
      const r = t.error ? t : { ...t, pct: Math.round((t.nuevo / prevMonto - 1) * 10000) / 100 };
      if (r.error) { toast(r.error, "bad"); return; }
      filas[k - 1].querySelector(".ct-monto").value = r.nuevo; ctPorcentajes();
      toast(`${money(r.nuevo, c)} (+${r.pct}%)${r.estimado ? " · estimado" : ""} — ${r.detalle}. Tocá Guardar cambios para confirmarlo.`); return; }
    if (d.aplicaraumento) { const c = S.contratos.get(+d.aplicaraumento), a = aumentoDe(c); if (!a?.calc || a.calc.error) { modalAjuste(c.id); return; }
      await guardarAumento(c, a, a.calc.nuevo, false); if (c.ajuste_revisar) await sb.from("contratos").update({ ajuste_revisar: false }).eq("id", c.id);
      await recargar(`Aumento aplicado: ${money(a.calc.nuevo, c)} desde ${periodo(a.p)}`); return; }
    if (d.a === "indices") { toast("Actualizando índices…"); await iniciarIndices(true); toast("Índices actualizados"); return; }
    if (d.a === "exportar-aumentos") { exportarAumentos(el); return; }
    if (d.a === "detalle-img") { await mostrarDetalleAPagar(); return; }
    if (d.a === "exportar-aumentos-pdf") { exportarAumentos(el, "pdf"); return; }
    if (d.a === "aumento-grupo") { modalGrupo(); return; }
    if (d.gaplicar !== undefined) { await aplicarGrupo(); return; }
    if (d.a === "calc-aumentos") { if (!S.indices) { toast("Todavía se están bajando los índices, probá en unos segundos", "bad"); return; } abrirModal(calculadoraHtml(S.calcAum || {})); return; }
    if (d.redondeo) { const { error } = await sb.from("config").update({ redondeo: d.redondeo }).eq("id", 1); if (error) throw error; S.cfg.redondeo = d.redondeo; render(); toast(d.redondeo === "exacto" ? "Aumentos sin redondear" : `Aumentos redondeados para ${d.redondeo} de a ${money(+S.cfg.redondeo_paso || 5000)}`); return; }
    if (d.redmonto) { const f = $("#f-ajuste"); if (!f) return; const [modo, paso] = d.redmonto.split("|"); const v0 = +f.monto.value || 0; if (!v0) return; f.monto.value = redondear(v0, modo, +paso); const ant = +f.dataset.ant; if (ant) f.pct.value = Math.round((+f.monto.value / ant - 1) * 10000) / 100; return; }
    if (d.aumimg) { const c = S.contratos.get(+d.aumimg), a = aumentoDe(c); if (!a?.calc || a.calc.error) return; await mostrarImagenAumento(c, { anterior: a.base, nuevo: a.calc.nuevo, pct: a.calc.pct, desde: a.p, estimado: a.calc.estimado, indiceMonto: a.calc.original || null }); return; }
    if (d.ajimg) { const aj = [...S.aj.values()].flat().find((x) => x.id === +d.ajimg); const c = aj && S.contratos.get(aj.contrato_id); if (!c) return; await mostrarImagenAumento(c, { anterior: +aj.monto_anterior, nuevo: +aj.monto, pct: aj.pct != null ? +aj.pct : (aj.monto / aj.monto_anterior - 1) * 100, desde: aj.desde, indiceMonto: aj.monto_indice != null ? +aj.monto_indice : null }); return; }
    if (d.ajcompartir) { const f = $("#f-ajuste"); const c = S.contratos.get(+d.ajcompartir); const monto = +f.monto.value, ant = +f.dataset.ant;
      if (!(monto > 0)) { toast("Cargá el nuevo alquiler", "bad"); return; }
      const pi = P(c.inquilino_id), nom = (pi.nombre || "").includes(",") ? pi.nombre.split(",").reverse().map((x) => x.trim()).join(" ") : pi.nombre;
      const ind = +f.dataset.indice || 0, desde = f.desde.value;
      const datos = { inquilino: nom, direccion: c.direccion, indice: c.indice, meses: c.ajuste_meses, anterior: ant, nuevo: monto, pct: (monto / ant - 1) * 100, desde, usd: esUSD(c), indiceMonto: ind || null, estimado: !!f.dataset.estimado,
        proximo: ymSumar(desde, +c.ajuste_meses || 12) <= ymDe(c.fin) ? ymSumar(desde, +c.ajuste_meses || 12) : null };
      const cv = await imagenAumento(datos, S.cfg); S.aumImg = { cv, tel: pi.telefono, texto: textoAumento(datos), nombre: "Aumento " + c.direccion };
      const box = $("#aj-img"); cv.style.cssText = "width:100%;height:auto;display:block";
      box.innerHTML = `<div class="row" style="flex-wrap:wrap;margin-top:12px"><button class="btn primary" data-aumacc="compartir">Compartir / WhatsApp</button><button class="btn" data-aumacc="copiar">Copiar imagen</button><button class="btn" data-aumacc="descargar">Descargar imagen</button></div><div class="doc-canvas" style="margin-top:10px"></div>`;
      box.querySelector(".doc-canvas").appendChild(cv); box.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (d.aumacc && S.aumImg) { await enviarImagen(S.aumImg.cv, d.aumacc, { tel: S.aumImg.tel, texto: S.aumImg.texto, nombre: S.aumImg.nombre, toast }); return; }
    if (d.calcimg !== undefined && S.calcRes) { const r = S.calcRes, ult = r.filas[r.filas.length - 1], prev = r.filas[r.filas.length - 2];
      const [quien, dir] = String(r.v.quien || "").split("·").map((x) => x.trim());
      const datos = { inquilino: quien || "", direccion: dir || "", indice: r.v.indice, meses: r.v.meses, anterior: prev.monto, nuevo: ult.monto, pct: ult.pct, desde: ult.desde.slice(0, 7), estimado: ult.estimado, indiceMonto: ult.original || null };
      const cv = await imagenAumento(datos, S.cfg); S.aumImg = { cv, texto: textoAumento(datos), nombre: "Aumento " + (dir || quien || "") };
      const box = $("#aum-cv"); if (box) { box.hidden = false; box.innerHTML = ""; cv.style.cssText = "width:100%;height:auto;display:block"; box.appendChild(cv);
        box.insertAdjacentHTML("beforebegin", `<div class="row" style="flex-wrap:wrap;margin-top:10px"><button class="btn primary" data-aumacc="compartir">Compartir / WhatsApp</button><button class="btn" data-aumacc="copiar">Copiar imagen</button><button class="btn" data-aumacc="descargar">Descargar imagen</button></div>`); el.remove(); }
      return; }
    if (d.a === "aplicar-listos") { const cur = ymHoy(); let n = 0;
      for (const c of S.contratos.values()) { if (!seCobra(c) || c.ajuste_revisar) continue; const a = aumentoDe(c);
        if (a && a.p === ymSumar(cur, 1) && a.calc && !a.calc.error && !a.calc.estimado && await guardarAumento(c, a, a.calc.nuevo, false)) n++; }
      await recargar(`Se aplicaron ${n} aumentos`); return; }
    if (d.anularajuste) { if (!confirmar()) return; const { error } = await sb.from("ajustes").update({ anulado: true }).eq("id", +d.anularajuste); if (error) throw error; toast("Ajuste anulado"); cerrarModal(); await recargar(); return; }
    if (d.bonificar || d.desbonificar) {
      const [cid, per] = (d.bonificar || d.desbonificar).split("|");
      const q = d.bonificar ? sb.from("punitorio_override").upsert({ contrato_id: +cid, periodo: per, monto: 0, motivo: "Bonificado" }) : sb.from("punitorio_override").delete().eq("contrato_id", +cid).eq("periodo", per);
      const { error } = await q; if (error) throw error; toast(d.bonificar ? "Punitorio bonificado. El inquilino ya lo ve en el portal." : "Bonificación quitada"); await cargarTodo(); await abrirFicha(cid); render(); return;
    }
    if (d.liquidar) { abrirLiqProp(d.liquidar); return; }
    if (d.liqpdf || d.liqimp) { const l = S.liqs.find((x) => x.id === +(d.liqpdf || d.liqimp)); const r = pdfLiquidacion(S.cfg, l, P(l.propietario_id)); if (d.liqimp) imprimirPdf(r.doc); else r.doc.save(r.nombre); return; }
    if (d.liqcomp) { const inp = document.createElement("input"); inp.type = "file"; inp.accept = ARCHIVOS_OK; inp.onchange = async () => { try { await subirComprobanteLiquidacion(S.liqs.find((x) => x.id === +d.liqcomp), inp.files[0]); toast("Comprobante subido. El propietario ya lo ve en el portal."); } catch (e) { toast(mensajeError(e), "bad"); } }; inp.click(); return; }
    if (d.liqanular) { if (!confirmar()) return; if (await rpc("anular_liquidacion", { p_liq: +d.liqanular }, "Liquidación anulada")) await recargar(); return; }
    if (d.dia) { S.cajaDia = d.dia; render(); return; }
    if (d.movanular) { if (!confirmar()) return; const { error } = await sb.from("caja_movimientos").update({ anulado: true }).eq("id", +d.movanular); if (error) throw error; await cargarCaja(); render(); return; }
    if (d.servfiltro) { S.servFiltro = d.servfiltro; render(); return; }
    if (d.servver) { modalServicios(d.servver); return; }
    if (d.servaviso) { const c = S.contratos.get(+d.servaviso); const w = wa(P(c.inquilino_id).telefono); copiar(avisoServicios(c)); if (w) window.open(waMensaje(P(c.inquilino_id).telefono, avisoServicios(c)), "_blank", "noopener"); else toast("Aviso copiado: pegalo en WhatsApp"); return; }
    if (d.a === "serv-masivo") { modalServMasivo(); return; }
    if (d.servquitar) { if (!confirmar("¿Dejar de pedirle esta boleta? Lo ya presentado queda guardado.")) return; const s = [...S.cs.values()].flat().find((x) => x.id === +d.servquitar);
      const { error } = await sb.from("contrato_servicios").update({ activo: false }).eq("id", s.id); if (error) throw error; await recargar("Listo"); modalServicios(s.contrato_id); return; }
    if (d.servmarca) { const [sid, p, estado] = d.servmarca.split("|"); const s = [...S.cs.values()].flat().find((x) => x.id === +sid);
      const nota = estado === "exento" ? (prompt("Motivo (opcional):", "") ?? "") : "Presentada en la oficina";
      const { error } = await sb.from("servicio_marcas").upsert({ contrato_servicio_id: +sid, periodo: p, estado, nota: nota.trim() || null }, { onConflict: "contrato_servicio_id,periodo" }); if (error) throw error;
      await recargar("Marcado"); modalServicios(s.contrato_id); return; }
    if (d.servdesmarca) { const [sid, p] = d.servdesmarca.split("|"); const s = [...S.cs.values()].flat().find((x) => x.id === +sid);
      const { error } = await sb.from("servicio_marcas").delete().eq("contrato_servicio_id", +sid).eq("periodo", p); if (error) throw error; await recargar("Marca quitada"); modalServicios(s.contrato_id); return; }
    if (d.recordar) { const c = S.contratos.get(+d.recordar); const dd = deudaDe(c).filter((x) => x.vencido); copiar(`Hola ${inq(c).split(",").pop().trim()}, te escribimos de ${S.cfg.nombre}. Figura pendiente el alquiler de ${c.direccion} de ${dd.map((x) => periodo(x.p)).join(", ")}, por ${money(dd.reduce((s, x) => s + x.saldo, 0), c)}. Podés ver el detalle y enviar el comprobante en ${PORTAL_URL}. ¡Gracias!`); return; }
    if (d.rescindir) { modalRescindir(d.rescindir); return; }
    if (d.reactivar) { if (!confirmar("¿Quitar la rescisión?")) return; if (await rpc("quitar_rescision", { p_contrato: +d.reactivar }, "Rescisión quitada")) { cerrarModal(); await recargar(); } return; }
    if (d.acceso) {
      el.disabled = true; el.textContent = "Generando…";
      const { data, error } = await sb.functions.invoke("accesos", { body: { accion: "crear_acceso", persona_id: +d.acceso } });
      if (error || data?.error) { toast(data?.error || mensajeError(error), "bad"); el.disabled = false; el.textContent = "Reintentar"; return; }
      const p = S.personas.get(+d.acceso);
      const msg = `Hola ${p.nombre.split(",").pop().trim()}, te damos acceso al portal de ${S.cfg.nombre} para ver ${p.tipo === "inquilino" ? "cuánto pagar, enviar comprobantes y descargar tus recibos" : "tus liquidaciones y comprobantes"}.\nEntrá en ${PORTAL_URL}\nUsuario: ${data.usuario}\nClave: ${data.clave}\nTe recomendamos cambiar la clave al ingresar.`;
      $("#acceso-resultado").innerHTML = `<div class="recibo"><div>Usuario: <b class="mono">${esc(data.usuario)}</b> · Clave: <b class="mono">${esc(data.clave)}</b></div><div class="muted">La clave no se vuelve a mostrar. Si se pierde, generá una nueva.</div><div class="row"><button class="btn primary" id="copiar-acceso">Copiar mensaje</button>${wa(p.telefono) ? `<a class="btn" href="${wa(p.telefono)}" target="_blank" rel="noopener">Abrir WhatsApp</a>` : ""}</div></div>`;
      $("#copiar-acceso").onclick = () => copiar(msg); el.textContent = "Generar nueva clave"; el.disabled = false;
      cargarTodo().then(render); return;
    }
    if (d.quitaracceso) { if (!confirmar("¿Pausar el acceso al portal?")) return; const pid = +d.quitaracceso, dni = (P(pid).dni || "").replace(/\D/g, "");
      const ids = [...S.personas.values()].filter((x) => x.id === pid || (dni && (x.dni || "").replace(/\D/g, "") === dni)).map((x) => x.id);
      const { error } = await sb.from("personas").update({ portal_bloqueado: true }).in("id", ids); if (error) throw error;
      if (P(pid).user_id) await sb.functions.invoke("accesos", { body: { accion: "quitar_acceso", persona_id: pid } }).catch(() => {});
      cerrarModal(); await recargar("Acceso pausado: ya no puede entrar con su DNI"); return; }
    if (d.permitiracceso) { const pid = +d.permitiracceso, dni = (P(pid).dni || "").replace(/\D/g, "");
      const ids = [...S.personas.values()].filter((x) => x.id === pid || (dni && (x.dni || "").replace(/\D/g, "") === dni)).map((x) => x.id);
      const { error } = await sb.from("personas").update({ portal_bloqueado: false }).in("id", ids); if (error) throw error; await recargar("Acceso habilitado"); modalPersona(pid); return; }
    if (d.copiarportal) { copiar(msgPortal(P(+d.copiarportal))); toast("Mensaje copiado"); return; }
    if (d.staffclave) { if (!confirmar("¿Generar nueva clave?")) return; const { data, error } = await sb.functions.invoke("accesos", { body: { accion: "clave_staff", user_id: d.staffclave } }); if (error || data?.error) throw new Error(data?.error || error.message); abrirModal(`<div class="mh"><h2>Nueva clave</h2><button class="x" data-cerrar aria-label="Cerrar">×</button></div><p>Clave: <b class="mono">${esc(data.clave)}</b></p><p class="muted">Pasásela a la persona. No se vuelve a mostrar.</p>`); return; }
    if (d.staffactivo) { const s = S.staff.find((x) => x.user_id === d.staffactivo); const { error } = await sb.from("staff").update({ activo: !s.activo }).eq("user_id", s.user_id); if (error) throw error; await recargar(); return; }
  } catch (e) { toast(mensajeError(e), "bad"); }
});

document.addEventListener("input", (e) => { if (e.target.id === "pe-tel") { const h = $("#pe-tel-ayuda"); if (h) h.textContent = ayudaCel(e.target.value); } });
document.addEventListener("input", (ev) => {
  const t = ev.target;
  if (t.id === "q") { S.q = t.value; S.limite = 150; const pos = t.selectionStart; render(); const n = $("#q"); if (n) { n.focus(); n.setSelectionRange(pos, pos); } return; }
  if (t.id === "pl-acuenta") t.dataset.tocado = t.value === "" ? "" : "1";
  if (t.closest("#f-planilla")) { planillaTotal(); return; }
  if (t.closest("#f-ct")) {
    if (t.id === "ct-primer") t.dataset.auto = "0";
    if (t.id === "ct-inicio" || t.id === "ct-cuotas" || t.id === "ct-meses" || t.id === "ct-primer") { ctRefrescar(); return; }
    if (t.classList.contains("ct-pct")) { ctDesdePct(t); return; }
    if (t.classList.contains("ct-monto")) { ctPorcentajes(); return; }
  }
  if (S.grupo && t.dataset && (t.dataset.gnuevo || t.dataset.gpct || t.dataset.gcat !== undefined || t.id === "g-desde")) {
    const g = S.grupo;
    if (t.dataset.gnuevo) { g.nuevo[t.dataset.gnuevo] = t.value; if (t.value) g.pct[t.dataset.gnuevo] = ""; }
    if (t.dataset.gpct) { g.pct[t.dataset.gpct] = t.value; if (t.value) g.nuevo[t.dataset.gpct] = ""; }
    if (t.dataset.gcat !== undefined) g.filas[+t.dataset.gcat].cat = t.value;
    if (t.id === "g-desde") { g.desde = t.value; return; }
    const foco = t.dataset.gnuevo ? `[data-gnuevo="${t.dataset.gnuevo}"]` : t.dataset.gpct ? `[data-gpct="${t.dataset.gpct}"]` : null, pos = t.selectionStart;
    pintarGrupo(); if (foco) { const n = document.querySelector(foco); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch {} } }
    return;
  }
  if (["nc-calle", "nc-numero", "nc-depto"].includes(t.id)) { const f = $("#f-nuevo"), el = $("#nc-vista"); if (f && el) el.innerHTML = `Se va a ver así: <b>${esc(componerDireccion({ calle: f.calle.value, numero: f.numero.value, depto: f.depto.value }) || "—")}</b>`; }
  if (t.closest("#f-nuevo")) { nuevoResumen(); return; }
  if (t.closest("#f-liqprop")) { liqPropTotal(); return; }
  if (t.closest("#f-aprobar")) { aprobarTotal(); return; }
  if (t.closest("#f-liq")) { liqTotal(); return; }
  if (t.matches && t.matches("[data-redpaso]")) { const paso = +t.value; sb.from("config").update({ redondeo_paso: paso }).eq("id", 1).then(({ error }) => { if (error) { toast(mensajeError(error), "bad"); return; } S.cfg.redondeo_paso = paso; render(); }); return; }
  if (t.id === "aj-pct") { const f = $("#f-ajuste"); f.monto.value = t.value === "" ? "" : r2(+f.dataset.ant * (1 + +t.value / 100)); return; }
  if (t.id === "aj-monto") { const f = $("#f-ajuste"); const a = +f.dataset.ant; if (a) f.pct.value = Math.round((+t.value / a - 1) * 10000) / 100; return; }
});
document.addEventListener("change", async (ev) => {
  const t = ev.target;
  if (t.id === "nc-word" && t.files && t.files[0]) { const fl = t.files[0]; t.value = ""; await aplicarWord(fl); return; }
  if (["nc-calle", "nc-numero", "nc-depto"].includes(t.id)) nuevoDireccionCambio();
  if (t.id === "nc-inicio" || t.id === "nc-duracion") { const f = $("#f-nuevo"); if (f.duracion.value !== "otra" && f.inicio.value) f.fin.value = isoMas(f.inicio.value, +f.duracion.value, -1); nuevoResumen(); }
  if (t.id === "nc-fin") { const f = $("#f-nuevo"); f.duracion.value = "otra"; }
  if (t.id === "nc-indice") { const f = $("#f-nuevo"); f.ajuste_meses.value = AJUSTE_DEF[t.value] || 12; nuevoResumen(); }
  if (t.id === "pl-cobrapun" || t.classList?.contains("pl-punchk")) {     // cobrar o no los punitorios (todos o de un renglón)
    const filas = t.id === "pl-cobrapun" ? [...document.querySelectorAll("#f-planilla tr[data-cargo]")] : [t.closest("tr")];
    for (const r of filas) { const pIn = r.querySelector(".pl-pun"), chk = r.querySelector(".pl-punchk"); chk.checked = t.checked;
      if (!t.checked) { if (+pIn.value) pIn.dataset.sug = pIn.value; pIn.value = 0; pIn.disabled = true; }
      else { if (pIn.dataset.sug != null) pIn.value = pIn.dataset.sug; pIn.disabled = false; } }
    planillaTotal(); return;
  }
  if (t.dataset?.plmon) { S.pl.mon = t.dataset.plmon; render(); return; }
  if (t.id === "pl-todos") { document.querySelectorAll("#f-planilla .pl-sel").forEach((x) => (x.checked = t.checked)); planillaTotal(); }
  if (t.id === "pl-todos" || t.classList?.contains("pl-sel")) recordarSel();
  if (t.id === "lp-todos") { document.querySelectorAll("#f-liqprop .lp-sel").forEach((x) => (x.checked = t.checked)); liqPropTotal(); }
  if (t.closest && (t.closest("#f-planilla") || t.closest("#f-liqprop"))) { planillaTotal(); liqPropTotal(); }
  if (t.id === "caja-mes" && t.value) { S.cajaMes = t.value; S.cajaDia = t.value === ymHoy() ? isoHoy() : t.value + "-01"; await cargarCaja(); render(); }
  if (t.id === "caja-dia" && t.value) { S.cajaDia = t.value; if (ymDe(t.value) !== S.cajaMes) { S.cajaMes = ymDe(t.value); await cargarCaja(); } render(); }
});

document.addEventListener("keydown", (ev) => {
  if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey) && ev.target.closest && ev.target.closest("#f-nuevo")) { ev.preventDefault(); $("#nc-ok").click(); }
});
document.addEventListener("submit", async (ev) => {
  ev.preventDefault(); const f = ev.target; const v = Object.fromEntries(new FormData(f).entries());
  const boton = f.querySelector("[type=submit]"); const bloquear = (x) => { if (boton) { boton.disabled = x; } };
  bloquear(true);
  try {
    if (f.id === "f-login") return await login(v);
    if (f.id === "f-garante") return await guardarGarante(f, v);
    if (f.id === "f-grupo-buscar") { const pid = idPersonaDesdeTexto(v.propietario, "propietario"); if (!pid) { toast("Elegí el propietario de la lista", "bad"); return; }
      S.grupo = { pid, propTxt: v.propietario, calle: v.calle, filas: grupoContratos(pid, v.calle), nuevo: {}, pct: {}, desde: ymSumar(ymHoy(), 1) }; pintarGrupo(); return; }
    if (f.id === "f-calcaum") { S.calcAum = v; const filas = progresion(S.indices, { monto: +v.monto, inicio: v.inicio, meses: +v.meses, indice: v.indice }, S.cfg); S.calcRes = { v, filas };
      $("#calcaum-res").innerHTML = resultadoHtml(filas, (n) => money(n)); return; }
    if (f.id === "f-nuevo") return await guardarNuevo(f, ev.submitter?.dataset.modo || "ver");
    if (f.id === "f-renorap") return await guardarRenovacionRapida(f);
    if (f.id === "f-rescindir") { const n = await rpc("rescindir_contrato", { p_contrato: +f.dataset.id, p_desde: v.desde, p_motivo: v.motivo }, `Contrato rescindido desde ${periodo(v.desde)}`); if (n !== null) { cerrarModal(); await recargar(); } return; }
    if (f.id === "f-planilla") {
      const x = leerPlanilla(); if (!x.items.length && !x.extras.length) { toast("Elegí al menos un renglón para cobrar", "bad"); return; }
      const items = x.items.map(({ cargo_id, monto, punitorio, admin, mostrar }) => ({ cargo_id, monto, punitorio, admin, ...(mostrar ? { mostrar } : {}) }));
      if (f.acuenta?.dataset.tocado === "1" && !(+f.acuenta.value > 0)) { toast("Poné cuánto abonó en «Total abonado»", "bad"); return; }
      const pg = S.pl.eid ? await rpc("aprobar_envio", { p_envio: S.pl.eid, p_items: items, p_extras: x.extras, p_obs: v.obs, p_fecha: v.fecha }, "Aprobado. Se generó el recibo y avisamos al inquilino y al propietario.")
        : await rpc("registrar_cobro", { p_contrato: +f.dataset.cid, p_items: items, p_extras: x.extras, p_fecha: v.fecha, p_medio: v.medio, p_obs: v.obs, p_modalidad: v.modalidad || null }, "Pago confirmado");
      const c0 = S.contratos.get(+f.dataset.cid);
      if (pg && !S.pl.eid && f.dataset.mon && f.dataset.mon !== monC(c0)) await rpc("fijar_moneda_pago", { p_pago: pg.id, p_moneda: f.dataset.mon });
      if (pg && f.reusar?.checked) {
        const r2n = await rpc("reusar_numero_recibo", { p_pago: pg.id, p_nro: +f.reusar.value });
        if (r2n) toast(`Pago confirmado con el número N° ${pad5(f.reusar.value)}`);
      }
      if (pg) { S.pl.eid = null; await cargarTodo(); render(); modalRecibo(pg.id); }
      return;
    }
    if (f.id === "f-liqprop") {
      const x = leerLiqProp(); if (!x.items.length && !x.adel.length && !x.part.length && !x.cobrarDif.length) { toast("Elegí al menos un renglón", "bad"); return; }
      const lq = await rpc("liquidar_renglones", { p_propietario: +f.dataset.pid, p_items: x.items, p_adelantos: x.adel, p_particulares: x.part, p_fecha: v.fecha, p_medio: v.medio, p_diferir: x.diferir, p_cobrar_dif: x.cobrarDif }, "Liquidación confirmada");
      if (lq) {
        const file = $("#lp-comp").files[0];
        if (file) { try { await subirComprobanteLiquidacion(lq, file); } catch (e) { toast("La liquidación se guardó, pero no se pudo subir el comprobante: " + mensajeError(e), "bad"); } }
        await cargarTodo(); render();
        abrirModal(`<div class="mh"><h2>Liquidación N° ${pad5(lq.nro)}</h2><button class="x" data-cerrar aria-label="Cerrar">×</button></div><p>Total liquidado: <b>${money(lq.neto, S.liqs.find((y) => y.id === lq.id) || lq)}</b></p><div class="row">${botonesLinkLiq(lq)}<button class="btn primary" data-liqimp="${lq.id}">🖨 Imprimir</button><button class="btn" data-liqpdf="${lq.id}">Descargar PDF</button>${file ? "" : `<button class="btn" data-liqcomp="${lq.id}">Subir comprobante de transferencia</button>`}</div>`);
      }
      return;
    }
    if (f.id === "f-adelanto") { if (await rpc("registrar_adelanto", { p_propietario: +f.dataset.pid, p_monto: r2(v.monto), p_concepto: v.concepto, p_fecha: v.fecha, p_medio: v.medio }, "Adelanto registrado")) { cerrarModal(); await recargar(); } return; }
    if (f.id === "f-servagregar") {
      const cid = +f.dataset.cid, serv = v.servicio.trim(); if (!serv) return;
      const ya = (S.cs.get(cid) || []).find((s) => s.servicio.toLowerCase() === serv.toLowerCase());
      const { error } = ya ? await sb.from("contrato_servicios").update({ activo: true, frecuencia: +v.frecuencia, desde: v.desde }).eq("id", ya.id)
        : await sb.from("contrato_servicios").insert({ contrato_id: cid, servicio: serv, frecuencia: +v.frecuencia, desde: v.desde });
      if (error) throw error; await recargar(`Se le pide ${serv}`); modalServicios(cid); return;
    }
    if (f.id === "f-servmasivo") {
      const servs = [...f.querySelectorAll('[name="sv"]:checked')].map((x) => x.value).concat((v.otro || "").trim() ? [v.otro.trim()] : []);
      if (!servs.length) { toast("Elegí al menos un servicio", "bad"); return; }
      const cs = [...S.contratos.values()].filter((c) => seCobra(c) && (v.alcance === "todos" || conPortal(c)));
      const filas = []; for (const c of cs) for (const serv of servs) if (!(S.cs.get(c.id) || []).some((s) => s.servicio.toLowerCase() === serv.toLowerCase()))
        filas.push({ contrato_id: c.id, servicio: serv, frecuencia: +v.frecuencia, desde: v.desde });
      for (let i = 0; i < filas.length; i += 500) { const { error } = await sb.from("contrato_servicios").upsert(filas.slice(i, i + 500), { onConflict: "contrato_id,servicio", ignoreDuplicates: true }); if (error) throw error; }
      cerrarModal(); await recargar(`Listo: ${filas.length} pedidos nuevos en ${cs.length} contratos`); return;
    }
    if (f.id === "f-editcargo") {
      const g = await rpc("editar_importe_cargo", { p_cargo: +f.dataset.id, p_monto: +String(v.monto).replace(/\./g, "").replace(",", ".") || 0, p_siguientes: v.alcance === "siguientes" }, "Importe actualizado");
      if (g) { cerrarModal(); await cargarTodo(); render(); }
      return;
    }
    if (f.id === "f-concepto") {
      const data = { nombre: v.nombre.trim(), monto: r2(v.monto), porcentaje: +v.porcentaje || 0, admin: !!f.admin.checked, propietario: +v.propietario, inquilino: +v.inquilino, desde: v.desde || null, hasta: v.hasta || null };
      data.moneda = v.moneda && v.moneda !== monC(S.contratos.get(+f.dataset.cid)) ? v.moneda : null;
      const meses = [...f.querySelectorAll('input[name="mes"]:checked')].map((x) => +x.value);
      if (!meses.length) { toast("Marcá al menos un mes", "bad"); return; }
      data.meses = meses.length === 12 ? null : meses;
      if (!(data.monto > 0) && !(data.porcentaje > 0)) { toast("Cargá un monto o un porcentaje", "bad"); return; }
      const q = f.dataset.kid ? sb.from("conceptos_fijos").update(data).eq("id", +f.dataset.kid) : sb.from("conceptos_fijos").insert({ ...data, contrato_id: +f.dataset.cid });
      const { error } = await q; if (error) throw error;
      await sb.rpc("generar_cargos", { p_contrato: +f.dataset.cid });
      cerrarModal(); await recargar("Concepto guardado"); return;
    }
    if (f.id === "f-cobro") {
      const pg = await rpc("registrar_pago", { p_contrato: +f.dataset.id, p_periodo: v.periodo, p_fecha: v.fecha, p_alquiler: +v.alquiler || 0, p_punitorio: +v.punitorio || 0, p_conceptos: leerConceptos(f), p_admin_alquiler: f.admin_alquiler.checked, p_medio: v.medio, p_obs: v.obs }, "Cobro registrado");
      if (pg) { await cargarTodo(); render(); modalRecibo(pg.id); }
      return;
    }
    if (f.id === "f-aprobar") {
      const pg = await rpc("aprobar_envio", { p_envio: +f.dataset.id, p_alquiler: +v.alquiler || 0, p_punitorio: +v.punitorio || 0, p_conceptos: leerConceptos(f), p_admin_alquiler: f.admin_alquiler.checked, p_obs: v.obs, p_fecha: v.fecha || null }, "Aprobado. Se generó el recibo y avisamos al inquilino y al propietario.");
      if (pg) { cerrarModal(); await recargar(); }
      return;
    }
    if (f.id === "f-rechazar") { if (await rpc("rechazar_envio", { p_envio: +f.dataset.id, p_motivo: v.motivo }, "Rechazado. Le avisamos al inquilino.")) { cerrarModal(); await recargar(); } return; }
    if (f.id === "f-ajuste") {
      const c = S.contratos.get(+f.dataset.id); const monto = r2(v.monto); if (!(monto > 0)) { toast("Cargá el nuevo alquiler", "bad"); return; }
      const { error } = await sb.from("ajustes").insert({ contrato_id: c.id, desde: v.desde, monto_anterior: r2(f.dataset.ant), monto, pct: v.pct === "" ? null : +v.pct, monto_indice: f.dataset.indice ? r2(f.dataset.indice) : null });
      if (error) throw error;
      if (c.ajuste_revisar) await sb.from("contratos").update({ ajuste_revisar: false }).eq("id", c.id);
      cerrarModal(); await recargar("Ajuste guardado: " + money(monto, c)); return;
    }
    if (f.id === "f-ct") { await guardarContrato(f, v); return; }
    if (f.id === "f-contrato") {
      const inqId = idPersonaDesdeTexto(v.inquilino, "inquilino"), propId = idPersonaDesdeTexto(v.propietario, "propietario");
      const crear = async (nombre, tipo) => { const { data, error } = await sb.from("personas").insert({ nombre: nombre.trim(), tipo }).select().single(); if (error) throw error; return data.id; };
      const data = { carpeta: +v.carpeta || 0, ...datosDireccion(v), inicio: v.inicio, fin: v.fin, monto_base: r2(v.monto_base), deposito: r2(v.deposito), moneda: v.moneda === "USD" ? "USD" : "ARS",
        indice: v.indice, ajuste_meses: +v.ajuste_meses || 12, ajuste_revisar: false, forma_pago: v.forma_pago, comision: v.comision === "" ? null : +v.comision,
        dia_vto: v.dia_vto ? +v.dia_vto : null, notas: v.notas.trim() || null,
        inquilino_id: inqId || (await crear(v.inquilino, "inquilino")), propietario_id: propId || (await crear(v.propietario, "propietario")) };
      if (data.fin < data.inicio) { toast("La fecha de fin es anterior al inicio", "bad"); return; }
      const q = f.dataset.id ? sb.from("contratos").update(data).eq("id", +f.dataset.id) : sb.from("contratos").insert(data);
      const { error } = await q; if (error) throw error;
      if (!f.dataset.id) cerrarModal(); await recargar(f.dataset.id ? "Cambios guardados" : "Contrato creado");
      if (f.dataset.id) await abrirFicha(f.dataset.id);
      return;
    }
    if (f.id === "f-persona") {
      const data = { nombre: v.nombre.trim(), dni: (v.dni || "").replace(/\D/g, "") || null, telefono: ((n) => n.ok && !n.varios && !n.supuesto ? n.cel : (v.telefono || "").trim() || null)(normCel(v.telefono)), email: (v.email || "").trim() || null, notas: (v.notas || "").trim() || null };
      for (const k of ["banco", "titular", "cbu", "alias"]) if (k in v) data[k] = v[k].trim() || null;
      let id = f.dataset.id;
      if (id) { const { error } = await sb.from("personas").update(data).eq("id", +id); if (error) throw error; }
      else { const { data: n, error } = await sb.from("personas").insert({ ...data, tipo: v.tipo }).select().single(); if (error) throw error; id = n.id; }
      await cargarTodo(); render(); modalPersona(id); toast("Datos guardados"); return;
    }
    if (f.id === "f-liq") {
      const ids = liqSel(); if (!ids.length) { toast("Elegí al menos un cobro", "bad"); return; }
      const lq = await rpc("crear_liquidacion", { p_propietario: +f.dataset.pid, p_pagos: ids, p_deducciones: +v.ded || 0, p_detalle: v.det, p_fecha: v.fecha, p_medio: v.medio }, "Liquidación registrada");
      if (lq) { const file = $("#lq-comp").files[0]; if (file) { try { await subirComprobanteLiquidacion(lq, file); } catch (e) { toast("La liquidación se guardó, pero no se pudo subir el comprobante: " + mensajeError(e), "bad"); } } cerrarModal(); await recargar(); }
      return;
    }
    if (f.id === "f-mov") { const { error } = await sb.from("caja_movimientos").insert({ tipo: v.tipo, fecha: v.fecha, concepto: v.concepto.trim(), monto: r2(v.monto), medio: v.medio }); if (error) throw error; cerrarModal(); S.cajaDia = v.fecha; S.cajaMes = ymDe(v.fecha); await cargarCaja(); render(); toast("Movimiento guardado"); return; }
    if (f.id === "f-config") {
      const num = ["comision", "dia_vto", "dias_gracia", "interes_diario", "servicios_plazo"]; const data = {};
      for (const [k, val] of Object.entries(v)) data[k] = num.includes(k) ? +val || 0 : k.startsWith("registro_") ? String(val).trim() || null : String(val).trim();
      const { error } = await sb.from("config").update(data).eq("id", 1); if (error) throw error; await recargar("Configuración guardada"); return;
    }
    if (f.id === "f-num") { if (await rpc("fijar_numeracion", { p_proximo_recibo: +v.rec, p_proxima_liquidacion: +v.liq }, "Numeración actualizada")) { cerrarModal(); mostrarNumeracion(); } return; }
    if (f.id === "f-miclave") {
      if (v.c1 !== v.c2) { toast("Las dos claves no coinciden", "bad"); return; }
      const { error } = await sb.auth.updateUser({ password: v.c1 }); if (error) throw error;
      cerrarModal(); toast("Clave cambiada"); return;
    }
    if (f.id === "f-staff") {
      const { data, error } = await sb.functions.invoke("accesos", { body: { accion: "crear_staff", ...v, email: emailDeUsuario(v.email) } });
      if (error || data?.error) throw new Error(data?.error || error.message);
      $("#st-res").innerHTML = `<div class="recibo">Usuario: <b>${esc(usuarioDe(data.email))}</b> · Clave: <b class="mono">${esc(data.clave)}</b><div class="muted">Entra en ${esc(location.href)}. La clave no se vuelve a mostrar.</div></div>`;
      cargarTodo().then(render); return;
    }
  } catch (e) { toast(mensajeError(e), "bad"); }
  finally { bloquear(false); }
});

const ctxDocs = () => ({ sb, S, esc, toast, fecha, P, montoHoy, ymSumar, ymDe, ymHoy, rerender: () => { render(); scrollTo(0, 0); }, contratoDesdeReserva });
async function cargarHistorialSpot() {
  const cid = S.pl.cid, c = S.contratos.get(cid);
  const { data, error } = await sb.from("historial_spot").select("*").eq("contrato_id", cid).order("fecha", { ascending: false }).order("id", { ascending: false }).limit(1000);
  const el = document.getElementById("hist-spot"); if (!el || S.pl.cid !== cid) return;
  const cabecera = `<h2>Historial de SPOT</h2><p class="muted">Recibos y liquidaciones de este contrato hechos en SPOT (copia guardada al dejar SPOT).</p>`;
  if (error) { el.innerHTML = cabecera + `<div class="error">No se pudo cargar: ${esc(mensajeError(error))}</div>`; return; }
  const rs = (data || []).filter((x) => x.tipo === "recibo"), ls = (data || []).filter((x) => x.tipo === "liquidacion");
  const mon = (n, x) => (x.moneda === "USD" ? "U$S " + (+n).toLocaleString("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : money(n, c));
  const det = (x) => (Array.isArray(x.detalle) ? x.detalle : []).map((i) => `<div style="display:flex;justify-content:space-between;gap:16px;max-width:560px"><span>${esc(i.d || "")}</span><span class="mono">${mon(i.t ?? i.m ?? 0, x)}</span></div>`).join("");
  el.innerHTML = cabecera + `<h3 style="margin:14px 0 6px">Recibos al inquilino (${rs.length})</h3>` + (rs.length ? `<div class="tw"><table><thead><tr><th>Fecha</th><th>Recibo</th><th>Detalle</th><th class="num">Abonado</th><th class="num">Saldo que quedó</th></tr></thead><tbody>${rs.map((x) => `<tr><td class="num">${fecha(x.fecha)}</td><td class="mono">${esc(x.nro || "")}</td><td><details><summary>${esc(((x.detalle || [])[0] || {}).d || "Ver detalle")}${(x.detalle || []).length > 1 ? ` y ${(x.detalle || []).length - 1} más` : ""}</summary>${det(x)}</details></td><td class="num">${mon(x.abonado, x)}</td><td class="num">${+x.saldo ? mon(x.saldo, x) : "—"}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">No hay recibos de SPOT para este contrato.</div>`)
    + `<h3 style="margin:18px 0 6px">Liquidaciones al propietario (${ls.length})</h3>` + (ls.length ? `<div class="tw"><table><thead><tr><th>Fecha</th><th>Liquidación</th><th>Detalle</th><th class="num">Total</th></tr></thead><tbody>${ls.map((x) => `<tr><td class="num">${fecha(x.fecha)}</td><td class="mono">${esc(x.nro || "")}</td><td><details><summary>Ver detalle</summary><div class="muted" style="white-space:pre-wrap">${esc(x.texto || "")}</div></details></td><td class="num">${mon(x.total, x)}</td></tr>`).join("")}</tbody></table></div>` : `<div class="empty">No hay liquidaciones de SPOT para este contrato.</div>`);
}
async function cargarDocsPlanilla() {
  const { data } = await sb.from("archivos").select("*").eq("contrato_id", S.pl.cid).order("created_at", { ascending: false }).limit(60);
  const el = document.getElementById("docs-planilla");
  if (el) el.innerHTML = (data || []).map((a) => `<button class="file" data-archivo="${esc(a.path)}">📄 ${esc(ETIQUETA_ARCHIVO[a.categoria])}${a.servicio ? " · " + esc(a.servicio) : ""} · ${periodo(a.periodo)}</button>`).join("") || `<span class="muted">Sin documentos.</span>`;
}
const textoNumeracion = (n) => n ? `Próximo recibo: N° ${n.recibo} · Próxima liquidación: N° ${n.liquidacion}` : "Consultando…";
async function mostrarNumeracion() {
  const { data, error } = await sb.rpc("ver_numeracion");
  const el = $("#numeracion");
  if (error || !data) { if (el) el.textContent = "No se pudo consultar la numeración" + (error ? ": " + mensajeError(error) : "."); return; }
  S.num = data; if (el) el.textContent = textoNumeracion(data);
}

/* ================= sesión ================= */
function pantallaLogin(msg) {
  document.body.innerHTML = `<div class="login"><form class="card" id="f-login"><div class="brand"><img class="logo logo-grande" src="${LOGO_URL}" alt="Logo de Inmobiliaria M.M. Fuentes"><b>M.M. Fuentes</b><span>Sistema de gestión</span></div>
  <label>Usuario o email<input type="text" id="lg-email" name="email" required autocomplete="username" autocapitalize="none"></label>
  <label>Clave<input type="password" id="lg-clave" name="clave" required autocomplete="current-password"></label>
  ${msg ? `<div class="error">${esc(msg)}</div>` : ""}<button class="btn primary" type="submit">Ingresar</button>
  <a class="muted" href="./">¿Sos inquilino o propietario? Entrá al portal</a></form></div><div id="modal"></div>`;
}
async function login(v) {
  const { error } = await sb.auth.signInWithPassword({ email: emailDeUsuario(v.email), password: v.clave });
  if (error) { pantallaLogin("Usuario o clave incorrectos."); return; }
  location.reload();
}
// Aviso de versión nueva: si se publicó un cambio mientras la pestaña estaba abierta, ofrece recargar
function vigilarVersion() {
  const mia = new URL(import.meta.url).searchParams.get("v"); if (!mia) return;   // solo en la versión publicada
  const revisar = async () => {
    try {
      const html = await fetch(new URL("gestion.html", location.href).href, { cache: "no-store" }).then((r) => r.text());
      const nueva = (html.match(/gestion\.js\?v=(\w+)/) || [])[1];
      if (nueva && nueva !== mia && !document.getElementById("aviso-version")) {
        const d = document.createElement("div"); d.id = "aviso-version"; d.className = "aviso-version"; d.setAttribute("role", "status");
        d.innerHTML = `<span>Hay una versión nueva del sistema.</span><button class="btn small primary" type="button">Actualizar</button>`;
        d.querySelector("button").onclick = () => location.reload(); document.body.appendChild(d);
      }
    } catch {}
  };
  setInterval(revisar, 5 * 60e3); addEventListener("focus", revisar); setTimeout(revisar, 30e3);
}
// Dólar blue (mismo valor que dolarhoy.com, vía dolarapi.com): se actualiza cada 10 minutos
function iniciarDolar() {
  const box = document.getElementById("dolar"); if (!box) return;
  const ars = (n) => "$ " + Math.round(n).toLocaleString("es-AR");
  const cargar = async () => {
    try {
      const d = await fetch("https://dolarapi.com/v1/dolares/blue", { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error(); return r.json(); });
      const h = new Date(d.fechaActualizacion).toLocaleTimeString("es-AR", { hour: "2-digit", minute: "2-digit" });
      box.innerHTML = `<span class="t">Dólar blue</span><span class="v"><span><small>Compra</small>${ars(d.compra)}</span><span><small>Venta</small>${ars(d.venta)}</span></span><span class="muted">Actualizado ${h}</span>`;
    } catch { if (!box.innerHTML) box.innerHTML = `<span class="t">Dólar blue</span><span class="muted">No disponible</span>`; }
  };
  cargar(); setInterval(cargar, 10 * 60e3);
}
S.movil = modoMovil(); if (S.movil) document.body.classList.add("movil");
if ("serviceWorker" in navigator) navigator.serviceWorker.register(new URL(location.pathname.includes("/gestion/") ? "../sw.js" : "sw.js", location.href)).catch(() => {});
async function iniciar() {
  vigilarVersion(); iniciarDolar(); iniciarCalculadora();
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return pantallaLogin();
  const { data: yo } = await sb.from("staff").select("*").eq("user_id", session.user.id).maybeSingle();
  if (!yo || !yo.activo) { await sb.auth.signOut(); return pantallaLogin("Esta cuenta no pertenece al equipo de la inmobiliaria."); }
  S.yo = yo;
  await cargarPerso(sb, { sb, userId: session.user.id });
  if (VISTAS.some(([k]) => k === perso().inicio)) S.view = perso().inicio;
  if (S.movil) S.view = "m-buscar";
  render();
  try { await cargarTodo(); } catch (e) { $("#main").innerHTML = `<div class="panel"><h1>No se pudieron cargar los datos</h1><p>${esc(mensajeError(e))}</p></div>`; return; }
  render();
  iniciarChat(S.yo);
  iniciarFlotante();
  if (S.movil) setTimeout(mostrarInstalarGestion, 1500);
  iniciarIntercom(sb, S.yo);
  iniciarIndices(false);
  avisosRespaldo().catch(() => {});
  sincronizarEnVivo();
  // Avisos en vivo de nuevos envíos del portal (y control cada 2 minutos por si se corta la conexión)
  sb.channel("envios").on("postgres_changes", { event: "INSERT", schema: "public", table: "envios" }, async () => { await cargarEnvios(); render(); toast("Llegó un nuevo envío del portal"); }).subscribe();
  setInterval(async () => { const antes = pendientesRevisar().length; await cargarEnvios().catch(() => {}); if (pendientesRevisar().length !== antes) render(); }, 120000);
}
iniciar();

document.addEventListener("change", (e) => { const t = e.target; if (t.matches?.("[data-dnisubir]")) subirDniInquilino(t).catch((x) => toast(mensajeError(x), "bad")); });
