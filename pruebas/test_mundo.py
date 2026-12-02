"""Pruebas del mundo sim (herramientas/mundo.py y herramientas/mundo_juega.js; contrato en motor/MUNDO.md).

Casi todo es puro (genomas, disfrute, vida diaria, generaciones, informe) y corre sin navegador con un `jugar` inventado. Una prueba de punta a punta usa un Chromium real contra
los juegos construidos; se omite sola donde no hay node y playwright (como en la integración continua)."""
import copy
import json
import os
import pathlib
import random
import shutil
import subprocess
import sys
import tempfile
import unittest

RAIZ = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / 'herramientas'))
import mundo as M  # noqa: E402

CFG = M.cargar_config(RAIZ)
JUEGOS = [{'id': 'g1', 'html': 'salida/g1/index.html', 'bots': 'x', 'familia': 'gusto_puzzle', 'genero': 'puzzle-fisico', 'version': '1.0.0'},
          {'id': 'g2', 'html': 'salida/g2/index.html', 'bots': 'y', 'familia': 'gusto_gestion', 'genero': 'gestion', 'version': '0.1.0'}]


def jugar_falso(trabajos):
    """Un navegador de mentira: el resultado depende solo de la semilla y de la habilidad del perfil, como en uno de verdad (determinista)."""
    res, decl = {}, {}
    for t in trabajos:
        r = random.Random('%s:%s' % (t['semilla'], t['html']))
        gana = r.random() < t['perfil']['habilidad']
        res[t['k']] = {'exito': gana, 'ms': 30000 if gana else 8000, 'pasos': 100, 'invalidas': 0 if gana else 6, 'violaciones': 0, 'errores': 0, 'acts': 40 if gana else 12, 'esp': 10,
                       'tipos': {'poner': 30, 'borrar': 10} if gana else {'poner': 12}, 'tope_ms': 120000, 'escena_n': 3 if t['html'].endswith('g1/index.html') else 1}
        decl[t['html']] = [['poner', ''], ['borrar', ''], ['esperar', '']]
    return res, {}, decl


def mundo_nuevo(semilla=7, n=8):
    tmp = tempfile.mkdtemp()
    e = M.crear(tmp, semilla, n)
    return tmp, e


class Genoma(unittest.TestCase):
    def test_rasgos_en_rango_y_arquetipos_ilimitados(self):
        rng = random.Random(1)
        nombres = set()
        for _ in range(300):
            g = M.genoma_al_azar(rng)
            self.assertEqual(set(g), set(M.RASGOS))
            self.assertTrue(all(0 <= v <= 1 for v in g.values()))
            nombres.add(M.arquetipo(g))
        self.assertGreater(len(nombres), 20)             # no hay una lista de arquetipos: salen del espacio continuo

    def test_cruce_y_mutacion_se_quedan_en_rango_y_son_deterministas(self):
        a, b = M.genoma_al_azar(random.Random(2)), M.genoma_al_azar(random.Random(3))
        h1 = M.cruzar_y_mutar(a, b, random.Random(9), CFG)
        h2 = M.cruzar_y_mutar(a, b, random.Random(9), CFG)
        self.assertEqual(h1, h2)
        self.assertTrue(all(0 <= v <= 1 for v in h1.values()))
        self.assertNotEqual(h1, a)

    def test_celdas_acotadas(self):
        rng = random.Random(4)
        celdas = {M.celda(M.genoma_al_azar(rng)) for _ in range(2000)}
        self.assertLessEqual(len(celdas), 4 * 4 * 4 * 3)
        self.assertGreater(len(celdas), 100)

    def test_un_agente_de_rasgos_medios_juega_como_una_persona(self):
        agente = {'genoma': {r: 0.5 for r in M.RASGOS}, 'juegos': {}}
        M._juego_de(agente, 'x')['dominio'] = 0.3
        self.assertAlmostEqual(M.habilidad(agente, 'x'), 0.5, places=3)      # la ancla «humano» de cada plantilla

    def test_habilidad_sube_con_planificar_y_con_lo_aprendido(self):
        base = {r: 0.5 for r in M.RASGOS}
        listo = dict(base, planificacion=0.95, punteria=0.95)
        torpe = dict(base, planificacion=0.05, punteria=0.05)
        ag = lambda g: {'genoma': g, 'juegos': {}}
        self.assertGreater(M.habilidad(ag(listo), 'x'), M.habilidad(ag(base), 'x'))
        self.assertLess(M.habilidad(ag(torpe), 'x'), M.habilidad(ag(base), 'x'))
        a = ag(base)
        antes = M.habilidad(a, 'x')
        M._juego_de(a, 'x')['dominio'] = 1.0
        self.assertGreater(M.habilidad(a, 'x'), antes)


class Disfrute(unittest.TestCase):
    def _sesion(self, exito=True, **kw):
        s = {'ms': 60000, 'acts': 30, 'tipos': {'a': 5, 'b': 5, 'c': 5}, 'exito': exito, 'invalidas': 0, 'tope_ms': 120000, 'exito_previo': 0.5, 'exito_reciente': 0.55, 'ref': 30.0}
        s.update(kw)
        return s

    def test_acotado_y_el_reto_se_mide_contra_la_tolerancia_de_cada_quien(self):
        g = {r: 0.5 for r in M.RASGOS}
        relajado, retador = dict(g, tolerancia_reto=0.1), dict(g, tolerancia_reto=0.9)
        a1, a2 = {'genoma': relajado, 'juegos': {}}, {'genoma': retador, 'juegos': {}}
        for a in (a1, a2):
            M._juego_de(a, 'x')['ult_exito'] = 0.9           # el juego les es fácil
        d1, _ = M.disfrute(a1, 'x', self._sesion(), CFG)
        d2, _ = M.disfrute(a2, 'x', self._sesion(), CFG)
        self.assertTrue(0 <= d1 <= 1 and 0 <= d2 <= 1)
        self.assertGreater(d2, d1 - 1e-9)                    # al retador un juego fácil lo entusiasma menos que al relajado... o igual

    def test_la_frustracion_resta_mas_a_los_impacientes(self):
        g = {r: 0.5 for r in M.RASGOS}
        pac, imp = dict(g, paciencia=0.95), dict(g, paciencia=0.05)
        malo = self._sesion(exito=False, ms=5000, invalidas=15, acts=15)
        ap, ai = {'genoma': pac, 'juegos': {}}, {'genoma': imp, 'juegos': {}}
        dp, _ = M.disfrute(ap, 'x', malo, CFG)
        di, _ = M.disfrute(ai, 'x', malo, CFG)
        self.assertGreater(dp, di)

    def test_actividad_relativa_al_propio_juego(self):
        g = {r: 0.5 for r in M.RASGOS}
        a = {'genoma': g, 'juegos': {}}
        _, p1 = M.disfrute(a, 'x', self._sesion(acts=30, ref=30.0), CFG)
        _, p2 = M.disfrute(a, 'y', self._sesion(acts=30, ref=3000.0), CFG)
        self.assertGreater(p1['actividad'], p2['actividad'])


class Sesiones(unittest.TestCase):
    def test_ganar_en_un_juego_por_niveles_sube_y_el_ultimo_cuenta_como_completado(self):
        a = {'genoma': {r: 0.5 for r in M.RASGOS}, 'juegos': {}}
        res = {'exito': True, 'ms': 10000, 'acts': 10, 'tipos': {'x': 10}, 'invalidas': 0, 'escena_n': 3, 'tope_ms': 100000}
        for i in range(4):
            M.aplicar_sesion(a, 'j', res, 1, CFG, random.Random(i), 10.0)
        jg = a['juegos']['j']
        self.assertEqual(jg['nivel'], 2)
        self.assertEqual(jg['completos'], 2)
        self.assertEqual(jg['sesiones'], 4)

    def test_quien_la_pasa_mal_abandona_el_juego_un_tiempo(self):
        g = {r: 0.5 for r in M.RASGOS}
        g['paciencia'] = 0.1
        a = {'genoma': g, 'juegos': {}}
        mala = {'exito': False, 'ms': 3000, 'acts': 4, 'tipos': {'x': 4}, 'invalidas': 8, 'escena_n': 1, 'tope_ms': 100000}
        evs = [M.aplicar_sesion(a, 'j', mala, 1, CFG, random.Random(i), 10.0)[2] for i in range(4)]
        self.assertIn('abandona', evs)
        self.assertGreater(a['juegos']['j']['enfriar_hasta'], 1)


class Vida(unittest.TestCase):
    def test_un_dia_sim_y_determinismo(self):
        t1, e1 = mundo_nuevo()
        t2, e2 = mundo_nuevo()
        for e in (e1, e2):
            for _ in range(3):
                M.vivir_dia(RAIZ, e, CFG, JUEGOS, jugar=jugar_falso)
        self.assertEqual(json.dumps(e1, sort_keys=True), json.dumps(e2, sort_keys=True))
        self.assertEqual(e1['dia'], 3)
        self.assertGreater(sum(d['sesiones'] for d in e1['diario']), 10)

    def test_la_semilla_cambia_al_mundo(self):
        _, e1 = mundo_nuevo(1)
        _, e2 = mundo_nuevo(2)
        self.assertNotEqual([a['genoma'] for a in e1['agentes']], [a['genoma'] for a in e2['agentes']])

    def test_generaciones_reproduccion_archivo_y_tope(self):
        _, e = mundo_nuevo(11, 10)
        cfg = copy.deepcopy(CFG)
        cfg['max_poblacion'] = 14
        for _ in range(12):
            M.vivir_dia(RAIZ, e, cfg, JUEGOS, jugar=jugar_falso)
        self.assertGreaterEqual(e['generacion'], 2)
        self.assertGreater(e['nacimientos'], 0)
        hijos = [a for a in e['agentes'] if a['padres']]
        self.assertTrue(hijos)
        self.assertTrue(all(h['generacion'] >= 1 for h in hijos))
        self.assertLessEqual(sum(1 for a in e['agentes'] if a['vive']), cfg['max_poblacion'])
        self.assertGreater(len(e['archivo']), 0)
        self.assertEqual(len({a['id'] for a in e['agentes']}), len(e['agentes']))                 # ids únicos
        self.assertEqual(len({a['nombre'] for a in e['agentes']}), len(e['agentes']))             # y nombres propios únicos

    def test_juegos_sin_resultado_no_rompen_el_dia(self):
        _, e = mundo_nuevo()
        r = M.vivir_dia(RAIZ, e, CFG, JUEGOS, jugar=lambda trabajos: ({t['k']: {'fallo': 'x'} for t in trabajos}, {}, {}))
        self.assertEqual(r['sesiones'], 0)
        self.assertEqual(e['dia'], 1)

    def test_el_estado_se_guarda_y_se_recarga_igual(self):
        tmp, e = mundo_nuevo()
        M.vivir_dia(tmp, e, CFG, JUEGOS, jugar=jugar_falso)
        M.guardar(tmp, e)
        self.assertEqual(M.cargar(tmp), json.loads(json.dumps(e)))
        with self.assertRaises(M.ErrorMundo):
            M.cargar(tempfile.mkdtemp())


class Informe(unittest.TestCase):
    def _mundo_vivido(self, dias=8):
        tmp, e = mundo_nuevo(5, 12)
        for _ in range(dias):
            M.vivir_dia(tmp, e, CFG, JUEGOS, jugar=jugar_falso)
        return tmp, e

    def test_informe_completo_y_honesto(self):
        tmp, e = self._mundo_vivido()
        datos = M.informe(tmp, e, JUEGOS, ['sin-adaptador'], CFG)
        self.assertEqual(set(datos['juegos']), {'g1', 'g2'})
        self.assertEqual(datos['ciegos'], ['sin-adaptador'])
        for g in datos['juegos'].values():
            self.assertTrue(0 <= g['exito'] <= 1)
            self.assertTrue(0 <= g['aprecio'] <= 1)
            self.assertEqual(g['accion_dominante'], 'poner')
        txt = M.texto(datos)
        self.assertIn('señal', txt)                       # la advertencia de que no mide personas
        self.assertIn('sin-adaptador', txt)               # los juegos que el mundo no ve se dicen
        ruta = M.guardar_informe(tmp, datos)
        self.assertTrue(ruta.exists())
        self.assertEqual(json.loads((pathlib.Path(tmp) / 'metricas' / 'mundo' / 'INFORME.json').read_text(encoding='utf-8'))['dia'], e['dia'])

    def test_con_pocos_datos_no_concluye(self):
        tmp, e = mundo_nuevo(5, 3)
        M.vivir_dia(tmp, e, CFG, JUEGOS, jugar=jugar_falso)
        recs = M.recomendaciones(M.analizar(e, JUEGOS))
        self.assertTrue(recs)
        self.assertTrue(all(r['tipo'] == 'dato' for r in recs))

    def test_las_recomendaciones_dicen_que_numero_las_disparo(self):
        tmp, e = self._mundo_vivido(10)
        a = M.analizar(e, JUEGOS)
        a['por_juego']['g1'].update({'exito': 0.97, 'concentracion': 0.9, 'accion_dominante': 'batir', 'invalidas': 0.3, 'agentes': 20, 'sesiones': 80})
        textos = ' '.join(r['texto'] for r in M.recomendaciones(a) if r['juego'] == 'g1')
        self.assertIn('97%', textos)
        self.assertIn('batir', textos)
        self.assertIn('30%', textos)

    def test_describir_lados_de_rasgos(self):
        self.assertIn('Distraído', M.describir_lado('atencion', False))
        self.assertIn('Atento', M.describir_lado('atencion', True))
        self.assertIn('gustan', M.describir_lado('gusto_puzzle', True))


@unittest.skipUnless(shutil.which('node') and (RAIZ / 'salida' / 'arena-gelatina' / 'index.html').exists() and subprocess.run(
    ['node', '-e', "require('playwright')"], capture_output=True, env=dict(os.environ, NODE_PATH=os.environ.get('NODE_PATH', '/opt/npm-tools/node_modules'))).returncode == 0,
    'sin node, playwright o juegos construidos')
class ConNavegador(unittest.TestCase):
    def test_sesiones_reales_deterministas_y_con_personalidad(self):
        os.environ.setdefault('NODE_PATH', '/opt/npm-tools/node_modules')
        html = str(RAIZ / 'salida' / 'arena-gelatina' / 'index.html')
        bots = str(RAIZ / 'plantillas' / 'arena' / 'bots.js')
        listo = {'ritmo': 1, 'atencion': 0.95, 'habilidad': 0.95, 'planificacion': 0.9, 'punteria': 1, 'temblor': 0.4}
        torpe = {'ritmo': 1, 'atencion': 0.2, 'habilidad': 0.05, 'planificacion': 0.1, 'punteria': 0.6, 'temblor': 2.4}
        trabajos = [{'k': 'a', 'html': html, 'bots': bots, 'semilla': 1234, 'perfil': listo}, {'k': 'b', 'html': html, 'bots': bots, 'semilla': 1234, 'perfil': listo},
                    {'k': 'c', 'html': html, 'bots': bots, 'semilla': 1234, 'perfil': torpe}]
        res, errores, decl = M.jugar_en_navegador(RAIZ, trabajos, 2)
        self.assertEqual(res['a'], res['b'])                          # misma semilla y misma personalidad: mismo resultado
        self.assertNotEqual((res['a']['acts'], res['a']['esp']), (res['c']['acts'], res['c']['esp']))   # otra personalidad: otra conducta
        self.assertFalse(errores)
        self.assertTrue(any(t == 'poner' for t, _ in decl[html]))


if __name__ == '__main__':
    unittest.main()
