#!/usr/bin/env node
// Íconos del sitio a partir de la mascota (marca/icono.svg para pestañas y marca/icono-grande.svg para pantallas de inicio; salen de herramientas/marca.py).
//   node herramientas/iconos.js            → escribe marca/iconos/*.png, favicon.ico y FUENTE.txt
//   node herramientas/iconos.js --verificar → no dibuja nada: dice si lo escrito corresponde al dibujo actual (la prueba lo exige)
// Por qué hace falta más que un SVG: Safari no muestra SVG en la pestaña, iOS pide un PNG de 180 px para la pantalla de inicio y Android pide 192 y 512 px
// en el manifiesto. Los archivos se guardan en el repositorio (no se dibujan al construir el sitio) para que el sitio salga idéntico en cualquier máquina.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const RAIZ = path.resolve(__dirname, '..');
const FUENTES = { chico: path.join(RAIZ, 'marca', 'icono.svg'), grande: path.join(RAIZ, 'marca', 'icono-grande.svg') };
const SALIDA = path.join(RAIZ, 'marca', 'iconos');
const AMARILLO = '#FFD95E';                    // el amarillo del ícono: relleno donde el sistema no admite transparencia (iOS) o recorta el icono (Android)
// la huella cubre los dos dibujos, en este orden; el generador del sitio la calcula igual (herramientas/sitio.py → Sitio.iconos)
const huella = () => crypto.createHash('sha256').update(Buffer.concat([fs.readFileSync(FUENTES.chico), fs.readFileSync(FUENTES.grande)])).digest('hex');

// nombre → { dibujo, lado en px, fondo (siempre opaco: iOS ennegrece lo transparente), escala del dibujo dentro del lienzo }
const PNG = {
  'favicon-16.png': { dibujo: 'chico', lado: 16, fondo: null, escala: 1 },
  'favicon-32.png': { dibujo: 'chico', lado: 32, fondo: null, escala: 1 },
  'favicon-48.png': { dibujo: 'chico', lado: 48, fondo: null, escala: 1 },
  'apple-touch-icon.png': { dibujo: 'grande', lado: 180, fondo: AMARILLO, escala: 1 },
  'icon-192.png': { dibujo: 'grande', lado: 192, fondo: AMARILLO, escala: 1 },
  'icon-512.png': { dibujo: 'grande', lado: 512, fondo: AMARILLO, escala: 1 },
  'icon-maskable-512.png': { dibujo: 'grande', lado: 512, fondo: AMARILLO, escala: 0.72 },   // Android recorta en círculo, gota o cuadrado: lo importante queda en el 80 % central
};
const ICO = ['favicon-16.png', 'favicon-32.png', 'favicon-48.png'];

// .ico con fotogramas PNG (lo leen todos los navegadores desde IE11 y Safari)
function empaquetarIco(imagenes) {
  const cab = Buffer.alloc(6); cab.writeUInt16LE(0, 0); cab.writeUInt16LE(1, 2); cab.writeUInt16LE(imagenes.length, 4);
  let desplaza = 6 + 16 * imagenes.length;
  const entradas = [], datos = [];
  for (const { lado, png } of imagenes) {
    const e = Buffer.alloc(16);
    e.writeUInt8(lado >= 256 ? 0 : lado, 0); e.writeUInt8(lado >= 256 ? 0 : lado, 1); e.writeUInt8(0, 2); e.writeUInt8(0, 3);
    e.writeUInt16LE(1, 4); e.writeUInt16LE(32, 6); e.writeUInt32LE(png.length, 8); e.writeUInt32LE(desplaza, 12);
    entradas.push(e); datos.push(png); desplaza += png.length;
  }
  return Buffer.concat([cab, ...entradas, ...datos]);
}

async function dibujar() {
  const urls = {};
  for (const [n, f] of Object.entries(FUENTES)) urls[n] = 'data:image/svg+xml;base64,' + fs.readFileSync(f).toString('base64');
  const { chromium } = require('playwright');
  const browser = await chromium.launch();
  const hecho = {};
  try {
    for (const [nombre, o] of Object.entries(PNG)) {
      const page = await browser.newPage({ viewport: { width: o.lado, height: o.lado }, deviceScaleFactor: 1 });
      const lado = Math.round(o.lado * o.escala);
      await page.setContent('<!doctype html><body style="margin:0;background:' + (o.fondo || 'transparent') + '"><div style="width:' + o.lado + 'px;height:' + o.lado +
        'px;display:flex;align-items:center;justify-content:center"><img id="i" src="' + urls[o.dibujo] + '" style="width:' + lado + 'px;height:' + lado + 'px;display:block"></div>');
      await page.waitForFunction(() => document.getElementById('i').complete && document.getElementById('i').naturalWidth > 0);
      hecho[nombre] = await page.screenshot({ type: 'png', omitBackground: !o.fondo });
      await page.close();
    }
  } finally { await browser.close(); }
  return hecho;
}

(async () => {
  if (process.argv.includes('--verificar')) {
    const f = path.join(SALIDA, 'FUENTE.txt');
    const al_dia = fs.existsSync(f) && fs.readFileSync(f, 'utf8').trim() === huella() && [...Object.keys(PNG), 'favicon.ico'].every((n) => fs.existsSync(path.join(SALIDA, n)));
    console.log(al_dia ? 'iconos al día' : 'iconos desactualizados: corre `node herramientas/iconos.js`');
    process.exit(al_dia ? 0 : 1);
  }
  fs.mkdirSync(SALIDA, { recursive: true });
  const png = await dibujar();
  for (const [nombre, datos] of Object.entries(png)) fs.writeFileSync(path.join(SALIDA, nombre), datos);
  fs.writeFileSync(path.join(SALIDA, 'favicon.ico'), empaquetarIco(ICO.map((n) => ({ lado: PNG[n].lado, png: png[n] }))));
  fs.writeFileSync(path.join(SALIDA, 'FUENTE.txt'), huella() + '\n');
  console.log('[iconos] escritos ' + (Object.keys(png).length + 1) + ' archivos en ' + path.relative(RAIZ, SALIDA));
})().catch((e) => { console.error(e); process.exit(1); });
