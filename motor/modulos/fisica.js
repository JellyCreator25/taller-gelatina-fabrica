/* GGX · módulo «fisica» · física 2D ligera y determinista: gravedad, rebotes, fricción y colisiones entre círculos y cajas (con giro).
   Se activa con "motor": ["fisica"] en juego.json. No dibuja nada: el juego crea cuerpos, avanza el mundo y dibuja cada cuerpo en SU canvas.
   Unidades: píxeles, segundos y radianes; el eje y crece hacia abajo (como en el canvas), la gravedad por omisión es 900 px/s² hacia abajo.
   Es determinista: pasos fijos de 1/120 s, sin azar y con orden estable; el mismo mundo con las mismas llamadas da los mismos números, también tras
   guardar() y restaurar(). Eso permite usarla con el módulo «bots» (tiempo simulado) y en partidas que se guardan a medias.
     const m = GGX.fisica.mundo({gravedad: 900 | {x, y}, rebote: 0.25, friccion: 0.5, limites: {x0, y0, x1, y1, techo: false}, dormir: true, iteraciones: 10})
       límites crea paredes fijas (suelo, izquierda, derecha y, si techo es true, techo) fuera del rectángulo; sin «limites» el mundo no tiene bordes.
     m.circulo(x, y, r, o) · m.caja(x, y, ancho, alto, o) · m.cuerpo({forma: 'circulo'|'caja', x, y, r | ancho, alto, ...})   crean un cuerpo y lo devuelven
       opciones (o): ang, vx, vy, vang, fija (no se mueve), masa (si no, densidad × área; densidad por omisión 1), rebote 0 a 1, friccion ≥ 0, amortigua (freno por segundo),
       gravedad (multiplicador, 0 = flota), capa y mascara (máscaras de bits: A choca con B si capa de A & máscara de B y viceversa; por omisión chocan todos),
       etiqueta (texto del juego) y datos (lo que el juego quiera colgar del cuerpo; se guarda y se restaura si es JSON)
     cuerpo: id, forma, x, y, ang, vx, vy, vang, r | hw, hh (medias medidas), masa, fija, dormido, etiqueta, datos
       cuerpo.empujar(ix, iy)   impulso instantáneo (cambio de velocidad = impulso / masa) · cuerpo.velocidad(vx, vy) · cuerpo.mover(x, y, ang)   despierta al cuerpo
     m.paso(ms)       avanza ms milisegundos de juego en pasos fijos (acumula el resto); devuelve cuántos pasos dio. Máximo 4000 ms por llamada
     m.quitar(c) · m.cuerpos (lista, en orden de creación) · m.cuerpoPorId(id) · m.t (segundos simulados) · m.pasos
     m.choques()      vacía y devuelve los contactos NUEVOS desde la última vez: [{a, b, v (velocidad de cierre, px/s), x, y, nx, ny}] (para sonido y partículas); ≤ 64
     m.en(x, y)       cuerpos que contienen el punto · m.area(x0, y0, x1, y1)   cuerpos cuya caja envolvente toca el rectángulo
     m.rayo(x0, y0, x1, y1, mascara)   todo lo que cruza el segmento, de cerca a lejos: [{cuerpo, t (0 a 1), x, y, nx, ny}]
     m.guardar() → objeto JSON · m.restaurar(estado)   el estado completo, con el calor de los contactos, para guardar la partida
     m.huella() → texto corto (hash del estado: sirve para comprobar el determinismo) · m.energia() → {cinetica, potencial, total}
     m.invariantes() → lista de reglas rotas (vacía si todo está bien): números finitos, cuerpos dentro del mundo, nadie hundido en otro
   Límites que conviene conocer: un cuerpo se limita a 2400 px/s (a 120 pasos por segundo avanza ≤ 20 px por paso, así que no atraviesa paredes ni cuerpos de más de 12 px de grosor);
   las cajas y círculos de menos de 6 px pueden atravesarse a máxima velocidad; los cuerpos fijos no chocan entre sí; no hay uniones, polígonos arbitrarios ni cortes (llegarán con la primera
   necesidad real de un juego). Con «dormir» los montones quietos se duermen solos y se despiertan al tocarlos, al quitar su apoyo o con cuerpo.empujar/velocidad/mover. */
(function () {
  'use strict';
  const G = window.GGX;
  if (!G || G.fisica) return;
  const PASO = 1 / 120, MAX_V = 2400, MAX_W = 40, MARGEN = 0.5, SESGO = 0.2, MAX_SESGO = 150, UMBRAL_REBOTE = 80, UMBRAL_CHOQUE = 60;
  const DORMIR_V = 12, DORMIR_W = 0.12, DORMIR_T = 0.5, MAX_CHOQUES = 64, MAX_MS = 4000;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);

  // ---- colisiones: cada función devuelve null o {nx, ny, c: [{x, y, sep, fid}]} con la normal de A hacia B y sep < 0 cuando se penetran ----
  function circuloCirculo(A, B) {
    const dx = B.x - A.x, dy = B.y - A.y, s = A.r + B.r, d2 = dx * dx + dy * dy;
    if (d2 >= s * s) return null;
    const d = Math.sqrt(d2), nx = d > 1e-9 ? dx / d : 0, ny = d > 1e-9 ? dy / d : 1, sep = d - s;
    return { nx, ny, c: [{ x: A.x + nx * (A.r + sep / 2), y: A.y + ny * (A.r + sep / 2), sep, fid: 0 }] };
  }
  function circuloCaja(C, K) {         // normal de la caja hacia el círculo
    const c = Math.cos(K.ang), s = Math.sin(K.ang), dx = C.x - K.x, dy = C.y - K.y;
    const px = c * dx + s * dy, py = -s * dx + c * dy;
    let lx, ly, qx, qy, sep;
    if (Math.abs(px) <= K.hw && Math.abs(py) <= K.hh) {      // el centro está dentro de la caja: se sale por el lado más cercano
      const ex = K.hw - Math.abs(px), ey = K.hh - Math.abs(py);
      if (ex < ey) { lx = px < 0 ? -1 : 1; ly = 0; qx = lx * K.hw; qy = py; sep = -(ex + C.r); } else { lx = 0; ly = py < 0 ? -1 : 1; qx = px; qy = ly * K.hh; sep = -(ey + C.r); }
    } else {
      qx = clamp(px, -K.hw, K.hw); qy = clamp(py, -K.hh, K.hh);
      const ux = px - qx, uy = py - qy, d = Math.sqrt(ux * ux + uy * uy);
      if (d >= C.r) return null;
      lx = ux / d; ly = uy / d; sep = d - C.r;
    }
    return { nx: c * lx - s * ly, ny: s * lx + c * ly, c: [{ x: K.x + c * qx - s * qy, y: K.y + s * qx + c * qy, sep, fid: 0 }] };
  }
  function incidente(hx, hy, px, py, c, s, nx, ny) {       // arista de la caja incidente (la más opuesta a la normal de la cara de referencia)
    const lx = -(c * nx + s * ny), ly = -(-s * nx + c * ny);
    let v0, v1;
    if (Math.abs(lx) > Math.abs(ly)) {
      if (lx > 0) { v0 = { x: hx, y: -hy, fp: [0, 0, 3, 4] }; v1 = { x: hx, y: hy, fp: [0, 0, 4, 1] }; } else { v0 = { x: -hx, y: hy, fp: [0, 0, 1, 2] }; v1 = { x: -hx, y: -hy, fp: [0, 0, 2, 3] }; }
    } else if (ly > 0) { v0 = { x: hx, y: hy, fp: [0, 0, 4, 1] }; v1 = { x: -hx, y: hy, fp: [0, 0, 1, 2] }; } else { v0 = { x: -hx, y: -hy, fp: [0, 0, 2, 3] }; v1 = { x: hx, y: -hy, fp: [0, 0, 3, 4] }; }
    for (const v of [v0, v1]) { const x = v.x, y = v.y; v.x = px + c * x - s * y; v.y = py + s * x + c * y; }
    return [v0, v1];
  }
  function recortar(entrada, nx, ny, desplazamiento, arista) {
    const salida = [], d0 = nx * entrada[0].x + ny * entrada[0].y - desplazamiento, d1 = nx * entrada[1].x + ny * entrada[1].y - desplazamiento;
    if (d0 <= 0) salida.push(entrada[0]);
    if (d1 <= 0) salida.push(entrada[1]);
    if (d0 * d1 < 0) {
      const u = d0 / (d0 - d1), a = entrada[0], b = entrada[1], v = { x: a.x + u * (b.x - a.x), y: a.y + u * (b.y - a.y) };
      if (d0 > 0) { v.fp = a.fp.slice(); v.fp[0] = arista; v.fp[2] = 0; } else { v.fp = b.fp.slice(); v.fp[1] = arista; v.fp[3] = 0; }
      salida.push(v);
    }
    return salida;
  }
  function cajaCaja(A, B) {            // SAT con recorte de aristas, como el de Box2D-lite: hasta dos puntos de contacto con su «marca» de arista para el calor del solucionador
    const ca = Math.cos(A.ang), sa = Math.sin(A.ang), cb = Math.cos(B.ang), sb = Math.sin(B.ang), hax = A.hw, hay = A.hh, hbx = B.hw, hby = B.hh;
    const dpx = B.x - A.x, dpy = B.y - A.y;
    const dax = ca * dpx + sa * dpy, day = -sa * dpx + ca * dpy, dbx = cb * dpx + sb * dpy, dby = -sb * dpx + cb * dpy;
    const a00 = Math.abs(ca * cb + sa * sb), a01 = Math.abs(-ca * sb + sa * cb), a10 = Math.abs(-sa * cb + ca * sb), a11 = Math.abs(sa * sb + ca * cb);
    const fax = Math.abs(dax) - hax - (a00 * hbx + a01 * hby), fay = Math.abs(day) - hay - (a10 * hbx + a11 * hby);
    if (fax > 0 || fay > 0) return null;
    const fbx = Math.abs(dbx) - (a00 * hax + a10 * hay) - hbx, fby = Math.abs(dby) - (a01 * hax + a11 * hay) - hby;
    if (fbx > 0 || fby > 0) return null;
    let eje = 0, sep = fax, nx = dax > 0 ? ca : -ca, ny = dax > 0 ? sa : -sa;
    if (fay > 0.95 * sep + 0.01 * hay) { eje = 1; sep = fay; nx = day > 0 ? -sa : sa; ny = day > 0 ? ca : -ca; }
    if (fbx > 0.95 * sep + 0.01 * hbx) { eje = 2; sep = fbx; nx = dbx > 0 ? cb : -cb; ny = dbx > 0 ? sb : -sb; }
    if (fby > 0.95 * sep + 0.01 * hby) { eje = 3; sep = fby; nx = dby > 0 ? -sb : sb; ny = dby > 0 ? cb : -cb; }
    let fx, fy, desfrente, sx, sy, lado, neg, pos, aNeg, aPos, inc;
    if (eje === 0) { fx = nx; fy = ny; desfrente = A.x * fx + A.y * fy + hax; sx = -sa; sy = ca; lado = A.x * sx + A.y * sy; neg = -lado + hay; pos = lado + hay; aNeg = 3; aPos = 1; inc = incidente(hbx, hby, B.x, B.y, cb, sb, fx, fy); }
    else if (eje === 1) { fx = nx; fy = ny; desfrente = A.x * fx + A.y * fy + hay; sx = ca; sy = sa; lado = A.x * sx + A.y * sy; neg = -lado + hax; pos = lado + hax; aNeg = 2; aPos = 4; inc = incidente(hbx, hby, B.x, B.y, cb, sb, fx, fy); }
    else if (eje === 2) { fx = -nx; fy = -ny; desfrente = B.x * fx + B.y * fy + hbx; sx = -sb; sy = cb; lado = B.x * sx + B.y * sy; neg = -lado + hby; pos = lado + hby; aNeg = 3; aPos = 1; inc = incidente(hax, hay, A.x, A.y, ca, sa, fx, fy); }
    else { fx = -nx; fy = -ny; desfrente = B.x * fx + B.y * fy + hby; sx = cb; sy = sb; lado = B.x * sx + B.y * sy; neg = -lado + hbx; pos = lado + hbx; aNeg = 2; aPos = 4; inc = incidente(hax, hay, A.x, A.y, ca, sa, fx, fy); }
    const p1 = recortar(inc, -sx, -sy, neg, aNeg); if (p1.length < 2) return null;
    const p2 = recortar(p1, sx, sy, pos, aPos); if (p2.length < 2) return null;
    const c = [];
    for (const p of p2) {
      const s = fx * p.x + fy * p.y - desfrente;
      if (s <= 0) { let fp = p.fp; if (eje >= 2) fp = [fp[2], fp[3], fp[0], fp[1]]; c.push({ x: p.x - s * fx, y: p.y - s * fy, sep: s, fid: (((fp[0] & 255) << 24) | ((fp[1] & 255) << 16) | ((fp[2] & 255) << 8) | (fp[3] & 255)) >>> 0 }); }
    }
    return c.length ? { nx, ny, c } : null;
  }
  function colisionar(A, B) {          // A y B ya vienen ordenados por id; la normal sale siempre de A hacia B
    if (A.forma === 'circulo') {
      if (B.forma === 'circulo') return circuloCirculo(A, B);
      const r = circuloCaja(A, B); if (r) { r.nx = -r.nx; r.ny = -r.ny; } return r;
    }
    return B.forma === 'circulo' ? circuloCaja(B, A) : cajaCaja(A, B);
  }

  // ---- el cuerpo ----
  const Cuerpo = {
    empujar(ix, iy) { if (this.invM > 0) { this.vx += ix * this.invM; this.vy += iy * this.invM; this.despertar(); } return this; },
    velocidad(vx, vy) { this.vx = vx; this.vy = vy; this.despertar(); return this; },
    mover(x, y, ang) { this.x = x; this.y = y; if (ang != null) this.ang = ang; this.despertar(); return this; },
    despertar() { this.dormido = false; this.tq = 0; return this; },
  };
  function masar(b) {
    const area = b.forma === 'circulo' ? Math.PI * b.r * b.r : 4 * b.hw * b.hh;
    b.masa = b.fija ? 0 : (b.masaExp > 0 ? b.masaExp : Math.max(1e-6, area * b.densidad * 0.001));
    b.invM = b.fija ? 0 : 1 / b.masa;
    const I = b.fija ? 0 : (b.forma === 'circulo' ? 0.5 * b.masa * b.r * b.r : b.masa * (4 * b.hw * b.hw + 4 * b.hh * b.hh) / 12);
    b.invI = I > 0 ? 1 / I : 0;
  }

  function mundo(o) {
    o = o || {};
    const g = typeof o.gravedad === 'number' ? { x: 0, y: o.gravedad } : { x: num(o.gravedad && o.gravedad.x, 0), y: num(o.gravedad && o.gravedad.y, 900) };
    const cfg = { rebote: clamp(num(o.rebote, 0.25), 0, 1), friccion: Math.max(0, num(o.friccion, 0.5)), dormir: o.dormir !== false, iter: clamp(Math.round(num(o.iteraciones, 10)), 1, 40) };
    let cuerpos = [], arbitros = new Map(), sig = 1, acc = 0, choques = [];      // acc: tiempo pendiente en unidades de 1/120000 s (enteros: el mismo tiempo da los mismos pasos, lo trocees como lo trocees)
    const m = { cuerpos, t: 0, pasos: 0, gravedad: g, version: '1.0.0' };

    function crear(s) {
      const forma = s.forma === 'caja' ? 'caja' : 'circulo';
      const b = Object.create(Cuerpo);
      Object.assign(b, { id: sig++, forma, x: num(s.x, 0), y: num(s.y, 0), ang: num(s.ang, 0), vx: num(s.vx, 0), vy: num(s.vy, 0), vang: num(s.vang, 0),
        r: forma === 'circulo' ? Math.max(0.5, num(s.r, 10)) : 0, hw: forma === 'caja' ? Math.max(0.5, num(s.ancho, 20) / 2) : 0, hh: forma === 'caja' ? Math.max(0.5, num(s.alto, 20) / 2) : 0,
        fija: !!s.fija, masaExp: num(s.masa, 0), densidad: Math.max(0.001, num(s.densidad, 1)), rebote: clamp(num(s.rebote, cfg.rebote), 0, 1), friccion: Math.max(0, num(s.friccion, cfg.friccion)),
        amortigua: Math.max(0, num(s.amortigua, 0)), eg: num(s.gravedad, 1), capa: (num(s.capa, 1) | 0), mascara: (num(s.mascara, 0xffff) | 0), etiqueta: s.etiqueta == null ? '' : String(s.etiqueta),
        datos: s.datos === undefined ? null : s.datos, dormido: false, tq: 0, masa: 0, invM: 0, invI: 0, x0: 0, x1: 0, y0: 0, y1: 0 });
      masar(b); cuerpos.push(b); return b;
    }
    m.cuerpo = crear;
    m.circulo = (x, y, r, s) => crear(Object.assign({}, s, { forma: 'circulo', x, y, r }));
    m.caja = (x, y, ancho, alto, s) => crear(Object.assign({}, s, { forma: 'caja', x, y, ancho, alto }));
    m.cuerpoPorId = (id) => cuerpos.find((b) => b.id === id) || null;
    m.quitar = (b) => {
      const i = cuerpos.indexOf(b); if (i < 0) return false;
      cuerpos.splice(i, 1);
      for (const [k, a] of arbitros) if (a.a === b || a.b === b) { const otro = a.a === b ? a.b : a.a; otro.despertar(); arbitros.delete(k); }
      return true;
    };
    if (o.limites) {
      const L = o.limites, x0 = L.x0, y0 = L.y0, x1 = L.x1, y1 = L.y1, E = 200, ancho = x1 - x0, alto = y1 - y0;
      const pared = (x, y, w, h) => crear({ forma: 'caja', x, y, ancho: w, alto: h, fija: true, etiqueta: 'pared' });
      pared((x0 + x1) / 2, y1 + E / 2, ancho + 2 * E, E); pared(x0 - E / 2, (y0 + y1) / 2, E, alto + 2 * E); pared(x1 + E / 2, (y0 + y1) / 2, E, alto + 2 * E);
      if (L.techo) pared((x0 + x1) / 2, y0 - E / 2, ancho + 2 * E, E);
      m.limites = { x0, y0, x1, y1 };
    }

    function aabb(b) {
      if (b.forma === 'circulo') { b.x0 = b.x - b.r; b.x1 = b.x + b.r; b.y0 = b.y - b.r; b.y1 = b.y + b.r; return; }
      const c = Math.abs(Math.cos(b.ang)), s = Math.abs(Math.sin(b.ang)), ex = c * b.hw + s * b.hh, ey = s * b.hw + c * b.hh;
      b.x0 = b.x - ex; b.x1 = b.x + ex; b.y0 = b.y - ey; b.y1 = b.y + ey;
    }
    const imv = (b) => (b.dormido ? 0 : b.invM), imi = (b) => (b.dormido ? 0 : b.invI);

    function pasoFijo(dt) {
      const act = (b) => b.invM > 0 && !b.dormido;
      for (const b of cuerpos) {                                   // 1. gravedad y freno
        if (act(b)) {
          b.vx += g.x * b.eg * dt; b.vy += g.y * b.eg * dt;
          if (b.amortigua > 0) { const f = 1 / (1 + dt * b.amortigua); b.vx *= f; b.vy *= f; b.vang *= f; }
          const v2 = b.vx * b.vx + b.vy * b.vy; if (v2 > MAX_V * MAX_V) { const f = MAX_V / Math.sqrt(v2); b.vx *= f; b.vy *= f; }
          b.vang = clamp(b.vang, -MAX_W, MAX_W);
        }
        aabb(b);
      }
      // 2. fase ancha (barrido por x, orden estable) y estrecha
      const orden = cuerpos.slice().sort((p, q) => p.x0 - q.x0 || p.id - q.id), nuevos = new Map(), lista = [];
      for (let i = 0; i < orden.length; i++) {
        let A = orden[i];
        for (let j = i + 1; j < orden.length && orden[j].x0 <= A.x1; j++) {
          let B = orden[j];
          if (A.invM === 0 && B.invM === 0) continue;
          if (B.y0 > A.y1 || A.y0 > B.y1) continue;
          if (!(A.capa & B.mascara) || !(B.capa & A.mascara)) continue;
          let P = A, Q = B; if (P.id > Q.id) { P = B; Q = A; }
          const key = P.id * 1048576 + Q.id, viejo = arbitros.get(key);
          if (!act(P) && !act(Q)) { if (viejo) { viejo.nuevo = false; nuevos.set(key, viejo); } continue; }      // dos cuerpos quietos o fijos: el contacto se conserva tal cual
          const r = colisionar(P, Q);
          if (!r) continue;
          if (P.dormido && Q.tq < 0.05) P.despertar(); else if (Q.dormido && P.tq < 0.05) Q.despertar();
          const arb = { a: P, b: Q, nx: r.nx, ny: r.ny, mu: Math.sqrt(P.friccion * Q.friccion), e: Math.max(P.rebote, Q.rebote), nuevo: !viejo,
            c: r.c.map((c) => { const pc = viejo && viejo.c.find((q) => q.fid === c.fid); return { x: c.x, y: c.y, sep: c.sep, fid: c.fid, pn: pc ? pc.pn : 0, pt: pc ? pc.pt : 0, mn: 0, mt: 0, sesgo: 0 }; }) };
          nuevos.set(key, arb); lista.push(arb);
        }
      }
      arbitros = nuevos;
      // 3. preparación: masas efectivas, sesgo, rebote y calor
      for (const k of lista) {
        const a = k.a, b = k.b, ima = imv(a), imb = imv(b), iia = imi(a), iib = imi(b), nx = k.nx, ny = k.ny, tx = ny, ty = -nx;
        let cierre = 0, px = 0, py = 0;
        for (const c of k.c) {
          c.r1x = c.x - a.x; c.r1y = c.y - a.y; c.r2x = c.x - b.x; c.r2y = c.y - b.y;
          const rn1 = c.r1x * nx + c.r1y * ny, rn2 = c.r2x * nx + c.r2y * ny, rt1 = c.r1x * tx + c.r1y * ty, rt2 = c.r2x * tx + c.r2y * ty;
          const kn = ima + imb + iia * (c.r1x * c.r1x + c.r1y * c.r1y - rn1 * rn1) + iib * (c.r2x * c.r2x + c.r2y * c.r2y - rn2 * rn2);
          const kt = ima + imb + iia * (c.r1x * c.r1x + c.r1y * c.r1y - rt1 * rt1) + iib * (c.r2x * c.r2x + c.r2y * c.r2y - rt2 * rt2);
          c.mn = kn > 0 ? 1 / kn : 0; c.mt = kt > 0 ? 1 / kt : 0;
          const dvx = b.vx - b.vang * c.r2y - a.vx + a.vang * c.r1y, dvy = b.vy + b.vang * c.r2x - a.vy - a.vang * c.r1x, vn = dvx * nx + dvy * ny;
          c.sesgo = Math.max(Math.min(MAX_SESGO, SESGO / dt * Math.max(0, -(c.sep + MARGEN))), vn < -UMBRAL_REBOTE ? -k.e * vn : 0);
          if (-vn > cierre) { cierre = -vn; px = c.x; py = c.y; }
          const Px = c.pn * nx + c.pt * tx, Py = c.pn * ny + c.pt * ty;           // calor: se reaplica el impulso acumulado del paso anterior
          a.vx -= ima * Px; a.vy -= ima * Py; a.vang -= iia * (c.r1x * Py - c.r1y * Px);
          b.vx += imb * Px; b.vy += imb * Py; b.vang += iib * (c.r2x * Py - c.r2y * Px);
        }
        if (k.nuevo && cierre > UMBRAL_CHOQUE) { choques.push({ a, b, v: cierre, x: px, y: py, nx, ny }); if (choques.length > MAX_CHOQUES) choques.shift(); }
      }
      // 4. iteraciones de impulsos
      for (let it = 0; it < cfg.iter; it++) {
        for (const k of lista) {
          const a = k.a, b = k.b, ima = imv(a), imb = imv(b), iia = imi(a), iib = imi(b), nx = k.nx, ny = k.ny, tx = ny, ty = -nx;
          for (const c of k.c) {
            let dvx = b.vx - b.vang * c.r2y - a.vx + a.vang * c.r1y, dvy = b.vy + b.vang * c.r2x - a.vy - a.vang * c.r1x;
            const vn = dvx * nx + dvy * ny;
            let dpn = c.mn * (-vn + c.sesgo); const pn0 = c.pn; c.pn = Math.max(pn0 + dpn, 0); dpn = c.pn - pn0;
            let Px = dpn * nx, Py = dpn * ny;
            a.vx -= ima * Px; a.vy -= ima * Py; a.vang -= iia * (c.r1x * Py - c.r1y * Px);
            b.vx += imb * Px; b.vy += imb * Py; b.vang += iib * (c.r2x * Py - c.r2y * Px);
            dvx = b.vx - b.vang * c.r2y - a.vx + a.vang * c.r1y; dvy = b.vy + b.vang * c.r2x - a.vy - a.vang * c.r1x;
            const vt = dvx * tx + dvy * ty, maxPt = k.mu * c.pn;
            let dpt = c.mt * -vt; const pt0 = c.pt; c.pt = clamp(pt0 + dpt, -maxPt, maxPt); dpt = c.pt - pt0;
            Px = dpt * tx; Py = dpt * ty;
            a.vx -= ima * Px; a.vy -= ima * Py; a.vang -= iia * (c.r1x * Py - c.r1y * Px);
            b.vx += imb * Px; b.vy += imb * Py; b.vang += iib * (c.r2x * Py - c.r2y * Px);
          }
        }
      }
      // 5. integración de posiciones
      for (const b of cuerpos) {
        if (b.dormido) continue;
        if (b.invM > 0 || b.vx !== 0 || b.vy !== 0 || b.vang !== 0) {
          b.x += b.vx * dt; b.y += b.vy * dt; b.ang += b.vang * dt;
          if (b.ang > Math.PI || b.ang < -Math.PI) b.ang -= 2 * Math.PI * Math.round(b.ang / (2 * Math.PI));
        }
      }
      // 6. sueño: una isla de cuerpos en contacto se duerme cuando todos llevan quietos medio segundo
      if (cfg.dormir) {
        const padre = new Map(), raiz = (b) => { let r = b; while (padre.get(r) !== r) r = padre.get(r); return r; };
        const tocan = new Set();
        for (const b of cuerpos) if (act(b)) { padre.set(b, b); const quieto = b.vx * b.vx + b.vy * b.vy < DORMIR_V * DORMIR_V && b.vang * b.vang < DORMIR_W * DORMIR_W; b.tq = quieto ? b.tq + dt : 0; }
        for (const k of lista) {
          if (padre.has(k.a)) tocan.add(k.a); if (padre.has(k.b)) tocan.add(k.b);
          if (padre.has(k.a) && padre.has(k.b)) { const ra = raiz(k.a), rb = raiz(k.b); if (ra !== rb) padre.set(ra, rb); }
        }
        const minimo = new Map();
        for (const b of padre.keys()) { const r = raiz(b), v = tocan.has(b) ? b.tq : 0; minimo.set(r, Math.min(minimo.has(r) ? minimo.get(r) : Infinity, v)); }
        for (const b of padre.keys()) if (minimo.get(raiz(b)) >= DORMIR_T) { b.dormido = true; b.vx = b.vy = b.vang = 0; }
      }
      m.t += dt; m.pasos++;
    }

    m.paso = (ms) => {
      acc += Math.round(clamp(num(ms, 0), 0, MAX_MS) * 120);
      let n = 0;
      while (acc >= 1000) { pasoFijo(PASO); acc -= 1000; n++; }
      return n;
    };
    m.choques = () => { const c = choques; choques = []; return c; };

    // ---- consultas ----
    const dentro = (b, x, y) => {
      if (b.forma === 'circulo') return (x - b.x) * (x - b.x) + (y - b.y) * (y - b.y) <= b.r * b.r;
      const c = Math.cos(b.ang), s = Math.sin(b.ang), dx = x - b.x, dy = y - b.y;
      return Math.abs(c * dx + s * dy) <= b.hw && Math.abs(-s * dx + c * dy) <= b.hh;
    };
    m.en = (x, y) => cuerpos.filter((b) => dentro(b, x, y));
    m.area = (x0, y0, x1, y1) => cuerpos.filter((b) => { aabb(b); return b.x1 >= Math.min(x0, x1) && b.x0 <= Math.max(x0, x1) && b.y1 >= Math.min(y0, y1) && b.y0 <= Math.max(y0, y1); });
    m.rayo = (x0, y0, x1, y1, mascara) => {
      const dx = x1 - x0, dy = y1 - y0, largo = Math.sqrt(dx * dx + dy * dy), golpes = [];
      if (largo < 1e-9) return golpes;
      for (const b of cuerpos) {
        if (mascara != null && !(b.capa & mascara)) continue;
        let t = null, nx = 0, ny = 0;
        if (b.forma === 'circulo') {
          const fx = x0 - b.x, fy = y0 - b.y, A = dx * dx + dy * dy, B = 2 * (fx * dx + fy * dy), C = fx * fx + fy * fy - b.r * b.r, D = B * B - 4 * A * C;
          if (D >= 0) { const sq = Math.sqrt(D), t1 = (-B - sq) / (2 * A), t2 = (-B + sq) / (2 * A); t = t1 >= 0 && t1 <= 1 ? t1 : (t1 < 0 && t2 >= 0 ? 0 : null); if (t != null) { const px = x0 + dx * t - b.x, py = y0 + dy * t - b.y, d = Math.sqrt(px * px + py * py) || 1; nx = px / d; ny = py / d; } }
        } else {
          const c = Math.cos(b.ang), s = Math.sin(b.ang), ox = c * (x0 - b.x) + s * (y0 - b.y), oy = -s * (x0 - b.x) + c * (y0 - b.y), ddx = c * dx + s * dy, ddy = -s * dx + c * dy;
          let t0 = 0, t1 = 1, ln = 0, lny = 0, ok = true;
          for (const [o1, d1, h, ax, ay] of [[ox, ddx, b.hw, 1, 0], [oy, ddy, b.hh, 0, 1]]) {
            if (Math.abs(d1) < 1e-12) { if (Math.abs(o1) > h) ok = false; continue; }
            let ta = (-h - o1) / d1, tb = (h - o1) / d1, sa = -1; if (ta > tb) { const q = ta; ta = tb; tb = q; sa = 1; }
            if (ta > t0) { t0 = ta; ln = ax * sa; lny = ay * sa; }
            t1 = Math.min(t1, tb); if (t0 > t1) ok = false;
          }
          if (ok) { t = t0; nx = c * ln - s * lny; ny = s * ln + c * lny; }
        }
        if (t != null) golpes.push({ cuerpo: b, t, x: x0 + dx * t, y: y0 + dy * t, nx, ny });
      }
      return golpes.sort((p, q) => p.t - q.t || p.cuerpo.id - q.cuerpo.id);
    };

    // ---- estado ----
    const CAMPOS = ['id', 'forma', 'x', 'y', 'ang', 'vx', 'vy', 'vang', 'r', 'hw', 'hh', 'fija', 'masaExp', 'densidad', 'rebote', 'friccion', 'amortigua', 'eg', 'capa', 'mascara', 'etiqueta', 'datos', 'dormido', 'tq'];
    m.guardar = () => ({ v: 1, t: m.t, pasos: m.pasos, acc, sig, g: { x: g.x, y: g.y },
      cuerpos: cuerpos.map((b) => { const o2 = {}; for (const f of CAMPOS) o2[f] = b[f]; return o2; }),
      arbitros: Array.from(arbitros.values()).map((k) => ({ a: k.a.id, b: k.b.id, c: k.c.map((c) => ({ fid: c.fid, pn: c.pn, pt: c.pt })) })) });
    m.restaurar = (e) => {
      if (!e || e.v !== 1 || !Array.isArray(e.cuerpos)) return false;
      cuerpos.length = 0; arbitros = new Map(); choques = [];
      for (const s of e.cuerpos) { const b = Object.create(Cuerpo); Object.assign(b, s, { masa: 0, invM: 0, invI: 0, x0: 0, x1: 0, y0: 0, y1: 0 }); masar(b); cuerpos.push(b); }
      sig = e.sig; acc = e.acc; m.t = e.t; m.pasos = e.pasos; g.x = e.g.x; g.y = e.g.y;
      for (const b of cuerpos) aabb(b);
      for (const k of e.arbitros || []) {
        const a = m.cuerpoPorId(k.a), b = m.cuerpoPorId(k.b); if (!a || !b) continue;
        arbitros.set(a.id * 1048576 + b.id, { a, b, nx: 0, ny: 1, mu: 0, e: 0, nuevo: false, c: k.c.map((c) => ({ fid: c.fid, pn: c.pn, pt: c.pt, x: 0, y: 0, sep: 0 })) });
      }
      return true;
    };
    m.huella = () => { const s = JSON.stringify(m.guardar()); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(16).padStart(8, '0'); };
    m.energia = () => {
      let K = 0, U = 0;
      for (const b of cuerpos) {
        if (b.invM === 0) continue;
        const I = b.invI > 0 ? 1 / b.invI : 0;
        K += 0.5 * b.masa * (b.vx * b.vx + b.vy * b.vy) + 0.5 * I * b.vang * b.vang; U += -b.masa * (g.x * b.x + g.y * b.y) * b.eg;
      }
      return { cinetica: K, potencial: U, total: K + U };
    };
    m.invariantes = () => {
      const v = [];
      for (const b of cuerpos) {
        if (![b.x, b.y, b.ang, b.vx, b.vy, b.vang].every(isFinite)) { v.push('el cuerpo ' + b.id + ' tiene un número que no es finito'); continue; }
        if (Math.abs(b.x) > 1e6 || Math.abs(b.y) > 1e6) v.push('el cuerpo ' + b.id + ' se fue muy lejos (' + Math.round(b.x) + ', ' + Math.round(b.y) + ')');
        if (m.limites && b.invM > 0 && (b.x < m.limites.x0 - 300 || b.x > m.limites.x1 + 300 || b.y > m.limites.y1 + 300 || b.y < m.limites.y0 - 3000)) v.push('el cuerpo ' + b.id + ' salió del mundo (' + Math.round(b.x) + ', ' + Math.round(b.y) + ')');
        if (b.dormido && (b.vx || b.vy || b.vang)) v.push('el cuerpo dormido ' + b.id + ' se mueve');
      }
      for (const k of arbitros.values()) {
        const grosor = Math.min(k.a.forma === 'circulo' ? k.a.r : Math.min(k.a.hw, k.a.hh), k.b.forma === 'circulo' ? k.b.r : Math.min(k.b.hw, k.b.hh));
        for (const c of k.c) if (c.sep < -grosor * 0.9 && k.a.invM + k.b.invM > 0) v.push('el cuerpo ' + k.a.id + ' está hundido en el ' + k.b.id + ' (' + c.sep.toFixed(1) + ' px)');
      }
      return v;
    };
    return m;
  }
  G.fisica = { version: '1.0.0', PASO, mundo };
})();
