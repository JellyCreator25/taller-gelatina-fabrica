// El mundo sim juega: corre una lista de sesiones (un episodio de un juego con la personalidad de un agente) en un Chromium real, en paralelo, DENTRO de las páginas,
// con tiempo simulado y determinista (el mismo órgano de bots: motor/BOTS.md). Uso: node herramientas/mundo_juega.js <trabajos.json> <paralelo>
//   trabajos.json: [{k, html, bots, semilla, perfil, escena}], donde `perfil` son los rasgos de conducta del agente (atencion, planificacion, punteria, ritmo, …) y `escena`
//   el avance del agente en ese juego (índice de la escena que juega; si el juego tiene menos, juega la última). Imprime una línea JSON: {resultados: {k: {...}}, errores_de_pagina: {html: [...]}, declaradas: {html: [...]}}.
// La política de un agente es una mezcla de las de la plantilla: en cada decisión, mira el juego con probabilidad `atencion`; si mira, actúa con la cabeza de la política
// solucionadora con probabilidad `planificacion` (afectada por la puntería) y, si no, con la débil (la que construye o juega a ciegas). Así el mismo código da desde
// quien juega al azar hasta quien juega bien, pasando por todos los temples intermedios, sin escribir un bot por personalidad.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

const [trabajosJson, paraleloTxt] = process.argv.slice(2);
if (!trabajosJson) { console.error('Uso: node herramientas/mundo_juega.js <trabajos.json> [paralelo]'); process.exit(2); }
const trabajos = JSON.parse(fs.readFileSync(trabajosJson, 'utf8'));
const paralelo = Math.max(1, Math.min(8, Number(paraleloTxt) || 2));

function fuenteMezcla(def) {
  const sol = def.politicas[def.solucionador || 'solucionador'], base = def.politicas[def.base || 'base'], hum = def.politicas[def.humano || 'humano'] || base;
  if (!sol || !base) throw new Error('la plantilla no define política base y solucionadora');
  // Tres anclas calibradas por la plantilla: la débil (q = 0: a ciegas), la humana (q = 0.5: una persona imprecisa) y la solucionadora (q = 1: quien sabe qué hacer). La mente
  // alterna entre ellas en rachas de 8 a 24 decisiones, no decisión por decisión: un plan se lleva con coherencia y quien improvisa deja su desorden sin contaminar cada gesto.
  return 'function(api, rng, ctx) {\n' +
    '  const SOL = (' + sol.toString() + '); const BASE = (' + base.toString() + '); const HUM = (' + hum.toString() + ');\n' +
    '  const M = window.__mundo || (window.__mundo = { acts: 0, esp: 0, tipos: {} });\n' +
    '  const p = ctx.perfil || {};\n' +
    '  const num = (v, d) => (typeof v === "number" ? v : d);\n' +
    '  if (rng() > num(p.atencion, 1)) { M.esp++; return { tipo: "esperar" }; }\n' +
    '  if (!(M.resta > 0)) {\n' +
    '    const q = Math.max(0, Math.min(1, typeof p.habilidad === "number" ? p.habilidad : num(p.planificacion, 0.5) * num(p.punteria, 1))), u = rng(), wb = Math.max(0, 1 - 2 * q), ws = Math.max(0, 2 * q - 1);\n' +
    '    M.modo = u < wb ? "b" : (u >= 1 - ws ? "s" : "h"); M.resta = 8 + Math.floor(rng() * 17);\n' +
    '  }\n' +
    '  M.resta--;\n' +
    '  const a = M.modo === "s" ? SOL(api, rng, ctx) : (M.modo === "b" ? BASE(api, rng, ctx) : HUM(api, rng, ctx));\n' +
    '  if (a && a.tipo !== "esperar") { M.acts++; const t = a.tipo + (a.pieza ? ":" + a.pieza : ""); M.tipos[t] = (M.tipos[t] || 0) + 1; } else M.esp++;\n' +
    '  return a;\n' +
    '}';
}

(async () => {
  const browser = await chromium.launch();
  const defs = {}, fuentes = {};
  for (const t of trabajos) {
    if (!defs[t.bots]) { defs[t.bots] = require(path.resolve(t.bots)); fuentes[t.bots] = fuenteMezcla(defs[t.bots]); }
  }
  // los trabajos se reparten por juego para navegar poco: se ordenan por juego y cada trabajador toma el siguiente
  const cola = trabajos.slice().sort((a, b) => (a.html < b.html ? -1 : a.html > b.html ? 1 : 0));
  const resultados = {}, errores = {}, declaradas = {};
  async function trabajador() {
    const ctx = await browser.newContext({ viewport: { width: 800, height: 600 }, locale: 'es-MX' });
    const page = await ctx.newPage();
    let actual = null;
    page.on('pageerror', (e) => { (errores[actual] = errores[actual] || []).push('pageerror: ' + e.message); });
    page.on('console', (m) => { if (m.type() === 'error') (errores[actual] = errores[actual] || []).push('consola: ' + m.text()); });
    for (;;) {
      const t = cola.shift(); if (!t) break;
      try {
        if (actual !== t.html) {
          actual = t.html;
          await page.goto('file://' + path.resolve(t.html) + '?bot=1');
          await page.waitForFunction(() => !!window.__bot, null, { timeout: 15000 });
          if (defs[t.bots].preludio) await page.evaluate('(() => {' + defs[t.bots].preludio + '})()');
          if (!declaradas[t.html]) declaradas[t.html] = await page.evaluate(() => { try { return (window.__bot.acciones() || []).map((a) => [a.tipo, a.pieza || '']); } catch (e) { return []; } });
        }
        const def = defs[t.bots], ep = def.episodio || {};
        const escenas = def.escenas && def.escenas.length ? def.escenas : [{ nombre: 'unica', opciones: {} }];
        const escena = escenas[Math.max(0, Math.min(escenas.length - 1, t.escena | 0))];
        const ritmo = Math.max(0.4, Math.min(3, (t.perfil && t.perfil.ritmo) || 1));
        const opciones = Object.assign({}, ep, escena.opciones || {}, { perfil: t.perfil || null });
        if (ep.dt) { opciones.dt = Math.round(ep.dt * ritmo); opciones.max_pasos = Math.ceil((ep.max_pasos || 2000) / ritmo); }
        const r = await page.evaluate(async ([f, s, o]) => {
          window.__mundo = { acts: 0, esp: 0, tipos: {} };
          const res = await window.__bot.correr(f, s, o);
          return { res, m: window.__mundo };
        }, [fuentes[t.bots], t.semilla, opciones]);
        const e = r.res; delete e.ms_reales;
        resultados[t.k] = { exito: !!e.exito, motivo: e.motivo || '', ms: e.ms_simulados || 0, pasos: e.pasos || 0, invalidas: e.invalidas || 0, violaciones: (e.violaciones || []).length,
          errores: (e.errores || []).length, resumen: e.resumen || {}, acts: r.m.acts, esp: r.m.esp, tipos: r.m.tipos, tope_ms: ep.max_ms || (ep.max_pasos && ep.dt ? ep.max_pasos * ep.dt : 0), escena_n: escenas.length, escena: escena.nombre };
      } catch (err) {
        resultados[t.k] = { fallo: String(err && err.message ? err.message : err).slice(0, 200) };
        actual = null;
      }
    }
    await ctx.close();
  }
  await Promise.all(Array.from({ length: paralelo }, trabajador));
  await browser.close();
  console.log(JSON.stringify({ resultados, errores_de_pagina: errores, declaradas }));
})().catch((e) => { console.error('FALLO GENERAL', e); process.exit(1); });
