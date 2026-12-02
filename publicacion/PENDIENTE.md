# Estado de la fábrica

Lo escribe `python3 fabrica.py ciclo`. No contiene claves; las únicas fechas son las del calendario aprobado (sección «Autonomía»). Lo que sale en el libro está en `publicacion/libro.jsonl`.

## Betas (prototipos para probar con bots; no se publican)

- `arena-gelatina` (v0.1.0): `python3 fabrica.py bots arena-gelatina`

## compas-gelatina (v1.0.0)

- Novedad: distinto
- **Listo para aprobar** (1 acciones pendientes: sitio-propio).
  Lee el plan con `python3 fabrica.py publicar compas-gelatina` y, si está bien: `python3 fabrica.py publicar compas-gelatina --ejecutar --aprobar 0ebe42bc76dc65bc`

## guerreros-gelatina (v1.4.0)

- Novedad: distinto
- **Listo para aprobar** (1 acciones pendientes: sitio-propio).
  Lee el plan con `python3 fabrica.py publicar guerreros-gelatina` y, si está bien: `python3 fabrica.py publicar guerreros-gelatina --ejecutar --aprobar 3d412abef3ca6139`

## rebote-gelatina (v1.0.0)

- Novedad: distinto
- **Listo para aprobar** (3 acciones pendientes: bluesky, indexnow, sitio-propio).
  Lee el plan con `python3 fabrica.py publicar rebote-gelatina` y, si está bien: `python3 fabrica.py publicar rebote-gelatina --ejecutar --aprobar cd597a1fa73a9cc3`

## torre-gelatina (v1.1.0)

- Novedad: distinto — Riesgo «alto» de ser visto como clon de un juego de fuera (Stack): no se envía a portales.
- **Bloqueado:**
  - ritmo: el último lanzamiento fue el 2026-12-01; la política pide al menos 14 días entre juegos nuevos

## Qué construir después

- No hay ninguna métrica registrada. La fuente automática es Cloudflare Web Analytics (ver LEEME-DUENO.md, «Medir visitas»); lo demás se anota con `python3 fabrica.py metricas anotar`.

**Todavía no hay datos para decidir por métricas.** Hacen falta al menos 2 juegos con 3 semanas completas y 200 vistas del juego; mientras tanto el rumbo se elige explorando: lo que más se aleja de lo que ya hay, con menos riesgo de clon y menor costo.

Evidencia por juego (semanas completas, últimas 8):
- `compas-gelatina`: 0 semana(s), 0 vistas del juego, 0 de la ficha → sin datos todavía
- `guerreros-gelatina`: 0 semana(s), 0 vistas del juego, 0 de la ficha → sin datos todavía
- `rebote-gelatina`: 0 semana(s), 0 vistas del juego, 0 de la ficha → sin datos todavía
- `torre-gelatina`: 0 semana(s), 0 vistas del juego, 0 de la ficha → sin datos todavía

Recomendación, en orden:
1. `arena` · Arena (sandbox de materiales que caen) · puntaje 1.01 · riesgo de clon medio · costo medio
   Beta: `arena-gelatina` (prototipo que no se publica) · 1 escena(s) probadas con bots: sin banderas
   Por qué: género «sandbox-creativo» no se ha probado; verbo «dibujar» no se ha probado; objetivo «descubrir» no se ha probado. Ya existe la beta; falta pulirla y promoverla a juego (publicarla sigue necesitando tu aprobación con la huella).
2. `colonia` · Colonia (incremental con decisiones) · puntaje 1.00 · riesgo de clon medio · costo medio
   Por qué: género «idle-incremental» no se ha probado; verbo «elegir» no se ha probado; objetivo «construir-algo» no se ha probado. Crearla: `python3 fabrica.py nueva-plantilla NOMBRE --genero idle-incremental --verbo elegir --objetivo construir-algo`
3. `canales` · Canales (trazado de caminos con gelatina) · puntaje 0.65 · riesgo de clon alto · costo alto
   Por qué: género «gestion» no se ha probado; verbo «conectar» no se ha probado; objetivo «sobrevivir» no se ha probado. Crearla: `python3 fabrica.py nueva-plantilla NOMBRE --genero gestion --verbo conectar --objetivo sobrevivir`

En espera (algo que solo una persona puede resolver):
- `trazos`: Revisión del contenido en chino por una persona hablante nativa: sin ella el juego no debe salir.

Excluidas: `compas`, `rebote` (detalle: `python3 fabrica.py rumbo --detalle`).

Recomendar no es lanzar: un juego nuevo sigue sujeto a la revisión de novedad, a la pausa entre lanzamientos y a tu aprobación con la huella.

## Motor: calidad y qué sigue

Techo del motor hoy: nivel 5 de 5. Mejor juego publicado: nivel 5. Pruebas del motor: al día.

Niveles: 1 Base · 2 Con sonido · 3 Con jugo y accesible · 4 Con música · 5 Con marca

- compas-gelatina: nivel 5 (Con marca)
- guerreros-gelatina: nivel 2 (Con sonido) — falta: Módulo «accesible»: menos movimiento, alto contraste y anuncios para lector de pantalla (declarado en «motor» y llamado por el código del juego).
- rebote-gelatina: nivel 5 (Con marca)
- torre-gelatina: nivel 2 (Con sonido) — falta: Módulo «accesible»: menos movimiento, alto contraste y anuncios para lector de pantalla (declarado en «motor» y llamado por el código del juego).

Lo que sigue para el motor:
1. Abrir el nivel 6: construir «retos» — El mejor juego publicado ya está en el techo (5); el siguiente no tendría cómo mejorar. Da una razón para volver mañana y un resultado que se puede publicar sin cuenta ni servidor (GGX.rng ya existe).
2. Actualizar «guerreros-gelatina» del nivel 2 al 5 — Una versión nueva con lo que le falta (accesible, efectos, musica, marca) mejora el juego y da una novedad que anunciar.

## Monetización: qué falta para cobrar

Hoy no se muestra ningún anuncio ni se cobra nada: todas las rutas están apagadas.

### Portales con revenue share (apagada)
- Listo: módulo «anuncios» v1.0.0 con 25 pruebas del motor vigentes
- Listo: juegos con anuncios en cortes naturales: compas-gelatina
- Listo: SDK confirmado en la documentación del portal: crazygames
- Listo: paquete de envío a CrazyGames (ficha, tres portadas y dos videos de vista previa): compas-gelatina (salida/compas-gelatina/kit/ficha-crazygames.md)
- Falta (dueño): crear la cuenta de desarrollador del portal (primero CrazyGames) y fijar cómo cobrar; el portal pide los datos de pago antes de recibir un juego
- Falta (dueño): subir el zip de la versión para portal, las portadas y los videos ya preparados y pegar los textos de la ficha (el zip lo mando por el chat; se rearma con `python3 fabrica.py monetizar variantes ID crazygames`)

### AdSense en el sitio propio (apagada)
- Listo: módulo «anuncios» v1.0.0 con 25 pruebas del motor vigentes
- Listo: juegos con anuncios en cortes naturales: compas-gelatina
- Listo: analítica de visitas activa (Cloudflare Web Analytics)
- Falta (dueño): un dominio propio: hoy el sitio vive en taller-gelatina.pages.dev, y los reportes de editores indican que AdSense no aprueba subdominios gratuitos
- Falta (dueño): cuenta de AdSense aprobada para ese dominio, la solicitud aparte de «H5 Games Ads» y el identificador pub-… en publicacion/sitio.json
- Falta (dueño): configurar en la cuenta de AdSense el mensaje de consentimiento (obligatorio para tráfico del EEE, el Reino Unido y Suiza) y marcar consentimiento_listo en la política

### Donaciones y pago libre (apagada)
- Listo: el botón de apoyo ya existe en el motor y se muestra solo cuando hay enlace
- Falta (dueño): crear la cuenta en un servicio de propinas o pago libre y darme el enlace (lo pongo en `apoyo_url` de cada juego y se publica cada juego con tu aprobación)

### Cuentas con la fórmula (supuestos en monetizacion/politica.json)

| Sesiones por día | eCPM supuesto | Por mes (US$) | Días para juntar 50 (el pago mínimo más bajo de los portales) |
|---|---|---|---|
| 100 | US$2 | 8.40 | 179 |
| 100 | US$5 | 21.00 | 71 |
| 1,000 | US$2 | 84.00 | 18 |
| 1,000 | US$5 | 210.00 | 7 |
| 10,000 | US$2 | 840.00 | 2 |
| 10,000 | US$5 | 2,100.00 | 1 |


## Autonomía: cuánto corre la fábrica sin Max

- **Contenido aprobado por salir:** hasta el 2027-01-07 (36 días). Cuando se acabe, el calendario se detiene hasta que Max apruebe un lote nuevo.
- La reserva perenne aprobada tiene 24 publicación(es); ya cuentan en los días de arriba.
- Espera su aprobación el plan de «compas-gelatina» (huella 0ebe42bc76dc65bc).
- Espera su aprobación el plan de «guerreros-gelatina» (huella 3d412abef3ca6139).
- Espera su aprobación el plan de «rebote-gelatina» (huella cd597a1fa73a9cc3).
- Pasos del ciclo que corren sin Max: 20 de 26 (77 %).
- Toques de Max por mes (estimado del inventario, no medido): 3.8; de ellos evitables: 2. Con todas las reglas (las autorizadas y las propuestas) bajarían a 2.05; si solo se construye lo automatizable, a 3.8.
- «f-metricas-cloudflare» no corre solo todavía: falta «u-token-analitica».
- «f-reserva-perenne» no corre solo todavía: falta «u-aprobar-reserva».
- Detalle, reglas que Max podría autorizar y lo que solo él puede hacer: `python3 fabrica.py autonomia`.

## Bluesky: qué ha funcionado

8 publicación(es) medida(s). Puntaje = likes + 3 × reposts + 2 × respuestas + 2 × citas.

- Más movida: «guerreros-gelatina:1.4.0:bluesky:post» (sin formato, ?) → 3 (3 likes, 0 reposts, 0 respuestas, 0 citas, a 72 h)
- Más movida: «sabado-1» (elige-uno, en) → 1 (1 likes, 0 reposts, 0 respuestas, 0 citas, a 72 h)
- Más movida: «antes-despues» (antes-despues, es) → 0 (0 likes, 0 reposts, 0 respuestas, 0 citas, a 72 h)

Por formato (promedio de puntaje, publicaciones):
- sin formato: 3.0 (1)
- elige-uno: 1.0 (1)
- antes-despues: 0.0 (1)
- comparacion: 0.0 (1)
- parodia: 0.0 (1)
- personaje: 0.0 (2)
- tendencia: 0.0 (1)

Por idioma (promedio de puntaje, publicaciones):
- ?: 3.0 (1)
- en: 0.5 (2)
- es: 0.0 (5)

Una diferencia pequeña entre formatos no demuestra nada con tan pocas publicaciones: sirve para decidir qué probar más, no para descartar lo demás.

Canales y qué hace cada uno solo: `difusion/MAPA.md`. Canales activos hoy: sitio-propio, indexnow, bluesky.
