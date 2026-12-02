// Pruebas con bots de la plantilla «canales» (reparto) (las lee `python3 fabrica.py bots`; el contrato está en motor/BOTS.md).
// Las políticas corren DENTRO de la página, con el tiempo simulado del juego: son funciones sueltas (no pueden usar variables de afuera). El cartógrafo y el distraído
// comparten el mismo cerebro (`cerebro`, abajo); cada política lo lleva copiado dentro de su propio código con la opción que la distingue.
// Una decisión cada 250 ms de juego: trazar una calle, poner una glorieta, cambiar una palanca o dejar pasar el tiempo.

// El cerebro: lee el mapa, calcula cuánta gelatina llega a cada casa (siguiendo las calles, repartiendo por turnos en las glorietas), decide qué falta y busca el camino
// más barato con una búsqueda de costo mínimo que sabe cruzar calles con puentes y salir de una glorieta. op: {atento, ruido, sinGlorieta}.
function cerebro(api, rng, ctx, op) {
  op = op || {};
  const dbg = op.debug || null;
  const e = api.estado();
  if (e.fase !== 'juego') return { tipo: 'esperar' };
  if (op.atento != null && rng() > op.atento) return { tipo: 'esperar' };
  const W = e.ancho, H = e.alto, R = e.rejilla, DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], opp = (d) => (d + 2) % 4;
  const P = {}; for (const p of e.piezas) P[p.x + ',' + p.y] = p;
  const casaY = {}; e.casas.forEach((h, i) => { casaY[h.y] = i; });
  const alimentada = (nx, ny, cx, cy) => {                      // ¿algo, aparte de la celda (cx, cy), le da de comer a (nx, ny)? (igual que en el juego)
    for (let dd = 0; dd < 4; dd++) {
      const mx = nx - DX[dd], my = ny - DY[dd]; if (mx < 0 || my < 0 || mx >= W || my >= H || (mx === cx && my === cy)) continue;
      if (mx === 0) { if (dd === 0 && e.moldes.some((m) => m.y === my)) return true; continue; }
      const q = P[mx + ',' + my]; if (q && (q.k === 'puente' || (q.k === 'calle' && q.d === dd))) return true;
    }
    return false;
  };
  const aceptaDir = (x, y, d, fd) => {                          // lo mismo que acepta() del juego, en modo estricto (glorietas y desvíos); fd: hacia dónde seguía la calle antes de ser glorieta
    const nx = x + DX[d], ny = y + DY[d];
    if (nx < 0 || ny < 0 || nx >= W || ny >= H) return false;
    if (nx === W - 1) return d === 0 && casaY[ny] != null;
    if (nx === 0) return false;
    const q = P[nx + ',' + ny]; if (!q) return false;
    if (q.k !== 'calle') return true;
    if (q.d === opp(d)) return false;
    const me = P[x + ',' + y], f0 = fd != null ? fd : me ? me.fd : -1;
    return f0 === d || !alimentada(nx, ny, x, y);
  };
  // 1. el flujo: de cada gelatería, siguiendo las piezas; las glorietas parten la gelatina en partes iguales
  const flujo = e.casas.map(() => 0), entrega = e.moldes.map(() => 0), pasa = {}, aguas = {};
  const seguir = (x, y, din, frac, f, mi, prof) => {            // devuelve las casas a las que llega desde esta celda
    const fin = [];
    if (prof > 80) return fin;
    if (x === W - 1) { const i = casaY[y]; if (i != null && din === 0 && e.casas[i].sabor === f) { flujo[i] += frac; entrega[mi] += frac; fin.push(i); } return fin; }
    if (x <= 0 || x >= W || y < 0 || y >= H) return fin;
    const p = P[x + ',' + y]; if (!p) return fin;
    const k = x + ',' + y; pasa[k] = pasa[k] === undefined || pasa[k] === f ? f : -2;
    let sal;
    if (p.k === 'calle') { if (p.d === opp(din)) return fin; sal = [p.d]; }
    else if (p.k === 'puente') sal = [din];
    else if (p.k === 'glorieta') sal = p.modo >= 0 && aceptaDir(x, y, p.modo) ? [p.modo] : [0, 1, 2, 3].filter((d) => d !== opp(din) && aceptaDir(x, y, d));
    else sal = [din];
    for (const d of sal) for (const i of seguir(x + DX[d], y + DY[d], d, frac / sal.length, f, mi, prof + 1)) if (!fin.includes(i)) fin.push(i);
    aguas[k] = (aguas[k] || []).concat(fin.filter((i) => !(aguas[k] || []).includes(i)));
    return fin;
  };
  e.moldes.forEach((m, mi) => { const p = P['1,' + m.y]; if (p && !(p.k === 'calle' && p.d === 2)) seguir(1, m.y, 0, 1, m.sabor, mi, 0); });
  const hd = e.ritmo_s / e.pedido_s;                                // lo que pide una casa, en gelaterías enteras
  // 2. búsqueda de costo mínimo desde varios puntos de partida hasta la puerta de la casa hy (entrar por el oeste)
  // una calle que arranca justo al lado de una glorieta (o un desvío) y se aleja de ella recibe su gelatina: eso es una fuga, no se construye así (salvo la rama que sale a propósito)
  const fuga = (x, y, d) => { const q = P[(x - DX[d]) + ',' + (y - DY[d])]; return !!q && (q.k === 'glorieta' || q.k === 'desvio'); };
  const recta = (x, y) => {                                     // un puente solo cabe sobre un tramo recto (igual que en el juego)
    const t = P[x + ',' + y]; if (!t || t.k !== 'calle') return false;
    for (let dd = 0; dd < 4; dd++) {
      const mx = x - DX[dd], my = y - DY[dd]; if (mx < 0 || my < 0 || mx >= W || my >= H) continue;
      let alimenta;
      if (mx === 0) alimenta = dd === 0 && e.moldes.some((m) => m.y === my);
      else { const q = P[mx + ',' + my]; alimenta = !!q && (q.k === 'puente' || q.k === 'glorieta' || q.k === 'desvio' || (q.k === 'calle' && q.d === dd)); }
      if (alimenta !== (dd === t.d)) return false;
    }
    return true;
  };
  const buscar = (starts, hy, sinPuente, ignorar) => {            // estados (x, y, dirección, ¿es una celda que se cruza con puente?); un cruce solo sigue derecho
    const clave = (x, y, d, cr) => ((y * W + x) * 4 + d) * 2 + cr, dist = new Map(), prev = new Map(), abiertos = [];
    const meter = (x, y, d, cr, c, p, cel) => { const k = clave(x, y, d, cr); if (!dist.has(k) || c < dist.get(k)) { dist.set(k, c); prev.set(k, { p, cel }); abiertos.push([c, x, y, d, cr]); } };
    for (const s of starts) meter(s.x, s.y, s.din, 0, s.cost, null, s.celdas);
    let mejor = null;
    while (abiertos.length) {
      let bi = 0; for (let i = 1; i < abiertos.length; i++) if (abiertos[i][0] < abiertos[bi][0]) bi = i;
      const [c, x, y, din, cr] = abiertos.splice(bi, 1)[0];
      if (c > dist.get(clave(x, y, din, cr))) continue;
      if (mejor && c >= mejor.c) break;
      for (let d = 0; d < 4; d++) {
        if (cr ? d !== din : d === opp(din)) continue;
        const nx = x + DX[d], ny = y + DY[d];
        if (nx === W - 3) {                                          // la rampa de la casa: dos celdas rectas hasta su puerta
          if (ny === hy && d === 0 && R[hy][W - 3] === '.' && R[hy][W - 2] === '.' && (!mejor || c + 2 < mejor.c)) mejor = { c: c + 2, x, y, din, cr, rampa: true };
          continue;
        }
        if (nx <= 2 || ny < 0 || nx > W - 4 || ny >= H) continue;
        const ch = R[ny][nx];
        if (ch === '.') meter(nx, ny, d, 0, c + 1 + (nx === 2 || nx === W - 3 ? 1 : 0), { x, y, din, cr }, [[nx, ny]]);
        else if ((ch === '>' || ch === '<' || ch === 'v' || ch === '^') && !sinPuente) { if (P[nx + ',' + ny].d % 2 === d % 2 || !recta(nx, ny)) continue; meter(nx, ny, d, 1, c + 3, { x, y, din, cr }, [[nx, ny]]); }
      }
    }
    if (!mejor) return null;
    const celdas = []; let cur = { x: mejor.x, y: mejor.y, din: mejor.din, cr: mejor.cr };
    celdas.push([W - 3, hy], [W - 2, hy]);                           // la rampa de entrada va al final del camino
    const cuerpo = []; while (cur) { const info = prev.get(clave(cur.x, cur.y, cur.din, cur.cr)); for (let i = info.cel.length - 1; i >= 0; i--) cuerpo.unshift(info.cel[i]); cur = info.p; }
    return cuerpo.concat(celdas);
  };
  const costoReal = (celdas) => { let c = 0; for (const q of celdas) c += R[q[1]][q[0]] === '.' ? 1 : 3; return c; };   // (las celdas de la rampa también cuestan 1 cada una)
  const puenteOk = e.herramientas.puente;
  // 3a. una gelatería sin calle: se conecta con la casa del mismo sabor que más le falta
  const sin = e.moldes.filter((m) => !m.conectada).sort((a, b) => b.cola - a.cola);
  for (const m of sin) {
    if (R[m.y][1] !== '.' || R[m.y][2] !== '.') continue;
    let cas = e.casas.map((h, i) => ({ h, i })).filter((q) => q.h.sabor === m.sabor);
    if (!cas.length) continue;
    cas.sort((a, b) => (hd - flujo[b.i]) - (hd - flujo[a.i]));
    if (op.ruido && rng() < op.ruido) cas = [cas[Math.floor(rng() * cas.length)]];
    for (const { h } of cas) {
      const ruta = buscar([{ x: 2, y: m.y, din: 0, cost: 2, celdas: [[1, m.y], [2, m.y]] }], h.y, !puenteOk, null);
      if (!ruta) continue;
      const celdas = [[0, m.y]].concat(ruta, [[W - 1, h.y]]), costo = costoReal(ruta);
      if (costo > e.obra) { if (costo > e.obra_max) continue; return { tipo: 'esperar' }; }
      return { tipo: 'trazar', celdas };
    }
  }
  // 3b. una casa con falta de gelatina: se le abre una rama desde una calle pura de un sabor con sobra, poniendo una glorieta si hace falta
  const deficit = e.casas.map((h, i) => ({ h, i, falta: hd - flujo[i] })).filter((q) => q.falta > hd * 0.3).sort((a, b) => b.h.pedidos - a.h.pedidos || b.falta - a.falta);
  if (op.sinGlorieta || !e.herramientas.glorieta) return { tipo: 'esperar' };
  for (const q of deficit) {
    const f = q.h.sabor;
    const starts = [];
    for (const k of Object.keys(pasa)) {
      if (pasa[k] !== f) continue;
      if (!(aguas[k] || []).length || !(aguas[k] || []).every((i) => flujo[i] > hd * 1.12)) continue;      // solo se toma gelatina de líneas que le sobra a todas las casas a las que llegan
      const p = P[k], x = p.x, y = p.y;
      let nuevaGlorieta = false;
      if (p.k === 'calle') {
        const atras = P[(x - DX[p.d]) + ',' + (y - DY[p.d])], adelante = P[(x + DX[p.d]) + ',' + (y + DY[p.d])];
        const frenteOk = !!adelante, atrasOk = !!atras;
        if (x < 3 || x > W - 4 || !frenteOk || !atrasOk) continue;          // las glorietas van fuera de las rampas
        let fugas = false;
        for (let d = 0; d < 4; d++) { if (d === opp(p.d) || d === p.d) continue; if (aceptaDir(x, y, d, p.d)) fugas = true; }   // una calle vecina que la glorieta alimentaría de lado: se contaminaría
        if (fugas) continue;
        nuevaGlorieta = true;
      } else if (p.k !== 'glorieta') continue;
      for (const lado of [(p.k === 'calle' ? p.d : 0) + 1, (p.k === 'calle' ? p.d : 0) + 3, 0, 1, 2, 3]) {
        const d = lado % 4, nx = x + DX[d], ny = y + DY[d];
        if (p.k === 'calle' && (d === p.d || d === opp(p.d))) continue;
        if (nx < 3 || nx > W - 4 || ny < 0 || ny >= H || R[ny][nx] !== '.') continue;
        if (starts.some((s) => s.x === nx && s.y === ny && s.din === d)) continue;
        starts.push({ x: nx, y: ny, din: d, cost: 1 + (nuevaGlorieta ? 4 : 0), celdas: [[nx, ny]], g: [x, y], nueva: nuevaGlorieta });
      }
    }
    if (dbg) dbg.push('casa ' + q.h.id + ' sabor ' + f + ' falta ' + q.falta.toFixed(2) + ' starts ' + starts.length);
    if (!starts.length) continue;
    const ign = {}; for (const s of starts) { ign[s.x + ',' + s.y] = 1; }
    const ruta = buscar(starts, q.h.y, !puenteOk, ign);
    if (dbg) dbg.push('  ruta ' + (ruta ? ruta.length : 'ninguna'));
    if (!ruta) continue;
    const s0 = starts.find((s) => s.x === ruta[0][0] && s.y === ruta[0][1] && (s.nueva !== undefined)); if (dbg) dbg.push('  s0 ' + (s0 ? JSON.stringify(s0) : 'no') + ' ruta ' + JSON.stringify(ruta)); if (!s0) continue;
    const costo = costoReal(ruta) + (s0.nueva ? 4 : 0); if (dbg) dbg.push('  costo ' + costo + ' obra ' + e.obra);
    if (costo > e.obra) { if (costo > e.obra_max) continue; return { tipo: 'esperar' }; }
    if (s0.nueva) return { tipo: 'pieza', pieza: 'glorieta', x: s0.g[0], y: s0.g[1] };
    return { tipo: 'trazar', celdas: [[s0.g[0], s0.g[1]]].concat(ruta, [[W - 1, q.h.y]]) };
  }
  return { tipo: 'esperar' };
}
const llevar = (op) => new Function('api', 'rng', 'ctx', 'const cerebro = ' + cerebro.toString() + '; return cerebro(api, rng, ctx, ' + JSON.stringify(op) + ');');

module.exports = {
  _cerebro: cerebro,
  descripcion: 'Reparto de gelatinas: ¿se puede llegar al día final sosteniendo la reputación con calles, puentes y glorietas?, ¿cuánto aguanta quien construye a ciegas y quien se distrae?, ¿el mapa y los carriles se mantienen consistentes?',
  base: 'aleatorio',          // la más débil: construye al azar; si completa el reparto casi siempre, el juego no pide pensar
  solucionador: 'cartografo', // lee el flujo, conecta lo que falta y reparte con glorietas: demuestra que se puede completar
  humano: 'distraido',        // mira a ratos, a veces elige mal la casa y no usa la palanca ni la hora pico
  escenas: [{ nombre: 'mapa', opciones: {} }],
  episodio: { max_pasos: 1700, dt: 250, max_ms: 400000, cada_invariantes: 20 },      // 400 s de juego como máximo (el reparto se completa a los 300 s)
  partidas: { aleatorio: 12, cartografo: 40, distraido: 12 },
  politicas: {
    aleatorio: (api, rng) => {
      const e = api.estado();
      if (rng() < 0.45) return { tipo: 'esperar' };
      const r = rng();
      if (r < 0.7) {
        if (!e.moldes.length || !e.casas.length) return { tipo: 'esperar' };
        const m = e.moldes[Math.floor(rng() * e.moldes.length)], h = e.casas[Math.floor(rng() * e.casas.length)];   // ni mira el sabor: una calle en L de la gelatería a una casa cualquiera
        const celdas = [[0, m.y]]; let x = 0, y = m.y;
        while (x < e.ancho - 1) { x++; celdas.push([x, y]); if (x === 1 + Math.floor(rng() * (e.ancho - 3)) && y !== h.y) { while (y !== h.y) { y += Math.sign(h.y - y); celdas.push([x, y]); } } }
        if (y !== h.y) return { tipo: 'esperar' };
        return { tipo: 'trazar', celdas };
      }
      if (r < 0.9) return { tipo: 'pieza', pieza: ['puente', 'glorieta', 'desvio'][Math.floor(rng() * 3)], x: 1 + Math.floor(rng() * (e.ancho - 2)), y: Math.floor(rng() * e.alto), sabor: Math.floor(rng() * 2) };
      return { tipo: 'borrar', x: 1 + Math.floor(rng() * (e.ancho - 2)), y: Math.floor(rng() * e.alto) };
    },
    cartografo: llevar({}),
    distraido: new Function('api', 'rng', 'ctx', 'const T = ctx.perfil && ctx.perfil.temblor != null ? ctx.perfil.temblor : 1; const atento = Math.max(0.01, Math.min(0.9, 0.025 / T)); const cerebro = ' + cerebro.toString() + '; return cerebro(api, rng, ctx, { atento: atento, ruido: 0.35 });'),
  },
};
