// Escenario de prueba de la plantilla «colonia»: lo usa herramientas/probar.js. `ctx` trae: modo ('prueba' con comprobaciones | 'video' a ritmo normal),
// medios (carpeta de salida), log, assert y slug ('escritorio' | 'celular'). Deja medios/portada-fuente.png (solo en escritorio) y una captura.
// Juega con entradas reales (botón Batir, barra espaciadora, toque en el lienzo, botones de edificios, teclas 1 a 4 y botones de decreto). Para no esperar
// minutos adelanta el reloj del mundo con window.__colonia.avanzar(ms) solo entre una acción y otra.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = {
  listo: '#cv',
  async jugar(page, ctx) {
    const { modo, medios, log, assert, slug } = ctx;
    const tactil = slug === 'celular';
    const E = () => page.evaluate(() => window.__colonia.estado());
    const tocar = (sel) => { const l = page.locator(sel); return tactil ? l.tap() : l.click(); };
    const lienzo = async () => { const c = await page.locator('#cv').boundingBox(); return [c.x + c.width / 2, c.y + c.height / 3]; };
    const batirLienzo = async () => { const [x, y] = await lienzo(); if (tactil) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
    // juego rápido por la interfaz de pruebas: adelanta el reloj y compra lo de mejor retorno hasta que `hasta(e)` sea verdadero
    const jugarHasta = async (hasta, decretos) => {
      for (let i = 0; i < 600; i++) {
        const e = await E();
        if (hasta(e)) return e;
        await page.evaluate((dec) => {
          const C = window.__colonia; let e = C.estado();
          if (e.decreto) C.decretar(dec[e.decretos.length % dec.length]);
          e = C.estado();
          for (let k = 0; k < 40; k++) {
            let mejor = -1, ret = -1;
            e.edificios.forEach((x, j) => { const r = x.tasa_unidad / x.costo; if (x.alcanza && r > ret) { ret = r; mejor = j; } });
            if (mejor < 0) break; C.comprar(mejor); e = C.estado();
          }
          C.batir(3); C.avanzar(2000);
        }, decretos || ['a', 'b']);
      }
      throw new Error('la partida no llegó a lo esperado en 600 vueltas: ' + JSON.stringify(await E()));
    };

    if (modo === 'video') {
      await sleep(1200);
      for (let i = 0; i < 17; i++) { await batirLienzo(); await sleep(200); }
      await tocar('.edif[data-i="0"]'); await sleep(500);
      for (let i = 0; i < 6; i++) { await page.evaluate(() => { window.__colonia.batir(20); window.__colonia.avanzar(4000); }); await sleep(250); }
      await jugarHasta((e) => e.decreto && e.decreto.indice === 0);
      await sleep(1200);
      await tocar('.op[data-o="a"]'); await sleep(900);
      await jugarHasta((e) => e.total > 20000); await sleep(1500);
      return { total: (await E()).total };
    }

    let e = await E();
    assert(e.jalea === 0 && e.edificios.every((x) => x.n === 0) && e.decreto === null && e.fase === 'juego', 'al empezar no debería haber jalea, edificios ni decreto (' + JSON.stringify(e).slice(0, 160) + ')');
    assert((await page.locator('.edif[data-i="0"]').getAttribute('aria-disabled')) === 'true', 'sin jalea el primer edificio debería verse bloqueado');

    // tres formas de batir: botón, barra espaciadora y toque en la gelatina
    await tocar('#btnBatir'); e = await E();
    assert(e.jalea === 1, 'el botón Batir debería dar 1 de jalea y dio ' + e.jalea);
    await page.locator('#cv').focus().catch(() => {}); await page.keyboard.press('Space'); e = await E();
    assert(e.jalea === 2, 'la barra espaciadora debería batir (jalea ' + e.jalea + ')');
    await batirLienzo(); e = await E();
    assert(e.jalea === 3, 'tocar la gelatina debería batir (jalea ' + e.jalea + ')');
    log('  batir: botón, espacio y toque → ' + e.jalea + ' de jalea');

    // comprar sin alcanzar no hace nada; con 15 de jalea sí
    await page.locator('.edif[data-i="0"]').click({ force: true }).catch(() => {}); e = await E();
    assert(e.edificios[0].n === 0, 'no debería poder comprarse un cucharón con 3 de jalea');
    await page.evaluate(() => window.__colonia.batir(12));
    await sleep(300);
    assert((await page.locator('.edif[data-i="0"]').getAttribute('aria-disabled')) === 'false', 'con 15 de jalea el cucharón debería poder comprarse');
    await tocar('.edif[data-i="0"]'); e = await E();
    assert(e.edificios[0].n === 1 && e.jalea === 0, 'comprar el cucharón debería gastar los 15 de jalea (n ' + e.edificios[0].n + ', jalea ' + e.jalea + ')');
    assert(Math.abs(e.tasa - 0.6) < 1e-9, 'un cucharón debería dar 0,6 por segundo (da ' + e.tasa + ')');
    await page.evaluate(() => window.__colonia.avanzar(40000)); await sleep(200);
    e = await E();
    assert(e.jalea > 23 && e.jalea < 25, 'en 40 s un cucharón debería juntar unos 24 (juntó ' + e.jalea + ')');
    await page.locator('#cv').focus().catch(() => {});
    await page.keyboard.press('Digit1'); e = await E();
    assert(e.edificios[0].n === 2, 'la tecla 1 debería comprar otro cucharón (hay ' + e.edificios[0].n + ')');
    log('  compras: botón y tecla 1 → 2 cucharones, jalea ' + e.jalea.toFixed(1));

    // el primer decreto aparece al pasar de 300 y no se puede deshacer
    assert(await page.locator('#decreto').isHidden(), 'aún no debería haber decreto');
    e = await jugarHasta((x) => x.decreto && x.decreto.indice === 0, ['a']);
    await sleep(350);
    assert(await page.locator('#decreto').isVisible(), 'al pasar de ' + e.siguiente_umbral + ' debería aparecer el decreto');
    assert((await page.locator('.op').count()) === 2, 'el decreto debería ofrecer dos opciones');
    assert((await page.locator('.op').nth(0).innerText()).trim().length > 5, 'las opciones del decreto deberían tener texto');
    const clicAntes = e.clic;
    await tocar('.op[data-o="a"]'); await sleep(200); e = await E();
    assert(e.decretos.join() === 'a' && e.decreto === null, 'elegir la opción A debería registrar el decreto y cerrarlo (' + e.decretos.join() + ')');
    assert(e.clic > clicAntes * 3, 'el Cucharón de plata debería multiplicar la batida (antes ' + clicAntes + ', ahora ' + e.clic + ')');
    assert(await page.locator('#decreto').isHidden(), 'el decreto elegido debería cerrarse');
    assert((await page.locator('#elegidos li').count()) === 1, 'debería mostrarse el decreto elegido');
    log('  decreto 1 → «A» (batida ×' + (e.clic / clicAntes).toFixed(1) + ')');

    // el avance se guarda y vuelve al recargar
    const antes = await E();
    await page.evaluate(() => window.__colonia.guardar());
    await page.reload(); await page.waitForSelector('#cv'); await sleep(400);
    e = await E();
    assert(e.decretos.join() === 'a' && e.edificios[0].n === antes.edificios[0].n && e.total >= antes.total - 1 && e.total <= antes.total + antes.tasa * 3 + 5, 'al recargar debería volver la partida guardada (antes ' + JSON.stringify([antes.decretos, antes.edificios[0].n]) + ', ahora ' + JSON.stringify([e.decretos, e.edificios[0].n]) + ')');
    log('  guardado → la partida vuelve al recargar (' + e.decretos.length + ' decreto, ' + e.edificios.map((x) => x.n).join('/') + ' edificios)');

    // a mitad de partida: la foto de la portada
    e = await jugarHasta((x) => x.total > 90000, ['a', 'b']);
    await page.evaluate(() => window.__colonia.avanzar(300)); await sleep(500);
    if (slug === 'escritorio') await page.screenshot({ path: medios + '/portada-fuente.png', clip: await page.locator('#cv').boundingBox() });
    await page.screenshot({ path: medios + '/captura-juego-' + slug + '.png' });

    // se juega hasta la Coronación: aparece el final, con el reinado según los decretos atrevidos
    e = await jugarHasta((x) => x.fase === 'fin', ['a', 'b']);
    await sleep(500);
    assert(await page.locator('#fin').isVisible(), 'al coronar debería verse el final');
    const reino = (await page.locator('#finReino').innerText()).trim();
    assert(reino.length > 3, 'el final debería nombrar el reinado');
    assert(e.decretos.length === 4, 'una partida completa debería tener los cuatro decretos (' + e.decretos.join() + ')');
    assert((await page.locator('#finReinos').innerText()).indexOf('1') >= 0, 'debería contar un reinado descubierto');
    log('  coronación → «' + reino + '» a los ' + e.segundos + ' s de juego, decretos ' + e.decretos.join(''));

    // nueva colonia
    await tocar('#btnNueva'); await sleep(200); e = await E();
    assert(e.fase === 'juego' && e.total === 0 && e.decretos.length === 0 && (await page.locator('#fin').isHidden()), 'Nueva colonia debería empezar de cero');

    // reiniciar a media partida pide confirmación
    await page.evaluate(() => window.__colonia.batir(5)); await sleep(250);
    await tocar('#btnReiniciar'); e = await E();
    assert(e.total === 5, 'el primer toque de Empezar de nuevo no debería borrar nada (total ' + e.total + ')');
    await tocar('#btnReiniciar'); e = await E();
    assert(e.total === 0, 'el segundo toque debería empezar de nuevo (total ' + e.total + ')');
    log('  reiniciar → pide confirmar y luego borra');
    return { segundos: e.segundos };
  },
};
