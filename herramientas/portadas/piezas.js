// Piezas para dibujar portadas ilustradas: gelatinas con cara, atrezo y fondos en SVG, con el trazo grueso y oscuro de la marca nueva.
// Todo devuelve texto SVG para un lienzo de 1260×1000 (se muestra a 630×500 con doble densidad). Sin texto escrito: la misma portada sirve en los tres idiomas
// (el título y el lema los pone la plantilla). El azar sale de una semilla: la misma escena da siempre la misma imagen.
const L = require('../ilustraciones/lib.js');
const { O, C, azar } = L;

const W = 1260, H = 1000;
const n1 = (v) => (Math.round(v * 10) / 10).toString();
let _id = 0;
const uid = (p) => p + '_' + (++_id);
const tr = (w) => ' stroke="' + O + '" stroke-width="' + n1(w) + '" stroke-linejoin="round" stroke-linecap="round"';
const grupo = (x, y, giro, k, dentro) => '<g transform="translate(' + n1(x) + ' ' + n1(y) + ')' + (giro ? ' rotate(' + n1(giro) + ')' : '') + (k && k !== 1 ? ' scale(' + k + ')' : '') + '">' + dentro + '</g>';
const grad = (id, c0, c1, v = true, extra = '') => '<linearGradient id="' + id + '" x1="0" y1="0" x2="' + (v ? 0 : 1) + '" y2="' + (v ? 1 : 0) + '">' + (extra || '') + '<stop offset="0" stop-color="' + c0 + '"/><stop offset="1" stop-color="' + c1 + '"/></linearGradient>';

// ---------- la gelatina ----------
// (x, y) es el centro del cuerpo; r, su radio. Opciones: c (color), w y h (proporciones), giro, sx y sy (aplastar o estirar), ojos, mira [dx, dy], cejas, boca, sombra.
function gel(x, y, r, o = {}) {
  const c = o.c || C.azul, w = o.w || 1, h = o.h || 1, rx = r * w, ry = r * h, t = o.trazo || Math.max(8, r * 0.085);
  const id = uid('gel');
  const d = 'M' + n1(-rx) + ' ' + n1(ry * 0.35) + ' C' + n1(-rx * 1.2) + ' ' + n1(-ry * 1.45) + ' ' + n1(rx * 1.2) + ' ' + n1(-ry * 1.45) + ' ' + n1(rx) + ' ' + n1(ry * 0.35) +
    ' C' + n1(rx) + ' ' + n1(ry * 0.95) + ' ' + n1(rx * 0.55) + ' ' + n1(ry) + ' 0 ' + n1(ry) + ' C' + n1(-rx * 0.55) + ' ' + n1(ry) + ' ' + n1(-rx) + ' ' + n1(ry * 0.95) + ' ' + n1(-rx) + ' ' + n1(ry * 0.35) + 'Z';
  const ex = rx * 0.34, ey = -ry * 0.18, ew = rx * 0.25, eh = ry * 0.3;
  const mira = o.mira || [0, 0];
  let cara = '';
  const ojo = (lado) => {
    const cx = lado * ex;
    if (o.ojos === 'feliz') return '<path d="M' + n1(cx - ew * 0.95) + ' ' + n1(ey + eh * 0.35) + ' Q' + n1(cx) + ' ' + n1(ey - eh * 1.2) + ' ' + n1(cx + ew * 0.95) + ' ' + n1(ey + eh * 0.35) + '" fill="none"' + tr(t * 0.95) + '/>';
    if (o.ojos === 'dormido') return '<path d="M' + n1(cx - ew * 0.95) + ' ' + n1(ey - eh * 0.1) + ' Q' + n1(cx) + ' ' + n1(ey + eh * 1.0) + ' ' + n1(cx + ew * 0.95) + ' ' + n1(ey - eh * 0.1) + '" fill="none"' + tr(t * 0.95) + '/>';
    const gr = o.ojos === 'asustado' ? 1.18 : o.ojos === 'entornado' ? 0.8 : 1;
    const pr = o.ojos === 'asustado' ? 0.34 : 0.55;
    const px = cx + mira[0] * ew * 0.42, py = ey + mira[1] * eh * 0.38;
    return '<ellipse cx="' + n1(cx) + '" cy="' + n1(ey) + '" rx="' + n1(ew * gr) + '" ry="' + n1(eh * gr * (o.ojos === 'entornado' ? 0.7 : 1)) + '" fill="#fff"' + tr(t * 0.42) + '/>' +
      '<ellipse cx="' + n1(px) + '" cy="' + n1(py) + '" rx="' + n1(ew * pr * gr * 1.15) + '" ry="' + n1(eh * pr * gr * 1.15) + '" fill="' + O + '"/>' +
      '<circle cx="' + n1(px + ew * 0.2) + '" cy="' + n1(py - eh * 0.22) + '" r="' + n1(ew * 0.17) + '" fill="#fff"/>';
  };
  cara += ojo(-1) + ojo(1);
  const cj = o.cejas;
  if (cj) {
    const by = ey - eh * 1.28, bw = ew * 1.2;
    const q = (lado, dy1, dy2) => '<path d="M' + n1(lado * ex - bw) + ' ' + n1(by + dy1) + ' L' + n1(lado * ex + bw) + ' ' + n1(by + dy2) + '" fill="none"' + tr(t * 1.05) + '/>';
    if (cj === 'enojado') cara += q(-1, -eh * 0.45, eh * 0.25) + q(1, eh * 0.25, -eh * 0.45);
    if (cj === 'triste') cara += q(-1, eh * 0.2, -eh * 0.4) + q(1, -eh * 0.4, eh * 0.2);
    if (cj === 'alza') cara += q(-1, eh * 0.05, -eh * 0.25) + q(1, -eh * 0.25, eh * 0.05);
  }
  const bx = 0, by2 = ry * 0.22;
  if (o.boca === 'o') cara += '<ellipse cx="' + bx + '" cy="' + n1(by2 + ry * 0.06) + '" rx="' + n1(rx * 0.1) + '" ry="' + n1(ry * 0.12) + '" fill="' + O + '"/>';
  else if (o.boca === 'sonrisa') cara += '<path d="M' + n1(-rx * 0.22) + ' ' + n1(by2) + ' Q0 ' + n1(by2 + ry * 0.26) + ' ' + n1(rx * 0.22) + ' ' + n1(by2) + '" fill="none"' + tr(t * 0.8) + '/>';
  else if (o.boca === 'abierta') cara += '<path d="M' + n1(-rx * 0.3) + ' ' + n1(by2 - ry * 0.02) + ' L' + n1(rx * 0.3) + ' ' + n1(by2 - ry * 0.02) + ' Q0 ' + n1(by2 + ry * 0.5) + ' ' + n1(-rx * 0.3) + ' ' + n1(by2 - ry * 0.02) + 'Z" fill="' + O + '"' + tr(t * 0.5) + '/><ellipse cx="0" cy="' + n1(by2 + ry * 0.24) + '" rx="' + n1(rx * 0.14) + '" ry="' + n1(ry * 0.07) + '" fill="' + C.rosa + '"/>';
  else if (o.boca === 'ondas') cara += '<path d="M' + n1(-rx * 0.24) + ' ' + n1(by2 + ry * 0.04) + ' q' + n1(rx * 0.12) + ' ' + n1(-ry * 0.1) + ' ' + n1(rx * 0.24) + ' 0 t' + n1(rx * 0.24) + ' 0" fill="none"' + tr(t * 0.8) + '/>';
  else if (o.boca === 'recta') cara += '<path d="M' + n1(-rx * 0.2) + ' ' + n1(by2 + ry * 0.05) + ' L' + n1(rx * 0.2) + ' ' + n1(by2 + ry * 0.05) + '" fill="none"' + tr(t * 0.8) + '/>';
  const rub = o.rubor ? '<ellipse cx="' + n1(-rx * 0.62) + '" cy="' + n1(ry * 0.1) + '" rx="' + n1(rx * 0.16) + '" ry="' + n1(ry * 0.09) + '" fill="' + C.rosa + '" opacity=".45"/><ellipse cx="' + n1(rx * 0.62) + '" cy="' + n1(ry * 0.1) + '" rx="' + n1(rx * 0.16) + '" ry="' + n1(ry * 0.09) + '" fill="' + C.rosa + '" opacity=".45"/>' : '';
  const sombra = o.sombra === false ? '' : L.sombra(x, y + ry * 0.98, rx * 1.05, { ry: rx * 0.22 });
  const cuerpo = '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath><path d="' + d + '" fill="' + c + '"/>' +
    '<g clip-path="url(#' + id + ')"><ellipse cx="0" cy="' + n1(ry * 1.0) + '" rx="' + n1(rx * 1.3) + '" ry="' + n1(ry * 0.5) + '" fill="#000" opacity=".17"/>' +
    '<path d="M' + n1(-rx * 0.62) + ' ' + n1(-ry * 0.02) + ' Q' + n1(-rx * 0.72) + ' ' + n1(-ry * 0.52) + ' ' + n1(-rx * 0.38) + ' ' + n1(-ry * 0.72) + '" fill="none" stroke="#fff" stroke-width="' + n1(Math.max(7, r * 0.09)) + '" stroke-linecap="round" opacity=".6"/></g>' +
    '<path d="' + d + '" fill="none"' + tr(t) + '/>' + rub + cara;
  return sombra + grupo(x, y, o.giro || 0, 1, '<g transform="scale(' + (o.sx || 1) + ' ' + (o.sy || 1) + ')">' + cuerpo + '</g>');
}

// ---------- puestos sobre la cabeza ----------
function corona(x, y, s, giro = 0) {   // (x, y) = donde se apoya, al centro
  const k = s / 100;
  const cubo = (cx, cy, c, g) => '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + g + ')"><rect x="-13" y="-13" width="26" height="26" rx="5" fill="' + c + '"' + tr(5) + '/><rect x="-8" y="-8" width="9" height="4" rx="2" fill="#fff" opacity=".8"/></g>';
  return grupo(x, y, giro, k, '<path d="M-64 0 L-64 -52 L-34 -22 L0 -68 L34 -22 L64 -52 L64 0 Z" fill="' + C.oro + '"' + tr(9) + '/><rect x="-60" y="-14" width="120" height="11" fill="' + O + '" opacity=".18"/>' + cubo(-64, -66, '#2FB36D', -10) + cubo(0, -84, C.rosa, 6) + cubo(64, -66, '#8EC9F5', 12));
}
function toque(x, y, s, giro = 0) {   // gorro de cocinero
  const k = s / 100;
  return grupo(x, y, giro, k, '<rect x="-46" y="-34" width="92" height="38" rx="8" fill="#fff"' + tr(8) + '/><path d="M-52 -30 C-84 -44 -76 -96 -40 -92 C-34 -122 18 -126 30 -94 C70 -102 82 -52 52 -30Z" fill="#fff"' + tr(8) + '/><path d="M-20 -30 Q-24 -62 -16 -84 M16 -30 Q22 -62 14 -84" fill="none" stroke="#c9d6e6" stroke-width="5" stroke-linecap="round"/>');
}
function gorra(x, y, s, { c = C.rojo, giro = 0 } = {}) {   // gorra de repartidor con visera hacia la derecha
  const k = s / 100;
  return grupo(x, y, giro, k, '<path d="M-62 0 C-62 -64 62 -64 62 0Z" fill="' + c + '"' + tr(8) + '/><path d="M10 -2 C50 -12 98 -8 112 6 C80 14 36 12 10 4Z" fill="' + c + '"' + tr(8) + '/><circle cx="0" cy="-60" r="9" fill="' + C.amarillo + '"' + tr(5) + '/><path d="M-30 -30 Q0 -48 30 -30" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".5"/>');
}
function gafas(x, y, s, giro = 0) {   // gafas de laboratorio sobre la frente
  const k = s / 100;
  return grupo(x, y, giro, k, '<path d="M-96 6 Q0 -24 96 6" fill="none" stroke="#2b2f3a" stroke-width="16" stroke-linecap="round"/><circle cx="-44" cy="0" r="36" fill="#bfe8ff"' + tr(9) + '/><circle cx="44" cy="0" r="36" fill="#bfe8ff"' + tr(9) + '/><path d="M-62 -12 Q-50 -26 -32 -22 M26 -12 Q38 -26 56 -22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".9"/><rect x="-12" y="-6" width="24" height="12" fill="#2b2f3a"/>');
}
function casco(x, y, s, giro = 0) {   // casco de obra
  const k = s / 100;
  return grupo(x, y, giro, k, '<path d="M-66 0 C-66 -72 66 -72 66 0Z" fill="#ffc21f"' + tr(8) + '/><rect x="-78" y="-8" width="156" height="16" rx="8" fill="#ffc21f"' + tr(8) + '/><rect x="-12" y="-66" width="24" height="52" fill="#e8a000" opacity=".7"/>');
}
function lazo(x, y, s, c = C.rosa, giro = 0) {
  const k = s / 100;
  return grupo(x, y, giro, k, '<path d="M0 0 L-52 -30 L-52 30Z M0 0 L52 -30 L52 30Z" fill="' + c + '"' + tr(8) + '/><circle r="14" fill="' + c + '"' + tr(8) + '/>');
}

// ---------- música ----------
function nota(x, y, s, c = '#fff', giro = 0, doble = false) {
  const k = s / 100;
  const una = '<ellipse cx="0" cy="0" rx="26" ry="19" transform="rotate(-20)" fill="' + c + '"' + tr(8) + '/><path d="M20 -8 V-92" stroke="' + O + '" stroke-width="22" stroke-linecap="round"/><path d="M20 -8 V-92" stroke="' + c + '" stroke-width="8" stroke-linecap="round"/>';
  if (doble) return grupo(x, y, giro, k, '<g transform="translate(-34 0)">' + una + '</g><g transform="translate(34 -16)">' + una + '</g><path d="M-14 -100 L54 -116" stroke="' + O + '" stroke-width="30" stroke-linecap="round"/><path d="M-14 -100 L54 -116" stroke="' + c + '" stroke-width="16" stroke-linecap="round"/>');
  return grupo(x, y, giro, k, una + '<path d="M20 -92 Q60 -76 52 -36" fill="none" stroke="' + O + '" stroke-width="22" stroke-linecap="round"/><path d="M20 -92 Q60 -76 52 -36" fill="none" stroke="' + c + '" stroke-width="8" stroke-linecap="round"/>');
}
function tambor(x, y, s, c = C.rosa, giro = 0) {   // (x, y) = centro del parche; s = ancho
  const k = s / 200;
  return grupo(x, y, giro, k, '<path d="M-100 0 V92 Q0 138 100 92 V0Z" fill="' + c + '"' + tr(11) + '/><path d="M-100 20 L-60 96 M-52 38 L-8 110 M0 44 L40 108 M52 38 L90 96" fill="none" stroke="#fff" stroke-width="8" opacity=".5" stroke-linecap="round"/><ellipse cx="0" cy="0" rx="100" ry="34" fill="#fff6e0"' + tr(11) + '/><ellipse cx="0" cy="-2" rx="76" ry="22" fill="none" stroke="' + O + '" stroke-width="5" opacity=".18"/>');
}
function baqueta(x, y, largo, giro = 0) {
  return grupo(x, y, giro, 1, '<line x1="0" y1="0" x2="' + largo + '" y2="0" stroke="' + O + '" stroke-width="22" stroke-linecap="round"/><line x1="0" y1="0" x2="' + largo + '" y2="0" stroke="#e9c07a" stroke-width="10" stroke-linecap="round"/><circle cx="' + largo + '" cy="0" r="17" fill="#e9c07a"' + tr(7) + '/>');
}
function orbe(x, y, r, c, { estela = 0, brillo = true } = {}) {   // gota de gelatina que cae al compás
  let s = '';
  if (estela) s += '<path d="M' + n1(x - r * 0.8) + ' ' + n1(y - r * 0.3) + ' L' + x + ' ' + n1(y - r * 0.3 - estela) + ' L' + n1(x + r * 0.8) + ' ' + n1(y - r * 0.3) + 'Z" fill="' + c + '" opacity=".35"/>';
  s += '<path d="M' + x + ' ' + n1(y - r * 1.5) + ' C' + n1(x + r * 0.5) + ' ' + n1(y - r * 0.8) + ' ' + n1(x + r * 1.1) + ' ' + n1(y - r * 0.4) + ' ' + n1(x + r * 1.1) + ' ' + n1(y + r * 0.1) + ' C' + n1(x + r * 1.1) + ' ' + n1(y + r * 0.9) + ' ' + n1(x + r * 0.5) + ' ' + n1(y + r * 1.15) + ' ' + x + ' ' + n1(y + r * 1.15) + ' C' + n1(x - r * 0.5) + ' ' + n1(y + r * 1.15) + ' ' + n1(x - r * 1.1) + ' ' + n1(y + r * 0.9) + ' ' + n1(x - r * 1.1) + ' ' + n1(y + r * 0.1) + ' C' + n1(x - r * 1.1) + ' ' + n1(y - r * 0.4) + ' ' + n1(x - r * 0.5) + ' ' + n1(y - r * 0.8) + ' ' + x + ' ' + n1(y - r * 1.5) + 'Z" fill="' + c + '"' + tr(Math.max(7, r * 0.17)) + '/>';
  if (brillo) s += '<path d="M' + n1(x - r * 0.6) + ' ' + n1(y + r * 0.05) + ' Q' + n1(x - r * 0.62) + ' ' + n1(y - r * 0.35) + ' ' + n1(x - r * 0.28) + ' ' + n1(y - r * 0.55) + '" fill="none" stroke="#fff" stroke-width="' + n1(Math.max(6, r * 0.16)) + '" stroke-linecap="round" opacity=".85"/>';
  return s;
}

// ---------- bloques ----------
function bloque(x, y, w, h, c, o = {}) {   // losa de gelatina (x, y = centro); con ojos si o.ojos
  const t = o.trazo || 10, r = Math.min(h * 0.42, 34);
  let s = '<rect x="' + n1(x - w / 2) + '" y="' + n1(y - h / 2) + '" width="' + n1(w) + '" height="' + n1(h) + '" rx="' + n1(r) + '" fill="' + c + '"' + tr(t) + '/>';
  s += '<path d="M' + n1(x - w / 2 + r * 0.9) + ' ' + n1(y - h / 2 + h * 0.26) + ' H' + n1(x - w / 2 + w * 0.42) + '" stroke="#fff" stroke-width="' + n1(h * 0.14) + '" stroke-linecap="round" opacity=".6"/>';
  s += '<path d="M' + n1(x - w / 2 + r * 0.6) + ' ' + n1(y + h / 2 - t * 0.9) + ' H' + n1(x + w / 2 - r * 0.6) + '" stroke="#000" stroke-width="' + n1(h * 0.16) + '" stroke-linecap="round" opacity=".14"/>';
  if (o.ojos) {
    const ex = (o.ojosX == null ? 0.18 : o.ojosX) * w, dx = o.mira || 0;
    for (const lado of [-1, 1]) s += '<ellipse cx="' + n1(x + ex * lado) + '" cy="' + n1(y) + '" rx="' + n1(h * 0.2) + '" ry="' + n1(h * 0.26) + '" fill="#fff"' + tr(4) + '/><ellipse cx="' + n1(x + ex * lado + dx * h * 0.07) + '" cy="' + n1(y + (o.miraY || 0) * h * 0.06) + '" rx="' + n1(h * 0.11) + '" ry="' + n1(h * 0.15) + '" fill="' + O + '"/><circle cx="' + n1(x + ex * lado + dx * h * 0.07 + h * 0.04) + '" cy="' + n1(y - h * 0.06) + '" r="' + n1(h * 0.04) + '" fill="#fff"/>';
  }
  return s;
}

// ---------- escenario del juego de rebotes ----------
function resortera(x, y, s) {   // horquilla de madera; (x, y) = base
  const k = s / 100;
  return grupo(x, y, 0, k, '<path d="M-16 0 V-92 L-66 -176 M16 0 V-92 L66 -176" fill="none" stroke="' + O + '" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"/><path d="M-16 0 V-92 L-66 -176 M16 0 V-92 L66 -176" fill="none" stroke="#b97a3e" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><path d="M-30 -60 L-30 -20" stroke="#8a5a2b" stroke-width="8" stroke-linecap="round" opacity=".7"/>');
}
function trampolin(x, y, w, c = C.rosa) {   // (x, y) = centro del tablero
  return '<path d="M' + n1(x - w * 0.36) + ' ' + n1(y + 8) + ' L' + n1(x - w * 0.42) + ' ' + n1(y + 110) + ' M' + n1(x + w * 0.36) + ' ' + n1(y + 8) + ' L' + n1(x + w * 0.42) + ' ' + n1(y + 110) + '" stroke="' + O + '" stroke-width="22" stroke-linecap="round"/><path d="M' + n1(x - w * 0.36) + ' ' + n1(y + 8) + ' L' + n1(x - w * 0.42) + ' ' + n1(y + 110) + ' M' + n1(x + w * 0.36) + ' ' + n1(y + 8) + ' L' + n1(x + w * 0.42) + ' ' + n1(y + 110) + '" stroke="#9aa6b2" stroke-width="9" stroke-linecap="round"/>' +
    '<path d="M' + n1(x - w / 2) + ' ' + n1(y - 18) + ' Q' + x + ' ' + n1(y + 30) + ' ' + n1(x + w / 2) + ' ' + n1(y - 18) + ' V' + n1(y + 12) + ' Q' + x + ' ' + n1(y + 62) + ' ' + n1(x - w / 2) + ' ' + n1(y + 12) + 'Z" fill="' + c + '"' + tr(10) + '/><path d="M' + n1(x - w * 0.38) + ' ' + n1(y - 2) + ' Q' + x + ' ' + n1(y + 36) + ' ' + n1(x + w * 0.38) + ' ' + n1(y - 2) + '" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".6"/>';
}
function bandera(x, y, s, c = C.rojo, giro = 0) {   // (x, y) = pie del asta
  const k = s / 100;
  return grupo(x, y, giro, k, '<line x1="0" y1="0" x2="0" y2="-210" stroke="' + O + '" stroke-width="22" stroke-linecap="round"/><line x1="0" y1="0" x2="0" y2="-210" stroke="#e8e2d2" stroke-width="8" stroke-linecap="round"/><path d="M6 -206 C52 -228 92 -186 140 -206 C132 -170 132 -150 140 -118 C92 -138 52 -100 6 -122Z" fill="' + c + '"' + tr(9) + '/><circle cx="0" cy="-214" r="13" fill="' + C.oro + '"' + tr(6) + '/>');
}
function estrella(x, y, r, c = C.amarillo, giro = 0) {
  const pts = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.46 : r; pts.push(n1(Math.cos(a) * rr) + ',' + n1(Math.sin(a) * rr)); }
  return grupo(x, y, giro, 1, '<polygon points="' + pts.join(' ') + '" fill="' + c + '"' + tr(Math.max(6, r * 0.2)) + '/><path d="M' + n1(-r * 0.3) + ' ' + n1(-r * 0.1) + ' L' + n1(-r * 0.12) + ' ' + n1(-r * 0.5) + '" stroke="#fff" stroke-width="' + n1(Math.max(4, r * 0.13)) + '" stroke-linecap="round" opacity=".85"/>');
}
function huella(puntos, { c = '#fff', r = 9, paso = 1 } = {}) {   // trayectoria punteada: [[x,y],…] → puntos
  let s = '';
  puntos.forEach(([px, py], i) => { if (i % paso === 0) s += '<circle cx="' + n1(px) + '" cy="' + n1(py) + '" r="' + n1(r) + '" fill="' + c + '"' + tr(Math.max(3, r * 0.4)) + '/>'; });
  return s;
}
function parabola(x0, y0, x1, y1, alto, n) {   // n puntos sobre un arco de x0,y0 a x1,y1 con la cumbre `alto` píxeles por encima de la recta
  const pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - 4 * alto * t * (1 - t)]); } return pts;
}

// ---------- arena ----------
function granos(A, x0, y0, x1, y1, n, c, { r = 5 } = {}) {
  let s = ''; for (let i = 0; i < n; i++) s += '<circle cx="' + n1(x0 + A() * (x1 - x0)) + '" cy="' + n1(y0 + A() * (y1 - y0)) + '" r="' + n1(r * (0.6 + A() * 0.8)) + '" fill="' + c + '"/>'; return s;
}
function cubeta(x, y, s, giro = 0) {   // balde de latón inclinado para verter; (x, y) = centro
  const k = s / 100;
  return grupo(x, y, giro, k, '<path d="M-70 -64 H70 L52 70 H-52Z" fill="#ff8a3d"' + tr(10) + '/><path d="M-62 -28 H62 M-56 20 H56" stroke="#e86a14" stroke-width="12" opacity=".6"/><ellipse cx="0" cy="-64" rx="70" ry="18" fill="#ffd9a8"' + tr(10) + '/><path d="M-66 -70 C-60 -150 60 -150 66 -70" fill="none"' + tr(10) + '/><path d="M-30 -30 L-24 40" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".55"/>');
}

// ---------- ciudad ----------
function casa(x, y, s, techo = C.rojo, pared = '#fff6e0', puerta = '#8a5a2b') {   // (x, y) = centro de la base
  const k = s / 100;
  return grupo(x, y, 0, k, '<rect x="-70" y="-90" width="140" height="90" rx="6" fill="' + pared + '"' + tr(9) + '/><path d="M-90 -86 L0 -168 L90 -86Z" fill="' + techo + '"' + tr(9) + '/><rect x="-18" y="-58" width="36" height="58" rx="8" fill="' + puerta + '"' + tr(7) + '/><rect x="30" y="-70" width="28" height="28" rx="5" fill="#bfe8ff"' + tr(6) + '/><rect x="-58" y="-70" width="28" height="28" rx="5" fill="#bfe8ff"' + tr(6) + '/><rect x="38" y="-150" width="22" height="44" fill="#b95b3a"' + tr(6) + '/>');
}
function tienda(x, y, s, c1 = '#ff5b9f') {   // gelatería con toldo a rayas
  const k = s / 100; let rayas = '';
  for (let i = 0; i < 6; i++) rayas += '<path d="M' + (-96 + i * 32) + ' -100 h32 v36 q-16 20 -32 0Z" fill="' + (i % 2 ? '#fff' : c1) + '"' + tr(6) + '/>';
  return grupo(x, y, 0, k, '<rect x="-84" y="-112" width="168" height="112" rx="8" fill="#fff0d6"' + tr(9) + '/><rect x="-46" y="-66" width="92" height="66" rx="6" fill="#7a4a2a"' + tr(7) + '/><rect x="-36" y="-60" width="72" height="30" rx="4" fill="#ffd9a8"/>' + rayas + '<path d="M0 -176 C-26 -140 -30 -120 0 -116 C30 -120 26 -140 0 -176Z" fill="#7de3b1"' + tr(7) + '/><path d="M-10 -144 Q-12 -130 -6 -124" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/><rect x="-8" y="-118" width="16" height="12" fill="#8a5a2b"' + tr(5) + '/>');
}
function globoPedido(x, y, s, c, giro = 0, { prisa = false } = {}) {   // globo con una gelatina dentro (el pedido de la casa)
  const k = s / 100;
  return grupo(x, y, giro, k, '<ellipse cx="0" cy="0" rx="64" ry="56" fill="#fff"' + tr(9) + '/><path d="M-14 50 L-4 84 L22 48Z" fill="#fff"' + tr(9) + '/><path d="M-18 46 L22 46" stroke="#fff" stroke-width="12"/>' + (prisa ? '<circle cx="0" cy="-2" r="34" fill="#fff"' + tr(6) + '/><path d="M0 -22 V-2 L16 8" fill="none"' + tr(8) + '/>' : '<path d="M-26 22 C-30 -8 -12 -34 0 -34 C12 -34 30 -8 26 22Z" fill="' + c + '"' + tr(7) + '/><path d="M-14 8 Q-15 -8 -6 -18" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".8"/>'));
}
function caja(x, y, s, c = '#e2b277', giro = 0) {   // caja de reparto con un moño
  const k = s / 100;
  return grupo(x, y, giro, k, '<rect x="-60" y="-44" width="120" height="88" rx="10" fill="' + c + '"' + tr(9) + '/><rect x="-12" y="-44" width="24" height="88" fill="#fff6e0" opacity=".85"/><path d="M0 -44 C-34 -86 -52 -44 0 -44 C52 -44 34 -86 0 -44Z" fill="' + C.rosa + '"' + tr(7) + '/>');
}

// ---------- colonia ----------
function castillo(x, y, s) {   // castillo rosa; (x, y) = centro de la base
  const k = s / 100;
  const torre = (cx, w, h, techo) => '<rect x="' + (cx - w / 2) + '" y="' + (-h) + '" width="' + w + '" height="' + h + '" fill="#ffc6df"' + tr(9) + '/><path d="M' + (cx - w / 2 - 12) + ' ' + (-h + 4) + ' L' + cx + ' ' + (-h - w * 0.95) + ' L' + (cx + w / 2 + 12) + ' ' + (-h + 4) + 'Z" fill="' + techo + '"' + tr(9) + '/><rect x="' + (cx - 10) + '" y="' + (-h * 0.62) + '" width="20" height="34" rx="10" fill="#7a4a8a"' + tr(5) + '/>';
  return grupo(x, y, 0, k, torre(-120, 74, 190, '#b06be0') + torre(120, 74, 190, '#b06be0') + '<rect x="-96" y="-140" width="192" height="140" fill="#ffd9ea"' + tr(9) + '/>' + torre(0, 110, 250, '#ee4f96') +
    '<path d="M-34 0 V-62 Q-34 -92 0 -92 Q34 -92 34 -62 V0Z" fill="#8a5a2b"' + tr(8) + '/><rect x="-22" y="-176" width="44" height="52" rx="22" fill="#bfe8ff"' + tr(7) + '/>');
}
function mosca(x, y, s, giro = 0) {
  const k = s / 100;
  return grupo(x, y, giro, k, '<ellipse cx="-30" cy="-34" rx="38" ry="22" transform="rotate(-30 -30 -34)" fill="#e6f6ff" opacity=".9"' + tr(5) + '/><ellipse cx="22" cy="-38" rx="38" ry="22" transform="rotate(25 22 -38)" fill="#e6f6ff" opacity=".9"' + tr(5) + '/><ellipse cx="0" cy="0" rx="40" ry="30" fill="#2b2f3a"' + tr(8) + '/><circle cx="34" cy="-6" r="22" fill="#2b2f3a"' + tr(8) + '/><circle cx="42" cy="-12" r="10" fill="#ff5d5d"/><circle cx="26" cy="-10" r="10" fill="#ff5d5d"/>');
}
function olla(x, y, s, c = '#6e7b8c') {   // marmita al fuego con vapor; (x, y) = centro de la base
  const k = s / 100;
  return grupo(x, y, 0, k, '<path d="M-80 -92 H80 C90 -30 60 10 0 10 C-60 10 -90 -30 -80 -92Z" fill="' + c + '"' + tr(10) + '/><ellipse cx="0" cy="-92" rx="82" ry="20" fill="#7de3b1"' + tr(10) + '/><path d="M-66 -66 Q-60 -22 -30 -6" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".5"/><path d="M-60 10 L-82 46 M60 10 L82 46" stroke="' + O + '" stroke-width="16" stroke-linecap="round"/>');
}
function pastel(x, y, s) {   // pastel de gelatina de tres pisos con una cereza; (x, y) = centro de la base
  const k = s / 100;
  const piso = (w, h, yy, c) => '<path d="M' + (-w / 2) + ' ' + yy + ' V' + (yy - h + 26) + ' Q' + (-w / 2) + ' ' + (yy - h) + ' ' + (-w / 2 + 28) + ' ' + (yy - h) + ' H' + (w / 2 - 28) + ' Q' + (w / 2) + ' ' + (yy - h) + ' ' + (w / 2) + ' ' + (yy - h + 26) + ' V' + yy + 'Z" fill="' + c + '"' + tr(10) + '/><path d="M' + (-w / 2 + 24) + ' ' + (yy - h + 28) + ' V' + (yy - 22) + '" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".55"/>';
  return grupo(x, y, 0, k, piso(260, 96, 0, '#ff8fc0') + piso(196, 92, -90, '#7de3b1') + piso(132, 88, -176, '#ffd95e') + '<circle cx="0" cy="-286" r="24" fill="' + C.rojo + '"' + tr(8) + '/><path d="M0 -308 Q14 -336 40 -338" fill="none"' + tr(7) + '/><circle cx="-8" cy="-292" r="6" fill="#fff" opacity=".8"/>');
}
function mesaBanquete(x, y, ancho) {   // tablero con mantel de cuadros; (x, y) = centro del borde superior
  let cuad = ''; for (let i = 0; i < ancho / 70; i++) cuad += '<rect x="' + n1(x - ancho / 2 + i * 70) + '" y="' + n1(y + 6) + '" width="35" height="96" fill="#ff5b7f" opacity=".16"/>';
  return '<path d="M' + n1(x - ancho / 2) + ' ' + y + ' H' + n1(x + ancho / 2) + ' V' + n1(y + 100) + ' Q' + n1(x + ancho / 2 - 30) + ' ' + n1(y + 140) + ' ' + n1(x + ancho / 2 - 60) + ' ' + n1(y + 100) + ' Q' + n1(x + ancho / 2 - 90) + ' ' + n1(y + 140) + ' ' + n1(x + ancho / 2 - 120) + ' ' + n1(y + 100) + ' H' + n1(x - ancho / 2) + 'Z" fill="#fff"' + tr(10) + '/>' + cuad + '<rect x="' + n1(x - ancho / 2) + '" y="' + y + '" width="' + n1(ancho) + '" height="14" fill="#ffd0e2"' + tr(8) + '/>';
}
function cubierto(x, y, s, giro = 0) {   // tenedor
  const k = s / 100;
  return grupo(x, y, giro, k, '<path d="M-26 -120 V-60 Q-26 -36 0 -36 Q26 -36 26 -60 V-120 M0 -120 V-36" fill="none" stroke="' + O + '" stroke-width="22" stroke-linecap="round"/><path d="M-26 -120 V-60 Q-26 -36 0 -36 Q26 -36 26 -60 V-120 M0 -120 V-36" fill="none" stroke="#e7edf5" stroke-width="9" stroke-linecap="round"/><path d="M0 -36 V90" stroke="' + O + '" stroke-width="22" stroke-linecap="round"/><path d="M0 -36 V90" stroke="#e7edf5" stroke-width="9" stroke-linecap="round"/>');
}
function zzz(x, y, s) {   // tres «z» dibujadas (no es texto), cada una más grande
  const z = (dx, dy, k) => '<path d="M' + n1(x + dx) + ' ' + n1(y + dy) + ' h' + n1(s * k) + ' l-' + n1(s * k) + ' ' + n1(s * k * 1.1) + ' h' + n1(s * k) + '" fill="none" stroke="' + O + '" stroke-width="' + n1(s * k * 0.55) + '" stroke-linecap="round" stroke-linejoin="round"/><path d="M' + n1(x + dx) + ' ' + n1(y + dy) + ' h' + n1(s * k) + ' l-' + n1(s * k) + ' ' + n1(s * k * 1.1) + ' h' + n1(s * k) + '" fill="none" stroke="#fff" stroke-width="' + n1(s * k * 0.25) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  return z(0, 0, 0.5) + z(s * 0.7, -s * 0.8, 0.7) + z(s * 1.5, -s * 1.8, 0.95);
}

// ---------- fondos ----------
function cieloDegradado(c0, c1, extra = []) {
  const id = uid('cl');
  return '<defs>' + grad(id, c0, c1) + '</defs><rect width="' + W + '" height="' + H + '" fill="url(#' + id + ')"/>';
}
function nubes(semilla, lista, { c = '#fff', trazo = 9 } = {}) {   // lista: [[x, y, r], …]
  const A = azar(semilla); return lista.map(([x, y, r]) => L.nube(x, y, r, { c, semilla: Math.floor(A() * 1000) + 1, trazo })).join('');
}
function colinas(y, c0, c1, { seed = 1, alto = 120, borde = '#bff08c' } = {}) {
  const A = azar(seed), id = uid('co');
  const a = y - alto * (0.6 + A() * 0.4), b = y - alto * (0.2 + A() * 0.5), cc = y - alto * (0.5 + A() * 0.5);
  const d = 'M-20 ' + n1(y) + ' Q' + n1(W * 0.2) + ' ' + n1(a - alto * 0.4) + ' ' + n1(W * 0.42) + ' ' + n1(b) + ' T' + n1(W * 0.8) + ' ' + n1(cc) + ' T' + (W + 20) + ' ' + n1(y - alto * 0.3) + ' V' + (H + 20) + ' H-20Z';
  return '<defs>' + grad(id, c0, c1) + '</defs><path d="' + d + '" fill="url(#' + id + ')"/><path d="' + d.split(' V')[0] + '" fill="none" stroke="' + borde + '" stroke-width="10" stroke-linecap="round"/>';
}
function hierbaSuelta(semilla, y0, y1, n = 26, c = '#4e9d3d') {
  const A = azar(semilla); let s = '';
  for (let i = 0; i < n; i++) { const x = A() * W, y = y0 + A() * (y1 - y0), k = 0.9 + A() * 0.9; s += '<path d="M' + n1(x) + ' ' + n1(y) + ' l-' + n1(10 * k) + ' -' + n1(24 * k) + ' M' + n1(x) + ' ' + n1(y) + ' l0 -' + n1(30 * k) + ' M' + n1(x) + ' ' + n1(y) + ' l' + n1(10 * k) + ' -' + n1(24 * k) + '" stroke="' + c + '" stroke-width="7" stroke-linecap="round" fill="none"/>'; }
  return s;
}
function chispas(semilla, n, { x0 = 0, x1 = W, y0 = 0, y1 = H, c = '#fff', min = 8, max = 22 } = {}) {
  const A = azar(semilla); let s = ''; for (let i = 0; i < n; i++) s += L.destello(x0 + A() * (x1 - x0), y0 + A() * (y1 - y0), min + A() * (max - min), { c }); return s;
}
function rayosSol(cx, cy, c = '#fff6c9', { n = 22, alfa = 0.18, largo = 1500 } = {}) {
  let s = ''; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, b = a + Math.PI / n * 0.9; s += '<polygon points="' + cx + ',' + cy + ' ' + n1(cx + Math.cos(a) * largo) + ',' + n1(cy + Math.sin(a) * largo) + ' ' + n1(cx + Math.cos(b) * largo) + ',' + n1(cy + Math.sin(b) * largo) + '" fill="' + c + '" opacity="' + alfa + '"/>'; }
  return s;
}

module.exports = { L, O, C, W, H, n1, uid, tr, grupo, grad, azar,
  gel, corona, toque, gorra, gafas, casco, lazo, nota, tambor, baqueta, orbe, bloque, resortera, trampolin, bandera, estrella, huella, parabola,
  granos, cubeta, casa, tienda, globoPedido, caja, castillo, mosca, olla, pastel, mesaBanquete, cubierto, zzz,
  cieloDegradado, nubes, colinas, hierbaSuelta, chispas, rayosSol };
