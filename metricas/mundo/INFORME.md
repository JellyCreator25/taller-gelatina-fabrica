# Informe del mundo sim

Día 40 · generación 8 · 84 agentes en total (24 vivos) · 72 nacimientos · 57 de 192 celdas de personalidad con una élite · linaje más largo: 6 generaciones.

> Es una **señal** para mejorar los juegos, no una medición de personas: los agentes son arquetipos de conducta con un modelo de disfrute declarado (`mundo/config.json`).
> Si algo sale mal aquí, es una pista de dónde mirar; si sale bien, solo significa que estos arquetipos no se trabaron.

## Lo que el mundo prefiere (índice de aprecio, de más a menos)

| Juego | Aprecio | Afinidad (IC 90 %) | Éxito | Vuelven +1 d | Vuelven +3 d | Dejan | Acc./min | Fricción |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| colonia-gelatina v0.1.0 | 0.73 | 0.53 (0.52‒0.55) | 100 % | 87 % | 74 % | 12 % | 40.2 | 0 % |
| arena-gelatina v0.1.0 | 0.70 | 0.48 (0.46‒0.49) | 81 % | 83 % | 65 % | 26 % | 317.7 | 0 % |
| rebote-gelatina v1.0.0 | 0.69 | 0.47 (0.45‒0.49) | 89 % | 86 % | 69 % | 29 % | 21.6 | 4 % |
| canales-gelatina v0.2.0 | 0.44 | 0.28 (0.25‒0.31) | 20 % | 72 % | 56 % | 64 % | 11.9 | 62 % |

## Qué mirar en cada juego

**arena-gelatina**
- _variedad_ · Una sola acción («poner») es el 98% de todo lo que hace el mundo: la dinámica se parece a repetir. ¿Qué otra decisión podría importar? Regla de la casa: cada juego se gana con una dinámica.
**canales-gelatina**
- _abandono_ · 64% de quienes lo probaron (43 de 67) acabaron dejándolo. Lo dejan sobre todo quienes son «Improvisador» (r = +0.53 entre ese rasgo y la afinidad). Mira los primeros minutos y la curva de dificultad.
- _mecanicas_ · Mecánicas que ningún agente usó: palanca (cobertura 83%). ¿Se descubren?, ¿hacen falta?, ¿el tutorial las muestra? Ojo: los agentes solo usan las acciones que conocen sus políticas; si ninguna la emplea, puede ser una limitación de los bots y no del juego.
- _claridad_ · 42% de las acciones fueron inválidas: las reglas, los mensajes de error o los controles no se entienden a la primera.
- _frustracion_ · En el 25% de las sesiones alguien se fue con rabia (perdió muy pronto): revisa la primera derrota.
**colonia-gelatina**
- _reto_ · Casi todos ganan (100% de las sesiones): no hay reto; sube la dificultad o agrega capas.
- _variedad_ · Una sola acción («batir») es el 72% de todo lo que hace el mundo: la dinámica se parece a repetir. ¿Qué otra decisión podría importar? Regla de la casa: cada juego se gana con una dinámica.
**rebote-gelatina**
- _reto_ · Casi todos ganan (89% de las sesiones): no hay reto; sube la dificultad o agrega capas.

## Juegos que el mundo no ve

Sin adaptador de bots no pueden jugarse aquí: compas-gelatina, guerreros-gelatina, torre-gelatina. Hacerles su adaptador los mete al mundo.

## Arquetipos que viven hoy

- Paciente Explorador: 2 vivos (3 en total)
- Veloz Impaciente: 2 vivos (3 en total)
- Pausado Pulso firme: 2 vivos (3 en total)
- Paciente Pausado: 1 vivos (3 en total)
- Explorador Paciente: 1 vivos (2 en total)
- Pausado Atento: 1 vivos (2 en total)
- Paciente Retador: 1 vivos (2 en total)
- Impaciente Veloz: 1 vivos (2 en total)
- Pausado Voluble: 1 vivos (2 en total)
- Impaciente Temblón: 1 vivos (1 en total)
- Explorador Veloz: 1 vivos (1 en total)
- Incansable Retador: 1 vivos (1 en total)
