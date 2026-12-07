// Pruebas con bots de la plantilla «colonia» (las lee `python3 fabrica.py bots`; el contrato está en motor/BOTS.md).
// Las políticas corren DENTRO de la página, con el tiempo simulado del juego: son funciones sueltas (no pueden usar variables de afuera).
// Una decisión cada 500 ms de juego: batir, comprar un edificio, elegir un decreto o dejar pasar el tiempo.
module.exports = {
  descripcion: 'Idle con decretos excluyentes: ¿se llega a la Coronación con cualquier combinación de decretos?, ¿cuánto tarda quien juega bien y quien se distrae?, ¿la jalea se conserva?',
  base: 'aleatorio',        // la más débil: si corona casi siempre, el juego no pide decidir nada
  solucionador: 'rey',      // compra por mejor retorno y elige el decreto que más produce: demuestra que se puede coronar
  humano: 'distraido',      // mira la pantalla a ratos, compra lo más caro que alcance y decreta a ojo: su tasa es lo que sentiría una persona
  escenas: [{ nombre: 'colonia', opciones: {} }],
  episodio: { max_pasos: 3000, dt: 500, max_ms: 1500000, cada_invariantes: 20 },      // 25 minutos de juego como máximo
  partidas: { aleatorio: 12, rey: 1, distraido: 12 },
  politicas: {
    aleatorio: (api, rng) => {
      const e = api.estado(), r = rng();
      if (e.decreto && r < 0.3) return { tipo: 'decretar', opcion: rng() < 0.5 ? 'a' : 'b' };
      if (r < 0.45) return { tipo: 'batir', veces: 1 };
      if (r < 0.7) {
        const c = e.edificios.map((x, i) => ({ x, i })).filter((o) => o.x.alcanza);
        if (c.length) return { tipo: 'comprar', edificio: c[Math.floor(rng() * c.length)].i };
      }
      return { tipo: 'esperar' };
    },
    rey: (api) => {
      const e = api.estado();
      if (e.decreto) {
        const valor = (o) => o.tasa + 2 * o.clic;                 // dos batidas por segundo
        const a = e.decreto.opciones[0], b = e.decreto.opciones[1];
        return { tipo: 'decretar', opcion: valor(a) >= valor(b) ? 'a' : 'b' };
      }
      let mejor = -1, ret = -1;
      e.edificios.forEach((x, i) => { const r = x.tasa_unidad / x.costo; if (x.alcanza && r > ret) { ret = r; mejor = i; } });
      if (mejor >= 0) return { tipo: 'comprar', edificio: mejor };
      return { tipo: 'batir', veces: 1 };
    },
    distraido: (api, rng, ctx) => {
      const T = ctx.perfil && ctx.perfil.temblor != null ? ctx.perfil.temblor : 1;                  // el temple de la persona simulada (laboratorio de betas); sin perfil, 1
      const atento = Math.max(0.08, Math.min(0.9, 0.5 / T));                                       // en qué fracción de las decisiones de verdad mira la pantalla
      const e = api.estado();
      if (rng() > atento) return { tipo: 'esperar' };                                              // se distrae
      if (e.decreto) return { tipo: 'decretar', opcion: rng() < 0.5 ? 'a' : 'b' };
      const c = e.edificios.map((x, i) => ({ x, i })).filter((o) => o.x.alcanza);
      if (c.length && rng() < 0.8) { c.sort((p, q) => q.x.costo - p.x.costo); return { tipo: 'comprar', edificio: c[0].i }; }
      return { tipo: 'batir', veces: 1 + Math.floor(rng() * 3) };
    },
  },
};
