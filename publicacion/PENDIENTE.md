# Estado de la fábrica

Lo escribe `python3 fabrica.py ciclo`. No contiene claves; las únicas fechas son las del calendario aprobado (sección «Autonomía»). Lo que sale en el libro está en `publicacion/libro.jsonl`.

## arena-gelatina (v0.1.0)

- Novedad: distinto
- **Listo para aprobar** (3 acciones pendientes: bluesky, indexnow, sitio-propio).
  Lee el plan con `python3 fabrica.py publicar arena-gelatina` y, si está bien: `python3 fabrica.py publicar arena-gelatina --ejecutar --aprobar 928c4b61b9cdabf3`

## canales-gelatina (v0.2.0)

- Novedad: distinto — Riesgo «alto» de ser visto como clon de un juego de fuera (Mini Motorways, Mini Metro): no se envía a portales.
- **Listo para aprobar** (3 acciones pendientes: bluesky, indexnow, sitio-propio).
  Lee el plan con `python3 fabrica.py publicar canales-gelatina` y, si está bien: `python3 fabrica.py publicar canales-gelatina --ejecutar --aprobar cee8ee24321cd3eb`

## colonia-gelatina (v0.2.0)

- Novedad: distinto
- **Listo para aprobar** (3 acciones pendientes: bluesky, indexnow, sitio-propio).
  Lee el plan con `python3 fabrica.py publicar colonia-gelatina` y, si está bien: `python3 fabrica.py publicar colonia-gelatina --ejecutar --aprobar 3c48b428f67a4f24`

## compas-gelatina (v1.0.0)

- Novedad: distinto
- **Listo para aprobar** (1 acciones pendientes: sitio-propio).
  Lee el plan con `python3 fabrica.py publicar compas-gelatina` y, si está bien: `python3 fabrica.py publicar compas-gelatina --ejecutar --aprobar e2e5a41567659b2f`

## guerreros-gelatina (v1.4.0)

- Novedad: distinto
- **Listo para aprobar** (1 acciones pendientes: sitio-propio).
  Lee el plan con `python3 fabrica.py publicar guerreros-gelatina` y, si está bien: `python3 fabrica.py publicar guerreros-gelatina --ejecutar --aprobar 93f62cb7c0041555`

## rebote-gelatina (v1.0.0)

- Novedad: distinto
- **Listo para aprobar** (2 acciones pendientes: indexnow, sitio-propio).
  Lee el plan con `python3 fabrica.py publicar rebote-gelatina` y, si está bien: `python3 fabrica.py publicar rebote-gelatina --ejecutar --aprobar 52d9cad7eefb0d43`

## torre-gelatina (v1.1.0)

- Novedad: distinto — Riesgo «alto» de ser visto como clon de un juego de fuera (Stack): no se envía a portales.
- **Listo para aprobar** (3 acciones pendientes: bluesky, indexnow, sitio-propio).
  Lee el plan con `python3 fabrica.py publicar torre-gelatina` y, si está bien: `python3 fabrica.py publicar torre-gelatina --ejecutar --aprobar bb91f19393ed9f70`

## Qué construir después

- No hay ninguna métrica registrada. La fuente automática es Cloudflare Web Analytics (ver LEEME-DUENO.md, «Medir visitas»); lo demás se anota con `python3 fabrica.py metricas anotar`.

**Todavía no hay datos para decidir por métricas.** Hacen falta al menos 2 juegos con 3 semanas completas y 200 vistas del juego; mientras tanto el rumbo se elige explorando: lo que más se aleja de lo que ya hay, con menos riesgo de clon y menor costo.

Evidencia por juego (semanas completas, últimas 8):
- `arena-gelatina`: 0 semana(s), 0 vistas del juego, 0 de la ficha → sin datos todavía
- `canales-gelatina`: 0 semana(s), 0 vistas del juego, 0 de la ficha → sin datos todavía
- `colonia-gelatina`: 0 semana(s), 0 vistas del juego, 0 de la ficha → sin datos todavía
- `compas-gelatina`: 0 semana(s), 0 vistas del juego, 0 de la ficha → sin datos todavía
- `guerreros-gelatina`: 0 semana(s), 0 vistas del juego, 0 de la ficha → sin datos todavía
- `rebote-gelatina`: 0 semana(s), 0 vistas del juego, 0 de la ficha → sin datos todavía
- `torre-gelatina`: 0 semana(s), 0 vistas del juego, 0 de la ficha → sin datos todavía

Recomendación, en orden:
1. `rebanada` · Rebanada (corta con el tiempo detenido y mira cómo cae todo) · puntaje 0.82 · riesgo de clon medio · costo alto
   Por qué: género «tiro-arcade» no se ha probado; verbo «cortar» no se ha probado; objetivo «puntaje-maximo»: ×1.00 con 1 observación(es). Crearla: `python3 fabrica.py nueva-plantilla NOMBRE --genero tiro-arcade --verbo cortar --objetivo puntaje-maximo`
2. `muralla` · Muralla (defensa de torres de una pantalla) · puntaje 0.63 · riesgo de clon alto · costo alto
   Por qué: género «defensa-torres» no se ha probado; verbo «colocar»: ×1.00 con 1 observación(es); objetivo «sobrevivir»: ×1.00 con 1 observación(es). Crearla: `python3 fabrica.py nueva-plantilla NOMBRE --genero defensa-torres --verbo colocar --objetivo sobrevivir`

En espera (algo que solo una persona puede resolver):
- `trazos`: Revisión del contenido en chino por una persona hablante nativa: sin ella el juego no debe salir.

Excluidas: `arena`, `compas`, `colonia`, `rebote`, `canales` (detalle: `python3 fabrica.py rumbo --detalle`).

Recomendar no es lanzar: un juego nuevo sigue sujeto a la revisión de novedad, a la pausa entre lanzamientos y a tu aprobación con la huella.

## Motor: calidad y qué sigue

Techo del motor hoy: nivel 6 de 6. Mejor juego publicado: nivel 5. Pruebas del motor: al día.

Niveles: 1 Base · 2 Con sonido · 3 Con jugo y accesible · 4 Con música · 5 Con marca · 6 Con retos

- arena-gelatina: nivel 2 (Con sonido) — falta: Módulo «accesible»: menos movimiento, alto contraste y anuncios para lector de pantalla (declarado en «motor» y llamado por el código del juego).
- canales-gelatina: nivel 2 (Con sonido) — falta: Módulo «accesible»: menos movimiento, alto contraste y anuncios para lector de pantalla (declarado en «motor» y llamado por el código del juego).
- colonia-gelatina: nivel 2 (Con sonido) — falta: Módulo «accesible»: menos movimiento, alto contraste y anuncios para lector de pantalla (declarado en «motor» y llamado por el código del juego).
- compas-gelatina: nivel 5 (Con marca) — falta: Módulo «retos»: reto diario con la misma semilla para todos y un texto corto para compartir el resultado (declarado en «motor» y llamado por el código del juego).
- guerreros-gelatina: nivel 2 (Con sonido) — falta: Módulo «accesible»: menos movimiento, alto contraste y anuncios para lector de pantalla (declarado en «motor» y llamado por el código del juego).
- rebote-gelatina: nivel 5 (Con marca) — falta: Módulo «retos»: reto diario con la misma semilla para todos y un texto corto para compartir el resultado (declarado en «motor» y llamado por el código del juego).
- torre-gelatina: nivel 2 (Con sonido) — falta: Módulo «accesible»: menos movimiento, alto contraste y anuncios para lector de pantalla (declarado en «motor» y llamado por el código del juego).

Lo que sigue para el motor:
1. Subir «canales-gelatina» al nivel 6 (hoy 2) — Puede salir en crudo por la excepción del dueño (politica.json → ritmo.excepcion) y subirse después; cambiar su versión antes de que salga obliga a volver a pasar los bots. Primero falta: Módulo «accesible»: menos movimiento, alto contraste y anuncios para lector de pantalla (declarado en «motor» y llamado por el código del juego).
2. Subir «colonia-gelatina» al nivel 6 (hoy 2) — Puede salir en crudo por la excepción del dueño (politica.json → ritmo.excepcion) y subirse después; cambiar su versión antes de que salga obliga a volver a pasar los bots. Primero falta: Módulo «accesible»: menos movimiento, alto contraste y anuncios para lector de pantalla (declarado en «motor» y llamado por el código del juego).
3. Actualizar «arena-gelatina» del nivel 2 al 6 — Una versión nueva con lo que le falta (accesible, efectos, musica, marca, retos) mejora el juego y da una novedad que anunciar.
4. Actualizar «compas-gelatina» del nivel 5 al 6 — Una versión nueva con lo que le falta (retos) mejora el juego y da una novedad que anunciar.
5. Actualizar «guerreros-gelatina» del nivel 2 al 6 — Una versión nueva con lo que le falta (accesible, efectos, musica, marca, retos) mejora el juego y da una novedad que anunciar.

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

- **Contenido aprobado por salir:** hasta el 2027-01-07 (10 días). Cuando se acabe, el calendario se detiene hasta que Max apruebe un lote nuevo.
- La reserva perenne aprobada tiene 11 publicación(es); ya cuentan en los días de arriba.
- Espera su aprobación el plan de «arena-gelatina» (huella 928c4b61b9cdabf3).
- Espera su aprobación el plan de «canales-gelatina» (huella cee8ee24321cd3eb).
- Espera su aprobación el plan de «colonia-gelatina» (huella 3c48b428f67a4f24).
- Espera su aprobación el plan de «compas-gelatina» (huella e2e5a41567659b2f).
- Espera su aprobación el plan de «guerreros-gelatina» (huella 93f62cb7c0041555).
- Espera su aprobación el plan de «rebote-gelatina» (huella 52d9cad7eefb0d43).
- Espera su aprobación el plan de «torre-gelatina» (huella bb91f19393ed9f70).
- Pasos del ciclo que corren sin Max: 21 de 26 (81 %).
- Toques de Max por mes (estimado del inventario, no medido): 3.8; de ellos evitables: 2. Con todas las reglas (las autorizadas y las propuestas) bajarían a 2.05; si solo se construye lo automatizable, a 3.8.
- «f-metricas-cloudflare» no corre solo todavía: falta «u-token-analitica».
- Detalle, reglas que Max podría autorizar y lo que solo él puede hacer: `python3 fabrica.py autonomia`.

## Bluesky: qué ha funcionado

36 publicación(es) medida(s). Puntaje = likes + 3 × reposts + 2 × respuestas + 2 × citas.

- Más movida: «guerreros-gelatina:1.4.0:bluesky:post» (sin formato, ?) → 3 (3 likes, 0 reposts, 0 respuestas, 0 citas, a 72 h)
- Más movida: «sabado-1» (elige-uno, en) → 1 (1 likes, 0 reposts, 0 respuestas, 0 citas, a 72 h)
- Más movida: «antes-despues» (antes-despues, es) → 0 (0 likes, 0 reposts, 0 respuestas, 0 citas, a 72 h)

Por formato (promedio de puntaje, publicaciones):
- sin formato: 1.0 (3)
- elige-uno: 0.3 (3)
- antes-despues: 0.0 (3)
- autoironia: 0.0 (1)
- comparacion: 0.0 (3)
- dato: 0.0 (6)
- humor: 0.0 (2)
- marca: 0.0 (1)
- parodia: 0.0 (2)
- personaje: 0.0 (4)
- pregunta: 0.0 (7)
- tendencia: 0.0 (1)

Por idioma (promedio de puntaje, publicaciones):
- ?: 1.0 (3)
- en: 0.2 (6)
- es: 0.0 (27)

Una diferencia pequeña entre formatos no demuestra nada con tan pocas publicaciones: sirve para decidir qué probar más, no para descartar lo demás.

Canales y qué hace cada uno solo: `difusion/MAPA.md`. Canales activos hoy: sitio-propio, indexnow, bluesky.
