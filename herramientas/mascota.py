"""La mascota del Taller: la Gelatina con corona de cubitos y capa al viento («delirios de grandeza»).

Es la dirección C del estudio de marca del 18 de noviembre de 2026; Max eligió el 19 de noviembre la versión con la capa al viento. Aquí está dibujada
una sola vez, con los mismos trazos que el estudio, pero sin el temblor de contorno ni el grano (filtros SVG que se ven bien grandes, pesan y estorban en un
ícono de 16 px). herramientas/marca.py la usa para el logo del sitio y para el ícono; `python3 herramientas/marca.py` regenera marca/mascota.svg y marca/icono.svg.

Lo que la hace reconocible aunque cambien los colores: el molde (domo de base ancha), las cejas gruesas con el gesto de «voy a salvar al mundo», la sonrisa con un
diente, la corona con tres cubitos de gelatina (los juegos) y la capa rosa que le sale por el hombro. Dibujada con trazos propios."""
import math

INK = '#14251b'
ROSA = '#EE4F96'
AMBAR = '#F6AE1C'
VERDE = '#2FB36D'
CIELO = '#8EC9F5'
PIEL = '#46C88B'          # verde del cuerpo: un poco más vivo que el de la Gelatina simple
FONDO_ICONO = '#FFD95E'   # el amarillo de los rayos del avatar elegido

# Moldes de gelatina; hoy solo el «cono» (el primero). Cada molde nuevo sería un personaje nuevo.
CONO = dict(pts=[(-118, -170), (118, -170), (186, 112), (-186, 112)], radii=[84, 84, 44, 44], bulge=[22, 10, 34, 10], cara_y=-72, sep=60, top=-170)
CUBOS = [(-60, 78, 56, -8, AMBAR), (70, 66, 50, 12, ROSA), (150, 86, 44, -6, None)]     # un cubo por juego y un hueco punteado para el que viene


def _poligono_redondo(pts, radii, bulge):
    """Polígono de esquinas redondeadas; `bulge` curva cada lado hacia afuera (negativo = hacia adentro)."""
    n = len(pts)
    cx = sum(p[0] for p in pts) / n
    cy = sum(p[1] for p in pts) / n
    ins, outs = [], []
    for i, p in enumerate(pts):
        prev, nxt = pts[i - 1], pts[(i + 1) % n]
        r = radii[i]
        d1 = (prev[0] - p[0], prev[1] - p[1])
        l1 = math.hypot(*d1)
        d2 = (nxt[0] - p[0], nxt[1] - p[1])
        l2 = math.hypot(*d2)
        ins.append((p[0] + d1[0] / l1 * r, p[1] + d1[1] / l1 * r))
        outs.append((p[0] + d2[0] / l2 * r, p[1] + d2[1] / l2 * r))
    d = 'M%.1f %.1f' % outs[0]
    for i in range(n):
        j = (i + 1) % n
        a, b = outs[i], ins[j]
        mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
        ex, ey = b[0] - a[0], b[1] - a[1]
        el = math.hypot(ex, ey)
        nx, ny = ey / el, -ex / el
        if (mx - cx) * nx + (my - cy) * ny < 0:
            nx, ny = -nx, -ny
        k = bulge[i]
        d += ' Q%.1f %.1f %.1f %.1f' % (mx + nx * k, my + ny * k, b[0], b[1])
        d += ' Q%.1f %.1f %.1f %.1f' % (pts[j][0], pts[j][1], outs[j][0], outs[j][1])
    return d + 'Z'


def _ceja(x, y, ang_in, lado):
    """Ceja gruesa: `ang_in` baja (−) o sube (+) el extremo interior; lado −1 = izquierda, 1 = derecha."""
    ext = (x + lado * 27, y)
    inte = (x - lado * 27, y - ang_in)
    mid = ((ext[0] + inte[0]) / 2, (ext[1] + inte[1]) / 2)
    return '<path d="M%.1f %.1f Q%.1f %.1f %.1f %.1f" fill="none" stroke="%s" stroke-width="12" stroke-linecap="round"/>' % (inte[0], inte[1], mid[0], mid[1], ext[0], ext[1], INK)


def _ojo(x, y, rx, ry):
    return ('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="%s"/>' % (x, y, rx, ry, INK)
            + '<circle cx="%.1f" cy="%.1f" r="%.1f" fill="#fff"/>' % (x + rx * .28, y - ry * .32, rx * .36))


def _cara(cy, sep, uid):
    """La expresión «grandeza»: cejas hacia abajo y al centro, ojos desiguales, boca abierta con un diente."""
    L, R = -sep, sep
    m = cy + 52
    return (_ceja(L, cy - 52, -15, -1) + _ceja(R, cy - 52, -15, 1) + _ojo(L, cy, 17, 27) + _ojo(R, cy, 16, 20)
            + '<clipPath id="bc%s"><path d="M-46 %.1f L46 %.1f Q0 %.1f -46 %.1f Z"/></clipPath>' % (uid, m - 2, m - 2, m + 84, m - 2)
            + '<path d="M-46 %.1f L46 %.1f Q0 %.1f -46 %.1f Z" fill="%s" stroke="%s" stroke-width="7" stroke-linejoin="round"/>' % (m - 2, m - 2, m + 84, m - 2, INK, INK)
            + '<ellipse cx="0" cy="%.1f" rx="24" ry="14" fill="%s" clip-path="url(#bc%s)"/>' % (m + 40, ROSA, uid)
            + '<rect x="-20" y="%.1f" width="15" height="13" rx="3" fill="#fff"/>' % (m - 1))


def _cubos():
    out = []
    for x, y, s, rot, col in CUBOS:
        if col:
            out.append('<g transform="translate(%s %s) rotate(%s)"><rect x="%.1f" y="%.1f" width="%s" height="%s" rx="%.1f" fill="%s"/>'
                       '<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="%.1f" fill="#fff" opacity=".65"/></g>'
                       % (x, y, rot, -s / 2, -s / 2, s, s, s * .17, col, -s / 2 + s * .13, -s / 2 + s * .13, s * .34, s * .1, s * .05))
        else:
            out.append('<g transform="translate(%s %s) rotate(%s)"><rect x="%.1f" y="%.1f" width="%s" height="%s" rx="%.1f" fill="none" stroke="%s" stroke-width="5" '
                       'stroke-dasharray="10 8" opacity=".7"/></g>' % (x, y, rot, -s / 2, -s / 2, s, s, s * .17, INK))
    return ''.join(out)


def _capa():
    """Capa al viento: sale por detrás del hombro derecho, con dobladillo en picos y pliegues."""
    return ('<path d="M70 -128 C150 -178 262 -176 344 -118 Q356 -88 328 -70 Q350 -40 320 -20 Q326 12 292 24 Q288 56 252 56 Q234 78 202 68 Q188 84 170 80 '
            'C160 30 140 4 104 -8 Z" fill="%s" stroke="%s" stroke-width="8" stroke-linejoin="round"/>' % (ROSA, INK)
            + '<path d="M120 -134 C190 -150 262 -128 322 -88 C262 -70 206 -52 150 -22 Z" fill="%s" opacity=".16"/>' % INK
            + '<path d="M150 -60 C206 -58 258 -34 288 -6" fill="none" stroke="%s" stroke-width="5" opacity=".28" stroke-linecap="round"/>' % INK)


def _corona():
    """Corona dorada con tres cubitos de gelatina en las puntas (los juegos) y el broche que sujeta la capa."""
    def cubito(x, y, col, rot):
        return ('<g transform="translate(%s %s) rotate(%s)"><rect x="-13" y="-13" width="26" height="26" rx="5" fill="%s" stroke="%s" stroke-width="4"/>'
                '<rect x="-8" y="-8" width="9" height="4" rx="2" fill="#fff" opacity=".75"/></g>' % (x, y, rot, col, INK))
    corona = ('<g transform="translate(6 -176) rotate(7)"><path d="M-64 0 L-64 -52 L-34 -22 L0 -68 L34 -22 L64 -52 L64 0 Z" fill="%s" stroke="%s" stroke-width="8" stroke-linejoin="round"/>'
              % (AMBAR, INK)
              + '<rect x="-64" y="-12" width="128" height="14" fill="%s" opacity=".2"/>' % INK
              + cubito(-64, -66, VERDE, -10) + cubito(0, -82, ROSA, 6) + cubito(64, -66, CIELO, 12) + '</g>')
    broche = ('<path d="M102 -112 C150 -104 190 -86 224 -62" fill="none" stroke="%s" stroke-width="5" opacity=".3" stroke-linecap="round"/>' % INK
              + '<circle cx="104" cy="-112" r="13" fill="%s" stroke="%s" stroke-width="6"/>' % (AMBAR, INK))
    return corona + broche


def figura(uid='m'):
    """Los trazos de la mascota (sin <svg>): capa, cuerpo con cubos y brillos, contorno, cara y corona. `uid` evita choques de identificadores en una misma página."""
    d = _poligono_redondo(CONO['pts'], CONO['radii'], CONO['bulge'])
    top = CONO['top']
    return ('<defs><clipPath id="cp%s"><path d="%s"/></clipPath></defs>' % (uid, d)
            + _capa()
            + '<path d="%s" fill="%s"/>' % (d, PIEL)
            + '<g clip-path="url(#cp%s)">' % uid + _cubos()
            + '<path d="M118 %d Q66 -30 104 160 L260 160 L260 %d Z" fill="%s" opacity=".11"/>' % (top - 40, top - 40, INK)
            + '<path d="%s" fill="none" stroke="#fff" stroke-width="30" opacity=".5"/>' % d
            + '<path d="M-118 %d Q-120 %d -92 %d" fill="none" stroke="#fff" stroke-width="17" stroke-linecap="round" opacity=".9"/>' % (top + 112, top + 54, top + 30)
            + '<path d="M-134 %d Q-136 %d -128 %d" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".9"/>' % (top + 150, top + 138, top + 128)
            + '</g>'
            + '<path d="%s" fill="none" stroke="%s" stroke-width="9" stroke-linejoin="round"/>' % (d, INK)
            + _cara(CONO['cara_y'], CONO['sep'], uid)
            + _corona())
