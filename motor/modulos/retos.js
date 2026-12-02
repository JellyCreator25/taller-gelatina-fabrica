/* GGX · módulo «retos» · reto diario: la misma semilla para todos ese día, sin cuenta ni servidor, y un texto corto para compartir el resultado.
   Se activa con "motor": ["retos"] en juego.json. Todo se guarda en el propio dispositivo (GGX.store). El día es el día UTC: todos los jugadores del mundo
   reciben el mismo reto a la vez, aunque cada uno lo vea con su reloj.
     GGX.retos.hoy()                      {fecha: 'AAAA-MM-DD', numero, semilla}   numero = reto #1 el 2026-01-01; la semilla es un entero estable de esa fecha
     GGX.retos.semillaDe(fecha, sal)      semilla de otra fecha ('AAAA-MM-DD'); «sal» (p. ej. el id del juego) separa un juego de otro
     GGX.retos.rng(sal)                   GGX.rng con la semilla de hoy: el mismo azar para todos hoy (úsalo para generar el nivel del día)
     GGX.retos.registrar(puntos)          guarda el resultado de hoy si mejora el de hoy; devuelve {mejoro, mejor, racha, mejorRacha, jugado}
     GGX.retos.estado()                   {fecha, numero, jugado, mejor, racha, mejorRacha}   racha = días seguidos jugados, contando hasta hoy o ayer
     GGX.retos.texto({juego, puntos, url})   texto corto para compartir, en el idioma del jugador (es, en, zh); sin fechas de caducidad ni emojis
     GGX.retos.compartir(opts)            comparte con el menú del sistema si existe, si no copia al portapapeles; devuelve 'compartido' | 'copiado' | 'no'
   Qué NO hace: no hay tabla de posiciones ni comparación entre jugadores (eso pide servidor); el puntaje lo manda el juego y se confía en él. */
(function () {
  'use strict';
  const G = window.GGX;
  if (!G || G.retos) return;
  const DIA = 86400000, ORIGEN = Date.UTC(2026, 0, 1);
  const TEXTOS = {
    es: { reto: 'Reto #{n}', puntos: '{p} puntos', racha: 'racha de {r} días', jugado: 'Reto diario' },
    en: { reto: 'Challenge #{n}', puntos: '{p} points', racha: '{r}-day streak', jugado: 'Daily challenge' },
    zh: { reto: '第{n}号挑战', puntos: '{p}分', racha: '连续{r}天', jugado: '每日挑战' },
  };
  const f2 = (n) => (n < 10 ? '0' : '') + n;
  const fechaDe = (ms) => { const d = new Date(ms); return d.getUTCFullYear() + '-' + f2(d.getUTCMonth() + 1) + '-' + f2(d.getUTCDate()); };
  const msDe = (fecha) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(fecha)); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
  const hoyStr = () => fechaDe(Date.now());
  const numeroDe = (fecha) => Math.round((msDe(fecha) - ORIGEN) / DIA) + 1;
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const semillaDe = (fecha, sal) => (hash(String(fecha) + '|' + (sal == null ? '' : String(sal))) || 1);
  const datos = () => { const d = G.store.get('retos', null); return d && typeof d === 'object' ? d : { dias: {}, mejorRacha: 0 }; };
  const racha = (dias, hoy) => {
    let ms = msDe(hoy), n = 0;
    if (!dias[hoy]) ms -= DIA;                       // si hoy aún no se juega, la racha de ayer sigue viva
    while (dias[fechaDe(ms)] != null) { n++; ms -= DIA; }
    return n;
  };
  const podar = (dias, hoy) => {                     // solo se guardan los últimos 400 días: el almacenamiento del dispositivo es chico
    const corte = msDe(hoy) - 400 * DIA;
    for (const k of Object.keys(dias)) if (msDe(k) < corte) delete dias[k];
  };
  const tx = (k, v) => {
    const t = TEXTOS[G.lang] || TEXTOS.en;
    return (t[k] || '').replace(/\{(\w)\}/g, (_, c) => (v && v[c] != null ? v[c] : ''));
  };

  function hoy() { const fecha = hoyStr(); return { fecha, numero: numeroDe(fecha), semilla: semillaDe(fecha) }; }
  function estado() {
    const d = datos(), f = hoyStr(), r = racha(d.dias, f);
    return { fecha: f, numero: numeroDe(f), jugado: d.dias[f] != null, mejor: d.dias[f] == null ? null : d.dias[f], racha: r, mejorRacha: Math.max(d.mejorRacha || 0, r) };
  }
  function registrar(puntos) {
    const p = Number(puntos);
    if (!isFinite(p)) return Object.assign({ mejoro: false }, estado());
    const d = datos(), f = hoyStr(), previo = d.dias[f];
    const mejoro = previo == null || p > previo;
    if (mejoro) d.dias[f] = p;
    d.mejorRacha = Math.max(d.mejorRacha || 0, racha(d.dias, f));
    podar(d.dias, f);
    G.store.set('retos', d);
    return Object.assign({ mejoro }, estado());
  }
  function texto(o) {
    o = o || {};
    const e = estado(), p = o.puntos != null ? o.puntos : e.mejor;
    const partes = [tx('reto', { n: e.numero }) + (o.juego ? ' · ' + o.juego : '')];
    if (p != null) partes.push(tx('puntos', { p }));
    if (e.racha > 1) partes.push(tx('racha', { r: e.racha }));
    return partes.join(' · ') + (o.url ? '\n' + o.url : '');
  }
  async function compartir(o) {
    const t = texto(o);
    try { if (navigator.share) { await navigator.share({ text: t }); return 'compartido'; } } catch (e) { if (e && e.name === 'AbortError') return 'no'; }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(t); return 'copiado'; } } catch (e) { /* sin permiso */ }
    return 'no';
  }

  G.retos = { version: '1.0.0', hoy, semillaDe, rng: (sal) => G.rng(semillaDe(hoyStr(), sal)), registrar, estado, texto, compartir, etiqueta: () => tx('jugado') };
})();
