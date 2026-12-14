// Escenas de portada: una ilustración propia por juego, en el estilo de la marca nueva (trazo grueso y oscuro, gelatinas con cara).
// Cada escena es una función que devuelve texto SVG para el lienzo de 1260×1000, de atrás hacia adelante. La plantilla herramientas/portada-escena.html pone encima
// el título (arriba, hasta y≈340), el lema y el sello, así que lo importante de cada escena vive de y≈400 hacia abajo y el cielo/fondo llena el resto.
// Se usan desde juego.json → portada: { "estilo": "escena", "escena": "<nombre>" }.
const P = require('./piezas.js');
const { L, O, C, W, H, n1, tr, grupo, grad, uid, azar, gel } = P;

const VERDE = '#46c68d', ROSA = '#ef4f93', AZUL = '#2f6fe0', MORADO = '#8a5cd6', NARANJA = '#ff9a3d', CIAN = '#3ec6d8', AMARILLO = '#ffd95e', ROJO = '#e24a33';

// ------------------------------------------------------------------ Torre Gelatina
function torre() {
  let s = '';
  s += P.cieloDegradado('#5a49f5', '#ff9fe0');
  s += P.rayosSol(630, 780, '#fff', { alfa: 0.09 });
  s += '<circle cx="1110" cy="330" r="120" fill="#ffe27a" opacity=".35"/><circle cx="1110" cy="330" r="70" fill="#ffe27a"' + tr(10) + '/>';
  s += P.chispas(3, 26, { y1: 700, c: '#fff', min: 7, max: 20 });
  s += P.nubes(5, [[150, 500, 62], [1090, 560, 58], [230, 760, 74]]);
  // la torre, de abajo hacia arriba
  const colores = ['#ff5b7f', NARANJA, AMARILLO, '#7be08a', CIAN, '#4b8cff', '#8a5cd6'];
  const anchos = [480, 462, 440, 422, 402, 382, 356], dx = [0, 14, -10, 12, -8, 6, -4];
  const alto = 66, paso = 60, yBase = 958;
  for (let i = 0; i < colores.length; i++) s += P.bloque(630 + dx[i], yBase - i * paso, anchos[i], alto, colores[i], { ojos: i >= 3, ojosX: 0.17, mira: i === 6 ? 1.2 : 0.4, miraY: i === 6 ? -1 : 0.3 });
  const yTop = yBase - 6 * paso;
  // el pedazo cortado, cayendo asustado
  s += '<path d="M968 700 v-70 M1006 676 v-96 M1044 700 v-70" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".85"/>';
  s += grupo(1010, 780, 24, 1, P.bloque(0, 0, 150, alto, '#4b8cff', { ojos: true, ojosX: 0.2, mira: -1, miraY: 1 }));
  s += L.nube(1060, 930, 60, { c: '#fff', semilla: 8, trazo: 8 });
  // el bloque nuevo, a punto de caer; guías punteadas hacia la torre
  const gx0 = 630 - 4 - 356 / 2, gx1 = 630 - 4 + 356 / 2, yN = yTop - 100;
  s += '<path d="M' + gx0 + ' ' + (yN + 50) + ' V' + (yTop - 50) + ' M' + gx1 + ' ' + (yN + 50) + ' V' + (yTop - 50) + '" stroke="#fff" stroke-width="8" stroke-dasharray="4 20" stroke-linecap="round" opacity=".9"/>';
  s += L.lineas(640, yN - 60, 30, 100, 7, { c: '#fff', w: 8, semilla: 6, desde: Math.PI * 1.2, hasta: Math.PI * 1.8, alfa: 0.0 });
  s += grupo(690, yN, -4, 1, P.bloque(0, 0, 356, alto, '#ff7ad9', { ojos: true, ojosX: 0.17, mira: 0, miraY: 1.2 }));
  s += L.destellos([[400, yTop - 70, 26, '#fff'], [880, yTop - 30, 20, '#ffe27a'], [352, yTop + 20, 14, '#fff']]);
  s += L.nube(260, 975, 110, { c: '#fff', semilla: 2, trazo: 10 }) + L.nube(990, 985, 120, { c: '#fff', semilla: 9, trazo: 10 }) + L.nube(630, 1020, 130, { c: '#fff', semilla: 5, trazo: 10 });
  return s;
}

// ------------------------------------------------------------------ Compás Gelatina
function compas() {
  const A = azar(11); let s = '';
  s += P.cieloDegradado('#25104f', '#92309f');
  s += '<defs><radialGradient id="rf" cx=".5" cy="1" r=".75"><stop offset="0" stop-color="#ff7fb0" stop-opacity=".85"/><stop offset="1" stop-color="#ff7fb0" stop-opacity="0"/></radialGradient></defs><rect width="' + W + '" height="' + H + '" fill="url(#rf)"/>';
  s += P.chispas(21, 34, { y1: 600, c: '#fff', min: 5, max: 16 });
  const xs = [250, 630, 1010], cols = ['#2fb36d', ROSA, '#f6ae1c'];
  // haces de luz y carriles
  for (let i = 0; i < 3; i++) s += L.foco(xs[i], -20, xs[i], 860, 150, { alfa: 0.2, c: i === 1 ? '#ffd0ea' : '#fff6c9' });
  for (let i = 0; i < 3; i++) s += '<rect x="' + (xs[i] - 165) + '" y="380" width="330" height="620" fill="' + cols[i] + '" opacity=".10"/>';
  s += '<path d="M85 380 V1000 M415 380 V1000 M845 380 V1000 M1175 380 V1000" stroke="#fff" stroke-width="6" opacity=".22"/>';
  // la línea donde se acierta
  s += '<rect x="60" y="682" width="1140" height="20" rx="10" fill="#fff" opacity=".55"/><rect x="60" y="688" width="1140" height="8" rx="4" fill="#fff"/>';
  // gotas que caen al compás
  s += P.orbe(250, 470, 46, cols[0], { estela: 100 }) + P.orbe(250, 610, 46, cols[0]);
  s += P.orbe(630, 520, 46, cols[1], { estela: 120 });
  s += P.orbe(1010, 450, 46, cols[2], { estela: 90 }) + P.orbe(1010, 590, 46, cols[2]);
  // el acierto en el carril central
  s += L.impacto(630, 690, 100, { c1: '#ffe27a', puntas: 12, semilla: 3, trazo: 9 }) + L.ondas(630, 690, 100, 28, 3, { c: '#fff', w: 7, paso: 0.45 });
  s += L.destellos([[470, 640, 22], [800, 650, 26], [190, 700, 16], [1080, 690, 16]]);
  // las tres gelatinas tambor: la del centro recibe el golpe
  s += gel(250, 815, 138, { c: cols[0], ojos: 'feliz', boca: 'abierta', sy: 1.05, sx: 0.97, rubor: true });
  s += gel(630, 842, 142, { c: cols[1], ojos: 'feliz', boca: 'abierta', sy: 0.88, sx: 1.07, rubor: true });
  s += gel(1010, 815, 138, { c: cols[2], ojos: 'normal', boca: 'sonrisa', mira: [0, -1], sy: 1.05, sx: 0.97, rubor: true });
    // notas y confeti
  s += P.nota(120, 560, 70, '#ffe27a', -12) + P.nota(460, 600, 60, '#fff', 10, true) + P.nota(850, 590, 62, '#ffb3d9', -8) + P.nota(1140, 560, 70, '#fff', 14);
  s += L.confeti(40, { semilla: 4, x0: 60, x1: 1200, y0: 400, y1: 700, tam: 18 });
  return s;
}

// ------------------------------------------------------------------ Rebote Gelatina
function rebote() {
  let s = '';
  s += P.cieloDegradado('#79d6ff', '#e9fbff');
  s += '<circle cx="1100" cy="250" r="110" fill="#fff3b0" opacity=".8"/><circle cx="1100" cy="250" r="70" fill="#ffe27a"' + tr(10) + '/>';
  s += P.nubes(2, [[150, 470, 60], [640, 470, 50], [1000, 450, 56]]);
  s += P.colinas(780, '#9be86f', '#6fcf55', { seed: 4, alto: 150 });
  s += P.colinas(880, '#7fd85d', '#4fb84a', { seed: 9, alto: 80, borde: '#b9f38c' });
  s += '<rect x="-10" y="893" width="1280" height="130" fill="#58bf4a"/><path d="M-10 893 H1270" stroke="#b9f38c" stroke-width="10"/>';
  s += P.hierbaSuelta(5, 915, 990, 20);
  // meta: plataforma de gelatina, bandera y las tres estrellas
  s += '<rect x="960" y="800" width="300" height="76" rx="30" fill="#7de3b1"' + tr(10) + '/><path d="M992 822 H1100" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".6"/>';
  s += P.bandera(1150, 806, 100, ROJO);
  s += P.estrella(1000, 540, 40, AMARILLO, -12) + P.estrella(1100, 500, 50, AMARILLO, 8) + P.estrella(1190, 570, 36, AMARILLO, 16);
  // trayectoria: primer vuelo, bote en el trampolín, segundo vuelo hasta la meta
  const a1 = P.parabola(300, 760, 750, 836, 250, 11), a2 = P.parabola(750, 810, 1060, 780, 190, 8);
  s += P.trampolin(750, 868, 240, ROSA);
  s += '<g opacity=".4">' + gel(a1[5][0], a1[5][1], 60, { c: AZUL, sombra: false, ojos: 'normal', mira: [1, 0.5], sx: 0.9, sy: 1.12 }) + '</g>';
  s += '<g opacity=".4">' + gel(a2[4][0], a2[4][1], 54, { c: AZUL, sombra: false, ojos: 'normal', mira: [1, 0.5], sx: 0.92, sy: 1.1 }) + '</g>';
  s += P.huella(a1.slice(1, -1).filter((_, k) => k !== 4 && k !== 5 && k !== 3), { r: 11 }) + P.huella(a2.slice(1, -1).filter((_, k) => k !== 3 && k !== 4), { r: 11 });
  s += L.destellos([[900, 560, 20], [1220, 470, 16], [800, 690, 14]]);
  // resortera con la gelatina estirada
  s += P.resortera(430, 895, 150);
  s += '<path d="M331 631 L282 790 M529 631 L282 790" stroke="' + O + '" stroke-width="24" stroke-linecap="round"/><path d="M331 631 L282 790 M529 631 L282 790" stroke="#c0392b" stroke-width="10" stroke-linecap="round"/>';
  s += gel(250, 800, 122, { c: '#4b8cff', ojos: 'normal', cejas: 'enojado', mira: [1, -0.6], boca: 'recta', sx: 1.14, sy: 0.9, giro: -14 });
  s += L.lineas(140, 790, 140, 210, 5, { c: '#fff', w: 8, semilla: 3, desde: Math.PI * 0.8, hasta: Math.PI * 1.2, alfa: 0.9 });
  return s;
}

// ------------------------------------------------------------------ Arena Gelatina
function arena() {
  const A = azar(31); let s = '';
  s += P.cieloDegradado('#ffd8a0', '#ff9fb4');
  s += P.rayosSol(630, 640, '#fff', { alfa: 0.1 });
  s += P.chispas(8, 22, { y1: 520, c: '#fff', min: 6, max: 16 });
  // mesa
  s += '<rect x="-10" y="926" width="1280" height="90" fill="#b97a3e"/><path d="M-10 926 H1270" stroke="' + O + '" stroke-width="12"/><path d="M200 934 V1010 M620 934 V1010 M1040 934 V1010" stroke="#8a5a2b" stroke-width="8" opacity=".6"/><rect x="-10" y="926" width="1280" height="16" fill="#d9a05c"/>';
  // pecera de vidrio (abierta arriba)
  const x1 = 110, x2 = 880, yt = 470, yb = 926;
  s += '<rect x="' + x1 + '" y="' + yt + '" width="' + (x2 - x1) + '" height="' + (yb - yt) + '" rx="30" fill="#e9f9ff" opacity=".55"/>';
  const clip = uid('tk');
  s += '<clipPath id="' + clip + '"><rect x="' + (x1 + 6) + '" y="' + yt + '" width="' + (x2 - x1 - 12) + '" height="' + (yb - yt - 6) + '" rx="26"/></clipPath><g clip-path="url(#' + clip + ')">';
  // agua
  s += '<path d="M' + x1 + ' 760 Q' + (x1 + 100) + ' 736 ' + (x1 + 200) + ' 760 T' + (x1 + 400) + ' 760 T' + (x1 + 600) + ' 760 V' + yb + ' H' + x1 + 'Z" fill="#46b8ff"/><path d="M' + x1 + ' 760 Q' + (x1 + 100) + ' 736 ' + (x1 + 200) + ' 760 T' + (x1 + 400) + ' 760 T' + (x1 + 600) + ' 760" fill="none" stroke="#bfe8ff" stroke-width="12" stroke-linecap="round"/>';
  s += '<circle cx="190" cy="850" r="14" fill="#fff" opacity=".6"/><circle cx="240" cy="880" r="9" fill="#fff" opacity=".6"/><circle cx="420" cy="830" r="11" fill="#fff" opacity=".6"/><circle cx="370" cy="900" r="8" fill="#fff" opacity=".6"/>';
  // montaña de arena con capas
  const mont = 'M420 ' + yb + ' Q520 880 570 800 Q620 700 660 640 Q700 700 760 790 Q820 870 900 ' + yb + 'Z';
  s += '<path d="' + mont + '" fill="#ffd95e"' + tr(10) + '/>';
  s += '<path d="M470 ' + yb + ' Q560 860 612 790 Q650 740 684 722 Q720 770 770 830 Q820 884 860 ' + yb + 'Z" fill="#ffc531" opacity=".65"/>';
  s += P.granos(A, 520, 720, 860, 905, 46, '#d99a1a', { r: 5 });
  // piedras
  s += '<path d="M716 926 C700 880 728 850 766 856 C806 860 820 900 808 926Z" fill="#9aa6b2"' + tr(9) + '/><path d="M770 926 C770 892 800 876 830 886 C858 894 866 916 860 926Z" fill="#b8c2cc"' + tr(9) + '/><path d="M730 880 Q748 868 764 874" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".6"/>';
  s += '</g>';
  // la gelatina flotando en el agua (dentro de la pecera)
  s += gel(262, 810, 74, { c: VERDE, ojos: 'feliz', boca: 'sonrisa', sombra: false, sx: 1.06, sy: 0.94 });
  // marco de vidrio
  s += '<path d="M' + x1 + ' ' + yt + ' V' + (yb - 30) + ' Q' + x1 + ' ' + yb + ' ' + (x1 + 30) + ' ' + yb + ' H' + (x2 - 30) + ' Q' + x2 + ' ' + yb + ' ' + x2 + ' ' + (yb - 30) + ' V' + yt + '" fill="none"' + tr(12) + '/>';
  s += '<path d="M' + (x1 + 34) + ' ' + (yt + 40) + ' V' + (yt + 230) + ' M' + (x1 + 34) + ' ' + (yt + 270) + ' V' + (yt + 300) + '" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity=".7"/>';
  // el pincel (cursor) y el chorro de arena que cae sobre la montaña
  s += '<path d="M628 560 L692 560 L676 640 L644 640Z" fill="#ffd95e" opacity=".85"/>';
  s += P.granos(A, 624, 552, 696, 650, 26, '#d99a1a', { r: 5 });
  s += '<circle cx="660" cy="500" r="62" fill="#fff" opacity=".35"/><circle cx="660" cy="500" r="62" fill="none" stroke="' + O + '" stroke-width="10" stroke-dasharray="22 14" stroke-linecap="round"/><circle cx="660" cy="500" r="9" fill="' + O + '"/>';
  // gotas de agua que caen en el estanque
    s += '<g fill="#46b8ff"' + tr(8) + '>' + '<path d="M292 534 C310 562 316 580 292 590 C268 580 274 562 292 534Z"/>' + '<path d="M292 628 C305 646 309 658 292 664 C275 658 279 646 292 628Z"/></g>';
  s += L.ondas(292, 760, 46, 12, 3, { c: '#fff', w: 6, paso: 0.5, alfa: 0.9 });
  s += L.destellos([[520, 540, 22], [820, 520, 18], [405, 650, 14]]);
  // el científico con gafas, ¡descubrió algo!
  s += gel(1040, 818, 138, { c: ROSA, ojos: 'normal', mira: [-0.9, 0.2], boca: 'o', cejas: 'alza' });
  s += P.gafas(1040, 818 - 138 * 0.86, 108, -4);
  s += L.impacto(1130, 600, 64, { c1: '#ffe27a', c2: '#fff', puntas: 9, semilla: 5, trazo: 8 });
  s += P.estrella(1130, 600, 24, ROSA, 0);
  s += L.destellos([[960, 540, 16], [1200, 700, 14]]);
  return s;
}

// ------------------------------------------------------------------ Reparto Gelatina
function reparto() {
  let s = '';
  s += P.cieloDegradado('#8f7bff', '#ffc8e8');
  s += '<circle cx="1130" cy="280" r="100" fill="#fff3b0" opacity=".35"/><circle cx="1130" cy="280" r="58" fill="#ffe27a"' + tr(9) + '/>';
  s += P.nubes(6, [[90, 520, 44], [700, 520, 34], [980, 440, 42]]);
  s += P.chispas(12, 14, { y1: 600, c: '#fff', min: 6, max: 16 });
  // calle y aceras
  s += '<path d="M-10 770 H1270 V1010 H-10Z" fill="#cfe9a8"/><path d="M-10 770 H1270" stroke="#a9d57a" stroke-width="14"/>';
  s += '<rect x="-10" y="800" width="1280" height="76" fill="#e8e2d2"' + tr(10) + '/>';
  s += '<rect x="-10" y="876" width="1280" height="150" fill="#4a5368"/><path d="M-10 876 H1270" stroke="' + O + '" stroke-width="12"/>';
  s += '<path d="M10 960 H1250" stroke="#fff" stroke-width="12" stroke-dasharray="70 52" stroke-linecap="round" opacity=".85"/>';
  // la gelatería y las casas que piden
  s += P.tienda(150, 800, 128, '#ff5b9f');
  s += P.casa(560, 800, 124, AZUL, '#fff6e0');
  s += P.casa(830, 800, 116, AMARILLO, '#e8f7ff');
  s += P.casa(1090, 800, 124, ROSA, '#fff6e0');
  s += P.globoPedido(600, 560, 100, VERDE, -4) + P.globoPedido(870, 580, 94, ROSA, 3) + P.globoPedido(1130, 560, 100, '#fff', -2, { prisa: true });
  // los repartidores
  s += gel(660, 925, 54, { c: VERDE, ojos: 'normal', mira: [1, 0], boca: 'sonrisa', sx: 1.08, sy: 0.94 });
  s += P.gorra(660, 925 - 54 * 0.9, 54, { c: '#ff5b9f' });
  s += gel(800, 930, 48, { c: ROSA, ojos: 'normal', mira: [1, 0], sx: 1.1, sy: 0.92 });
  s += P.gorra(800, 930 - 48 * 0.9, 48, { c: AZUL });
  s += L.lineas(600, 925, 20, 70, 4, { c: '#fff', w: 7, semilla: 2, desde: Math.PI * 0.85, hasta: Math.PI * 1.15 });
  s += gel(370, 842, 124, { c: MORADO, ojos: 'normal', mira: [1, -0.3], boca: 'abierta', sx: 1.05, sy: 0.96, rubor: true, giro: -4 });
  s += P.gorra(374, 842 - 124 * 0.93, 112, { c: ROJO, giro: -4 });
  s += P.caja(368, 842 - 124 * 0.93 - 78, 80, '#e2b277', -4);
  s += L.lineas(230, 842, 40, 120, 5, { c: '#fff', w: 9, semilla: 4, desde: Math.PI * 0.8, hasta: Math.PI * 1.2 });
  s += L.destellos([[470, 640, 18], [740, 470, 20], [980, 680, 14]]);
  return s;
}

// ------------------------------------------------------------------ Colonia Gelatina
function colonia() {
  let s = '';
  s += P.cieloDegradado('#7fd7ff', '#e3fbff');
  s += '<circle cx="1110" cy="240" r="140" fill="#ffe27a" opacity=".35"/>' + L.sol(1110, 240, 72);
  s += P.nubes(3, [[120, 520, 52], [620, 480, 40], [930, 500, 42]]);
  s += P.colinas(800, '#9be86f', '#6fcf55', { seed: 6, alto: 150 });
  s += P.castillo(1170, 830, 104);
  s += '<rect x="-10" y="820" width="1280" height="200" fill="#7fd85d"/><path d="M-10 820 H1270" stroke="#b9f38c" stroke-width="10"/>';
  s += '<path d="M-10 890 Q300 860 620 890 T1270 880 V1010 H-10Z" fill="#6cc94f"/>';
  s += P.hierbaSuelta(4, 845, 995, 22);
  s += '<g transform="translate(0 -44)">';
  // la mesa del Banquete con su pastel de gelatina
  s += P.mesaBanquete(450, 800, 640);
  s += P.pastel(450, 802, 104);
  s += gel(200, 870, 88, { c: '#ffb3d9', ojos: 'feliz', boca: 'abierta', sx: 1.04, sy: 0.96, rubor: true });
  s += P.toque(200, 870 - 88 * 0.95, 92, -6);
  s += gel(740, 900, 62, { c: AMARILLO, ojos: 'normal', mira: [-1, -0.8], boca: 'sonrisa', sx: 1.06, sy: 0.95 });
  s += P.casco(740, 900 - 62 * 0.9, 56, 4);
  s += P.orbe(740, 778, 36, '#7de3b1', { estela: 0 });
  s += gel(560, 955, 44, { c: AZUL, ojos: 'normal', mira: [-1, 0], sx: 1.1, sy: 0.92 });
  // el Rey impaciente, con tenedor y cuchillo
  s += gel(950, 890, 136, { c: VERDE, ojos: 'normal', cejas: 'enojado', mira: [-1, 0.2], boca: 'recta' });
  s += P.corona(956, 890 - 136 * 0.9, 96, 8);
  s += P.cubierto(850, 892, 74, -26) + P.cubierto(1050, 896, 74, 28);
  // moscas con su zumbido
  s += '<path d="M660 600 q-40 -30 -12 -66 q36 -40 -4 -84" fill="none" stroke="#14251b" stroke-width="7" stroke-dasharray="3 16" stroke-linecap="round" opacity=".5"/>';
  s += P.mosca(560, 500, 50, -10) + P.mosca(300, 590, 44, 14) + P.mosca(740, 560, 42, -8);
  s += L.destellos([[660, 660, 16], [250, 700, 14]]);
  s += '</g>';
  return s;
}

const ESCENAS = { torre, compas, rebote, arena, reparto, colonia };
function svg(nombre) {
  if (!ESCENAS[nombre]) throw new Error('escena de portada desconocida: ' + nombre + ' (hay: ' + Object.keys(ESCENAS).join(', ') + ')');
  return '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '">' + ESCENAS[nombre]() + '</svg>';
}
module.exports = { ESCENAS, svg };
