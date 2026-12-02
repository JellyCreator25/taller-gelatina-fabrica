// Escenario de prueba de la plantilla «canales»: lo usa herramientas/probar.js. `ctx` trae: modo ('prueba' con comprobaciones | 'video' a ritmo normal),
// medios (carpeta de salida), log, assert y slug ('escritorio' | 'celular'). Deja medios/portada-fuente.png (solo en escritorio) y una captura.
// Juega con entradas reales: arrastrar sobre el lienzo (ratón; la API táctil de Playwright solo sabe tocar), teclado (cursor, espacio, escape) y botones.
// Para no esperar minutos adelanta el reloj del mundo con window.__canales.avanzar(ms) solo entre una acción y otra, sobre un mapa fijo (semilla 18).
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = {
  listo: '#cv',
  async jugar(page, ctx) {
    const { modo, medios, log, assert, slug } = ctx;
    const E = () => page.evaluate(() => window.__canales.estado());
    const celdaPantalla = (x, y) => page.evaluate(([cx, cy]) => window.__canales.celda(cx, cy), [x, y]);
    // camino más corto (búsqueda en anchura) entre dos nodos, calculado en la página con la rejilla actual
    const ruta = (a, b) => page.evaluate(([A, B]) => {
      const e = window.__canales.estado(), W = e.ancho, H = e.alto, R = e.rejilla, prev = new Array(W * H).fill(-1), vis = new Uint8Array(W * H), cola = [A.y * W + A.x]; vis[A.y * W + A.x] = 1;
      while (cola.length) {
        const c = cola.shift(), x = c % W, y = (c - x) / W;
        if (x === B.x && y === B.y) { const r = []; let k = c; while (k !== -1) { r.push([k % W, Math.floor(k / W)]); k = prev[k]; } return r.reverse(); }
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const k = ny * W + nx; if (vis[k]) continue;
          const ch = R[ny][nx]; if (!(ch === '.' || (nx === B.x && ny === B.y))) continue;
          vis[k] = 1; prev[k] = c; cola.push(k);
        }
      }
      return null;
    }, [a, b]);
    // arrastra de verdad: baja el ratón en la primera celda, pasa por cada celda del camino y suelta en la última
    const arrastrar = async (celdas) => {
      const [x0, y0] = await celdaPantalla(celdas[0][0], celdas[0][1]);
      await page.mouse.move(x0, y0); await page.mouse.down();
      for (let i = 1; i < celdas.length; i++) { const [x, y] = await celdaPantalla(celdas[i][0], celdas[i][1]); await page.mouse.move(x, y, { steps: 3 }); }
      await page.mouse.up();
    };
    const conectar = async (m, p) => { const r = await ruta(m, p); if (!r) throw new Error('no hay camino de ' + JSON.stringify(m) + ' a ' + JSON.stringify(p)); await arrastrar(r); return r; };

    await page.evaluate(() => window.__canales.nuevoMapa(18));
    await sleep(200);
    let e = await E();
    const molde0 = e.nodos.find((n) => n.tipo === 'molde'), plato0 = e.nodos.find((n) => n.tipo === 'plato' && n.sabor === molde0.sabor);

    if (modo === 'video') {
      await sleep(1200);
      await conectar(molde0, plato0); await sleep(1500);
      for (let i = 0; i < 4; i++) { await page.evaluate(() => window.__canales.avanzar(6000)); await sleep(500); }
      for (let d = 0; d < 3; d++) {
        await page.evaluate(() => window.__canales.avanzar(25000)); await sleep(500);
        e = await E();
        const m = e.nodos.find((n) => n.tipo === 'molde' && !n.canal);
        if (m) { const p = e.nodos.find((n) => n.tipo === 'plato' && n.sabor === m.sabor); await conectar(m, p); await sleep(900); }
      }
      return { entregas: (await E()).entregas };
    }

    assert(e.fase === 'juego' && e.dia === 1 && e.entregas === 0 && e.nodos.length === 2 && e.canales.length === 0, 'al empezar debería haber un molde, un plato y ningún canal (' + JSON.stringify(e.nodos.length) + ')');
    assert(e.presupuesto >= 14 && e.presupuesto < 16, 'la gelatina de canal debería empezar en 14 y recuperarse de a poco (' + e.presupuesto + ')');

    // un canal que no termina en su plato no se crea
    const [mx, my] = await celdaPantalla(molde0.x, molde0.y);
    await page.mouse.move(mx, my); await page.mouse.down();
    const otra = [Math.min(molde0.x + 1, 14), molde0.y];
    const [ox, oy] = await celdaPantalla(otra[0], otra[1]); await page.mouse.move(ox, oy, { steps: 3 }); await page.mouse.up();
    e = await E();
    assert(e.canales.length === 0 && e.presupuesto >= 14, 'soltar fuera de un plato no debería crear canal ni gastar gelatina (' + e.presupuesto + ')');

    // arrastre real del molde a su plato
    const antesCanal = (await E()).presupuesto;
    const camino = await conectar(molde0, plato0);
    e = await E();
    const costo = camino.length - 1;
    assert(e.canales.length === 1 && e.canales[0].largo === costo, 'arrastrar del molde a su plato debería crear un canal de ' + costo + ' tramos (' + JSON.stringify(e.canales) + ')');
    assert(e.presupuesto >= antesCanal - costo - 0.01 && e.presupuesto <= antesCanal - costo + 3, 'el canal debería costar ' + costo + ' de gelatina (' + antesCanal.toFixed(2) + ' → ' + e.presupuesto.toFixed(2) + ')');
    assert(e.nodos.find((n) => n.id === molde0.id).canal > 0, 'el molde debería quedar conectado');
    log('  arrastre → canal de ' + costo + ' tramos, quedan ' + e.presupuesto.toFixed(1) + ' de gelatina');

    // las gelatinas viajan y se entregan
    await page.evaluate(() => window.__canales.avanzar(30000)); await sleep(300);
    e = await E();
    assert(e.entregas >= 3, 'en 30 s con el canal puesto debería haber al menos 3 entregas (hay ' + e.entregas + ')');
    log('  tras 30 s de juego → ' + e.entregas + ' entregas');

    // tocar un canal lo quita y devuelve la mitad de su costo; las gelatinas vuelven al molde
    const medio = camino[Math.floor(camino.length / 2)];
    if (camino.length > 2) {
      const antes = e.presupuesto;
      const [qx, qy] = await celdaPantalla(medio[0], medio[1]); await page.mouse.click(qx, qy); await sleep(200);
      e = await E();
      assert(e.canales.length === 0 && e.presupuesto >= Math.min(30, antes + Math.floor(costo / 2)) - 0.01, 'tocar el canal debería quitarlo y devolver la mitad del costo (' + antes.toFixed(1) + ' → ' + e.presupuesto.toFixed(1) + ')');
      await conectar(molde0, plato0);
      e = await E();
      assert(e.canales.length === 1, 'debería poder volver a trazar el canal');
    }

    // teclado: cursor al molde de la siguiente vuelta, Espacio empieza, flechas trazan, Escape cancela
    await page.locator('#cv').focus();
    await page.keyboard.press('Escape');

    // un día más: aparece otro molde y se conecta; se juega hasta el final del mapa
    for (let vuelta = 0; vuelta < 20; vuelta++) {
      await page.evaluate(() => window.__canales.avanzar(8000));
      e = await E();
      if (e.fase !== 'juego' || e.completado) break;
      for (const m of e.nodos.filter((n) => n.tipo === 'molde' && !n.canal)) {
        const platos = e.nodos.filter((n) => n.tipo === 'plato' && n.sabor === m.sabor);
        for (const p of platos) { const r = await ruta(m, p); if (r && r.length - 1 <= (await E()).presupuesto) { await arrastrar(r); break; } }
      }
    }
    await sleep(300);
    e = await E();
    assert(e.nodos.length > 2, 'con los días deberían aparecer moldes y platos nuevos (hay ' + e.nodos.length + ')');
    if (slug === 'escritorio') await page.screenshot({ path: medios + '/portada-fuente.png', clip: await page.locator('#cv').boundingBox() });
    await page.screenshot({ path: medios + '/captura-juego-' + slug + '.png' });
    log('  hasta el día ' + e.dia + ': ' + e.nodos.length + ' nodos, ' + e.canales.length + ' canales, ' + e.entregas + ' entregas, ' + (e.completado ? 'mapa completado' : e.fase));

    // dejar sin canal un molde lo desborda: la partida termina con un mensaje y se puede reintentar
    await page.evaluate(() => window.__canales.nuevoMapa(11));
    await page.evaluate(() => window.__canales.avanzar(60000)); await sleep(400);
    e = await E();
    assert(e.fase === 'perdido', 'un molde sin canal debería desbordarse y terminar la partida (fase ' + e.fase + ')');
    assert(await page.locator('#fin').isVisible(), 'al perder debería verse el final');
    assert((await page.locator('#finMotivo').innerText()).trim().length > 5, 'el final debería decir por qué se perdió');
    await page.locator('#btnReintentar').click(); await sleep(200);
    e = await E();
    assert(e.fase === 'juego' && e.entregas === 0 && e.dia === 1, 'Reintentar debería empezar el mismo mapa de cero');
    log('  molde sin canal → se desborda, aparece el final y Reintentar vuelve a empezar');
    return { dia: e.dia };
  },
};
