// Pruebas con bots de la plantilla «canales» (las lee `python3 fabrica.py bots`; el contrato está en motor/BOTS.md).
// Las políticas corren DENTRO de la página, con el tiempo simulado del juego: son funciones sueltas (no pueden usar variables de afuera, así que cada una
// trae su propia búsqueda de camino). Una decisión cada 250 ms de juego: trazar un canal, quitar uno o dejar pasar el tiempo.
module.exports = {
  descripcion: 'Trazo de canales: ¿se puede llegar al día final con los moldes y platos que van apareciendo?, ¿cuánto aguanta quien traza a ciegas y quien se distrae?, ¿la rejilla y la gelatina de canal se mantienen consistentes?',
  base: 'aleatorio',          // la más débil: traza canales al azar; si completa el mapa casi siempre, el juego no pide pensar
  solucionador: 'cartografo', // busca el camino más corto al plato menos cargado: demuestra que se puede completar
  humano: 'distraido',        // mira a ratos, elige el plato a ojo y a veces se equivoca de destino
  escenas: [{ nombre: 'mapa', opciones: {} }],
  episodio: { max_pasos: 1700, dt: 250, max_ms: 400000, cada_invariantes: 20 },      // 400 s de juego como máximo (el mapa se completa a los 300 s)
  partidas: { aleatorio: 12, cartografo: 40, distraido: 12 },
  politicas: {
    aleatorio: (api, rng) => {
      const e = api.estado();
      if (rng() < 0.5) return { tipo: 'esperar' };
      const libres = e.nodos.filter((n) => n.tipo === 'molde' && !n.canal);
      if (!libres.length) return { tipo: 'esperar' };
      const m = libres[Math.floor(rng() * libres.length)];
      const platos = e.nodos.filter((n) => n.tipo === 'plato' && n.sabor === m.sabor);
      if (!platos.length) return { tipo: 'esperar' };
      const p = platos[Math.floor(rng() * platos.length)];
      const celdas = [[m.x, m.y]]; let x = m.x, y = m.y;                // camino en L: primero en x, luego en y (casi siempre choca con algo)
      while (x !== p.x) { x += Math.sign(p.x - x); celdas.push([x, y]); }
      while (y !== p.y) { y += Math.sign(p.y - y); celdas.push([x, y]); }
      return { tipo: 'trazar', celdas };
    },
    cartografo: (api) => {
      const e = api.estado(), R = e.rejilla;
      const camino = (a, b) => {                                          // búsqueda en anchura por celdas libres; termina en la celda del plato
        const W = e.ancho, H = e.alto, prev = new Array(W * H).fill(-1), vis = new Uint8Array(W * H), cola = [a.y * W + a.x]; vis[a.y * W + a.x] = 1;
        while (cola.length) {
          const c = cola.shift(), x = c % W, y = (c - x) / W;
          if (x === b.x && y === b.y) { const r = []; let k = c; while (k !== -1) { r.push([k % W, Math.floor(k / W)]); k = prev[k]; } return r.reverse(); }
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
            const k = ny * W + nx; if (vis[k]) continue;
            const ch = R[ny][nx]; if (!(ch === '.' || (nx === b.x && ny === b.y))) continue;
            vis[k] = 1; prev[k] = c; cola.push(k);
          }
        }
        return null;
      };
      const sin = e.nodos.filter((n) => n.tipo === 'molde' && !n.canal).sort((p, q) => q.cola - p.cola);
      for (const m of sin) {
        let mejor = null;
        for (const p of e.nodos.filter((n) => n.tipo === 'plato' && n.sabor === m.sabor)) {
          const carga = e.canales.filter((c) => c.a === p.id).length, ruta = camino(m, p);
          if (!ruta) continue;
          const puntos = carga * 12 + ruta.length;
          if (!mejor || puntos < mejor.puntos) mejor = { puntos, ruta };
        }
        if (mejor && mejor.ruta.length - 1 <= e.presupuesto) return { tipo: 'trazar', celdas: mejor.ruta };
      }
      return { tipo: 'esperar' };
    },
    distraido: (api, rng, ctx) => {
      const T = ctx.perfil && ctx.perfil.temblor != null ? ctx.perfil.temblor : 1;                  // el temple de la persona simulada (laboratorio de betas); sin perfil, 1
      const atento = Math.max(0.05, Math.min(0.9, 0.35 / T));                                      // en qué fracción de las decisiones de verdad mira la pantalla
      if (rng() > atento) return { tipo: 'esperar' };
      const e = api.estado(), R = e.rejilla;
      const sin = e.nodos.filter((n) => n.tipo === 'molde' && !n.canal);
      if (!sin.length) return { tipo: 'esperar' };
      const m = sin[Math.floor(rng() * sin.length)];                                              // atiende cualquiera, no el más urgente
      const platos = e.nodos.filter((n) => n.tipo === 'plato' && n.sabor === m.sabor);
      if (!platos.length) return { tipo: 'esperar' };
      const p = platos[Math.floor(rng() * platos.length)];                                         // el plato lo elige a ojo
      const W = e.ancho, H = e.alto, prev = new Array(W * H).fill(-1), vis = new Uint8Array(W * H), cola = [m.y * W + m.x]; vis[m.y * W + m.x] = 1;
      let ruta = null;
      while (cola.length && !ruta) {
        const c = cola.shift(), x = c % W, y = (c - x) / W;
        if (x === p.x && y === p.y) { const r = []; let k = c; while (k !== -1) { r.push([k % W, Math.floor(k / W)]); k = prev[k]; } ruta = r.reverse(); break; }
        const orden = [[1, 0], [-1, 0], [0, 1], [0, -1]];                                           // sus giros no son los más cortos: baraja las direcciones (Fisher-Yates, determinista)
        for (let q = 3; q > 0; q--) { const w = Math.floor(rng() * (q + 1)); const tmp = orden[q]; orden[q] = orden[w]; orden[w] = tmp; }
        for (const [dx, dy] of orden) {
          const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const k = ny * W + nx; if (vis[k]) continue;
          const ch = R[ny][nx]; if (!(ch === '.' || (nx === p.x && ny === p.y))) continue;
          vis[k] = 1; prev[k] = c; cola.push(k);
        }
      }
      if (!ruta) return { tipo: 'esperar' };
      return { tipo: 'trazar', celdas: ruta };
    },
  },
};
