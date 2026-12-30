// Cobranza Fuentes · Fotos del DNI: enderezar y recortar la tarjeta, y la hoja A4 para firmar
// Detecta la tarjeta en la foto (OpenCV), la endereza a tamaño real (85,6 × 54 mm) y mejora el contraste.
// Si no la encuentra o queda mal, se ajusta a mano moviendo las 4 esquinas.
const CV_URL = "https://cdn.jsdelivr.net/npm/@techstark/opencv-js@4.10.0-release.1/dist/opencv.js";
const ANCHO = 1000, ALTO = Math.round(1000 * 54 / 85.6);   // proporción de la tarjeta
let cvListo = null;
export function cargarCV() {
  // ojo: el módulo de OpenCV tiene .then (es "thenable"): no se puede devolver dentro de una promesa, se cuelga
  if (window.cv && window.cv.Mat) { window.cv.then = undefined; return Promise.resolve(null); }
  return (cvListo ||= new Promise((ok, mal) => {
    const s = document.createElement("script"); s.src = CV_URL; s.async = true;
    s.onload = () => { const c = window.cv; if (!c) { cvListo = null; return mal(new Error("No se pudo cargar el ajuste automático de fotos")); }
      const fin = () => { c.then = undefined; window.cv = c; ok(null); };
      if (c.Mat) fin(); else c.onRuntimeInitialized = fin; };
    s.onerror = () => { cvListo = null; mal(new Error("No se pudo cargar el ajuste automático de fotos")); };
    document.head.appendChild(s);
  }));
}
export const cargarImagen = (src) => new Promise((ok, mal) => { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => ok(i); i.onerror = () => mal(new Error("No se pudo abrir la foto")); i.src = src; });

// ordena 4 puntos: arriba-izq, arriba-der, abajo-der, abajo-izq
function ordenar(p) {
  const s = p.map((q) => q.x + q.y), d = p.map((q) => q.y - q.x);
  return [p[s.indexOf(Math.min(...s))], p[d.indexOf(Math.min(...d))], p[s.indexOf(Math.max(...s))], p[d.indexOf(Math.max(...d))]];
}
/** Busca las 4 esquinas de la tarjeta. Devuelve puntos en píxeles de la imagen, o null. */
export async function detectarEsquinas(img) {
  await cargarCV(); const cv = window.cv;
  const k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
  const cvs = document.createElement("canvas"); cvs.width = Math.round(img.naturalWidth * k); cvs.height = Math.round(img.naturalHeight * k);
  cvs.getContext("2d").drawImage(img, 0, 0, cvs.width, cvs.height);
  const src = cv.imread(cvs), g = new cv.Mat(), ed = new cv.Mat(), cs = new cv.MatVector(), h = new cv.Mat();
  const area0 = cvs.width * cvs.height; let mejor = null, mejorA = 0;
  try {
    cv.cvtColor(src, g, cv.COLOR_RGBA2GRAY); cv.GaussianBlur(g, g, new cv.Size(5, 5), 0);
    for (const [a, b] of [[40, 120], [20, 70], [70, 200]]) {
      cv.Canny(g, ed, a, b); const kk = cv.getStructuringElement(cv.MORPH_RECT, new cv.Size(5, 5)); cv.dilate(ed, ed, kk); kk.delete();
      cv.findContours(ed, cs, h, cv.RETR_LIST, cv.CHAIN_APPROX_SIMPLE);
      for (let i = 0; i < cs.size(); i++) {
        const c = cs.get(i), A = cv.contourArea(c);
        if (A > 0.12 * area0 && A < 0.98 * area0 && A > mejorA) {
          const ap = new cv.Mat(); cv.approxPolyDP(c, ap, 0.02 * cv.arcLength(c, true), true);
          let pts = null;
          if (ap.rows === 4 && cv.isContourConvex(ap)) { pts = []; for (let j = 0; j < 4; j++) pts.push({ x: ap.data32S[j * 2], y: ap.data32S[j * 2 + 1] }); }
          else { const r = cv.minAreaRect(c), v = cv.RotatedRect.points(r); if (A > 0.8 * r.size.width * r.size.height) pts = v.map((q) => ({ x: q.x, y: q.y })); }
          ap.delete();
          if (pts) { mejor = pts; mejorA = A; }
        }
        c.delete();
      }
      if (mejor) break;
    }
  } finally { src.delete(); g.delete(); ed.delete(); cs.delete(); h.delete(); }
  return mejor ? ordenar(mejor).map((q) => ({ x: q.x / k, y: q.y / k })) : null;
}
// contraste automático: estira el brillo entre el 0,5% y el 99,5% (igual en los 3 colores, para no cambiar los tonos)
function niveles(cv2) {
  const x = cv2.getContext("2d"), im = x.getImageData(0, 0, cv2.width, cv2.height), d = im.data, h = new Uint32Array(256);
  for (let i = 0; i < d.length; i += 4) h[(d[i] * 77 + d[i + 1] * 150 + d[i + 2] * 29) >> 8]++;
  const n = d.length / 4; let a = 0, lo = 0, hi = 255;
  for (let v = 0; v < 256; v++) { a += h[v]; if (a > n * 0.005) { lo = v; break; } }
  a = 0; for (let v = 255; v >= 0; v--) { a += h[v]; if (a > n * 0.005) { hi = v; break; } }
  if (hi - lo < 60 || (lo < 8 && hi > 247)) return;
  const f = 255 / (hi - lo);
  for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, (d[i + c] - lo) * f));
  x.putImageData(im, 0, 0);
}
/** Endereza la imagen con esas 4 esquinas (o la imagen entera) a tamaño tarjeta. giro: 0/90/180/270. */
export async function enderezar(img, esquinas, giro = 0) {
  const out = document.createElement("canvas");
  let cv = null; try { await cargarCV(); cv = window.cv; } catch {}
  const W = img.naturalWidth, H = img.naturalHeight;
  const q = esquinas || [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }];
  // si la tarjeta quedó "parada", se acuesta
  const lado = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), ancho = (lado(q[0], q[1]) + lado(q[3], q[2])) / 2, alto = (lado(q[0], q[3]) + lado(q[1], q[2])) / 2;
  const pts = alto > ancho ? [q[3], q[0], q[1], q[2]] : q;
  out.width = ANCHO; out.height = ALTO;
  if (cv) {
    const src = cv.imread(img), dst = new cv.Mat();
    const a = cv.matFromArray(4, 1, cv.CV_32FC2, pts.flatMap((p) => [p.x, p.y])), b = cv.matFromArray(4, 1, cv.CV_32FC2, [0, 0, ANCHO, 0, ANCHO, ALTO, 0, ALTO]);
    const M = cv.getPerspectiveTransform(a, b);
    cv.warpPerspective(src, dst, M, new cv.Size(ANCHO, ALTO), cv.INTER_LINEAR, cv.BORDER_REPLICATE, new cv.Scalar());
    cv.imshow(out, dst); src.delete(); dst.delete(); a.delete(); b.delete(); M.delete();
  } else {   // sin OpenCV: recorte por el rectángulo que encierra las esquinas
    const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
    const c = out.getContext("2d");
    if (h > w) { c.translate(ANCHO, 0); c.rotate(Math.PI / 2); c.drawImage(img, x0, y0, w, h, 0, 0, ALTO, ANCHO); } else c.drawImage(img, x0, y0, w, h, 0, 0, ANCHO, ALTO);
  }
  niveles(out);
  if (!giro) return out;
  const r = document.createElement("canvas"), g90 = giro % 180 !== 0; r.width = ANCHO; r.height = ALTO;
  const c = r.getContext("2d"); c.translate(ANCHO / 2, ALTO / 2); c.rotate(giro * Math.PI / 180);
  if (g90) c.drawImage(out, -ALTO / 2, -ANCHO / 2, ALTO, ANCHO); else c.drawImage(out, -ANCHO / 2, -ALTO / 2);
  return r;
}

/** Editor de las 4 esquinas sobre un canvas. Devuelve { canvas, esquinas() } */
export function editorEsquinas(img, inicial) {
  const W = img.naturalWidth, H = img.naturalHeight, k = Math.min(1, 640 / Math.max(W, H));
  const cv2 = document.createElement("canvas"); cv2.width = Math.round(W * k); cv2.height = Math.round(H * k); cv2.className = "dni-editor";
  let p = (inicial || [{ x: W * 0.05, y: H * 0.05 }, { x: W * 0.95, y: H * 0.05 }, { x: W * 0.95, y: H * 0.95 }, { x: W * 0.05, y: H * 0.95 }]).map((q) => ({ x: q.x * k, y: q.y * k }));
  const x = cv2.getContext("2d");
  const dib = () => { x.drawImage(img, 0, 0, cv2.width, cv2.height); x.fillStyle = "rgba(0,0,0,.35)"; x.beginPath(); x.rect(0, 0, cv2.width, cv2.height);
    x.moveTo(p[0].x, p[0].y); for (const q of [p[3], p[2], p[1]]) x.lineTo(q.x, q.y); x.closePath(); x.fill("evenodd");
    x.strokeStyle = "#e33"; x.lineWidth = 2; x.beginPath(); p.forEach((q, i) => (i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y))); x.closePath(); x.stroke();
    for (const q of p) { x.fillStyle = "#fff"; x.strokeStyle = "#e33"; x.beginPath(); x.arc(q.x, q.y, 9, 0, 7); x.fill(); x.stroke(); } };
  let act = -1;
  const pos = (e) => { const r = cv2.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv2.width / r.width, y: (e.clientY - r.top) * cv2.height / r.height }; };
  cv2.addEventListener("pointerdown", (e) => { const m = pos(e); let d = 1e9; p.forEach((q, i) => { const z = Math.hypot(q.x - m.x, q.y - m.y); if (z < d) { d = z; act = i; } }); if (d > 40 * cv2.width / cv2.getBoundingClientRect().width) act = -1; else cv2.setPointerCapture(e.pointerId); });
  cv2.addEventListener("pointermove", (e) => { if (act < 0) return; const m = pos(e); p[act] = { x: Math.max(0, Math.min(cv2.width, m.x)), y: Math.max(0, Math.min(cv2.height, m.y)) }; dib(); });
  cv2.addEventListener("pointerup", () => { act = -1; });
  dib();
  return { canvas: cv2, esquinas: () => ordenar(p.map((q) => ({ ...q }))).map((q) => ({ x: q.x / k, y: q.y / k })) };
}

/** Hoja A4 con los DNI a tamaño real y lugar para firmar. personas: [{ rol, nombre, dni, frente: canvas|null, dorso: canvas|null }] */
export function pdfDnis(personas, titulo) {
  const { jsPDF } = window.jspdf; const doc = new jsPDF({ unit: "mm", format: "a4" });
  const cw = 85.6, ch = 54, x1 = (210 - cw * 2 - 8) / 2, x2 = x1 + cw + 8, alto = 88;
  personas.forEach((p, i) => {
    if (i && i % 3 === 0) doc.addPage();
    const y = 14 + (i % 3) * alto + (i % 3 === 0 && titulo ? 6 : 6);
    if (i % 3 === 0 && titulo) { doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(110); doc.text(titulo, 105, 12, { align: "center" }); }
    doc.setTextColor(0); doc.setFont("helvetica", "bold"); doc.setFontSize(11);
    doc.text(`${p.rol.toUpperCase()}: ${p.nombre}${p.dni ? "   -   DNI " + p.dni : ""}`, x1, y);
    for (const [lado, x] of [["frente", x1], ["dorso", x2]]) {
      const c = p[lado];
      if (c) doc.addImage(c.toDataURL("image/jpeg", 0.9), "JPEG", x, y + 3, cw, ch);
      else { doc.setDrawColor(170); doc.setLineDashPattern([1.5, 1.5], 0); doc.roundedRect(x, y + 3, cw, ch, 3, 3); doc.setLineDashPattern([], 0);
        doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.setTextColor(140); doc.text(`Sin foto del ${lado}`, x + cw / 2, y + 3 + ch / 2, { align: "center" }); doc.setTextColor(0); }
    }
    doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setDrawColor(0);
    const yf = y + 3 + ch + 15;
    doc.line(x1, yf, x1 + 80, yf); doc.line(x2, yf, x2 + 80, yf);
    doc.text("Firma", x1, yf + 4.5); doc.text("Aclaración y DNI", x2, yf + 4.5);
  });
  return doc;
}
