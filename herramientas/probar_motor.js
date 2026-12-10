// Prueba el motor común y sus módulos en un Chromium real, sin ningún juego de por medio.
// Uso: node herramientas/probar_motor.js <pagina.html>   (la página la arma `python3 fabrica.py motor probar`: núcleo + todos los módulos)
// Imprime una sola línea JSON con el resultado: {nucleo: {pruebas, fallas, fallos:[…]}, modulos: {nombre: {…}}, errores_de_pagina: […]}
const { chromium } = require('playwright');

const pagina = process.argv[2];
if (!pagina) { console.error('Uso: node herramientas/probar_motor.js <pagina.html>'); process.exit(2); }
const url = 'file://' + require('path').resolve(pagina);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const resultado = {};
const chequear = (grupo, ok, texto) => {
  const g = (resultado[grupo] = resultado[grupo] || { pruebas: 0, fallas: 0, fallos: [] });
  g.pruebas++;
  if (!ok) { g.fallas++; g.fallos.push(texto); }
};

async function abrir(browser, opts, query) {
  const ctx = await browser.newContext(Object.assign({ viewport: { width: 800, height: 600 }, locale: 'es-MX' }, opts));
  const page = await ctx.newPage();
  const errores = [];
  page.on('pageerror', (e) => errores.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errores.push('consola: ' + m.text()); });
  await page.goto(url + (query || ''));
  await page.waitForFunction(() => !!window.GGX);
  return { ctx, page, errores };
}

async function nucleo(browser) {
  const { ctx, page, errores } = await abrir(browser);
  const r = await page.evaluate(() => {
    const G = window.GGX, a = G.rng(42), b = G.rng(42);
    const sa = [a(), a(), a(), a()], sb = [b(), b(), b(), b()];
    G.store.set('x', { n: 3 });
    return { version: G.version, igual: JSON.stringify(sa) === JSON.stringify(sb), rango: sa.every((v) => v >= 0 && v < 1), guardado: G.store.get('x', null), lang: G.lang,
      t: G.t('clave-que-no-existe'), jelly: typeof G.draw.jelly, sfx: G.sfx.names.length };
  });
  chequear('nucleo', /^\d+\.\d+\.\d+$/.test(r.version), 'GGX.version tiene forma 1.2.3 (hoy «' + r.version + '»)');
  chequear('nucleo', r.igual && r.rango, 'GGX.rng es reproducible y queda en [0, 1)');
  chequear('nucleo', r.guardado && r.guardado.n === 3, 'GGX.store guarda y devuelve');
  chequear('nucleo', r.t === 'clave-que-no-existe', 'GGX.t devuelve la clave si falta el texto');
  chequear('nucleo', r.jelly === 'function' && r.sfx >= 10, 'la gelatina de la casa y los efectos de sonido están');
  chequear('nucleo', errores.length === 0, 'sin errores de consola ni de página' + (errores.length ? ': ' + errores.join(' || ') : ''));
  await ctx.close();
}

async function accesible(browser) {
  const M = 'accesible';
  let { ctx, page, errores } = await abrir(browser);
  const ini = await page.evaluate(() => ({ mov: GGX.a11y.reducedMotion(), con: GGX.a11y.highContrast(), attr: document.documentElement.hasAttribute('data-reducir-movimiento') }));
  chequear(M, ini.mov === false && ini.con === false && ini.attr === false, 'sin pedir nada, no se reduce el movimiento ni cambia el contraste');
  await page.evaluate(() => GGX.a11y.set('reducirMovimiento', true));
  chequear(M, await page.evaluate(() => GGX.a11y.reducedMotion() && document.documentElement.hasAttribute('data-reducir-movimiento')), 'pedir menos movimiento lo activa y marca la página');
  await page.reload(); await page.waitForFunction(() => !!window.GGX && !!GGX.a11y && document.readyState === 'complete');   // sin esperar a la carga completa, a veces se lee antes de que el módulo aplique lo guardado
  chequear(M, await page.evaluate(() => GGX.a11y.reducedMotion()), 'la elección sobrevive a recargar la página');
  await page.evaluate(() => GGX.a11y.set('reducirMovimiento', null));
  chequear(M, !(await page.evaluate(() => GGX.a11y.reducedMotion())), 'null vuelve a seguir al sistema');
  await page.evaluate(() => GGX.a11y.set('altoContraste', true));
  const cont = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim());
  chequear(M, cont === '#000', 'alto contraste cambia las variables de color de la interfaz');
  await page.evaluate(() => { GGX.a11y.set('altoContraste', null); window.__avisos = 0; GGX.a11y.onChange(() => { window.__avisos++; }); GGX.a11y.set('reducirMovimiento', true); });
  chequear(M, (await page.evaluate(() => window.__avisos)) === 1, 'onChange avisa una vez por cambio');
  await page.evaluate(() => GGX.a11y.announce('Puntaje 10'));
  await sleep(120);
  chequear(M, (await page.evaluate(() => { const e = document.getElementById('ggx-live'); return e && e.getAttribute('role') + '|' + e.textContent; })) === 'status|Puntaje 10', 'announce escribe en una región «status» para lectores de pantalla');
  // botón y panel
  await page.evaluate(() => { GGX.a11y.set('reducirMovimiento', false); GGX.ui.accessButton(document.body); });
  const b = page.locator('.ggx-a11y-btn');
  chequear(M, (await b.getAttribute('aria-expanded')) === 'false' && (await page.locator('.ggx-a11y-panel').isHidden()), 'el panel empieza cerrado');
  await b.click();
  chequear(M, (await b.getAttribute('aria-expanded')) === 'true' && (await page.locator('.ggx-a11y-panel').isVisible()), 'el botón abre el panel y lo declara con aria-expanded');
  await page.locator('.ggx-a11y-panel input').first().check();
  chequear(M, await page.evaluate(() => GGX.a11y.reducedMotion()), 'la casilla «reducir movimiento» cambia el ajuste');
  await page.keyboard.press('Escape');
  chequear(M, await page.locator('.ggx-a11y-panel').isHidden() && (await page.evaluate(() => document.activeElement.className.includes('ggx-a11y-btn'))), 'Escape cierra el panel y devuelve el foco al botón');
  chequear(M, (await b.getAttribute('aria-label')) === 'Accesibilidad', 'el botón tiene nombre accesible en español');
  chequear(M, errores.length === 0, 'sin errores de consola ni de página' + (errores.length ? ': ' + errores.join(' || ') : ''));
  await ctx.close();
  // idiomas y preferencia del sistema
  for (const [l, esperado] of [['en', 'Accessibility'], ['zh', '无障碍']]) {
    ({ ctx, page } = await abrir(browser, {}, '?lang=' + l));
    chequear(M, (await page.evaluate(() => GGX.t('a11y_titulo'))) === esperado, 'texto del panel en «' + l + '»');
    await ctx.close();
  }
  ({ ctx, page } = await abrir(browser, { reducedMotion: 'reduce' }));
  chequear(M, await page.evaluate(() => GGX.a11y.reducedMotion()), 'si el sistema pide menos movimiento, se respeta sin que el jugador haga nada');
  await ctx.close();
}

async function efectos(browser) {
  const M = 'efectos';
  let { ctx, page, errores } = await abrir(browser);
  const r = await page.evaluate(() => {
    const fx = GGX.fx; fx.clear(); fx.semilla(7);
    const n = fx.burst(100, 100, { n: 20, color: ['#f00', '#0f0'] });
    const vivos = fx.count();
    const excedido = fx.burst(0, 0, { n: 100000 });
    const tope = fx.count() <= fx.maximo;
    fx.clear(); fx.semilla(7); fx.burst(100, 100, { n: 5 }); fx.update(0.016);
    const a = JSON.stringify(fx.count());
    for (let i = 0; i < 200; i++) fx.update(0.016);
    const fin = fx.count();
    fx.shake(10, 200); fx.update(0.016); const o1 = fx.offset();
    for (let i = 0; i < 40; i++) fx.update(0.016);
    const o2 = fx.offset();
    fx.clear(); fx.text(50, 50, '¡Perfecto!'); const conTexto = fx.count();
    fx.flash('#fff', 100, 0.6);
    // dibujo real: debe quedar algo pintado
    const cv = document.createElement('canvas'); cv.width = cv.height = 200; const c = cv.getContext('2d');
    fx.clear(); fx.burst(100, 100, { n: 30, color: '#ff0000', vel: 0, gravedad: 0, tam: 6, vida: 5 }); fx.update(0.01); fx.draw(c, 200, 200);
    const px = c.getImageData(0, 0, 200, 200).data; let pintados = 0; for (let i = 3; i < px.length; i += 4) if (px[i] > 0) pintados++;
    fx.clear();
    const p = fx.presets.map((nombre) => [nombre, fx.preset(nombre, 10, 10)]); fx.clear();
    return { n, vivos, excedido, tope, a, fin, o1, o2, conTexto, pintados, p, desconocido: fx.preset('no-existe', 0, 0) };
  });
  chequear(M, r.n === 20 && r.vivos === 20, 'burst crea las partículas pedidas');
  chequear(M, r.tope, 'nunca hay más partículas que el tope (' + 400 + ')');
  chequear(M, r.fin === 0, 'las partículas mueren solas con el tiempo');
  chequear(M, Math.abs(r.o1.x) + Math.abs(r.o1.y) > 0 && r.o2.x === 0 && r.o2.y === 0, 'la sacudida desplaza la pantalla y termina en cero');
  chequear(M, r.conTexto === 1, 'text agrega un texto flotante');
  chequear(M, r.pintados > 100, 'draw pinta las partículas en el canvas (' + r.pintados + ' píxeles)');
  chequear(M, r.p.length === 4 && r.p.every(([, n]) => n > 0) && r.desconocido === 0, 'los cuatro presets crean partículas y uno desconocido no hace nada');
  const dos = await page.evaluate(() => { const fx = GGX.fx; const cuenta = () => { fx.clear(); fx.semilla(99); fx.burst(0, 0, { n: 6 }); fx.update(0.02); const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); fx.draw(x, 64, 64); return Array.from(x.getImageData(0, 0, 64, 64).data).join(','); }; return cuenta() === cuenta(); });
  chequear(M, dos, 'con la misma semilla las partículas salen iguales');
  chequear(M, errores.length === 0, 'sin errores de consola ni de página' + (errores.length ? ': ' + errores.join(' || ') : ''));
  await ctx.close();
  // con «menos movimiento» no hay partículas ni sacudida ni destello
  ({ ctx, page } = await abrir(browser, { reducedMotion: 'reduce' }));
  const q = await page.evaluate(() => { const fx = GGX.fx; fx.clear(); const n = fx.burst(0, 0, { n: 10 }); fx.shake(20, 300); fx.flash('#fff', 100); fx.update(0.016); fx.text(5, 5, 'x'); return { n, off: fx.offset(), cuenta: fx.count(), preset: fx.preset('confeti', 1, 1) }; });
  chequear(M, q.n === 0 && q.preset === 0 && q.off.x === 0 && q.off.y === 0 && q.cuenta === 1, 'con «reducir movimiento»: sin partículas, sacudida ni destello (el texto sí aparece, quieto)');
  await ctx.close();
}

async function musica(browser) {
  const M = 'musica';
  const { ctx, page, errores } = await abrir(browser);
  const r = await page.evaluate(() => {
    const m = GGX.music, A = m.plan(5, { animo: 'alegre', compases: 8 }), B = m.plan(5, { animo: 'alegre', compases: 8 }), C = m.plan(6, { animo: 'alegre', compases: 8 });
    const pent = [0, 2, 4, 7, 9];
    const melodia = A.compases.flatMap((c) => c.notas.filter((n) => n.voz === 'melodia'));
    const enEscala = melodia.every((n) => pent.includes(((n.midi - A.raiz) % 12 + 12) % 12));
    const capa0 = new Set(A.compases.flatMap((c) => c.notas.filter((n) => n.capa === 0).map((n) => n.voz)));
    const tiempos = A.compases.every((c) => c.notas.every((n) => n.t >= 0 && n.t < 4));
    return { igual: JSON.stringify(A) === JSON.stringify(B), distinta: JSON.stringify(A) !== JSON.stringify(C), ocho: A.compases.length, hayMelodia: melodia.length > 4, enEscala, capa0: [...capa0].sort().join(','), tiempos,
      animos: m.animos.join(','), todos: m.animos.every((a) => m.plan(1, { animo: a, compases: 4 }).compases.length === 4), bpmTension: m.plan(1, { animo: 'tension' }).bpm };
  });
  chequear(M, r.igual && r.distinta, 'la misma semilla da la misma partitura y otra semilla da otra');
  chequear(M, r.ocho === 8 && r.tiempos, 'la partitura tiene los compases pedidos y todas las notas caen dentro del compás');
  chequear(M, r.hayMelodia && r.enEscala, 'la melodía solo usa notas de la escala del ánimo');
  chequear(M, r.capa0 === 'bajo,bombo', 'en la capa mínima solo suenan bajo y bombo (el resto entra con la intensidad)');
  chequear(M, r.animos === 'alegre,tension,calma,aventura' && r.todos && r.bpmTension > 120, 'los cuatro ánimos generan partitura');
  await page.mouse.click(100, 100);                            // un gesto del jugador, como exige el navegador
  const s = await page.evaluate(async () => {
    const m = GGX.music, ok = m.start({ animo: 'calma', semilla: 3, intensidad: 1 });
    await new Promise((r) => setTimeout(r, 400));
    const e1 = m.estado();
    m.stop(); const e2 = m.estado();
    GGX.setMuted(true); const ok2 = m.start('alegre'); await new Promise((r) => setTimeout(r, 200)); const e3 = m.estado(); m.stop(); GGX.setMuted(false);
    const por_compas = async (inten) => {   // cuántas notas por compás se programan con esa intensidad
      const a = m.estado(); m.start({ animo: 'alegre', semilla: 3, intensidad: inten }); await new Promise((r) => setTimeout(r, 150)); const b = m.estado(); m.stop();
      return (b.notas - a.notas) / Math.max(1, b.compases - a.compases);
    };
    const bajo = await por_compas(0), alto = await por_compas(1);
    return { ok, e1, e2, ok2, e3, bajo, alto };
  });
  chequear(M, s.ok && s.e1.sonando && s.e1.animo === 'calma' && s.e1.compases >= 1 && s.e1.notas > 0, 'start empieza a programar compases y notas');
  chequear(M, s.bajo > 0 && s.alto > s.bajo * 2, 'la intensidad manda: con 0 solo suenan bajo y bombo (' + s.bajo + ' notas por compás) y con 1 entra todo (' + s.alto + ')');
  chequear(M, !s.e2.sonando, 'stop la detiene');
  chequear(M, s.ok2 && s.e3.silencio === true, 'con el juego en silencio, la música lo sabe');
  chequear(M, errores.length === 0, 'sin errores de consola ni de página' + (errores.length ? ': ' + errores.join(' || ') : ''));
  await ctx.close();
}

async function marca(browser) {
  const M = 'marca';
  let { ctx, page, errores } = await abrir(browser);
  const r = await page.evaluate(() => {
    const m = GGX.marca, dp = new DOMParser();
    const doc = dp.parseFromString(m.svg('prueba'), 'image/svg+xml');
    const valido = !doc.querySelector('parsererror') && doc.documentElement.tagName === 'svg';
    const ojos = doc.querySelectorAll('ellipse[rx="16"]').length;
    const rosa = m.svg('r', 'rosa').includes('#c2337a') && !m.svg('r', 'rosa').includes('#15804f');
    const dos = document.createElement('div'); dos.innerHTML = m.svg('uno') + m.svg('dos');
    const ids = [...dos.querySelectorAll('linearGradient')].map((g) => g.id);
    const el = m.emblema(64);
    const d = m.distintivo(document.body, { texto: true });
    return { valido, ojos, rosa, ids: ids.join(','), ancho: el.style.width, etiqueta: d.getAttribute('aria-label'), rol: d.getAttribute('role'), texto: d.textContent, nombre: m.nombre,
      svgOculto: d.querySelector('svg').getAttribute('aria-hidden') };
  });
  chequear(M, r.valido && r.ojos === 2, 'el emblema es un SVG válido con sus dos ojos');
  chequear(M, r.rosa, 'el emblema se puede pintar de rosa sin que quede verde');
  chequear(M, r.ids === 'guno,gdos', 'dos emblemas en la misma página no comparten degradado');
  chequear(M, r.ancho === '64px', 'emblema(px) respeta el tamaño pedido');
  chequear(M, r.rol === 'img' && r.etiqueta === 'Taller Gelatina' && r.texto === 'Taller Gelatina' && r.svgOculto === 'true', 'el distintivo se anuncia una sola vez, como imagen con nombre');
  // sello completo (un gesto antes para que el sonido esté permitido)
  await page.mouse.click(50, 50);
  const t0 = Date.now();
  const durante = await page.evaluate(async () => {
    const p = GGX.marca.sello({ al_terminar: () => { window.__terminó = true; } });
    await new Promise((r) => setTimeout(r, 200));
    const visible = !!document.querySelector('.ggx-sello') && document.querySelector('.ggx-sello .nom').textContent === 'Taller Gelatina' && document.querySelector('.ggx-sello').getAttribute('aria-hidden') === 'true';
    const res = await p;
    return { visible, res, terminó: window.__terminó === true, blups: GGX.marca.estado().blups };
  });
  const dur = Date.now() - t0;
  chequear(M, durante.visible, 'el sello se ve, dice el nombre y es decorativo (aria-hidden)');
  chequear(M, durante.res.omitido === false && durante.res.saltado === false && durante.terminó, 'el sello termina solo y avisa con al_terminar');
  chequear(M, dur > 1200 && dur < 2600, 'dura alrededor de 1,4 s (' + dur + ' ms)');
  chequear(M, durante.blups === 1, 'suena el «blup» una vez');
  await sleep(400);
  chequear(M, (await page.locator('.ggx-sello').count()) === 0, 'el sello se retira solo de la página');
  const otra = await page.evaluate(async () => { const r = await GGX.marca.sello(); return { r, sellos: GGX.marca.estado().sellos }; });
  chequear(M, otra.r.omitido === true && otra.sellos === 1, 'una vez por visita: la segunda llamada no vuelve a mostrarlo');
  // saltarlo con un toque
  const salto = await page.evaluate(async () => {
    const t = performance.now(); const p = GGX.marca.sello({ forzar: true });
    await new Promise((r) => setTimeout(r, 120));
    document.querySelector('.ggx-sello').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    const res = await p; return { res, ms: performance.now() - t };
  });
  chequear(M, salto.res.saltado === true && salto.ms < 600, 'un toque salta el sello (' + Math.round(salto.ms) + ' ms)');
  await sleep(350);
  const tecla = await page.evaluate(async () => { const p = GGX.marca.sello({ forzar: true }); await new Promise((r) => setTimeout(r, 100)); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return (await p).saltado; });
  chequear(M, tecla === true, 'una tecla también salta el sello');
  await sleep(350);
  const mudo = await page.evaluate(async () => { GGX.setMuted(true); const a = GGX.marca.estado().blups; const sono = GGX.marca.blup(); GGX.setMuted(false); return { sono, igual: GGX.marca.estado().blups === a }; });
  chequear(M, mudo.sono === false && mudo.igual, 'con el juego en silencio, el «blup» no suena');
  chequear(M, errores.length === 0, 'sin errores de consola ni de página' + (errores.length ? ': ' + errores.join(' || ') : ''));
  await ctx.close();
  // con «menos movimiento»: quieto, sin animación
  ({ ctx, page } = await abrir(browser, { reducedMotion: 'reduce' }));
  const q = await page.evaluate(async () => {
    const t = performance.now(); const p = GGX.marca.sello();
    await new Promise((r) => setTimeout(r, 100));
    const el = document.querySelector('.ggx-sello'); const quieto = el.hasAttribute('data-quieto'); const anim = getComputedStyle(el.querySelector('.gel')).animationName;
    const res = await p; return { quieto, anim, ms: performance.now() - t, res };
  });
  chequear(M, q.quieto && q.anim === 'none' && q.ms < 1100 && q.res.saltado === false, 'con «reducir movimiento» el sello no se anima y dura menos de un segundo (' + Math.round(q.ms) + ' ms)');
  await ctx.close();
}

async function anuncios(browser) {
  const M = 'anuncios';
  let { ctx, page, errores } = await abrir(browser);
  // por defecto está apagado: sin proveedor no hay anuncio, el juego sigue y no se carga nada de afuera
  const base = await page.evaluate(() => {
    let n = 0; const r = GGX.ads.intermedio('fin_de_partida', () => { n++; });
    let rec = null; GGX.ads.recompensa('vida', { ok: () => { rec = 'ok'; }, no: (m) => { rec = m; } });
    return { r, n, rec, disp: GGX.ads.recompensaDisponible(), e: GGX.ads.estado(), externos: [...document.scripts].filter((s) => /googlesyndication|crazygames|poki/.test(s.src)).length };
  });
  chequear(M, base.r === false && base.n === 1 && base.e.proveedor === 'ninguno' && base.e.mostrados === 0, 'sin proveedor no hay anuncio y el juego sigue enseguida (al_terminar corre una vez)');
  chequear(M, base.rec === 'sin_proveedor' && base.disp === false, 'sin proveedor la recompensa no se concede y el botón de recompensa no debe mostrarse');
  chequear(M, base.externos === 0, 'sin proveedor no se carga ningún script de afuera');
  await ctx.close();

  // AdSense simulado: reglas propias, silencio y pausa solo mientras suena
  ({ ctx, page, errores } = await abrir(browser));
  const ad = await page.evaluate(async () => {
    const espera = (ms) => new Promise((r) => setTimeout(r, ms)), reg = [], out = {};
    window.adConfig = () => {};
    window.adBreak = (o) => {
      reg.push(o.type);
      const mostrar = () => { o.beforeAd(); reg.push('mudo:' + GGX.muted() + ',pausa:' + document.documentElement.hasAttribute('data-anuncio')); setTimeout(() => { if (o.type === 'reward' && window.__ver) o.adViewed(); o.afterAd(); o.adBreakDone({ breakStatus: 'viewed' }); }, 30); };
      if (o.type === 'reward') o.beforeReward(mostrar); else mostrar();
    };
    GGX.ads.configurar({ proveedor: 'adsense', sdk: false, reglas: { espera_inicial_s: 0, min_entre_s: 1000, max_por_sesion: 2, recompensa_min_entre_s: 0 } });
    let pausas = 0, reanudas = 0; GGX.ads.alPausar(() => pausas++); GGX.ads.alReanudar(() => reanudas++);
    let cb = 0; const cuenta = () => cb++;
    GGX.ads.intermedio('fin_de_partida', cuenta); out.antes = { cb, motivo: GGX.ads.estado().ultimoRechazo };           // aún sin tocar nada
    window.dispatchEvent(new Event('keydown'));
    GGX.ads.intermedio('menu', cuenta); out.menu = { cb, motivo: GGX.ads.estado().ultimoRechazo };
    out.pidio = GGX.ads.intermedio('fin_de_partida', cuenta); out.durante = { cb };
    await espera(90); out.despues = { cb, mudo: GGX.muted(), pausa: document.documentElement.hasAttribute('data-anuncio'), pausas, reanudas, mostrados: GGX.ads.estado().mostrados };
    GGX.ads.intermedio('fin_de_nivel', cuenta); out.seguido = { cb, motivo: GGX.ads.estado().ultimoRechazo };
    GGX.ads.configurar({ reglas: { min_entre_s: 0 } }); GGX.setMuted(true);
    GGX.ads.intermedio('fin_de_nivel', cuenta); await espera(90); out.mudoPrevio = GGX.muted(); GGX.setMuted(false);
    GGX.ads.intermedio('fin_de_nivel', cuenta); out.tope = { cb, motivo: GGX.ads.estado().ultimoRechazo };
    window.__ver = true; let r1 = null; GGX.ads.recompensa('vida', { ok: () => { r1 = 'ok'; }, no: (m) => { r1 = m; } }); await espera(90);
    window.__ver = false; let r2 = null; GGX.ads.recompensa('vida', { ok: () => { r2 = 'ok'; }, no: (m) => { r2 = m; } }); await espera(90);
    out.r1 = r1; out.r2 = r2; out.disp = GGX.ads.recompensaDisponible(); out.reg = reg; out.e = GGX.ads.estado();
    return out;
  });
  chequear(M, ad.antes.cb === 1 && ad.antes.motivo === 'sin_entrada', 'antes de que el jugador toque algo no se pide anuncio (y el juego sigue)');
  chequear(M, ad.menu.cb === 2 && ad.menu.motivo === 'momento', 'en un menú no se pide anuncio (solo en cortes naturales)');
  chequear(M, ad.pidio === true && ad.durante.cb === 2, 'en un corte natural se pide el anuncio y el juego espera a que termine');
  chequear(M, ad.reg.indexOf('mudo:true,pausa:true') >= 0 && ad.despues.cb === 3 && ad.despues.mudo === false && ad.despues.pausa === false, 'mientras suena: silencio y pausa; al terminar, todo vuelve y el juego sigue');
  chequear(M, ad.despues.pausas === 1 && ad.despues.reanudas === 1 && ad.despues.mostrados === 1, 'el juego recibe una pausa y una reanudación por anuncio');
  chequear(M, ad.seguido.cb === 4 && ad.seguido.motivo === 'frecuencia', 'un segundo anuncio seguido se rechaza por frecuencia');
  chequear(M, ad.mudoPrevio === true, 'si el jugador ya había silenciado el juego, sigue silenciado después del anuncio');
  chequear(M, ad.tope.motivo === 'tope', 'hay un tope de anuncios por visita');
  chequear(M, ad.r1 === 'ok' && ad.r2 === 'descartado' && ad.e.recompensas === 1, 'la recompensa solo se concede si el anuncio se vio completo');
  chequear(M, ad.reg.filter((x) => x === 'reward').length === 2 && ad.reg.filter((x) => x === 'next').length === 2, 'AdSense recibe adBreak de tipo «next» y «reward» (hoy ' + ad.reg.join(',') + ')');
  chequear(M, errores.length === 0, 'AdSense simulado: sin errores de consola ni de página' + (errores.length ? ': ' + errores.join(' || ') : ''));
  await ctx.close();

  // CrazyGames simulado: manda su SDK (sin temporizadores propios); un error no premia
  ({ ctx, page, errores } = await abrir(browser));
  const cg = await page.evaluate(async () => {
    const espera = (ms) => new Promise((r) => setTimeout(r, ms)), reg = [], out = {};
    window.CrazyGames = { SDK: { init: async () => { reg.push('init'); },
      ad: { requestAd: (t, c) => { reg.push(t); c.adStarted(); reg.push('mudo:' + GGX.muted()); setTimeout(() => (window.__fallar ? c.adError('x') : c.adFinished()), 30); } },
      game: { gameplayStart: () => reg.push('start'), gameplayStop: () => reg.push('stop') } } };
    GGX.ads.configurar({ proveedor: 'crazygames' }); await espera(30);
    window.dispatchEvent(new Event('pointerdown'));
    let cb = 0; out.pidio = GGX.ads.intermedio('fin_de_partida', () => cb++); await espera(90);
    out.pidio2 = GGX.ads.intermedio('fin_de_partida', () => cb++); await espera(90);          // sin espera ni separación propias: manda el SDK
    window.__fallar = true; let r = null; GGX.ads.recompensa('vida', { ok: () => { r = 'ok'; }, no: (m) => { r = m; } }); await espera(90);
    let cbError = 0; GGX.ads.intermedio('fin_de_partida', () => cbError++); await espera(90);   // anuncio intermedio con error (Basic Launch, sin relleno): el juego sigue y no queda nada pendiente
    out.cbError = cbError; out.enAnuncio = document.documentElement.hasAttribute('data-anuncio'); out.mudoTrasError = GGX.muted();
    GGX.ads.jugando(true); GGX.ads.jugando(true); GGX.ads.jugando(false); GGX.ads.jugando(false);
    out.cb = cb; out.r = r; out.reg = reg; out.mudo = GGX.muted(); out.e = GGX.ads.estado();
    return out;
  });
  chequear(M, cg.reg[0] === 'init' && cg.pidio === true && cg.pidio2 === true && cg.cb === 2, 'CrazyGames: se inicializa el SDK y se piden anuncios sin temporizadores propios');
  chequear(M, cg.reg.indexOf('midgame') >= 0 && cg.reg.indexOf('mudo:true') >= 0 && cg.mudo === false, 'CrazyGames: «midgame», sonido silenciado mientras suena y restituido al terminar');
  chequear(M, cg.r === 'error' && cg.e.recompensas === 0, 'CrazyGames: si el anuncio con recompensa falla, no se premia');
  chequear(M, cg.cbError === 1 && cg.enAnuncio === false && cg.mudoTrasError === false, 'CrazyGames: si un anuncio intermedio falla (adError), el juego sigue, no queda en pausa ni mudo');
  chequear(M, cg.reg.filter((x) => x === 'start').length === 1 && cg.reg.filter((x) => x === 'stop').length === 1, 'CrazyGames: gameplayStart/Stop no se repiten dos veces seguidas');
  chequear(M, errores.length === 0, 'CrazyGames simulado: sin errores de consola ni de página' + (errores.length ? ': ' + errores.join(' || ') : ''));
  await ctx.close();

  // CrazyGames pide el idioma del jugador según su SDK; el que el jugador ya eligió o la dirección tienen prioridad
  ({ ctx, page, errores } = await abrir(browser, { locale: 'es-MX' }));
  const sdkLoc = (l) => `window.CrazyGames = { SDK: { init: async () => {}, user: { systemInfo: { locale: '${l}' } }, ad: { requestAd: (t, c) => c.adError('x') }, game: { gameplayStart() {}, gameplayStop() {} } } };`;
  const idi = {};
  await page.evaluate(`${sdkLoc('en-US')} GGX.ads.configurar({ proveedor: 'crazygames' });`);
  await page.waitForTimeout(80);
  idi.sin_eleccion = await page.evaluate(() => GGX.lang);
  await page.evaluate(`GGX.setLang('es'); ${sdkLoc('en-GB')} GGX.ads.configurar({ proveedor: 'crazygames' });`);
  await page.waitForTimeout(80);
  idi.con_eleccion = await page.evaluate(() => GGX.lang);
  await ctx.close();
  ({ ctx, page, errores } = await abrir(browser, { locale: 'es-MX' }, '?lang=es'));
  await page.evaluate(`${sdkLoc('en-US')} GGX.ads.configurar({ proveedor: 'crazygames' });`);
  await page.waitForTimeout(80);
  idi.forzado = await page.evaluate(() => GGX.lang);
  await ctx.close();
  chequear(M, idi.sin_eleccion === 'en', 'CrazyGames: sin idioma elegido se usa el que informa su SDK (hoy ' + idi.sin_eleccion + ')');
  chequear(M, idi.con_eleccion === 'es' && idi.forzado === 'es', 'CrazyGames: un idioma ya elegido o forzado en la dirección manda sobre el del SDK');

  // Poki simulado (borrador, se confirma al aceptar el juego)
  ({ ctx, page, errores } = await abrir(browser));
  const pk = await page.evaluate(async () => {
    const espera = (ms) => new Promise((r) => setTimeout(r, ms)), reg = [], out = {};
    window.PokiSDK = { commercialBreak: (antes) => { antes(); reg.push('mudo:' + GGX.muted()); return new Promise((r) => setTimeout(r, 30)); },
      rewardedBreak: (antes) => { antes(); return new Promise((r) => setTimeout(() => r(!!window.__ver), 30)); }, gameplayStart: () => reg.push('start'), gameplayStop: () => reg.push('stop') };
    GGX.ads.configurar({ proveedor: 'poki' }); window.dispatchEvent(new Event('keydown'));
    let cb = 0; GGX.ads.intermedio('fin_de_nivel', () => cb++); await espera(90);
    window.__ver = true; let a = null; GGX.ads.recompensa('vida', { ok: () => { a = 'ok'; }, no: (m) => { a = m; } }); await espera(90);
    window.__ver = false; let b = null; GGX.ads.recompensa('vida', { ok: () => { b = 'ok'; }, no: (m) => { b = m; } }); await espera(90);
    return { cb, a, b, reg, mudo: GGX.muted() };
  });
  chequear(M, pk.cb === 1 && pk.reg.indexOf('mudo:true') >= 0 && pk.mudo === false, 'Poki: commercialBreak con sonido silenciado mientras dura y restituido después');
  chequear(M, pk.a === 'ok' && pk.b === 'descartado', 'Poki: la recompensa depende de lo que devuelve rewardedBreak');
  chequear(M, errores.length === 0, 'Poki simulado: sin errores de consola ni de página' + (errores.length ? ': ' + errores.join(' || ') : ''));
  await ctx.close();
}

async function bots(browser) {
  const M = 'bots';
  // sin ?bot=1 el módulo está inerte: no expone nada ni cambia la página
  let { ctx, page, errores } = await abrir(browser);
  const inerte = await page.evaluate(() => {
    const ok = GGX.bots.registrar({ reiniciar() {}, estado: () => ({}), actuar: () => ({ valida: true }), avanzar() {}, terminado: () => ({ fin: false }) });
    return { activo: GGX.bots.activo, ok, expuesto: typeof window.__bot, marca: document.documentElement.hasAttribute('data-bot') };
  });
  chequear(M, inerte.activo === false && inerte.ok === true && inerte.expuesto === 'undefined' && inerte.marca === false, 'sin ?bot=1 el módulo no expone window.__bot ni marca la página');
  await ctx.close();

  // con ?bot=1: un juego de mentira (cuenta hasta 10) para probar la maquinaria
  ({ ctx, page, errores } = await abrir(browser, {}, '?bot=1&semilla=7'));
  const r = await page.evaluate(() => {
    const out = {};
    let n = 0, t = 0, rr = null, sem = 0;
    GGX.bots.registrar({
      juego: 'prueba', version: '0.0.1',
      reiniciar(semilla) { sem = semilla; rr = GGX.rng(semilla); n = 0; t = 0; return { n }; },
      estado: () => ({ n, t, objetivo: 10 }),
      acciones: () => [{ tipo: 'sumar', rango: [1, 3] }],
      actuar(a) { if (a && a.tipo === 'sumar' && a.v >= 1 && a.v <= 3) { n += a.v + (rr() < 0.2 ? 1 : 0); return { valida: true }; } return { valida: false, motivo: 'acción desconocida' }; },
      avanzar(ms) { t += ms; },
      terminado: () => ({ fin: n >= 10 || t >= 5000, exito: n >= 10, motivo: n >= 10 ? 'meta' : t >= 5000 ? 'tiempo' : '' }),
      puntaje: () => n,
      simular: (a) => ({ exito: n + a.v >= 10 }),
      invariantes: () => (n > 12 ? ['n se pasó de 12'] : []),
      resumen: () => ({ n }),
    });
    out.expuesto = typeof window.__bot; out.marca = document.documentElement.getAttribute('data-bot');
    out.info = __bot.info();
    out.url = GGX.bots.api === window.__bot;
    const buena = '(api, rng) => ({ tipo: "sumar", v: 3, info: { nota: 7 } })';
    const mala = '(api, rng) => ({ tipo: "romper", v: 9 })';
    const quieta = '(api, rng) => ({ tipo: "esperar" })';
    const rinde = '(api, rng, ctx) => ctx.paso >= 2 ? null : { tipo: "esperar" }';
    const explota = '(api, rng, ctx) => { throw new Error("política rota"); }';
    const quitaDeUnaVez = (a) => { delete a.ms_reales; return JSON.stringify(a); };
    const a1 = __bot.correr(buena, 7), a2 = __bot.correr(buena, 7), a3 = __bot.correr(buena, 8);
    out.buena = a1; out.determinista = quitaDeUnaVez(Object.assign({}, a1)) === quitaDeUnaVez(Object.assign({}, a2));
    out.otraSemilla = a3.semilla;
    out.ms_reales = typeof a1.ms_reales;
    out.mala = __bot.correr(mala, 7, { max_pasos: 5 });
    out.quieta = __bot.correr(quieta, 7);
    out.rinde = __bot.correr(rinde, 7);
    out.explota = __bot.correr(explota, 7);
    out.limite = __bot.correr(quieta, 7, { max_pasos: 3 });
    out.dt = __bot.correr(quieta, 7, { dt: 1000, max_pasos: 100 });
    const conPerfil = '(api, rng, ctx) => (ctx.perfil && ctx.perfil.temblor === 2 ? null : { tipo: "esperar" })';
    out.perfil = { con: __bot.correr(conPerfil, 7, { perfil: { temblor: 2 } }), sin: __bot.correr(conPerfil, 7, { max_pasos: 3 }) };
    __bot.reiniciar(7); out.antes = JSON.stringify(__bot.estado());
    out.simular = __bot.simular({ v: 12 }); out.simularNo = __bot.simular({ v: 1 });
    out.despues = JSON.stringify(__bot.estado());
    out.registro = GGX.bots.estado();
    let falla = null; try { GGX.bots.registrar({ estado() {} }); } catch (e) { falla = e.message; }
    out.rechazo = falla;
    return out;
  });
  chequear(M, r.expuesto === 'object' && r.marca === '1' && r.url, 'con ?bot=1 existe window.__bot y la página queda marcada con data-bot');
  chequear(M, r.info.juego === 'prueba' && r.info.contrato === 1 && r.info.semilla_url === 7 && r.info.capacidades.simular === true, 'info() dice qué juego es, la versión del contrato y qué capacidades tiene');
  chequear(M, r.buena.exito === true && r.buena.motivo === 'meta' && r.buena.pasos >= 3 && r.buena.pasos <= 4 && r.buena.puntaje >= 10, 'correr() juega un episodio entero dentro de la página y devuelve su resultado');
  chequear(M, r.buena.politica_info && r.buena.politica_info.nota === 7, 'la «info» que deja una política queda en el resultado (politica_info)');
  chequear(M, r.determinista === true && r.otraSemilla === 8, 'misma semilla y misma política dan exactamente el mismo resultado (ms_reales aparte)');
  chequear(M, r.ms_reales === 'number', 'ms_reales es lo único que depende del reloj de la computadora');
  chequear(M, r.mala.invalidas === 5 && r.mala.exito === false, 'las acciones inválidas se cuentan y no rompen el episodio');
  chequear(M, r.quieta.motivo === 'tiempo' && r.quieta.exito === false && r.quieta.ms_simulados === 5000, 'el tiempo es simulado: esperar lo hace correr hasta el límite del juego');
  chequear(M, r.rinde.motivo === 'abandono' && r.rinde.terminado === false, 'una política que devuelve null se rinde y queda anotado');
  chequear(M, r.explota.motivo === 'error-de-politica' && r.explota.errores.length === 1, 'una política que lanza un error no tumba la página: queda anotado');
  chequear(M, r.limite.motivo === 'limite' && r.limite.pasos === 3, 'max_pasos corta el episodio con el motivo «limite»');
  chequear(M, r.dt.ms_simulados === 5000 && r.dt.pasos === 5, 'dt manda cuánto avanza el juego entre decisiones');
  chequear(M, r.perfil.con.motivo === 'abandono' && r.perfil.sin.motivo === 'limite', 'el «perfil» de las opciones llega a la política en ctx.perfil (y es null si no se pasó)');
  chequear(M, r.simular.exito === true && r.simularNo.exito === false && r.antes === r.despues, 'simular() contesta sin tocar el estado real');
  chequear(M, r.registro.registrado === true && r.registro.expuesto === true && Array.isArray(r.registro.errores), 'GGX.bots.estado() informa del registro');
  chequear(M, typeof r.rechazo === 'string' && /faltan/.test(r.rechazo), 'un adaptador al que le faltan funciones obligatorias se rechaza con un motivo claro');
  chequear(M, errores.length === 0, 'sin errores de consola ni de página' + (errores.length ? ': ' + errores.join(' || ') : ''));
  await ctx.close();

  // las reglas rotas (invariantes) y los errores del juego se anotan sin tumbar a quien juega
  ({ ctx, page, errores } = await abrir(browser, {}, '?bot=1'));
  const v = await page.evaluate(() => {
    let n = 0;
    GGX.bots.registrar({ reiniciar() { n = 0; }, estado: () => ({ n }), actuar: () => { n += 5; return { valida: true }; }, avanzar() { if (n > 20) throw new Error('el juego se rompió'); },
      terminado: () => ({ fin: false }), invariantes: () => (n > 10 ? ['n pasó de 10'] : []) });
    const a = __bot.correr('(api) => ({ tipo: "x" })', 1, { max_pasos: 30, cada_invariantes: 1 });
    return { a, errores: __bot.metricas().errores };
  });
  chequear(M, v.a.violaciones.length === 1 && v.a.violaciones[0] === 'n pasó de 10', 'invariantes(): una regla rota queda en el informe, sin repetirse');
  chequear(M, v.a.motivo === 'error-del-juego' && v.errores.some((x) => /se rompió/.test(x)), 'un error dentro del juego termina el episodio con «error-del-juego» y queda anotado');
  await ctx.close();
}

async function retos(browser) {
  const M = 'retos';
  const { ctx, page, errores } = await abrir(browser, { locale: 'es-MX', timezoneId: 'Pacific/Auckland' });
  const r = await page.evaluate(() => {
    const R = GGX.retos, h = R.hoy();
    const a = R.rng('x'), b = R.rng('x'), c = R.rng('y');
    const sa = [a(), a(), a()], sb = [b(), b(), b()], sc = [c(), c(), c()];
    const antes = R.estado();
    const r1 = R.registrar(50), r2 = R.registrar(30), r3 = R.registrar(80), rNaN = R.registrar('hola');
    return { h, igual: JSON.stringify(sa) === JSON.stringify(sb), distinta: JSON.stringify(sa) !== JSON.stringify(sc), antes, r1, r2, r3, rNaN,
      fijas: [R.semillaDe('2026-01-01'), R.semillaDe('2026-01-01'), R.semillaDe('2026-01-02')], uno: R.hoy().numero, n1: R.semillaDe('2026-01-01', 'a') !== R.semillaDe('2026-01-01', 'b'),
      utc: new Date().toISOString().slice(0, 10), txt: R.texto({ juego: 'Demo', puntos: 80, url: 'https://x.test/' }) };
  });
  chequear(M, /^\d{4}-\d{2}-\d{2}$/.test(r.h.fecha) && r.h.fecha === r.utc && r.h.numero >= 1, 'el reto de hoy usa la fecha UTC (no la del reloj del jugador) y se numera desde el #1');
  chequear(M, r.h.semilla > 0 && r.fijas[0] === r.fijas[1] && r.fijas[0] !== r.fijas[2], 'la semilla de una fecha es estable y cambia de un día al siguiente');
  chequear(M, r.igual && r.distinta && r.n1, 'GGX.retos.rng da el mismo azar a todos hoy, y la «sal» separa un juego de otro');
  chequear(M, r.antes.jugado === false && r.antes.mejor === null && r.antes.racha === 0, 'sin jugar no hay resultado ni racha');
  chequear(M, r.r1.mejoro === true && r.r2.mejoro === false && r.r2.mejor === 50 && r.r3.mejoro === true && r.r3.mejor === 80, 'solo se guarda el resultado de hoy si mejora el anterior');
  chequear(M, r.r1.racha === 1 && r.r3.jugado === true && r.rNaN.mejoro === false && r.rNaN.mejor === 80, 'jugar hoy abre una racha de 1; un puntaje que no es número se ignora');
  chequear(M, /^Reto #\d+ · Demo · 80 puntos\nhttps:\/\/x\.test\/$/.test(r.txt), 'el texto para compartir lleva número, juego, puntos y enlace, en español');
  // racha de varios días (ayer y anteayer ya jugados), y racha viva si hoy aún no se juega
  const s = await page.evaluate(() => {
    const dia = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
    GGX.store.set('retos', { dias: { [dia(1)]: 10, [dia(2)]: 20, [dia(4)]: 5 }, mejorRacha: 0 });
    const viva = GGX.retos.estado();
    const hoy = GGX.retos.registrar(7);
    GGX.store.set('retos', { dias: { [dia(3)]: 1 }, mejorRacha: 4 });
    const rota = GGX.retos.estado();
    return { viva, hoy, rota, txt: GGX.retos.texto({ juego: 'Demo' }) };
  });
  chequear(M, s.viva.racha === 2 && s.viva.jugado === false, 'si hoy aún no se juega, la racha de ayer sigue viva');
  chequear(M, s.hoy.racha === 3 && s.hoy.mejorRacha === 3, 'jugar hoy suma a la racha y recuerda la mejor');
  chequear(M, s.rota.racha === 0 && s.rota.mejorRacha === 4, 'un día sin jugar rompe la racha pero no borra la mejor');
  chequear(M, !/https?:/.test(s.txt) && !/\d{4}-\d{2}-\d{2}/.test(s.txt), 'el texto para compartir no lleva fechas (no caduca) ni enlace si no se da');
  await page.evaluate(() => { GGX.lang = 'en'; });
  chequear(M, /^Challenge #\d+ · Demo$/.test(await page.evaluate(() => GGX.retos.texto({ juego: 'Demo' }))), 'el texto sale en el idioma del jugador (en)');
  await page.evaluate(() => { GGX.lang = 'zh'; });
  chequear(M, /^第\d+号挑战 · Demo$/.test(await page.evaluate(() => GGX.retos.texto({ juego: 'Demo' }))), 'el texto sale en el idioma del jugador (zh)');
  const comp = await page.evaluate(async () => {
    Object.defineProperty(navigator, 'share', { value: async () => {}, configurable: true });
    const a = await GGX.retos.compartir({ juego: 'Demo' });
    Object.defineProperty(navigator, 'share', { value: async () => { const e = new Error('x'); e.name = 'AbortError'; throw e; }, configurable: true });
    const b = await GGX.retos.compartir({ juego: 'Demo' });
    Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
    let copiado = null;
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { copiado = t; } }, configurable: true });
    const c = await GGX.retos.compartir({ juego: 'Demo' });
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    const d = await GGX.retos.compartir({ juego: 'Demo' });
    return { a, b, c, d, copiado };
  });
  chequear(M, comp.a === 'compartido' && comp.b === 'no' && comp.c === 'copiado' && /Demo/.test(comp.copiado || '') && comp.d === 'no', 'compartir usa el menú del sistema, si el jugador lo cierra no copia, si no hay menú copia, y si nada sirve avisa «no»');
  chequear(M, errores.length === 0, 'sin errores de consola ni de página' + (errores.length ? ': ' + errores.join(' || ') : ''));
  await ctx.close();
}

async function fisica(browser) {
  const M = 'fisica';
  const { ctx, page, errores } = await abrir(browser);
  const R = await page.evaluate(() => {
    const F = GGX.fisica, R = {}, LIM = { x0: 0, y0: 0, x1: 800, y1: 600 };
    // caída libre: y = ½·g·t² (con pasos de 1/120 s sale 453,75 en 1 s)
    { const m = F.mundo({}); const b = m.circulo(0, 0, 5); R.pasos = m.paso(1000); R.caida = b.y; }
    // rebote: con restitución 0,8 la altura del segundo bote es 0,8² de la de la caída
    { const m = F.mundo({ limites: LIM }); const b = m.circulo(400, 100, 10, { rebote: 0.8 }); let minY = 1e9, subio = false, prev = 0; for (let i = 0; i < 600; i++) { m.paso(1000 / 120); if (b.vy < 0 && prev >= 0) subio = true; prev = b.vy; if (subio) minY = Math.min(minY, b.y); } R.rebote = (590 - minY) / 490; }
    // reposo: se queda quieta sobre el suelo y se duerme
    { const m = F.mundo({ limites: LIM }); const b = m.circulo(400, 100, 10, { rebote: 0.3 }); m.paso(4000); m.paso(2000); R.reposo = { y: b.y, v: Math.hypot(b.vx, b.vy), dormido: b.dormido, inv: m.invariantes() }; }
    // una pila de cinco cajas se sostiene
    { const m = F.mundo({ limites: LIM }); const cs = []; for (let i = 0; i < 5; i++) cs.push(m.caja(400, 580 - i * 40 - 0.5, 40, 40)); m.paso(4000); m.paso(4000);
      R.pila = { dx: Math.max(...cs.map((c) => Math.abs(c.x - 400))), dy: Math.max(...cs.map((c, i) => Math.abs(c.y - (580 - i * 40)))), dorm: cs.every((c) => c.dormido), ang: Math.max(...cs.map((c) => Math.abs(c.ang))), inv: m.invariantes() }; }
    // una caja girada cae y queda plana
    { const m = F.mundo({ limites: LIM }); const b = m.caja(400, 300, 60, 30, { ang: 0.7 }); m.paso(4000); m.paso(2000); const q = Math.PI / 2, r = ((b.ang % q) + q) % q; R.plana = { resto: Math.min(r, q - r), y: b.y, dormido: b.dormido }; }
    // una bola rueda por una rampa y la fricción decide si una caja resbala
    { const m = F.mundo({ limites: LIM }); m.caja(300, 300, 400, 20, { fija: true, ang: 0.3 }); const b = m.circulo(200, 150, 12); m.paso(1500); R.rampa = { vx: b.vx, rueda: b.x > 300 }; m.paso(4000); R.rampa.fin = b.x; }
    { const f = (mu) => { const m = F.mundo({ limites: { x0: 0, y0: 0, x1: 2000, y1: 900 } }); m.caja(600, 400, 800, 20, { fija: true, ang: 0.3, friccion: mu }); const c = Math.cos(0.3), s = Math.sin(0.3); const b = m.caja(600 + 34 * s, 400 - 34 * c, 40, 40, { ang: 0.3, friccion: mu }); const x0 = b.x, y0 = b.y; m.paso(3000); return Math.hypot(b.x - x0, b.y - y0); }; R.friccion = { alta: f(1), nula: f(0) }; }
    // choques nuevos, una sola vez
    { const m = F.mundo({ limites: LIM }); const b = m.circulo(400, 100, 10); m.paso(2000); const c = m.choques(); R.choques = { n: c.length, v: c[0] && c[0].v, b: c[0] && (c[0].a === b || c[0].b === b), otra: m.choques().length }; }
    // determinismo: el mismo tiempo da el mismo mundo, sin importar cómo se trocee; guardar y restaurar no lo altera
    { const arma = () => { const rn = GGX.rng(5), m = F.mundo({ limites: LIM }); for (let i = 0; i < 24; i++) { const x = 100 + rn() * 600, y = 50 + rn() * 300; if (rn() < 0.5) m.circulo(x, y, 8 + rn() * 12, { rebote: rn() * 0.6 }); else m.caja(x, y, 16 + rn() * 40, 16 + rn() * 30, { ang: rn() * 3, rebote: rn() * 0.5 }); } return m; };
      const a = arma(), b = arma(), c = arma(); for (let i = 0; i < 100; i++) a.paso(30); for (let i = 0; i < 30; i++) b.paso(100); c.paso(3000);
      R.det = { igual: a.huella() === b.huella() && b.huella() === c.huella(), pasos: [a.pasos, b.pasos, c.pasos], inv: a.invariantes() };
      const d = arma(); d.paso(2000); const est = JSON.parse(JSON.stringify(d.guardar())); d.paso(3000); const e = F.mundo({ limites: LIM }); R.restaura = e.restaurar(est); e.paso(3000); R.guardado = d.huella() === e.huella() && e.restaurar({ v: 99 }) === false; }
    // un cuerpo rápido no atraviesa una pared delgada
    { const m = F.mundo({ gravedad: 0 }); m.caja(300, 0, 20, 800, { fija: true }); const b = m.circulo(100, 0, 8, { vx: 2000, rebote: 0.5 }); m.paso(1000); R.tunel = b.x < 300 && b.vx < 0; }
    // consultas
    { const m = F.mundo({ gravedad: 0 }); const c = m.circulo(200, 100, 50), k = m.caja(300, 100, 100, 40); const r = m.rayo(0, 100, 400, 100);
      R.rayo = r.map((h) => [h.cuerpo === c ? 'c' : h.cuerpo === k ? 'k' : '?', +h.t.toFixed(3), Math.round(h.x), h.nx, h.ny]); R.en = [m.en(200, 100).length, m.en(300, 110).length, m.en(10, 10).length, m.area(0, 0, 160, 200).length, m.rayo(0, 300, 400, 300).length]; }
    // capas: lo que no se ve con la máscara se atraviesa
    { const m = F.mundo({}); m.caja(400, 300, 400, 20, { fija: true, capa: 2 }); const b = m.circulo(400, 100, 10, { capa: 1, mascara: 1 }); m.paso(2000); R.capas = b.y > 600; }
    // la energía nunca sube por sí sola
    { const m = F.mundo({ limites: LIM }); m.circulo(400, 100, 10, { rebote: 0.5 }); m.caja(300, 100, 30, 30, { rebote: 0.4 }); const e0 = m.energia().total; let max = -1e18; for (let i = 0; i < 400; i++) { m.paso(1000 / 60); max = Math.max(max, m.energia().total); } R.energia = (max - e0) / Math.abs(e0); }
    // quitar el apoyo despierta lo que estaba encima
    { const m = F.mundo({ limites: LIM }); const a = m.caja(400, 570, 60, 40), b = m.caja(400, 529, 60, 40); m.paso(4000); const antes = b.dormido, y0 = b.y; m.quitar(a); m.paso(400); R.apoyo = { antes, cae: b.y > y0 + 20, despierto: !b.dormido }; }
    // empujar despierta; datos y etiquetas viajan con el cuerpo
    { const m = F.mundo({ limites: LIM }); const b = m.circulo(400, 100, 10, { etiqueta: 'bola', datos: { n: 3 } }); m.paso(3000); m.paso(3000); const dorm = b.dormido; b.empujar(500 * b.masa, 0); const x0 = b.x; m.paso(300); const est = JSON.parse(JSON.stringify(m.guardar())); const e = F.mundo({}); e.restaurar(est);
      R.empuje = { dorm, mueve: b.x > x0 + 20, datos: e.cuerpos[e.cuerpos.length - 1].datos.n === 3 && e.cuerpos[e.cuerpos.length - 1].etiqueta === 'bola' }; }
    // los números rotos se detectan
    { const m = F.mundo({}); const b = m.circulo(0, 0, 5); b.x = NaN; R.nan = m.invariantes().length > 0; }
    // rendimiento: 200 círculos caen y se amontonan
    { const m = F.mundo({ limites: LIM }); const rn = GGX.rng(9); for (let i = 0; i < 200; i++) m.circulo(20 + rn() * 760, rn() * 300, 6 + rn() * 6); const t0 = performance.now(); m.paso(3000); R.rend = { ms: performance.now() - t0, inv: m.invariantes().length }; }
    return R;
  });
  chequear(M, R.pasos === 120 && Math.abs(R.caida - 453.75) < 0.01, 'en un segundo se dan 120 pasos y la caída libre llega a ½·g·t² (' + R.caida + ' px)');
  chequear(M, Math.abs(R.rebote - 0.64) < 0.06, 'con restitución 0,8 el rebote sube a 0,64 de la altura de caída (sube a ' + R.rebote.toFixed(3) + ')');
  chequear(M, Math.abs(R.reposo.y - 590) < 1.5 && R.reposo.v < 0.5 && R.reposo.dormido && R.reposo.inv.length === 0, 'una bola se queda quieta sobre el suelo y se duerme (y ' + R.reposo.y.toFixed(2) + ')');
  chequear(M, R.pila.dx < 3 && R.pila.dy < 3 && R.pila.ang < 0.05 && R.pila.dorm && R.pila.inv.length === 0, 'una pila de cinco cajas se sostiene sin caerse (desvío ' + R.pila.dx.toFixed(2) + ' px, inclinación ' + R.pila.ang.toFixed(3) + ')');
  chequear(M, R.plana.resto < 0.03 && Math.abs(R.plana.y - 585) < 1.5 && R.plana.dormido, 'una caja girada cae y queda plana sobre el suelo (resto ' + R.plana.resto.toFixed(3) + ' rad)');
  chequear(M, R.rampa.vx > 150 && R.rampa.rueda && R.rampa.fin > 600, 'una bola rueda por una rampa inclinada hasta el final (vx ' + Math.round(R.rampa.vx) + ')');
  chequear(M, R.friccion.alta < 20 && R.friccion.nula > 600, 'con fricción alta la caja se queda en la rampa y sin fricción resbala (' + Math.round(R.friccion.alta) + ' px contra ' + Math.round(R.friccion.nula) + ' px)');
  chequear(M, R.choques.n >= 1 && R.choques.v > 300 && R.choques.b && R.choques.otra === 0, 'choques() informa los contactos nuevos con su velocidad y se vacía al leerlo');
  chequear(M, R.det.igual && R.det.pasos.every((p) => p === 360) && R.det.inv.length === 0, 'el mismo tiempo da el mismo mundo sin importar cómo se trocee (30 ms, 100 ms o todo junto)');
  chequear(M, R.restaura && R.guardado, 'guardar y restaurar continúa idéntico (misma huella) y un estado ajeno se rechaza');
  chequear(M, R.tunel, 'un cuerpo a 2000 px/s no atraviesa una pared de 20 px');
  chequear(M, JSON.stringify(R.rayo) === '[["c",0.375,150,-1,0],["k",0.625,250,-1,0]]' && JSON.stringify(R.en) === '[1,1,0,1,0]', 'rayo ordena de cerca a lejos con su normal; en() y area() encuentran lo que toca (' + JSON.stringify(R.rayo) + ' ' + JSON.stringify(R.en) + ')');
  chequear(M, R.capas, 'con capas y máscaras un cuerpo atraviesa lo que no debe tocar');
  chequear(M, R.energia < 0.01, 'la energía total nunca sube por sí sola (sube ' + (R.energia * 100).toFixed(3) + ' %)');
  chequear(M, R.apoyo.antes && R.apoyo.cae && R.apoyo.despierto, 'quitar el apoyo despierta lo que estaba dormido encima y lo deja caer');
  chequear(M, R.empuje.dorm && R.empuje.mueve && R.empuje.datos, 'empujar despierta un cuerpo dormido; la etiqueta y los datos sobreviven a guardar y restaurar');
  chequear(M, R.nan, 'invariantes() detecta un número que no es finito');
  chequear(M, R.rend.ms < 3000 && R.rend.inv === 0, '200 círculos durante 3 s de juego se calculan en ' + Math.round(R.rend.ms) + ' ms');
  chequear(M, errores.length === 0, 'sin errores de consola ni de página' + (errores.length ? ': ' + errores.join(' || ') : ''));
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  const pasos = { nucleo, accesible, efectos, musica, marca, anuncios, bots, retos, fisica };
  for (const [nombre, f] of Object.entries(pasos)) {
    const hay = nombre === 'nucleo' || (await (async () => { const { ctx, page } = await abrir(browser); const v = await page.evaluate((n) => (n === 'accesible' ? !!GGX.a11y : n === 'efectos' ? !!GGX.fx : n === 'musica' ? !!GGX.music : n === 'marca' ? !!GGX.marca : n === 'bots' ? !!GGX.bots : n === 'retos' ? !!GGX.retos : n === 'fisica' ? !!GGX.fisica : !!GGX.ads), nombre); await ctx.close(); return v; })());
    if (!hay) { chequear(nombre, false, 'el módulo «' + nombre + '» no está en la página de prueba'); continue; }
    try { await f(browser); } catch (e) { chequear(nombre, false, 'la prueba se detuvo: ' + e.message); }
  }
  await browser.close();
  const fallas = Object.values(resultado).reduce((n, g) => n + g.fallas, 0);
  console.log(JSON.stringify({ nucleo: resultado.nucleo, modulos: { accesible: resultado.accesible, efectos: resultado.efectos, musica: resultado.musica, marca: resultado.marca, anuncios: resultado.anuncios, bots: resultado.bots, retos: resultado.retos, fisica: resultado.fisica }, fallas }));
  process.exit(fallas ? 1 : 0);
})().catch((e) => { console.error('FALLO GENERAL', e); process.exit(1); });
