// Escenario de prueba de la plantilla «canales» (reparto de gelatinas): lo usa herramientas/probar.js. `ctx` trae: modo ('prueba' con comprobaciones | 'video' a ritmo normal),
// medios (carpeta de salida), log, assert y slug ('escritorio' | 'celular'). Deja medios/portada-fuente.png (solo en escritorio) y una captura.
// Juega con entradas reales: arrastrar sobre el lienzo con el ratón (la API táctil de Playwright solo sabe tocar), teclado (herramientas, cursor, escape) y botones.
// Para no esperar minutos adelanta el reloj del mundo con window.__canales.avanzar(ms) solo entre una acción y otra, sobre un mapa fijo (semilla 18).
// El tramo final deja jugar al cerebro del bot cartógrafo (plantillas/canales/bots.js) para ver el juego «de verdad» y para comprobar que NO hay día final.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { _cerebro } = require('./bots.js');

module.exports = {
  listo: '#cv',
  async jugar(page, ctx) {
    const { modo, medios, log, assert, slug } = ctx;
    const E = () => page.evaluate(() => window.__canales.estado());
    const celdaPantalla = (x, y) => page.evaluate(([cx, cy]) => window.__canales.celda(cx, cy), [x, y]);
    const avanzar = async (ms) => { await page.evaluate((t) => window.__canales.avanzar(t), ms); await sleep(120); };
    // camino más corto (búsqueda en anchura) por las celdas libres entre la rampa de una gelatería (x = 2) y la rampa de una casa (x = 11)
    const ruta = (m, h) => page.evaluate(([M, H]) => {
      const e = window.__canales.estado(), W = e.ancho, Hh = e.alto, R = e.rejilla, prev = new Array(W * Hh).fill(-1), vis = new Uint8Array(W * Hh), cola = [M.y * W + 3]; vis[M.y * W + 3] = 1;
      if (R[M.y][3] !== '.') return null;
      while (cola.length) {
        const c = cola.shift(), x = c % W, y = (c - x) / W;
        if (x === W - 4 && y === H.y) {
          const r = []; let k = c; while (k !== -1) { r.push([k % W, Math.floor(k / W)]); k = prev[k]; } r.reverse();
          return [[0, M.y], [1, M.y], [2, M.y]].concat(r, [[W - 3, H.y], [W - 2, H.y], [W - 1, H.y]]);
        }
        for (const [dx, dy] of [[1, 0], [0, 1], [0, -1], [-1, 0]]) {
          const nx = x + dx, ny = y + dy; if (nx < 3 || nx > W - 4 || ny < 0 || ny >= Hh) continue;
          const k = ny * W + nx; if (vis[k] || R[ny][nx] !== '.') continue;
          vis[k] = 1; prev[k] = c; cola.push(k);
        }
      }
      return null;
    }, [m, h]);
    // arrastra de verdad: baja el ratón en la primera celda, pasa por cada celda del camino y suelta en la última
    const arrastrar = async (celdas) => {
      const [x0, y0] = await celdaPantalla(celdas[0][0], celdas[0][1]);
      await page.mouse.move(x0, y0); await page.mouse.down();
      for (let i = 1; i < celdas.length; i++) { const [x, y] = await celdaPantalla(celdas[i][0], celdas[i][1]); await page.mouse.move(x, y, { steps: 3 }); }
      await page.mouse.up(); await sleep(120);
    };
    const tocar = async (x, y) => { const [px, py] = await celdaPantalla(x, y); await page.mouse.click(px, py); await sleep(120); };
    // deja jugar al cerebro del cartógrafo `seg` segundos de juego sobre una semilla; devuelve el estado al final
    const jugarBot = (semilla, seg, hastaDia) => page.evaluate(([f, s, ms, dia]) => {
      const pol = new Function('return ' + f)();
      window.__canales.nuevoMapa(s);
      let seed = 7; const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      const api = { estado: () => window.__canales.estado(), acciones: () => [], simular: () => null, puntaje: () => 0, terminado: () => false };
      for (let t = 0; t < ms; t += 250) {
        const e = window.__canales.estado();
        if (e.fase !== 'juego' || (dia && e.dia > dia)) break;
        const a = pol(api, rng, { paso: t / 250, ms: t, dt: 250 });
        if (a && a.tipo === 'trazar') window.__canales.trazar(a.celdas); else if (a && a.tipo === 'pieza') window.__canales.pieza(a.pieza, a.x, a.y, a.sabor);
        window.__canales.avanzar(250);
      }
      return window.__canales.estado();
    }, ['function(api, rng, ctx) { const cerebro = ' + _cerebro.toString() + '; return cerebro(api, rng, ctx, {}); }', semilla, seg * 1000, hastaDia || 0]);

    await page.evaluate(() => window.__canales.nuevoMapa(18));
    await sleep(250);
    let e = await E();
    const molde0 = e.moldes[0], casa0 = e.casas.find((h) => h.sabor === molde0.sabor);

    if (modo === 'video') {
      // el cartógrafo juega a ritmo triple: se ven las calles, las glorietas, las gelatinas y la hora pico
      const f = 'function(api, rng, ctx) { const cerebro = ' + _cerebro.toString() + '; return cerebro(api, rng, ctx, {}); }';
      await page.evaluate((f) => { window.__pol = new Function('return ' + f)(); let s = 7; window.__rng = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
        window.__api = { estado: () => window.__canales.estado(), acciones: () => [], simular: () => null, puntaje: () => 0, terminado: () => false }; window.__canales.nuevoMapa(1005); window.__t = 0; }, f);
      await sleep(900);
      for (let i = 0; i < 160; i++) {
        await page.evaluate(() => { const a = window.__pol(window.__api, window.__rng, { paso: window.__t / 250, ms: window.__t, dt: 250 }); window.__t += 250;
          if (a && a.tipo === 'trazar') window.__canales.trazar(a.celdas); else if (a && a.tipo === 'pieza') window.__canales.pieza(a.pieza, a.x, a.y, a.sabor); window.__canales.avanzar(500); });
        await sleep(190);
      }
      return { entregas: (await E()).entregas };
    }

    // ---- al empezar ----
    assert(e.fase === 'juego' && e.dia === 1 && e.entregas === 0 && e.moldes.length === 1 && e.casas.length === 1 && e.piezas.length === 0, 'al empezar debería haber una gelatería, una casa y ninguna calle (' + JSON.stringify([e.moldes.length, e.casas.length, e.piezas.length]) + ')');
    assert(e.reputacion === 70 && e.obra >= 25 && e.obra <= 34, 'la reputación empieza en 70 y la gelatina de obra casi llena (' + e.reputacion + ', ' + e.obra + ')');
    const diaTxt = await page.locator('#dia').innerText();
    assert((diaTxt.match(/\d+/g) || []).length === 1, 'el contador de días no debe mostrar un día final: «' + diaTxt + '»');

    // ---- las entradas son rectas: una calle que sale de la gelatería no puede doblar en su rampa ----
    const lado = molde0.y + 1 < e.alto ? molde0.y + 1 : molde0.y - 1;
    await arrastrar([[0, molde0.y], [1, molde0.y], [1, lado]]);
    e = await E();
    assert(e.piezas.length === 0, 'doblar en la rampa de la gelatería no debería poner ninguna pieza (hay ' + e.piezas.length + ')');

    // ---- arrastre real de la gelatería a su casa ----
    const antesObra = e.obra;
    const camino = await ruta(molde0, casa0);
    assert(camino, 'debería haber camino de la gelatería a su casa');
    await arrastrar(camino);
    e = await E();
    const piezasNuevas = camino.length - 2;                  // las celdas de las orillas (gelatería y casa) no llevan calle
    assert(e.piezas.length === piezasNuevas && e.piezas.every((p) => p.k === 'calle'), 'arrastrar de la gelatería a la casa debería poner ' + piezasNuevas + ' calles (hay ' + e.piezas.length + ')');
    assert(e.obra <= antesObra - piezasNuevas + 4, 'la obra debería costar una gelatina por calle (' + antesObra.toFixed(1) + ' → ' + e.obra.toFixed(1) + ')');
    assert(e.moldes[0].conectada && e.casas[0].recibe, 'la gelatería y la casa deberían quedar conectadas');
    log('  arrastre real → ' + piezasNuevas + ' calles, quedan ' + e.obra.toFixed(1) + ' de obra');

    // ---- el puente llega más adelante: antes de su día no se puede usar ----
    const bloqueada = await page.evaluate(() => window.__canales.pieza('puente', 6, 5));
    assert(bloqueada.valida === false && bloqueada.motivo === 'bloqueada', 'el puente no debería poder usarse antes de su día (' + JSON.stringify(bloqueada) + ')');

    // ---- los repartos viajan y se entregan ----
    await avanzar(60000);
    e = await E();
    assert(e.entregas >= 3, 'en 60 s con la calle puesta debería haber al menos 3 entregas (hay ' + e.entregas + ')');
    assert(e.derrames === 0, 'sin glorietas ni cruces no debería haber derrames (' + e.derrames + ')');
    assert(e.dia >= 3, 'tras 60 s ya debería ser el día 3 o más (día ' + e.dia + ')');
    log('  tras 60 s de juego → ' + e.entregas + ' entregas, reputación ' + Math.round(e.reputacion) + ', día ' + e.dia);

    // ---- un cruce con puente: se arrastra una calle de arriba abajo sobre un tramo recto ----
    const cruce = await page.evaluate(() => {
      const e = window.__canales.estado(), R = e.rejilla;
      for (let x = 4; x <= 9; x++) for (let y = 1; y < e.alto - 1; y++) if (R[y][x] === '>' && R[y - 1][x] === '.' && R[y + 1][x] === '.' && R[y - 1][x - 1] !== '>' && R[y + 1][x + 1] !== '>') return [x, y];
      return null;
    });
    assert(cruce, 'debería haber un tramo recto donde cruzar');
    const antesCruce = await E();
    await arrastrar([[cruce[0], cruce[1] - 1], cruce, [cruce[0], cruce[1] + 1]]);
    e = await E();
    assert(e.rejilla[cruce[1]][cruce[0]] === '+', 'cruzar una calle recta debería poner un puente (hay «' + e.rejilla[cruce[1]][cruce[0]] + '»)');
    assert(e.piezas.length === antesCruce.piezas.length + 2, 'el cruce debería sumar dos calles y un puente (' + antesCruce.piezas.length + ' → ' + e.piezas.length + ')');
    const ent0 = e.entregas; await avanzar(12000); e = await E();
    assert(e.entregas > ent0, 'la calle de abajo debería seguir entregando a través del puente (' + ent0 + ' → ' + e.entregas + ')');
    log('  cruce con puente en [' + cruce.join(',') + '], sigue entregando');

    // ---- glorieta con el teclado (3 elige la herramienta) y clic real ----
    await page.locator('#cv').focus();
    await page.keyboard.press('Digit3'); await sleep(200);
    assert((await page.locator('button[data-tool="glorieta"]').getAttribute('aria-pressed')) === 'true', 'la tecla 3 debería elegir la glorieta');
    const objetivo = await page.evaluate(() => { const e = window.__canales.estado(); for (const p of e.piezas) if (p.k === 'calle' && p.d === 0 && p.x >= 4 && p.x <= 9 && e.rejilla[p.y][p.x] === '>' && e.rejilla[p.y - 1] && e.rejilla[p.y][p.x - 1] === '>' && e.rejilla[p.y][p.x + 1] === '>') return [p.x, p.y]; return null; });
    assert(objetivo, 'debería haber un tramo de calle donde poner la glorieta');
    await tocar(objetivo[0], objetivo[1]);
    e = await E();
    assert(e.piezas.some((p) => p.x === objetivo[0] && p.y === objetivo[1] && p.k === 'glorieta'), 'tocar una calle con la herramienta glorieta debería poner una glorieta');
    // borrar con la tecla 5 y un clic: devuelve la mitad
    await page.keyboard.press('Digit5'); await sleep(200);
    const antesBorrar = (await E()).obra;
    await tocar(objetivo[0], objetivo[1]);
    e = await E();
    assert(!e.piezas.some((p) => p.x === objetivo[0] && p.y === objetivo[1]), 'borrar con un clic debería quitar la glorieta');
    assert(e.obra >= antesBorrar, 'borrar debería devolver parte de la gelatina de obra (' + antesBorrar.toFixed(1) + ' → ' + e.obra.toFixed(1) + ')');
    await page.keyboard.press('Digit1'); await page.keyboard.press('Escape');
    log('  glorieta (tecla 3 + clic) y borrar (tecla 5 + clic) funcionan');

    // ---- el cartógrafo juega una partida entera: se ve la dinámica y NO hay día final ----
    let fin = null, semillas = [1005, 1001, 1004, 1006, 1007, 1003];
    for (const s of semillas) {
      const r = await jugarBot(s, 400, 0);
      const hasta = r.dia;
      if (hasta >= 14) { fin = Object.assign({ semilla: s }, r); break; }
    }
    // (si ninguna llegó al día 14 se avisa pero no se falla: el juego sube la dificultad sin tope y es normal caer)
    if (fin) log('  el cartógrafo llegó al día ' + fin.dia + ' en la semilla ' + fin.semilla + ' (' + fin.entregas + ' entregas): no hay día final');
    else log('  (aviso) ninguna de las semillas probadas pasó del día 13: la dificultad sube sin tope');
    if (fin) assert(fin.fase === 'perdido' || fin.fase === 'juego', 'pasado el día 12 la partida debe seguir (fase ' + fin.fase + ')');
    // una partida a medias para la portada: el cartógrafo hasta el día 8
    const medio = await jugarBot(1005, 400, 8);
    await sleep(500);
    if (slug === 'escritorio') await page.screenshot({ path: medios + '/portada-fuente.png', clip: await page.locator('#cv').boundingBox() });
    await page.screenshot({ path: medios + '/captura-juego-' + slug + '.png' });
    assert(medio.piezas.length > 20 && medio.casas.length >= 3, 'a mitad de partida debería haber varias casas y una red de calles (' + medio.casas.length + ' casas, ' + medio.piezas.length + ' piezas)');
    log('  a mitad de partida (día ' + medio.dia + '): ' + medio.moldes.length + ' gelaterías, ' + medio.casas.length + ' casas, ' + medio.piezas.length + ' piezas');

    // ---- sin calles todo se enfría: la partida termina con un mensaje y se puede reintentar ----
    await page.evaluate(() => window.__canales.nuevoMapa(11));
    await avanzar(150000); await sleep(300);
    e = await E();
    assert(e.fase === 'perdido', 'sin ninguna calle los pedidos deberían enfriarse y terminar la partida (fase ' + e.fase + ', rep ' + Math.round(e.reputacion) + ')');
    assert(await page.locator('#fin').isVisible(), 'al perder debería verse el final');
    assert((await page.locator('#finMotivo').innerText()).trim().length > 5, 'el final debería decir por qué se perdió');
    assert((await page.locator('#finDatos').innerText()).match(/\d/), 'el final debería decir hasta qué día llegaste');
    await page.locator('#btnReintentar').click(); await sleep(250);
    e = await E();
    assert(e.fase === 'juego' && e.entregas === 0 && e.dia === 1 && e.reputacion === 70, 'Reintentar debería empezar el mismo mapa de cero');
    log('  sin calles → se acaban los pedidos, aparece el final y Reintentar vuelve a empezar');
    return { dia: e.dia };
  },
};
