// Pruebas con bots de la plantilla «colonia» (las lee `python3 fabrica.py bots`; el contrato está en motor/BOTS.md).
// Las políticas corren DENTRO de la página, con el tiempo simulado del juego: son funciones sueltas (no pueden usar variables de afuera).
// Una decisión cada 400 ms de juego: una acción (asignar, adoptar, construir, espantar una mosca, recoger una gota, siesta, decretar) o dejar pasar el tiempo.
module.exports = {
  descripcion: 'Colonia con paciencia del Rey: ¿se puede servir el Banquete con cualquier combinación de decretos?, ¿cuánto tarda quien juega bien y quien se distrae?, ¿qué tanto del tiempo se está decidiendo?',
  base: 'aleatorio',
  solucionador: 'alcalde',
  humano: 'distraido',
  escenas: [{ nombre: 'colonia', opciones: {} }],
  episodio: { max_pasos: 3200, dt: 400, max_ms: 1280000, cada_invariantes: 25 },
  partidas: { aleatorio: 12, alcalde: 2, distraido: 12 },
  politicas: {
    aleatorio: (api, rng) => {
      const e = api.estado(), r = rng();
      if (e.decreto && r < 0.4) return { tipo: 'decretar', opcion: rng() < 0.5 ? 'a' : 'b' };
      const gs = e.gelatinitos, pick = (l) => l[Math.floor(rng() * l.length)];
      if (r < 0.35 && gs.length) return { tipo: 'oficio', id: pick(gs).id, oficio: pick(['recolector', 'cocinero', 'repartidor', 'libre']) };
      if (r < 0.45) return { tipo: 'adoptar' };
      if (r < 0.55) { const t = pick(['casita', 'plaza', 'rana', 'sombrilla', 'cocina', 'almacen']); return { tipo: 'construir', lote: Math.floor(rng() * 6), edificio: t }; }
      if (r < 0.62 && e.moscas.length) return { tipo: 'espantar', id: pick(e.moscas).id };
      if (r < 0.7 && e.gotas_lista.length) return { tipo: 'recoger', id: pick(e.gotas_lista).id };
      if (r < 0.73) return { tipo: 'siesta' };
      if (r < 0.77 && gs.length) return { tipo: 'premiar', id: pick(gs).id };
      return { tipo: 'esperar' };
    },
    alcalde: (api, rng) => {
      const e = api.estado();
      if (e.decreto) return { tipo: 'decretar', opcion: e.rey > 55 && e.decreto.indice !== 2 ? 'b' : 'a' };
      // 1. moscas con botín o a punto de robar
      const mo = e.moscas.filter((f) => f.est !== 'huye' || f.botin > 0)[0];
      if (mo) return { tipo: 'espantar', id: mo.id };
      // 2. calor: siesta al empezar el aviso
      if (e.calor.est === 'aviso' && e.calor.en < 2 && !e.siesta.activa && e.siesta.enfria <= 0 && !e.lotes.includes('sombrilla')) return { tipo: 'siesta' };
      const gs = e.gelatinitos;
      // 3. despertar distraídos y premiar huelguistas
      const d = gs.find((g) => g.est === 'distr'); if (d) return { tipo: 'despertar', id: d.id };
      const h = gs.find((g) => g.est === 'huelga'); if (h && e.jalea >= 6) return { tipo: 'premiar', id: h.id };
      // 4. oficios: a los libres, lo que más falta; y si hay un cuello de botella, se cambia a alguien
      const cuenta = (o) => gs.filter((g) => g.oficio === o).length;
      const cocinas = e.cocinas.length;
      const falta = () => {
        if (e.listas >= 3 && cuenta('repartidor') < 3) return 'repartidor';
        if (cuenta('repartidor') < 1) return 'repartidor';
        if (cuenta('cocinero') < 1) return 'cocinero';
        if (e.jalea > e.receta * 6 && e.listas < 3 && cuenta('cocinero') < 2 * cocinas) return 'cocinero';
        if (e.jalea < e.receta * 2 || cuenta('recolector') < 2) return 'recolector';
        if (cuenta('cocinero') < cocinas) return 'cocinero';
        return 'recolector';
      };
      const libre = gs.find((g) => g.oficio === 'libre');
      if (libre) return { tipo: 'oficio', id: libre.id, oficio: falta() };
      const f = falta();
      if (cuenta(f) < (f === 'repartidor' ? 3 : f === 'cocinero' ? 2 * cocinas : 99)) {
        const donante = ['recolector', 'cocinero', 'repartidor'].filter((o) => o !== f).map((o) => ({ o, n: cuenta(o) })).sort((a, b) => b.n - a.n)[0];
        const minimo = { recolector: 2, cocinero: 1, repartidor: 1 };
        if (donante && donante.n > minimo[donante.o] && ((f === 'repartidor' && e.listas >= 4) || (f === 'recolector' && e.jalea < e.receta) || (f === 'cocinero' && e.jalea > e.receta * 8 && e.listas < 2))) {
          const w = gs.filter((g) => g.oficio === donante.o && g.lleva === 0 && g.est !== 'distr' && g.est !== 'huelga')[0];
          if (w) return { tipo: 'oficio', id: w.id, oficio: f };
        }
      }
      // 5. gastar
      const libres = e.lotes.map((t, i) => (t ? -1 : i)).filter((i) => i >= 0);
      const n = (t) => e.lotes.filter((x) => x === t).length;
      const reserva = 14;
      if (libres.length) {
        if (e.poblacion >= e.tope && n('casita') < 3 && e.jalea >= e.costos.casita) return { tipo: 'construir', lote: libres[0], edificio: 'casita' };
        if (e.poblacion >= 5 && n('plaza') < 1 && e.jalea >= e.costos.plaza + reserva) return { tipo: 'construir', lote: libres[0], edificio: 'plaza' };
        if (e.poblacion >= 6 && e.cocinas.length < 2 && e.jalea >= e.costos.cocina + reserva) return { tipo: 'construir', lote: libres[0], edificio: 'cocina' };
        if (e.poblacion >= 5 && n('rana') < 1 && e.segundos > 150 && e.jalea >= e.costos.rana + reserva) return { tipo: 'construir', lote: libres[0], edificio: 'rana' };
        if (e.jalea > e.cap * 0.8 && n('almacen') < 1 && e.jalea >= e.costos.almacen) return { tipo: 'construir', lote: libres[0], edificio: 'almacen' };
      }
      if (e.poblacion < e.tope && e.jalea >= e.costo_adoptar + reserva) return { tipo: 'adoptar' };
      // 6. con la bodega llena, a recoger a mano
      const g = e.gotas_lista.find((q) => !q.res) || e.gotas_lista[0]; if (g) return { tipo: 'recoger', id: g.id };
      return { tipo: 'esperar' };
    },
    distraido: (api, rng, ctx) => {
      const T = ctx.perfil && ctx.perfil.temblor != null ? ctx.perfil.temblor : 1;                  // el temple de la persona simulada (laboratorio de betas); sin perfil, 1
      const atento = Math.max(0.08, Math.min(0.9, 0.40 / T));                                      // en qué fracción de las decisiones de verdad mira la pantalla
      const e = api.estado();
      if (rng() > atento) return { tipo: 'esperar' };
      if (e.decreto) return { tipo: 'decretar', opcion: rng() < 0.5 ? 'a' : 'b' };
      const gs = e.gelatinitos, pick = (l) => l[Math.floor(rng() * l.length)];
      const mo = e.moscas.filter((f) => f.est !== 'huye' || f.botin > 0);
      if (mo.length && rng() < 0.55) return { tipo: 'espantar', id: pick(mo).id };
      const libre = gs.find((g) => g.oficio === 'libre');
      if (libre) return { tipo: 'oficio', id: libre.id, oficio: pick(['recolector', 'recolector', 'cocinero', 'repartidor']) };
      const d = gs.find((g) => g.est === 'distr'); if (d && rng() < 0.6) return { tipo: 'despertar', id: d.id };
      if (e.poblacion < e.tope && e.jalea >= e.costo_adoptar + 8 && rng() < 0.6) return { tipo: 'adoptar' };
      const libres = e.lotes.map((t, i) => (t ? -1 : i)).filter((i) => i >= 0);
      if (libres.length && rng() < 0.35) {
        const t = e.poblacion >= e.tope ? 'casita' : pick(['casita', 'plaza', 'rana', 'sombrilla', 'cocina']);
        if (e.jalea >= e.costos[t] + 8) return { tipo: 'construir', lote: pick(libres), edificio: t };
      }
      if (e.calor.est === 'activo' && rng() < 0.25) return { tipo: 'siesta' };
      const h = gs.find((g) => g.est === 'huelga'); if (h && e.jalea >= 6 && rng() < 0.5) return { tipo: 'premiar', id: h.id };
      if (e.listas >= 4 && rng() < 0.4) { const r = gs.find((g) => g.oficio === 'recolector' && g.lleva === 0); if (r) return { tipo: 'oficio', id: r.id, oficio: 'repartidor' }; }
      const g = e.gotas_lista.find((q) => !q.res); if (g && rng() < 0.5) return { tipo: 'recoger', id: g.id };
      return { tipo: 'esperar' };
    },
  },
};
