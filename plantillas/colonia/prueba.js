// Escenario de prueba de la plantilla «colonia»: lo usa herramientas/probar.js. `ctx` trae: modo ('prueba' con comprobaciones | 'video' a ritmo normal),
// medios (carpeta de salida), log, assert y slug ('escritorio' | 'celular'). Deja medios/portada-fuente.png (solo en escritorio) y una captura.
// Juega con entradas reales: arrastra gelatinitos con el ratón a sus puestos, toca moscas y gotas (con el dedo en celular), elige lotes y construye con las teclas y
// los botones, adopta, pide la siesta y elige decretos. Para no esperar minutos adelanta el reloj del mundo con window.__colonia.avanzar(ms) entre una acción y otra,
// y para ganar usa la política «alcalde» de bots.js (que decide cada 400 ms de juego a través de window.__colonia.actuar).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const bots = require('./bots.js');

module.exports = {
  listo: '#cv',
  async jugar(page, ctx) {
    const { modo, medios, log, assert, slug } = ctx;
    const tactil = slug === 'celular';
    const C = (f, ...args) => page.evaluate(([n, a]) => window.__colonia[n](...a), [f, args]);
    const E = () => C('estado');
    const caja = async () => { await page.locator('#cv').scrollIntoViewIfNeeded(); return page.locator('#cv').boundingBox(); };
    const aPagina = async (x, y) => { const b = await caja(); return [b.x + (x / 800) * b.width, b.y + (y / 480) * b.height]; };
    const tocarMundo = async (x, y) => { const [px, py] = await aPagina(x, y); if (tactil) await page.touchscreen.tap(px, py); else await page.mouse.click(px, py); };
    // toca algo que se mueve (moscas, gotas): lo vuelve a buscar justo antes del toque y reintenta si falló
    const tocarMovil = async (lista, id, hecho) => {
      const b = await caja();
      for (let i = 0; i < 6; i++) {
        const m = (await C(lista)).find((q) => q.id === id); if (!m) return;
        const px = b.x + (m.x / 800) * b.width, py = b.y + (m.y / 480) * b.height;
        if (tactil) await page.touchscreen.tap(px, py); else await page.mouse.click(px, py);
        await sleep(60); if (await hecho()) return;
      }
    };
    const tocar = (sel) => { const l = page.locator(sel); return tactil ? l.tap() : l.click(); };
    // arrastra con el ratón (también en el celular: el juego usa eventos de puntero) a un gelatinito hasta (x, y) del mundo; sale un poco más abajo porque se agarra por el cuerpo
    const arrastrar = async (id, x, y, pasos) => {
      const buscar = async () => { const g = (await C('gel')).find((q) => q.id === id); if (!g) throw new Error('no existe el gelatinito ' + id); return g; };
      let ax = 0, ay = 0;
      for (let i = 0; i < 6; i++) {                                    // los gelatinitos caminan: se apunta, se vuelve a mirar y se agarra cuando no se movió
        const g = await buscar(); [ax, ay] = await aPagina(g.x, g.y - 8); await page.mouse.move(ax, ay);
        const h = await buscar(); if (Math.hypot(h.x - g.x, h.y - g.y) < 3) break;
      }
      const [bx, by] = await aPagina(x, y - 8);
      await page.mouse.down();
      await page.mouse.move((ax + bx) / 2, (ay + by) / 2, { steps: pasos || 6 }); await page.mouse.move(bx, by, { steps: pasos || 8 });
      await page.mouse.up();
    };
    // adelanta el mundo de a 1,5 s hasta que se cumpla `hasta`; si aparece un decreto elige la opción dada y sigue
    let decretoProbado = false;
    const probarDecreto = async (vio) => {      // la primera vez que aparece un decreto se prueba por la interfaz: botones visibles, tecla 2 y que no se deshaga
      decretoProbado = true; await sleep(300);
      assert(await page.locator('#decreto').isVisible() && (await page.locator('.op').count()) === 2 && (await page.locator('.op').nth(0).innerText()).trim().length > 5, 'el decreto debería verse con dos opciones con texto');
      await page.keyboard.press('Digit2'); await sleep(200);
      const e = await E();
      assert(e.decretos.join() === 'b' && e.decreto === null, 'la tecla 2 debería elegir la opción B y cerrar el decreto (' + e.decretos.join() + ')');
      assert(await page.locator('#decreto').isHidden() && (await page.locator('#elegidos li').count()) === 1, 'el decreto elegido debería cerrarse y quedar anotado');
      log('  decreto 1 → «B» con la tecla 2, a los ' + vio.segundos + ' s (paciencia del Rey ' + Math.round(vio.rey) + ')');
    };
    const adelantar = async (hasta, opcion, maxMs) => {
      for (let t = 0; t <= (maxMs || 400000); t += 1500) {
        let e = await E();
        if (e.decreto) { if (!decretoProbado) await probarDecreto(e); else await C('actuar', { tipo: 'decretar', opcion: opcion || 'a' }); e = await E(); }
        if (hasta(e)) return e;
        if (e.fase !== 'juego') throw new Error('la partida terminó antes de lo esperado: ' + e.fase + ' a los ' + e.segundos + ' s');
        await C('avanzar', 1500);
      }
      throw new Error('no llegó a lo esperado en ' + (maxMs || 400000) / 1000 + ' s de juego: ' + JSON.stringify(await E()).slice(0, 300));
    };
    // juega una partida entera con la política «alcalde» (3200 decisiones como máximo, una cada 400 ms de juego)
    const jugarAlcalde = async () => {
      const fuente = bots.politicas.alcalde.toString();
      return page.evaluate((src) => {
        const C = window.__colonia, pol = (0, eval)('(' + src + ')'); let a = 7;
        const rng = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
        const api = { estado: () => C.estado() };
        for (let i = 0; i < 3200 && C.estado().fase === 'juego'; i++) { const x = pol(api, rng, { paso: i, perfil: null }); if (x && x.tipo !== 'esperar') C.actuar(x); C.avanzar(400); }
        return C.estado();
      }, fuente);
    };

    if (modo === 'video') {
      await C('nueva', 777); await sleep(1500);
      const gs = await C('gel');
      await arrastrar(gs[0].id, 668, 352); await sleep(900);           // a repartir al Palacio
      await arrastrar(gs[1].id, 130, 360); await sleep(700);           // al Charco
      await C('avanzar', 36000); await sleep(1000);
      for (let i = 0; i < 40; i++) {                                    // espanta moscas en tiempo real
        const m = await C('moscas'); if (m.length) { await tocarMundo(m[0].x, m[0].y); await sleep(350); } else await sleep(250);
        if ((await E()).decreto) break;
      }
      await adelantar((e) => e.jalea >= 46, 'a', 120000); await sleep(400);
      await tocarMundo(322, 224); await sleep(500);                     // elige un lote y construye una casita
      await page.keyboard.press('Digit1'); await sleep(900);
      await adelantar((e) => e.calor.est !== 'no', 'a', 120000);        // llega el calor
      await sleep(6000);
      await tocar('#btnSiesta'); await sleep(3500);
      return { segundos: (await E()).segundos };
    }

    // ---- al empezar ----
    await C('nueva', 777); await sleep(400);
    let e = await E();
    assert(e.fase === 'juego' && e.poblacion === 4 && e.jalea >= 19 && e.jalea < 30 && e.rey > 95 && e.decreto === null && e.lotes.every((x) => x === null), 'al empezar debería haber 4 gelatinitos, jalea 20, el Rey tranquilo y ningún lote ni decreto (' + JSON.stringify(e).slice(0, 200) + ')');
    assert(e.gelatinitos.map((g) => g.oficio).sort().join() === 'cocinero,recolector,recolector,repartidor'.split(',').sort().join() || e.gelatinitos.every((g) => ['recolector', 'cocinero', 'repartidor'].includes(g.oficio)), 'los gelatinitos deberían empezar con oficio');
    assert(await page.locator('#fin').isHidden() && await page.locator('#decreto').isHidden(), 'no debería verse ni el final ni el decreto');

    // ---- arrastrar a un gelatinito a cada puesto cambia su oficio ----
    const quien = (await C('gel')).find((g) => g.oficio === 'recolector');
    await arrastrar(quien.id, 668, 352); await sleep(150);
    let g = (await C('gel')).find((q) => q.id === quien.id);
    assert(g.oficio === 'repartidor', 'arrastrar un recolector al Palacio debería hacerlo repartidor (es ' + g.oficio + ')');
    await arrastrar(quien.id, 420, 318); await sleep(150);
    g = (await C('gel')).find((q) => q.id === quien.id);
    assert(g.oficio === 'cocinero', 'arrastrarlo a la Cocina debería hacerlo cocinero (es ' + g.oficio + ')');
    await arrastrar(quien.id, 130, 360); await sleep(150);
    g = (await C('gel')).find((q) => q.id === quien.id);
    assert(g.oficio === 'recolector', 'arrastrarlo al Charco debería hacerlo recolector (es ' + g.oficio + ')');
    await arrastrar(quien.id, 560, 160); await sleep(150);
    g = (await C('gel')).find((q) => q.id === quien.id);
    assert(g.oficio === 'recolector' && g.x > 500 && g.y < 220, 'soltarlo en el suelo libre no debería cambiarle el oficio y lo deja donde cayó (oficio ' + g.oficio + ', ' + Math.round(g.x) + ',' + Math.round(g.y) + ')');
    const nombreQuien = (await E()).gelatinitos.find((q) => q.id === quien.id).nombre;
    assert((await page.locator('#seleccion').innerText()).includes(nombreQuien), 'el panel debería mostrar al gelatinito elegido (' + nombreQuien + ')');
    log('  arrastrar: Palacio → repartidor, Cocina → cocinero, Charco → recolector, suelo → sin cambio');

    // ---- tocar una gota la recoge a mano ----
    await C('avanzar', 2500); await sleep(100);
    e = await E();
    assert(e.gotas_lista.length > 0, 'a los pocos segundos debería haber gotas en el Charco (hay ' + e.gotas_lista.length + ')');
    const antesGota = e.gotas_lista[0];
    await tocarMovil('gotas', antesGota.id, async () => !(await C('gotas')).some((d) => d.id === antesGota.id)); await sleep(100);
    e = await E();
    assert(!e.gotas_lista.some((d) => d.id === antesGota.id), 'tocar la gota debería recogerla');
    log('  toque: recoge una gota a mano');

    // ---- tocar una mosca la espanta ----
    e = await adelantar((x) => x.moscas.length > 0 && x.moscas.some((m) => m.est !== 'huye'), 'a', 200000);
    await sleep(50);
    const m0 = (await C('moscas')).find((m) => m.est !== 'huye');
    await tocarMovil('moscas', m0.id, async () => !(await C('moscas')).some((m) => m.id === m0.id && m.est !== 'huye')); await sleep(100);
    assert(!(await C('moscas')).some((m) => m.id === m0.id && m.est !== 'huye'), 'tocar la mosca debería espantarla');
    log('  toque: espanta una mosca a los ' + e.segundos + ' s');

    // ---- construir: elegir lote con el toque y construir con la tecla 1 (casita) o con el botón ----
    e = await adelantar((x) => x.jalea >= 100, 'a', 200000);
    await tocarMundo(322, 224); await sleep(100);
    assert((await page.locator('#seleccion [data-k="c-casita"]').count()) === 1, 'al tocar un lote vacío el panel debería ofrecer construir');
    await page.keyboard.press('Digit1'); await sleep(100); e = await E();
    assert(e.lotes[0] === 'casita', 'la tecla 1 con el lote elegido debería construir una casita (lotes ' + e.lotes.join() + ')');
    await tocarMundo(446, 204); await sleep(100);
    await tocar('#seleccion [data-k="c-sombrilla"]'); await sleep(100); e = await E();
    assert(e.lotes[1] === 'sombrilla', 'el botón de sombrilla debería construirla en el lote elegido (lotes ' + e.lotes.join() + ')');
    log('  construir: casita con la tecla 1 y sombrilla con el botón');

    // ---- adoptar y siesta ----
    e = await adelantar((x) => x.jalea >= x.costo_adoptar + 1, 'a', 200000);
    const pob = e.poblacion; assert(e.tope > pob, 'con una casita nueva debería haber lugar para otro gelatinito (tope ' + e.tope + ', población ' + pob + ')');
    await tocar('#btnAdoptar'); await sleep(100); e = await E();
    assert(e.poblacion === pob + 1, 'Adoptar debería sumar un gelatinito (había ' + pob + ', hay ' + e.poblacion + ')');
    await tocar('#btnSiesta'); await sleep(100); e = await E();
    assert(e.siesta.activa, 'la siesta debería quedar activa');
    log('  adoptar → ' + e.poblacion + ' gelatinitos; siesta activa');

    // ---- el primer decreto se probó por la interfaz en cuanto apareció (arriba); aquí se comprueba que quedó ----
    await adelantar(() => decretoProbado, 'a', 500000);
    assert(decretoProbado, 'al pasar el primer umbral debería haber aparecido el decreto');

    // ---- guardado: al recargar vuelve la misma colonia ----
    const antes = await E();
    await C('guardar'); await page.reload(); await page.waitForSelector('#cv'); await sleep(500);
    e = await E();
    assert(e.decretos.join() === antes.decretos.join() && e.poblacion === antes.poblacion && e.lotes.join() === antes.lotes.join() && Math.abs(e.segundos - antes.segundos) < 5, 'al recargar debería volver la partida guardada (antes ' + JSON.stringify([antes.decretos, antes.poblacion, antes.lotes, antes.segundos]) + ', ahora ' + JSON.stringify([e.decretos, e.poblacion, e.lotes, e.segundos]) + ')');
    log('  guardado → vuelve la colonia al recargar (' + e.poblacion + ' gelatinitos, ' + e.lotes.filter(Boolean).length + ' lotes, ' + e.segundos + ' s)');

    // ---- capturas con la colonia a medias ----
    await adelantar((x) => x.segundos > 150 || x.moscas.length > 0, 'a', 200000);
    await C('avanzar', 200); await sleep(500);
    if (slug === 'escritorio') await page.screenshot({ path: medios + '/portada-fuente.png', clip: await page.locator('#cv').boundingBox() });
    await page.screenshot({ path: medios + '/captura-juego-' + slug + '.png' });

    // ---- sin manos la colonia cae: la paciencia del Rey llega a cero ----
    await C('nueva', 5); await sleep(200);
    e = await adelantar((x) => x.fase !== 'juego', 'a', 900000); await sleep(400);        // (el mundo se detiene mientras haya un decreto pendiente: se elige el calmado)
    assert(e.fase === 'caido', 'una colonia sin dirección debería caer (fase ' + e.fase + ' a los ' + e.segundos + ' s)');
    assert(await page.locator('#fin').isVisible(), 'al caer debería verse el final');
    log('  sin manos → el Rey se harta a los ' + e.segundos + ' s: «' + (await page.locator('#finTitulo').innerText()).trim() + '»');
    await tocar('#btnNueva'); await sleep(200); e = await E();
    assert(e.fase === 'juego' && e.poblacion === 4 && (await page.locator('#fin').isHidden()), 'Nueva colonia debería empezar de cero');

    // ---- con buen juego se sirve el Banquete ----
    await C('nueva', 1000); await sleep(200);
    e = await jugarAlcalde(); await sleep(500);
    assert(e.fase === 'fin', 'con buen juego debería servirse el Banquete (fase ' + e.fase + ' a los ' + e.segundos + ' s, entregadas ' + e.entregadas + ' de ' + e.meta + ')');
    assert(e.decretos.length === 4, 'una partida completa debería tener los cuatro decretos (' + e.decretos.join() + ')');
    assert(await page.locator('#fin').isVisible(), 'al ganar debería verse el final');
    const reino = (await page.locator('#finReino').innerText()).trim();
    assert(reino.length > 3 && (await page.locator('#finReinos').innerText()).indexOf('1') >= 0, 'el final debería nombrar el reinado y contar uno descubierto');
    assert((await page.locator('#record').innerText()).trim().length > 3, 'debería quedar anotado el mejor tiempo');
    log('  Banquete → «' + reino + '» a los ' + e.segundos + ' s de juego, decretos ' + e.decretos.join(''));
    if (slug === 'escritorio') await page.screenshot({ path: medios + '/captura-final-' + slug + '.png' });

    // ---- reiniciar a media partida pide confirmación ----
    await tocar('#btnNueva'); await sleep(200);
    await C('avanzar', 8000); await sleep(200);
    await tocar('#btnReiniciar'); e = await E();
    assert(e.segundos >= 7, 'el primer toque de Empezar de nuevo no debería borrar nada (' + e.segundos + ' s)');
    await tocar('#btnReiniciar'); e = await E();
    assert(e.segundos < 3, 'el segundo toque debería empezar de nuevo (' + e.segundos + ' s)');
    log('  reiniciar → pide confirmar y luego empieza de nuevo');
    return { segundos: e.segundos };
  },
};
