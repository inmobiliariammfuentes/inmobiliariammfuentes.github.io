// Cobranza Fuentes · Página pública "Ficha del garante": el garante completa sus datos y adjunta las fotos del DNI.
// garante.html (link general) o garante.html?c=<token> (link de un contrato: queda asignado solo).
import { sb, esc, LOGO_URL } from "./comun.js?v=202612301045";

const $ = (s) => document.querySelector(s);
const token = (new URLSearchParams(location.search).get("c") || "").trim().toLowerCase();
const ESTADOS = ["Soltero/a", "Casado/a", "Divorciado/a", "Viudo/a", "Unión convivencial"];
const msg = (e) => String(e?.message || e || "") || "No se pudo conectar. Probá de nuevo en un rato.";
const cabecera = (cfg = {}) => `<header class="cp-h"><div class="brand brand-fila"><img class="logo logo-chico" src="${LOGO_URL}" alt="Logo de Inmobiliaria M.M. Fuentes"><div><b>${esc(cfg.nombre || "M.M. Fuentes")}</b><span>${esc([cfg.whatsapp ? "WhatsApp " + cfg.whatsapp : "", cfg.telefono ? "Tel. " + cfg.telefono : ""].filter(Boolean).join(" · "))}</span></div></div></header>`;
const error = (m, cfg) => { $("#app").innerHTML = cabecera(cfg) + `<section class="panel"><h1>No pudimos abrir el link</h1><p>${esc(m)}</p></section>`; };

// achica la foto (las del celular pesan mucho) y la pasa a JPG
async function achicar(file, max = 1600) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mal(new Error("No se pudo leer la foto. Probá con otra (JPG o PNG).")); i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const cv = document.createElement("canvas"); cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
    cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
    return await new Promise((ok) => cv.toBlob(ok, "image/jpeg", 0.82));
  } finally { URL.revokeObjectURL(url); }
}

function pantalla(d) {
  const c = (k, l, tipo = "text", extra = "") => `<label>${l}<input type="${tipo}" name="${k}" ${extra}></label>`;
  const foto = (k, l) => `<label class="g-foto">${l}<input type="file" name="${k}" accept="image/*" required><span class="g-prev" data-prev="${k}">Tocá para sacar la foto o elegirla</span></label>`;
  $("#app").innerHTML = cabecera(d.inmobiliaria) + `
  <section class="panel">
    <h1>Ficha del garante</h1>
    <p style="margin:0">Completá tus datos y adjuntá las fotos de tu DNI. Te lleva un par de minutos.</p>
    ${d.direccion ? `<p class="muted" style="margin:0">Garantía del alquiler de <b>${esc(d.direccion)}</b>${d.inquilino ? ` (inquilino: ${esc(d.inquilino)})` : ""}.</p>` : ""}
  </section>
  <form class="panel form" id="f-garante" novalidate>
    <h2 class="full">Tus datos</h2>
    <label class="full">Nombre y apellido completos<input type="text" name="nombre" autocomplete="name" required></label>
    ${c("dni", "DNI (sin puntos)", "text", 'inputmode="numeric" autocomplete="off" required')}
    ${c("cuit", "CUIT / CUIL", "text", 'inputmode="numeric" autocomplete="off" placeholder="20-12345678-3" required')}
    <label>Estado civil<select name="estado_civil" required><option value="">Elegí</option>${ESTADOS.map((e) => `<option>${e}</option>`).join("")}</select></label>
    ${c("telefono", "Teléfono celular", "tel", 'autocomplete="tel" placeholder="Ej.: 11 2345-6789" required')}
    <label class="full">Domicilio real actual<input type="text" name="domicilio" autocomplete="street-address" placeholder="Calle, número, piso/depto, localidad" required></label>
    <label class="full">Email<input type="email" name="email" autocomplete="email" placeholder="nombre@ejemplo.com" required></label>
    ${d.direccion ? "" : `<h2 class="full">¿De quién sos garante?</h2>
    ${c("inquilino", "Nombre del inquilino", "text", 'autocomplete="off"')}${c("propiedad", "Dirección que alquila (si la sabés)", "text", 'autocomplete="off"')}`}
    <h2 class="full">Fotos del DNI</h2>
    ${foto("frente", "Frente")}${foto("dorso", "Dorso")}
    <div class="full error" id="g-error" role="alert"></div>
    <div class="full row"><button class="btn primary grande" type="submit">Enviar mis datos</button></div>
  </form>`;
}

async function iniciar() {
  if (token && !/^[a-f0-9]{32}$/.test(token)) return error("El link está incompleto. Copialo entero del mensaje o pedile uno nuevo a la inmobiliaria.");
  const { data: d, error: e } = await sb.rpc("garante_ver", { p_token: token || null });
  if (e) return error(msg(e));
  pantalla(d);
  const f = $("#f-garante");
  f.addEventListener("change", (ev) => {
    const i = ev.target; if (i.type !== "file") return;
    const el = f.querySelector(`[data-prev="${i.name}"]`), x = i.files[0];
    if (!x) { el.textContent = "Tocá para sacar la foto o elegirla"; el.classList.remove("ok"); return; }
    const u = URL.createObjectURL(x); el.innerHTML = `<img src="${u}" alt="">`; el.classList.add("ok");
  });
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const v = Object.fromEntries(new FormData(f).entries()), err = $("#g-error"), b = f.querySelector("[type=submit]");
    err.textContent = "";
    const dig = (s) => String(s || "").replace(/\D/g, "");
    if (String(v.nombre || "").trim().length < 5) return (err.textContent = "Escribí tu nombre y apellido completos.");
    if (dig(v.dni).length < 7 || dig(v.dni).length > 8) return (err.textContent = "Revisá el DNI: 7 u 8 números, sin puntos.");
    if (dig(v.cuit).length !== 11) return (err.textContent = "Revisá el CUIT/CUIL: tiene que tener 11 números.");
    if (!v.estado_civil) return (err.textContent = "Elegí tu estado civil.");
    if (dig(v.telefono).length < 8) return (err.textContent = "Revisá el teléfono (con característica).");
    if (String(v.domicilio || "").trim().length < 5) return (err.textContent = "Escribí tu domicilio actual.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v.email || "").trim())) return (err.textContent = "Revisá el email.");
    const fr = f.frente.files[0], ds = f.dorso.files[0];
    if (!fr || !ds) return (err.textContent = "Adjuntá las dos fotos del DNI: frente y dorso.");
    b.disabled = true; b.textContent = "Enviando…";
    let guardado = false;
    try {
      const fotos = [await achicar(fr), await achicar(ds)];
      const datos = { ...v }; delete datos.frente; delete datos.dorso;
      const { data: id, error: e1 } = await sb.rpc("garante_registrar", { p_token: token || null, p_datos: datos });
      if (e1) throw e1;
      guardado = true;
      const subidas = [];
      for (const [i, lado] of ["frente", "dorso"].entries()) {
        const path = `g/${id}/dni-${lado}-${Date.now()}.jpg`;
        const { error: e2 } = await sb.storage.from("documentos").upload(path, fotos[i], { contentType: "image/jpeg", upsert: false });
        if (e2) throw new Error("Tus datos quedaron guardados, pero no se pudo subir la foto del DNI. Mandala por WhatsApp a la inmobiliaria.");
        subidas.push({ lado, path });
      }
      const { error: e3 } = await sb.rpc("garante_fotos", { p_id: id, p_fotos: subidas }); if (e3) throw e3;
      $("#app").innerHTML = cabecera(d.inmobiliaria) + `<section class="panel"><div class="estado ok"><b>¡Listo! Tus datos y las fotos del DNI quedaron enviados.</b></div>
        <p>Gracias. Si falta algo, la inmobiliaria se va a comunicar con vos.</p></section>`;
      scrollTo(0, 0);
    } catch (x) {
      if (guardado) { $("#app").innerHTML = cabecera(d.inmobiliaria) + `<section class="panel"><div class="estado ok"><b>Tus datos quedaron enviados.</b></div><p>${esc(/foto/.test(msg(x)) ? msg(x) : "No se pudieron subir las fotos del DNI: mandalas por WhatsApp a la inmobiliaria.")}</p></section>`; return; }
      err.textContent = msg(x); b.disabled = false; b.textContent = "Enviar mis datos";
    }
  });
}
iniciar();
