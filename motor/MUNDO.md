# El mundo sim

Una caja de arena donde **viven bots con personalidad**. Cada día sim juegan, de verdad, los juegos del Taller; se aburren, se encariñan, dejan unos juegos y vuelven a otros;
se **reproducen** (cruce y mutación de personalidad) y así el mundo inventa arquetipos que nadie escribió. De todo eso sale una retroalimentación por juego para mejorarlos.

```
python3 fabrica.py mundo crear [--semilla N] [--poblacion N]     # nace un mundo (12 habitantes por omisión)
python3 fabrica.py mundo vivir [N] [--paralelo P] [--juegos a,b] # N días (1 por omisión); guarda cada día y escribe el informe al final
python3 fabrica.py mundo informe                                  # vuelve a calcular y mostrar el informe
python3 fabrica.py mundo arquetipos                               # qué personalidades viven y cuáles élites guarda el archivo
python3 fabrica.py mundo linaje ID|NOMBRE                         # de quién viene un habitante
python3 fabrica.py mundo reiniciar --si                           # borra el mundo
```

Estado en `mundo/estado.json` (determinista: misma semilla y mismos juegos, mismo mundo). Informe en `metricas/mundo/INFORME.md` y `.json`. Los parámetros están en
`herramientas/mundo.py` (`CONFIG`) y se cambian en `mundo/config.json` (solo hay que poner lo que cambia). **No publica nada ni toca ningún juego.**

## Lo que dice y lo que no dice

**Dice:** qué juegos se traban (acciones inválidas, derrotas en los primeros segundos), cuáles no tienen reto o lo tienen de más, qué mecánicas nadie usa, cuáles se reducen a
repetir una sola acción, cuáles se abandonan y *quién* los abandona (qué rasgos de personalidad), cuáles divide al mundo y cuáles hace volver al día siguiente. Todo con
la evidencia que lo disparó.

**No dice** si a una persona le va a gustar. Los habitantes son arquetipos de conducta con un **modelo de disfrute declarado** (abajo), no personas: no ven la
ilustración, no se ríen, no sienten una animación ni un chiste. Un juego puede salir muy bien aquí y ser aburrido de ver (la Colonia 0.1 es el ejemplo: casi todos la ganan y la
repiten; el mundo la prefiere y su dueño no) o salir mal aquí y encantar. Por la misma razón que el laboratorio de betas y los bots, **lo que sale de aquí no cambia el
puntaje de `rumbo`**: es una señal para saber *dónde mirar*, y las visitas y las personas reales siguen siendo la medida.

## El genoma y los arquetipos ilimitados

Cada habitante tiene un genoma de números continuos entre 0 y 1:

| Rasgo | Qué controla |
| --- | --- |
| `rapidez` | cadencia de decisiones (cuánto tiempo de juego pasa entre una decisión y otra) |
| `atencion` | con qué frecuencia mira el juego (si no mira, deja pasar el tiempo) |
| `punteria` | pulso: el temblor que leen las políticas humanas de las plantillas |
| `planificacion` | qué tanto piensa antes de actuar |
| `curiosidad` | ganas de probar juegos nuevos y de usar todas las acciones |
| `paciencia` | aguante a perder pronto y a las reglas que no entiende |
| `persistencia` | si insiste en el mismo juego tras perder |
| `tolerancia_reto` | qué tasa de victorias le hace sentirse en su punto (relajado ↔ retador) |
| `energia` | cuántas sesiones juega al día |
| `gusto_*` | creativo, gestión, reflejos, ingenio, acción: qué familias de juego prefiere |

Como los rasgos son continuos, **un arquetipo es una zona de ese espacio**, no una lista: el nombre («Explorador Impaciente», «Estratega Temblón») sale de sus dos rasgos más
marcados y cada habitante recibe un nombre propio. Nacen nuevos sin tope porque el cruce y la mutación los inventan.

## La vida diaria

Cada día, cada habitante juega entre 1 y 4 sesiones (según su energía). Para elegir qué jugar pondera su gusto por la familia del juego (`genero` de la plantilla →
familia), lo que ya le gustó (afinidad), su curiosidad ante lo nuevo y cuánto jugó ya hoy; si pierde, insiste en el mismo juego con probabilidad según su persistencia.
Cada sesión es un episodio real del juego en un Chromium (`herramientas/mundo_juega.js`), con tiempo simulado, igual que las pruebas con bots (`motor/BOTS.md`).

**Cómo juega un habitante.** Su `habilidad` (0 a 1) sale de planificar, el pulso y lo que **aprendió** de ese juego (el dominio crece con cada sesión). La habilidad elige entre las
tres anclas que calibra cada plantilla en su `bots.js`: **a ciegas** (política `base`, habilidad 0), **como una persona imprecisa** (política `humano`, 0.5) y **sabiendo qué hacer**
(política `solucionador`, 1). En rachas de 8 a 24 decisiones elige cuál de las tres usa, con probabilidad según su habilidad. Un habitante de rasgos medios juega como «una persona».
La atención hace que algunas decisiones no pasen nada. En los juegos por niveles (escenas) cada habitante avanza: gana y sube.

Los juegos sin adaptador de bots (hoy Compás, Torre, Guerreros) **no existen para el mundo**; el informe los lista.

## El disfrute (un modelo, no una medición)

Después de cada sesión el habitante calcula cuánto la disfrutó (0 a 1), con pesos declarados en `CONFIG['disfrute']`:

`disfrute = 0.30·reto + 0.20·actividad + 0.15·diversidad + 0.15·novedad + 0.10·logro + 0.10·maestría − frustración`

- **reto**: curva de campana entre su tasa reciente de victorias y su `tolerancia_reto` (ni muy fácil ni imposible para *él*).
- **actividad**: decisiones por minuto *relativas al propio juego* (un juego de un clic por segundo y uno de un trazo por minuto se miden contra sí mismos).
- **diversidad**: cuántos tipos de acción usó (más si es curioso). **novedad**: decae con las sesiones. **logro**: ganó. **maestría**: su tasa de victorias mejoró.
- **frustración**: perder muy pronto (más si es impaciente) y la proporción de acciones inválidas.

Su **afinidad** por cada juego es una media móvil de ese disfrute. Si baja de un umbral (más alto cuanto menos paciente) tras al menos 2 sesiones, **abandona el juego** unos días.
Si pierde muy pronto con disfrute bajísimo, **se va con rabia**. Cada día gana o pierde **vitalidad** según cómo la pasó; tres días en negativo y se retira.

## Reproducción y arquetipos que perduran

Cada `gen_cada` días (5) hay una generación:

1. **Aptitud = qué tan útil es como probador**, no qué tanto disfruta: cubre varios juegos (40 %), destapa fricción (35 %) y discrimina entre juegos (25 %), más vitalidad y novedad.
   Así el mundo no se llena de gente a la que todo le gusta.
2. Torneo de tres entre los vivos y las **élites del archivo**; cruce uniforme de genomas y mutación gaussiana (σ = 0.12), con un 8 % de *saltos* (dos rasgos al azar).
3. Entra **un inmigrante al azar** por generación.
4. **Archivo de élites (MAP-Elites)**: el espacio se divide en celdas por planificación × curiosidad × paciencia × cadencia (192 celdas); cada una conserva al probador más útil que ha vivido
   en ella, aunque ya haya muerto, y puede volver a ser padre. Es lo que impide que el mundo se quede en un solo tipo de jugador.
5. Si pasan de `max_poblacion` (24), se retiran los menos aptos que no sean élites.

## El informe

Por juego: sesiones y agentes, % de éxito, afinidad media con intervalo de confianza (bootstrap al 90 %), retención al día siguiente y a los 3 días, % que lo abandonó, rabias, decisiones por minuto,
acciones inválidas, fricción, cobertura de mecánicas declaradas (¿alguien usó el puente, la glorieta, la palanca…?), acción dominante, qué rasgos correlacionan con quererlo u odiarlo (solo con ≥ 8 agentes y |r| ≥ 0.4)
y quiénes lo aman y lo odian. Un **índice de aprecio** (0.5 afinidad + 0.25 retención + 0.15 cobertura + 0.10 sin fricción) ordena el catálogo. Las recomendaciones son reglas con umbral y dicen qué número las disparó;
con pocas sesiones dicen que no se concluya nada.

## Sesgos que ya conocemos (para leerlo con cuidado)

- El modelo premia ganar, actuar y variar; no ve nada de lo que el jugador *ve* en pantalla. Mide dinámica, no encanto.
- Tampoco ve los **momentos compartibles**: lo que movió a Small Magic fue un clip de 10 segundos de un hechizo, y eso no se mide con decisiones por minuto (ver `difusion/estudios/small-magic-2026-12.md`). Un juego puede sacar buena nota aquí y no tener ningún momento que valga un clip.
- Las anclas dependen de las políticas de cada `bots.js`: si la política `humano` de un juego es demasiado torpe o demasiado lista, todo el mundo se desplaza con ella.
- Los pesos del disfrute son una apuesta; se pueden cambiar en la configuración. Cuando haya datos reales de jugadores (visitas, retención), el paso honesto es **calibrarlos contra ellos**.
- Los habitantes no se comunican ni aprenden unos de otros: no hay boca a boca.
- El mundo reproduce al azar con una población pequeña (≤ 24); sirve para ver tendencias, no para estadística fina.

## Cómo meter un juego al mundo

1. Que el juego declare `"motor": ["bots"]` y su plantilla tenga `bots.js` con las tres políticas (`base`, `humano`, `solucionador`).
2. Que `plantilla.json` declare su `genero` (de `catalogo/vocabulario.json`): de ahí sale su familia y qué gusta a quién.
3. Opcional: que su política `humano` lea `ctx.perfil` (`temblor`, `habilidad`, `atencion`, `ritmo`) para que la personalidad se note más.
4. Corre `python3 fabrica.py mundo vivir` y el juego aparece en el informe.

## Recursos

Con 2 CPU, 40 días con unos 20 habitantes tardan unos 6 minutos (cientos de sesiones por minuto; cada una dura una fracción de segundo real). `--paralelo` sube las páginas simultáneas (2 por omisión, máximo 8).
