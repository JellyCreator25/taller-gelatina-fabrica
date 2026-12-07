"""El mundo sim: una caja de arena donde viven bots con personalidad, juegan a diario los juegos de la fábrica, se reproducen y dejan retroalimentación.

Contrato y límites en motor/MUNDO.md. En corto:
  · Cada agente tiene un GENOMA de rasgos continuos (ritmo, atención, puntería, planificación, curiosidad, paciencia, persistencia, tolerancia al reto, energía y gustos por
    familias de juegos). Los rasgos son continuos, así que los arquetipos de personalidad son ilimitados: un arquetipo es una zona de ese espacio, con nombre generado.
  · Cada DÍA SIM cada agente juega sesiones reales de los juegos que tienen adaptador de bots (motor/BOTS.md), en un Chromium real, con tiempo simulado y determinista
    (herramientas/mundo_juega.js). La personalidad se traduce en una mezcla de las políticas de la plantilla (a ciegas ↔ solucionadora), en atención y en cadencia.
  · De cada sesión sale un DISFRUTE (0‒1) con una fórmula declarada (config) y el agente actualiza su afinidad por ese juego, su dominio y su vitalidad. Deja un juego
    cuando deja de pasarla bien; vuelve cuando se aburre de lo demás; se retira si pasa tres días mal.
  · Cada `gen_cada` días hay una GENERACIÓN: los mejores PROBADORES (no los que más disfrutan: los que más información dan: cubren más juegos, destapan más fricción y
    discriminan mejor) se cruzan y mutan; un archivo de élites por celdas del espacio de comportamiento (MAP-Elites) guarda los arquetipos distintos que ya existieron, y
    cada generación entra un inmigrante al azar. El mundo no se queda en un solo tipo de jugador.
  · El INFORME junta todo por juego (retención, abandono, reto, mecánicas que nadie usa, fricción, ritmo, quién lo ama y quién lo odia) y escribe recomendaciones con su
    evidencia. Es una SEÑAL para mejorar: no mide si le gustará a una persona (ver los límites en motor/MUNDO.md). No publica nada ni toca ningún juego.
"""
import hashlib
import json
import math
import pathlib
import random
import subprocess
import tempfile

FORMATO = 1

# nombre → (descripción corta, adjetivo si es alto, adjetivo si es bajo). Todos van de 0 a 1.
CONDUCTA = {
    'rapidez': ('qué tan rápido decide', 'Veloz', 'Pausado'),
    'atencion': ('cuánto mira el juego', 'Atento', 'Distraído'),
    'punteria': ('pulso al apuntar', 'Pulso firme', 'Temblón'),
    'planificacion': ('qué tanto piensa antes de actuar', 'Estratega', 'Improvisador'),
    'curiosidad': ('ganas de probar cosas nuevas', 'Explorador', 'Rutinario'),
    'paciencia': ('aguante a la frustración', 'Paciente', 'Impaciente'),
    'persistencia': ('insiste tras perder', 'Terco', 'Voluble'),
    'tolerancia_reto': ('qué tan difícil le gusta', 'Retador', 'Relajado'),
    'energia': ('cuánto juega al día', 'Incansable', 'Ahorrador'),
}
GUSTOS = {
    'gusto_creativo': 'juegos libres y de crecer sin prisa',
    'gusto_gestion': 'juegos de gestionar y planear',
    'gusto_reflejos': 'juegos de reflejos y ritmo',
    'gusto_puzzle': 'juegos de ingenio y física',
    'gusto_accion': 'juegos de acción y batallas',
}
RASGOS = list(CONDUCTA) + list(GUSTOS)

CONFIG = {
    'semilla': 2026,
    'poblacion': 12,
    'max_poblacion': 24,
    'gen_cada': 5,
    'sesiones_max_dia': 4,
    'familias': {'sandbox-creativo': 'gusto_creativo', 'idle-incremental': 'gusto_creativo', 'gestion': 'gusto_gestion', 'ritmo': 'gusto_reflejos', 'apilador': 'gusto_reflejos',
                 'puzzle-fisico': 'gusto_puzzle', 'simulador-batalla': 'gusto_accion'},
    # el disfrute de una sesión: suma ponderada de partes (0‒1) menos la frustración. Los pesos son una apuesta declarada, no una medición: se cambian aquí.
    'disfrute': {'reto': 0.30, 'actividad': 0.20, 'diversidad': 0.15, 'novedad': 0.15, 'logro': 0.10, 'maestria': 0.10, 'ancho_reto': 0.28, 'acciones_min_ref': 3.0},
    'afinidad_alfa': 0.35,
    'abandono': {'umbral': 0.28, 'extra_impaciencia': 0.20, 'min_sesiones': 2, 'enfriar_dias': 6},
    'mutacion': {'sigma': 0.12, 'salto': 0.08, 'inmigrantes': 1},
    'utilidad': {'cobertura': 0.40, 'friccion': 0.35, 'discrimina': 0.25},
}


class ErrorMundo(Exception):
    pass


# ───────────────────────────── utilidades ─────────────────────────────

def _rng(*partes):
    return random.Random(':'.join(str(p) for p in partes))


def _clip(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def ruta_estado(raiz):
    return pathlib.Path(raiz) / 'mundo' / 'estado.json'


def cargar_config(raiz):
    cfg = json.loads(json.dumps(CONFIG))
    ruta = pathlib.Path(raiz) / 'mundo' / 'config.json'
    if ruta.exists():
        extra = json.loads(ruta.read_text(encoding='utf-8'))
        for k, v in extra.items():
            if isinstance(v, dict) and isinstance(cfg.get(k), dict):
                cfg[k].update(v)
            else:
                cfg[k] = v
    return cfg


# ───────────────────────────── genomas y nombres ─────────────────────────────

def genoma_al_azar(rng):
    return {r: round(rng.random(), 3) for r in RASGOS}


def arquetipo(g):
    """Etiqueta legible para una zona del espacio de personalidad: los dos rasgos más extremos (el primero, el más marcado)."""
    ext = sorted(((abs(g[r] - 0.5), r) for r in CONDUCTA), reverse=True)
    if ext[0][0] < 0.18:
        return 'Equilibrado'
    palabras = []
    for _, r in ext[:2]:
        _, alto, bajo = CONDUCTA[r]
        if abs(g[r] - 0.5) >= 0.18:
            palabras.append(alto if g[r] > 0.5 else bajo)
    return ' '.join(palabras)


_ONSET = ['m', 'l', 't', 'k', 's', 'n', 'v', 'r', 'p', 'b', 'd', 'z', 'ch', 'y', 'f', 'j']
_VOC = ['a', 'e', 'i', 'o', 'u', 'ia', 'o', 'a']


def nombre_nuevo(rng, usados):
    for _ in range(50):
        n = ''.join(rng.choice(_ONSET) + rng.choice(_VOC) for _ in range(rng.choice((2, 2, 3)))).capitalize()
        if n not in usados:
            return n
    return 'Bot%d' % (len(usados) + 1)


def celda(g):
    """Celda del espacio de comportamiento donde cae un genoma (para el archivo de élites): planificación, curiosidad, paciencia y cadencia."""
    b4 = lambda x: min(3, int(x * 4))
    cad = (g['rapidez'] + g['atencion']) / 2
    return '%d%d%d%d' % (b4(g['planificacion']), b4(g['curiosidad']), b4(g['paciencia']), min(2, int(cad * 3)))


def cruzar_y_mutar(a, b, rng, cfg):
    sigma, salto = cfg['mutacion']['sigma'], cfg['mutacion']['salto']
    hijo = {}
    for r in RASGOS:
        v = a[r] if rng.random() < 0.5 else b[r]
        v += rng.gauss(0, sigma)
        hijo[r] = round(_clip(v), 3)
    if rng.random() < salto:                           # un salto: dos rasgos al azar, para salir de donde ya hay gente
        for r in rng.sample(RASGOS, 2):
            hijo[r] = round(rng.random(), 3)
    return hijo


def nuevo_agente(estado, genoma, padres, dia, rng):
    estado['siguiente_id'] = estado.get('siguiente_id', 0) + 1
    usados = {a['nombre'] for a in estado['agentes']}
    return {'id': 'a%04d' % estado['siguiente_id'], 'nombre': nombre_nuevo(rng, usados), 'arquetipo': arquetipo(genoma), 'genoma': genoma, 'padres': padres,
            'generacion': 0 if not padres else max(estado_gen(estado, p) for p in padres) + 1, 'nacio': dia, 'vive': True, 'retirado': None, 'vitalidad': 1.0, 'dias_mal': 0,
            'juegos': {}, 'dias_jugados': 0}


def estado_gen(estado, ident):
    for a in estado['agentes']:
        if a['id'] == ident:
            return a['generacion']
    return 0


# ───────────────────────────── el mundo ─────────────────────────────

def crear(raiz, semilla=None, poblacion=None):
    cfg = cargar_config(raiz)
    semilla = cfg['semilla'] if semilla is None else int(semilla)
    n = cfg['poblacion'] if poblacion is None else int(poblacion)
    estado = {'formato': FORMATO, 'semilla': semilla, 'dia': 0, 'generacion': 0, 'agentes': [], 'archivo': {}, 'siguiente_id': 0, 'diario': [], 'nacimientos': 0}
    rng = _rng(semilla, 'crear')
    for _ in range(n):
        estado['agentes'].append(nuevo_agente(estado, genoma_al_azar(rng), [], 0, rng))
    guardar(raiz, estado)
    return estado


def guardar(raiz, estado):
    ruta = ruta_estado(raiz)
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(estado, ensure_ascii=False, indent=1, sort_keys=True) + '\n', encoding='utf-8')


def cargar(raiz):
    ruta = ruta_estado(raiz)
    if not ruta.exists():
        raise ErrorMundo('el mundo no existe todavía: corre «python3 fabrica.py mundo crear»')
    return json.loads(ruta.read_text(encoding='utf-8'))


def juegos_jugables(raiz, cfg, solo=None):
    """Los juegos con adaptador de bots y construidos: (id, html, bots.js, familia). Los demás no existen para el mundo (y el informe lo dice)."""
    raiz = pathlib.Path(raiz)
    jugables, ciegos = [], []
    for d in sorted((raiz / 'juegos').iterdir()):
        ficha_p = d / 'juego.json'
        if not ficha_p.exists():
            continue
        ficha = json.loads(ficha_p.read_text(encoding='utf-8'))
        jid = ficha['id']
        if solo and jid not in solo:
            continue
        bots = raiz / 'plantillas' / ficha['plantilla'] / 'bots.js'
        html = raiz / 'salida' / jid / 'index.html'
        if bots.exists() and html.exists() and 'bots' in (ficha.get('motor') or []):
            pj = raiz / 'plantillas' / ficha['plantilla'] / 'plantilla.json'
            genero = json.loads(pj.read_text(encoding='utf-8')).get('genero', '') if pj.exists() else ''
            jugables.append({'id': jid, 'html': str(html), 'bots': str(bots), 'familia': cfg['familias'].get(genero, 'gusto_puzzle'), 'genero': genero,
                             'version': ficha.get('version', '')})
        else:
            ciegos.append(jid)
    return jugables, ciegos


def _juego_de(agente, jid):
    return agente['juegos'].setdefault(jid, {'sesiones': 0, 'exitos': 0, 'disfrute': 0.0, 'afinidad': None, 'ult_exito': 0.5, 'dominio': 0.0, 'dias': [], 'acts': 0, 'ms': 0,
                                            'invalidas': 0, 'rage': 0, 'friccion': 0, 'tipos': {}, 'abandonos': 0, 'enfriar_hasta': 0, 'esperas': 0, 'ult_disfrute': None, 'nivel': 0, 'completos': 0, 'escenas': 1, 'dia_completo': None})


def habilidad(agente, jid):
    """De 0 a 1: dónde cae el agente entre jugar a ciegas (0), jugar como una persona imprecisa (0.5, el ancla que calibra cada plantilla) y jugar sabiendo qué hacer (1).
    Un agente de rasgos medios es «una persona»; planificar, el pulso y lo aprendido en ese juego lo suben o lo bajan."""
    g = agente['genoma']
    dom = _juego_de(agente, jid)['dominio']
    return round(_clip(0.5 + 0.50 * (g['planificacion'] - 0.5) + 0.20 * (g['punteria'] - 0.5) + 0.10 * (g['atencion'] - 0.5) + 0.25 * (dom - 0.3)), 3)


def perfil_de(agente, jid):
    """Del genoma a la conducta que entiende el runner: cadencia, atención, habilidad (con lo aprendido) y temblor (que leen las políticas humanas de las plantillas).
    La atención es la probabilidad de mirar el juego en cada decisión: de 0.4 (muy distraído) a 1 (de la mitad hacia arriba): las políticas «humano» de las plantillas ya traen
    la distracción de una persona media, así que un agente medio no se distrae dos veces."""
    g = agente['genoma']
    return {'id': agente['id'], 'ritmo': round(2.0 - 1.4 * g['rapidez'], 3), 'atencion': round(_clip(0.4 + 1.2 * g['atencion'], 0.4, 1.0), 3), 'habilidad': habilidad(agente, jid),
            'planificacion': round(g['planificacion'], 3), 'punteria': round(0.55 + 0.45 * g['punteria'], 3), 'temblor': round(0.4 + 2.0 * (1 - g['punteria']), 3)}


def elegir_juego(agente, juegos, dia, hoy, rng, anterior=None, perdio=False):
    g = agente['genoma']
    if anterior and perdio and rng.random() < g['persistencia'] * 0.9:
        return anterior
    pesos = []
    for j in juegos:
        jg = _juego_de(agente, j['id'])
        if jg['enfriar_hasta'] > dia:
            pesos.append(0.0)
            continue
        nov = 1.0 / (1 + jg['sesiones'])
        afin = jg['afinidad'] if jg['afinidad'] is not None else 0.5 * 0.6 + 0.2
        pesos.append(math.exp(3.0 * (g[j['familia']] + 0.9 * afin + 0.6 * g['curiosidad'] * nov - 0.35 * hoy.get(j['id'], 0))))
    tot = sum(pesos)
    if tot <= 0:
        return None
    x = rng.random() * tot
    for j, p in zip(juegos, pesos):
        x -= p
        if x <= 0:
            return j['id']
    return juegos[-1]['id']


def disfrute(agente, jid, ses, cfg):
    """El disfrute de una sesión (0‒1) y sus partes. Es un MODELO con apuestas declaradas (config → disfrute), no una medición de personas."""
    c = cfg['disfrute']
    g = agente['genoma']
    jg = _juego_de(agente, jid)
    minutos = max(ses['ms'] / 60000.0, 1e-6)
    ritmo_acc = ses['acts'] / minutos
    reto = math.exp(-(((jg['ult_exito'] - g['tolerancia_reto']) / c['ancho_reto']) ** 2))
    actividad = 1 - math.exp(-ritmo_acc / max(1e-6, ses.get('ref') or c['acciones_min_ref']))
    diversidad = min(1.0, len(ses['tipos']) / 4.0) * (0.4 + 0.6 * g['curiosidad'])
    novedad = math.exp(-jg['sesiones'] / 4.0) * (0.4 + 0.6 * g['curiosidad'])
    logro = 1.0 if ses['exito'] else 0.0
    maestria = _clip((ses['exito_reciente'] - ses['exito_previo']) * 2 + 0.3 * (1 if ses['exito'] else 0))
    rapido = (not ses['exito']) and ses['tope_ms'] and ses['ms'] < 0.25 * ses['tope_ms']
    total_acc = ses['acts'] + ses['invalidas']
    inval = ses['invalidas'] / total_acc if total_acc else 0.0
    frustracion = (1 - g['paciencia']) * (0.5 if rapido else 0.0) + 0.8 * inval
    d = (c['reto'] * reto + c['actividad'] * actividad + c['diversidad'] * diversidad + c['novedad'] * novedad + c['logro'] * logro + c['maestria'] * maestria) - frustracion
    return _clip(d), {'reto': round(reto, 3), 'actividad': round(actividad, 3), 'diversidad': round(diversidad, 3), 'novedad': round(novedad, 3), 'frustracion': round(frustracion, 3),
                      'rapido': bool(rapido), 'invalidas': round(inval, 3)}


def aplicar_sesion(agente, jid, res, dia, cfg, rng, ref=None):
    """Actualiza al agente con el resultado de una sesión. Devuelve (disfrute, quiere_seguir_hoy, evento)."""
    jg = _juego_de(agente, jid)
    previo = jg['ult_exito']
    exito = bool(res.get('exito'))
    nuevo = (1 - 0.35) * previo + 0.35 * (1.0 if exito else 0.0)
    ses = {'ms': res.get('ms', 0), 'acts': res.get('acts', 0), 'tipos': res.get('tipos', {}), 'exito': exito, 'invalidas': res.get('invalidas', 0), 'tope_ms': res.get('tope_ms', 0),
           'exito_previo': previo, 'exito_reciente': nuevo, 'ref': ref}
    d, partes = disfrute(agente, jid, ses, cfg)
    g = agente['genoma']
    alfa = cfg['afinidad_alfa']
    if jg['afinidad'] is None:
        jg['afinidad'] = 0.5 * 0.6 + 0.2
    jg['afinidad'] = round((1 - alfa) * jg['afinidad'] + alfa * d, 4)
    jg['ult_exito'] = round(nuevo, 4)
    jg['dominio'] = round(min(1.0, jg['dominio'] + 0.08 * (1 - jg['dominio']) + (0.04 if exito else 0)), 4)
    jg['sesiones'] += 1
    jg['exitos'] += 1 if exito else 0
    if exito:                                           # los juegos por niveles: quien gana, sube; en el último, se queda y cuenta como completado
        n_esc = max(1, res.get('escena_n', 1))
        jg['escenas'] = n_esc
        if jg['nivel'] >= n_esc - 1:
            jg['completos'] += 1
            if jg['dia_completo'] is None:
                jg['dia_completo'] = dia
        jg['nivel'] = min(n_esc - 1, jg['nivel'] + 1)
    jg['disfrute'] = round(jg['disfrute'] + d, 4)
    jg['ult_disfrute'] = round(d, 3)
    if not jg['dias'] or jg['dias'][-1] != dia:
        jg['dias'].append(dia)
    jg['acts'] += ses['acts']
    jg['esperas'] += res.get('esp', 0)
    jg['ms'] += ses['ms']
    jg['invalidas'] += ses['invalidas']
    for t, n in ses['tipos'].items():
        jg['tipos'][t] = jg['tipos'].get(t, 0) + n
    rage = partes['rapido'] and d < 0.15
    jg['rage'] += 1 if rage else 0
    if res.get('invalidas', 0) or res.get('violaciones', 0) or res.get('errores', 0) or rage:
        jg['friccion'] += 1
    evento = None
    um = cfg['abandono']
    if jg['sesiones'] >= um['min_sesiones'] and jg['afinidad'] < um['umbral'] + um['extra_impaciencia'] * (1 - g['paciencia']):
        jg['abandonos'] += 1
        jg['enfriar_hasta'] = dia + max(2, int(round(um['enfriar_dias'] * (1.2 - g['curiosidad']))))
        evento = 'abandona'
    quiere = True
    if rage and rng.random() > g['paciencia']:
        quiere = False
        evento = evento or 'rabia'
    elif evento == 'abandona':
        quiere = rng.random() < 0.6
    elif exito:
        quiere = rng.random() < 0.55 * g['energia'] + 0.35
    else:
        quiere = rng.random() < 0.35 + 0.55 * g['persistencia']
    return d, quiere, evento


def _semilla_sesion(estado, agente, dia, k):
    h = hashlib.sha256(('%s:%s:%s:%s' % (estado['semilla'], agente['id'], dia, k)).encode()).hexdigest()
    return 1000 + int(h[:8], 16) % 90000


def jugar_en_navegador(raiz, trabajos, paralelo=2):
    """Corre las sesiones en un Chromium real (herramientas/mundo_juega.js). Devuelve {k: resultado}, errores de página y acciones declaradas por juego."""
    if not trabajos:
        return {}, {}, {}
    with tempfile.TemporaryDirectory() as tmp:
        ruta = pathlib.Path(tmp) / 'trabajos.json'
        ruta.write_text(json.dumps(trabajos), encoding='utf-8')
        r = subprocess.run(['node', str(pathlib.Path(raiz) / 'herramientas' / 'mundo_juega.js'), str(ruta), str(paralelo)], cwd=str(raiz), capture_output=True, text=True, timeout=14400)
    if r.returncode != 0 or not r.stdout.strip():
        raise ErrorMundo('las sesiones no devolvieron resultado (¿están node y playwright?):\n%s' % (r.stderr or r.stdout)[-600:])
    salida = json.loads(r.stdout.strip().splitlines()[-1])
    return salida['resultados'], salida.get('errores_de_pagina', {}), salida.get('declaradas', {})


def referencia_ritmo(estado, jid, res, cfg):
    """Decisiones por minuto «normales» de un juego: la media corrida de todo el mundo (con un prior), para que un juego de un clic por segundo y uno de un trazo por minuto
    se midan contra sí mismos y no entre sí. Se actualiza con la sesión que llega, en el orden determinista del día."""
    r = estado.setdefault('ref_ritmo', {}).setdefault(jid, {'n': 0, 'suma': 0.0})
    prior = 5
    ref = (r['suma'] + prior * cfg['disfrute']['acciones_min_ref']) / (r['n'] + prior)
    minutos = max(res.get('ms', 0) / 60000.0, 1e-6)
    r['n'] += 1
    r['suma'] += min(600.0, res.get('acts', 0) / minutos)
    return ref


def vivir_dia(raiz, estado, cfg, juegos, jugar=None, paralelo=2, avisar=None):
    """Un día sim: rondas de sesiones (cada ronda es un lote que corre en paralelo), cuentas del día y, si toca, generación. `jugar` se puede reemplazar en las pruebas."""
    jugar = jugar or (lambda trabajos: jugar_en_navegador(raiz, trabajos, paralelo))
    dia = estado['dia'] + 1
    vivos = [a for a in estado['agentes'] if a['vive']]
    por_id = {j['id']: j for j in juegos}
    hoy = {a['id']: {} for a in vivos}            # sesiones de hoy por juego
    ultima = {a['id']: (None, False) for a in vivos}
    activos = {a['id']: True for a in vivos}
    disf_hoy = {a['id']: [] for a in vivos}
    errores_dia = {}
    declaradas = estado.setdefault('declaradas', {})
    eventos = {'abandona': 0, 'rabia': 0, 'sesiones': 0, 'sin_juego': 0}
    for ronda in range(cfg['sesiones_max_dia']):
        trabajos, quien = [], {}
        for a in vivos:
            if not activos[a['id']]:
                continue
            if ronda >= 1 + int(round(3 * a['genoma']['energia'])):
                activos[a['id']] = False
                continue
            rng = _rng(estado['semilla'], 'elegir', a['id'], dia, ronda)
            ant, perdio = ultima[a['id']]
            jid = elegir_juego(a, juegos, dia, hoy[a['id']], rng, ant, perdio)
            if jid is None:
                activos[a['id']] = False
                if ronda == 0:
                    eventos['sin_juego'] += 1
                continue
            k = '%s|%d|%d' % (a['id'], dia, ronda)
            j = por_id[jid]
            trabajos.append({'k': k, 'html': j['html'], 'bots': j['bots'], 'semilla': _semilla_sesion(estado, a, dia, ronda), 'perfil': perfil_de(a, jid),
                             'escena': _juego_de(a, jid)['nivel']})
            quien[k] = (a, jid)
        if not trabajos:
            break
        resultados, errores, decl = jugar(trabajos)
        for html, lst in (errores or {}).items():
            errores_dia.setdefault(html, []).extend(lst[:3])
        for html, lst in (decl or {}).items():
            declaradas[html] = lst
        for k, (a, jid) in quien.items():
            res = resultados.get(k) or {}
            if 'fallo' in res or not res:
                activos[a['id']] = False
                continue
            rng = _rng(estado['semilla'], 'animo', a['id'], dia, ronda)
            ref = referencia_ritmo(estado, jid, res, cfg)
            d, quiere, ev = aplicar_sesion(a, jid, res, dia, cfg, rng, ref)
            eventos['sesiones'] += 1
            if ev in eventos:
                eventos[ev] += 1
            disf_hoy[a['id']].append(d)
            hoy[a['id']][jid] = hoy[a['id']].get(jid, 0) + 1
            ultima[a['id']] = (jid, not res.get('exito'))
            if not quiere:
                activos[a['id']] = False
        if avisar:
            avisar('  día %d · ronda %d: %d sesiones' % (dia, ronda + 1, len(trabajos)))
    # cuentas del día
    retirados = 0
    for a in vivos:
        ds = disf_hoy[a['id']]
        if ds:
            variedad = min(1.0, len(hoy[a['id']]) / 2.0)
            a['vitalidad'] = round(_clip(a['vitalidad'] + 0.5 * (sum(ds) / len(ds)) - 0.22 + 0.1 * variedad, -1, 3), 3)
            a['dias_jugados'] += 1
        else:
            a['vitalidad'] = round(_clip(a['vitalidad'] - 0.25, -1, 3), 3)
        a['dias_mal'] = a['dias_mal'] + 1 if a['vitalidad'] < 0 else 0
        if a['dias_mal'] >= 3:
            a['vive'] = False
            a['retirado'] = dia
            retirados += 1
    estado['dia'] = dia
    nacidos = 0
    if dia % cfg['gen_cada'] == 0:
        nacidos = generacion(estado, cfg, len(juegos))
    vivos_n = sum(1 for a in estado['agentes'] if a['vive'])
    estado['diario'].append({'dia': dia, 'sesiones': eventos['sesiones'], 'vivos': vivos_n, 'retirados': retirados, 'nacidos': nacidos, 'abandonos': eventos['abandona'],
                             'rabias': eventos['rabia'], 'sin_juego': eventos['sin_juego'], 'errores_de_pagina': {h.split('/')[-2]: len(v) for h, v in errores_dia.items()}})
    return estado['diario'][-1]


# ───────────────────────────── selección y reproducción ─────────────────────────────

def utilidad(agente, n_juegos, cfg):
    """Qué tan útil es como probador: cubre juegos, destapa fricción y discrimina entre juegos (no cuánto disfruta)."""
    js = [jg for jg in agente['juegos'].values() if jg['sesiones'] > 0]
    ses = sum(jg['sesiones'] for jg in js)
    if not ses:
        return 0.0
    cobertura = len(js) / max(1, n_juegos)
    friccion = min(1.0, 2 * sum(jg['friccion'] for jg in js) / ses)
    afs = [jg['afinidad'] for jg in js if jg['afinidad'] is not None]
    if len(afs) >= 2:
        m = sum(afs) / len(afs)
        sd = math.sqrt(sum((x - m) ** 2 for x in afs) / len(afs))
    else:
        sd = 0.0
    u = cfg['utilidad']
    return round(u['cobertura'] * cobertura + u['friccion'] * friccion + u['discrimina'] * min(1.0, 3 * sd), 4)


def aptitud(agente, estado, n_juegos, cfg):
    arch = estado['archivo']
    nov = 1.0 if celda(agente['genoma']) not in arch else 0.3
    return 0.5 * utilidad(agente, n_juegos, cfg) + 0.3 * (agente['vitalidad'] / 3.0) + 0.2 * nov


def actualizar_archivo(estado, n_juegos, cfg):
    nuevas = 0
    for a in estado['agentes']:
        if sum(jg['sesiones'] for jg in a['juegos'].values()) < 3:
            continue
        u = utilidad(a, n_juegos, cfg)
        c = celda(a['genoma'])
        cur = estado['archivo'].get(c)
        if cur is None or u > cur['utilidad']:
            if cur is None:
                nuevas += 1
            estado['archivo'][c] = {'id': a['id'], 'nombre': a['nombre'], 'arquetipo': a['arquetipo'], 'utilidad': u, 'genoma': a['genoma'], 'dia': estado['dia']}
    return nuevas


def generacion(estado, cfg, n_juegos):
    """Entra una generación: se actualiza el archivo de élites, los mejores probadores se cruzan, entra un inmigrante y se retira a quien sobre."""
    estado['generacion'] += 1
    actualizar_archivo(estado, n_juegos, cfg)
    rng = _rng(estado['semilla'], 'generacion', estado['generacion'])
    vivos = [a for a in estado['agentes'] if a['vive']]
    candidatos = [a for a in vivos if sum(jg['sesiones'] for jg in a['juegos'].values()) >= 3]
    # además de los vivos, las élites del archivo pueden ser padres (su genoma es suficiente)
    pool = [{'id': a['id'], 'genoma': a['genoma'], 'f': aptitud(a, estado, n_juegos, cfg)} for a in candidatos]
    for c, e in estado['archivo'].items():
        pool.append({'id': e['id'], 'genoma': e['genoma'], 'f': 0.5 * e['utilidad'] + 0.2})
    nacidos = 0
    if len(pool) >= 2:
        hijos = max(2, int(math.ceil(0.3 * cfg['max_poblacion'])))
        for _ in range(hijos):
            def torneo():
                return max(rng.sample(pool, min(3, len(pool))), key=lambda p: p['f'])
            p1, p2 = torneo(), torneo()
            hijo = cruzar_y_mutar(p1['genoma'], p2['genoma'], rng, cfg)
            estado['agentes'].append(nuevo_agente(estado, hijo, [p1['id'], p2['id']], estado['dia'], rng))
            nacidos += 1
    for _ in range(cfg['mutacion']['inmigrantes']):
        estado['agentes'].append(nuevo_agente(estado, genoma_al_azar(rng), [], estado['dia'], rng))
        nacidos += 1
    estado['nacimientos'] += nacidos
    vivos = [a for a in estado['agentes'] if a['vive']]
    sobran = len(vivos) - cfg['max_poblacion']
    if sobran > 0:
        elite_ids = {e['id'] for e in estado['archivo'].values()}
        ordenados = sorted([a for a in vivos if a['nacio'] < estado['dia']], key=lambda a: (a['id'] in elite_ids, aptitud(a, estado, n_juegos, cfg)))
        for a in ordenados[:sobran]:
            a['vive'] = False
            a['retirado'] = estado['dia']
    return nacidos


# ───────────────────────────── análisis e informe ─────────────────────────────

def _media(xs):
    return sum(xs) / len(xs) if xs else None


def _bootstrap(xs, rng, n=400):
    if len(xs) < 3:
        return None
    ms = sorted(_media([rng.choice(xs) for _ in xs]) for _ in range(n))
    return [round(ms[int(0.05 * n)], 3), round(ms[int(0.95 * n)], 3)]


def _pearson(xs, ys):
    n = len(xs)
    if n < 6:
        return None
    mx, my = sum(xs) / n, sum(ys) / n
    sx = math.sqrt(sum((x - mx) ** 2 for x in xs))
    sy = math.sqrt(sum((y - my) ** 2 for y in ys))
    if sx < 1e-9 or sy < 1e-9:
        return None
    return round(sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / (sx * sy), 3)


def declaradas_gruesas(estado, j):
    return {t for t, _ in (estado.get('declaradas', {}).get(j['html'], []) or []) if t != 'esperar'}


def analizar(estado, juegos, ciegos=()):
    """Todo lo que el mundo sabe de cada juego, desde los acumulados de cada agente (sin releer sesiones)."""
    rng = _rng(estado['semilla'], 'analisis', estado['dia'])
    dia_hoy = estado['dia']
    por_juego = {}
    for j in juegos:
        jid = j['id']
        filas = [(a, a['juegos'][jid]) for a in estado['agentes'] if jid in a['juegos'] and a['juegos'][jid]['sesiones'] > 0]
        if not filas:
            por_juego[jid] = {'id': jid, 'version': j.get('version', ''), 'agentes': 0, 'sesiones': 0}
            continue
        ses = sum(jg['sesiones'] for _, jg in filas)
        exitos = sum(jg['exitos'] for _, jg in filas)
        minutos = sum(jg['ms'] for _, jg in filas) / 60000.0
        acts = sum(jg['acts'] for _, jg in filas)
        esperas = sum(jg['esperas'] for _, jg in filas)
        inval = sum(jg['invalidas'] for _, jg in filas)
        rage = sum(jg['rage'] for _, jg in filas)
        fric = sum(jg['friccion'] for _, jg in filas)
        afs = [jg['afinidad'] for _, jg in filas if jg['afinidad'] is not None]
        abandonaron = sum(1 for _, jg in filas if jg['abandonos'] > 0)
        # retención: de quienes lo probaron hace al menos k días, cuántos volvieron
        def ret(k):
            elegibles = [jg for _, jg in filas if dia_hoy - jg['dias'][0] >= k]
            if len(elegibles) < 3:
                return None
            return round(sum(1 for jg in elegibles if any(d >= jg['dias'][0] + k for d in jg['dias'][1:])) / len(elegibles), 3)
        n_esc = max(jg['escenas'] for _, jg in filas)
        completaron = [jg for _, jg in filas if jg['dia_completo'] is not None]
        dias_a_completar = sorted(jg['dia_completo'] - jg['dias'][0] + 1 for jg in completaron)
        tipos = {}
        for _, jg in filas:
            for t, n in jg['tipos'].items():
                tipos[t] = tipos.get(t, 0) + n
        declaradas = set()
        for tipo, pieza in (estado.get('declaradas', {}).get(j['html'], []) or []):
            if tipo == 'esperar':
                continue
            if pieza:
                for p in [x.strip() for x in str(pieza).split('|') if x.strip()]:
                    declaradas.add('%s:%s' % (tipo, p))
            else:
                declaradas.add(tipo)
        usadas = {t for t in tipos if t != 'esperar'}
        grueso = {}
        for t, n in tipos.items():
            if t != 'esperar':
                grueso[t.split(':')[0]] = grueso.get(t.split(':')[0], 0) + n
        tot_acc = sum(grueso.values())
        dom = max(grueso.items(), key=lambda kv: kv[1]) if grueso else None
        concentracion = round(dom[1] / tot_acc, 3) if dom and tot_acc and len(declaradas_gruesas(estado, j)) >= 2 else None
        sin_usar = sorted(t for t in declaradas if t not in usadas and not any(u.startswith(t.split(':')[0] + ':') and ':' not in t for u in usadas))
        cobertura = round(len(declaradas & usadas) / len(declaradas), 3) if declaradas else None
        # quién lo ama y quién lo odia: correlación de cada rasgo con la afinidad de los agentes que lo jugaron
        corr = {}
        if len(filas) >= 8:
            for r in RASGOS:
                v = _pearson([a['genoma'][r] for a, jg in filas if jg['afinidad'] is not None], [jg['afinidad'] for _, jg in filas if jg['afinidad'] is not None])
                if v is not None:
                    corr[r] = v
        top_corr = sorted(corr.items(), key=lambda kv: -abs(kv[1]))[:3]
        orden = sorted(((jg['afinidad'], a) for a, jg in filas if jg['afinidad'] is not None), key=lambda t: t[0])
        aman = [{'nombre': a['nombre'], 'arquetipo': a['arquetipo'], 'afinidad': round(x, 2)} for x, a in orden[-3:][::-1]]
        odian = [{'nombre': a['nombre'], 'arquetipo': a['arquetipo'], 'afinidad': round(x, 2)} for x, a in orden[:3]]
        por_juego[jid] = {
            'id': jid, 'version': j.get('version', ''), 'genero': j.get('genero', ''), 'agentes': len(filas), 'sesiones': ses, 'exito': round(exitos / ses, 3),
            'afinidad': round(_media(afs), 3) if afs else None, 'afinidad_ic90': _bootstrap(afs, rng), 'disfrute_sesion': round(sum(jg['disfrute'] for _, jg in filas) / ses, 3),
            'retencion_1': ret(1), 'retencion_3': ret(3), 'abandonaron': abandonaron, 'abandono': round(abandonaron / len(filas), 3), 'rabias': round(rage / ses, 3),
            'acciones_min': round(acts / minutos, 2) if minutos else None, 'espera': round(esperas / (acts + esperas), 3) if (acts + esperas) else None,
            'escenas': n_esc, 'completaron': round(len(completaron) / len(filas), 3), 'dias_a_completar': dias_a_completar[len(dias_a_completar) // 2] if dias_a_completar else None,
            'accion_dominante': dom[0] if dom else None, 'concentracion': concentracion,
            'invalidas': round(inval / (acts + inval), 3) if (acts + inval) else 0.0, 'friccion': round(fric / ses, 3), 'cobertura_mecanicas': cobertura,
            'sin_usar': sin_usar, 'correlaciones': dict(top_corr), 'aman': aman, 'odian': odian,
        }
    # índice de aprecio del mundo: lo que el mundo «prefiere» (señal, no verdad)
    for g in por_juego.values():
        if not g.get('sesiones') or g.get('afinidad') is None:
            g['aprecio'] = None
            continue
        r1 = g['retencion_1'] if g['retencion_1'] is not None else g['afinidad']
        cob = g['cobertura_mecanicas'] if g['cobertura_mecanicas'] is not None else 0.7
        g['aprecio'] = round(0.5 * g['afinidad'] + 0.25 * r1 + 0.15 * cob + 0.10 * (1 - min(1.0, 2 * g['friccion'])), 3)
    return {'por_juego': por_juego, 'ciegos': list(ciegos)}


def describir_lado(rasgo, alto):
    """Cómo se llama el que está en el extremo alto (alto=True) o bajo de un rasgo."""
    if rasgo in CONDUCTA:
        return 'quienes son «%s»' % (CONDUCTA[rasgo][1] if alto else CONDUCTA[rasgo][2])
    return ('a quienes les gustan los %s' if alto else 'a quienes no les gustan los %s') % GUSTOS.get(rasgo, rasgo)


def recomendaciones(a, cfg=None):
    """Reglas con evidencia: qué mirar en cada juego según lo que hizo el mundo. Cada una dice qué número la dispara."""
    out = []
    vivos = [g for g in a['por_juego'].values() if g.get('sesiones')]
    med = lambda k: _media([g[k] for g in vivos if g.get(k) is not None])
    for g in vivos:
        jid = g['id']
        recs = []
        if g['agentes'] < 6 or g['sesiones'] < 15:
            recs.append(('dato', 'Pocos datos todavía (%d agentes, %d sesiones): no concluyas nada de este juego; deja vivir más días al mundo.' % (g['agentes'], g['sesiones'])))
        else:
            if g['abandono'] >= 0.4:
                quien = ''
                for r, v in g['correlaciones'].items():
                    if abs(v) >= 0.4:
                        quien = ' Lo dejan sobre todo %s (r = %+.2f entre ese rasgo y la afinidad).' % (describir_lado(r, v < 0), v)
                        break
                recs.append(('abandono', '%d%% de quienes lo probaron (%d de %d) acabaron dejándolo.%s Mira los primeros minutos y la curva de dificultad.' % (round(100 * g['abandono']), g['abandonaron'], g['agentes'], quien)))
            if g.get('escenas', 1) > 1 and g.get('completaron', 0) >= 0.5 and g.get('dias_a_completar') is not None:
                recs.append(('contenido', 'El %d%% de quienes lo probaron ya terminó sus %d niveles (la mitad, en %d día(s) o menos): el contenido se agota pronto. Agrega niveles o un modo que no se acabe.' % (round(100 * g['completaron']), g['escenas'], g['dias_a_completar'])))
            if g['exito'] < 0.12:
                recs.append(('reto', 'Casi nadie gana (%d%% de las sesiones): demasiado difícil para casi todos los arquetipos; suaviza el principio o da más pistas.' % round(100 * g['exito'])))
            elif g['exito'] > 0.88:
                recs.append(('reto', 'Casi todos ganan (%d%% de las sesiones): no hay reto; sube la dificultad o agrega capas.' % round(100 * g['exito'])))
            if g['sin_usar']:
                recs.append(('mecanicas', 'Mecánicas que ningún agente usó: %s (cobertura %d%%). ¿Se descubren?, ¿hacen falta?, ¿el tutorial las muestra? Ojo: los agentes solo usan las acciones que conocen sus políticas; si ninguna la emplea, puede ser una limitación de los bots y no del juego.' % (', '.join(g['sin_usar'][:5]), round(100 * (g['cobertura_mecanicas'] or 0)))))
            if g['invalidas'] >= 0.15:
                recs.append(('claridad', '%d%% de las acciones fueron inválidas: las reglas, los mensajes de error o los controles no se entienden a la primera.' % round(100 * g['invalidas'])))
            if g.get('concentracion') is not None and g['concentracion'] >= 0.7:
                recs.append(('variedad', 'Una sola acción («%s») es el %d%% de todo lo que hace el mundo: la dinámica se parece a repetir. ¿Qué otra decisión podría importar? Regla de la casa: cada juego se gana con una dinámica.' % (g['accion_dominante'], round(100 * g['concentracion']))))
            if g['acciones_min'] is not None and g['acciones_min'] < 1.5:
                recs.append(('dinamica', 'Solo %.1f decisiones por minuto: se pasa esperando. Regla de la casa: cada juego se gana con una dinámica; agrega decisiones o reduce las esperas.' % g['acciones_min']))
            r1m = med('retencion_1')
            if g['retencion_1'] is not None and r1m is not None and len(vivos) >= 3 and g['retencion_1'] < r1m - 0.15:
                recs.append(('retencion', 'Vuelven al día siguiente el %d%% (media del catálogo %d%%): ¿falta un gancho al terminar la primera partida?' % (round(100 * g['retencion_1']), round(100 * r1m))))
            if g['afinidad_ic90'] and g['afinidad_ic90'][1] - g['afinidad_ic90'][0] > 0.3:
                recs.append(('polaridad', 'Divide al mundo: lo aman %s y lo odian %s. Decide para quién es y refuerza eso.' % (
                    ', '.join('%s (%s)' % (x['nombre'], x['arquetipo']) for x in g['aman'][:2]), ', '.join('%s (%s)' % (x['nombre'], x['arquetipo']) for x in g['odian'][:2]))))
            if g['rabias'] >= 0.15:
                recs.append(('frustracion', 'En el %d%% de las sesiones alguien se fue con rabia (perdió muy pronto): revisa la primera derrota.' % round(100 * g['rabias'])))
        for tipo, txt in recs:
            out.append({'juego': jid, 'tipo': tipo, 'texto': txt})
    return out


def arquetipos_activos(estado, n=12):
    cuenta = {}
    for a in estado['agentes']:
        c = cuenta.setdefault(a['arquetipo'], {'arquetipo': a['arquetipo'], 'agentes': 0, 'vivos': 0})
        c['agentes'] += 1
        c['vivos'] += 1 if a['vive'] else 0
    return sorted(cuenta.values(), key=lambda c: (-c['vivos'], -c['agentes']))[:n]


def informe(raiz, estado, juegos, ciegos, cfg):
    a = analizar(estado, juegos, ciegos)
    recs = recomendaciones(a, cfg)
    vivos = [x for x in estado['agentes'] if x['vive']]
    gens = max((x['generacion'] for x in estado['agentes']), default=0)
    rank = sorted([g for g in a['por_juego'].values() if g.get('aprecio') is not None], key=lambda g: -g['aprecio'])
    datos = {'dia': estado['dia'], 'generacion_mundo': estado['generacion'], 'linaje_maximo': gens, 'agentes_total': len(estado['agentes']), 'vivos': len(vivos), 'nacimientos': estado['nacimientos'],
             'celdas_ocupadas': len(estado['archivo']), 'celdas_posibles': 4 * 4 * 4 * 3, 'arquetipos': arquetipos_activos(estado), 'juegos': a['por_juego'],
             'ranking': [g['id'] for g in rank], 'ciegos': a['ciegos'], 'recomendaciones': recs, 'diario': estado['diario'][-30:], 'semilla': estado['semilla']}
    return datos


def texto(datos):
    L = ['# Informe del mundo sim', '',
         'Día %d · generación %d · %d agentes en total (%d vivos) · %d nacimientos · %d de %d celdas de personalidad con una élite · linaje más largo: %d generaciones.' % (
             datos['dia'], datos['generacion_mundo'], datos['agentes_total'], datos['vivos'], datos['nacimientos'], datos['celdas_ocupadas'], datos['celdas_posibles'], datos['linaje_maximo']), '',
         '> Es una **señal** para mejorar los juegos, no una medición de personas: los agentes son arquetipos de conducta con un modelo de disfrute declarado (`mundo/config.json`).',
         '> Si algo sale mal aquí, es una pista de dónde mirar; si sale bien, solo significa que estos arquetipos no se trabaron.', '']
    if datos['ranking']:
        L += ['## Lo que el mundo prefiere (índice de aprecio, de más a menos)', '', '| Juego | Aprecio | Afinidad (IC 90 %) | Éxito | Vuelven +1 d | Vuelven +3 d | Dejan | Acc./min | Fricción |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |']
        for jid in datos['ranking']:
            g = datos['juegos'][jid]
            ic = '%.2f (%.2f‒%.2f)' % (g['afinidad'], g['afinidad_ic90'][0], g['afinidad_ic90'][1]) if g.get('afinidad_ic90') else ('%.2f' % g['afinidad'])
            pct = lambda x: '‒' if x is None else '%d %%' % round(100 * x)
            L.append('| %s v%s | %.2f | %s | %s | %s | %s | %s | %s | %s |' % (jid, g['version'], g['aprecio'], ic, pct(g['exito']), pct(g['retencion_1']), pct(g['retencion_3']), pct(g['abandono']),
                                                                             '‒' if g['acciones_min'] is None else '%.1f' % g['acciones_min'], pct(g['friccion'])))
        L.append('')
    if datos['recomendaciones']:
        L += ['## Qué mirar en cada juego', '']
        actual = None
        for r in datos['recomendaciones']:
            if r['juego'] != actual:
                actual = r['juego']
                L.append('**%s**' % actual)
            L.append('- _%s_ · %s' % (r['tipo'], r['texto']))
        L.append('')
    else:
        L += ['## Qué mirar en cada juego', '', 'Nada que destacar todavía.', '']
    if datos['ciegos']:
        L += ['## Juegos que el mundo no ve', '', 'Sin adaptador de bots no pueden jugarse aquí: %s. Hacerles su adaptador los mete al mundo.' % ', '.join(datos['ciegos']), '']
    L += ['## Arquetipos que viven hoy', '']
    for c in datos['arquetipos']:
        L.append('- %s: %d vivos (%d en total)' % (c['arquetipo'], c['vivos'], c['agentes']))
    L.append('')
    return '\n'.join(L)


def guardar_informe(raiz, datos):
    carpeta = pathlib.Path(raiz) / 'metricas' / 'mundo'
    carpeta.mkdir(parents=True, exist_ok=True)
    (carpeta / 'INFORME.json').write_text(json.dumps(datos, ensure_ascii=False, indent=1, sort_keys=True) + '\n', encoding='utf-8')
    (carpeta / 'INFORME.md').write_text(texto(datos), encoding='utf-8')
    return carpeta / 'INFORME.md'
