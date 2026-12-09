# Small Magic y su ecosistema: qué aprender para el Taller

Estudio del 9 de diciembre de 2026, pedido por Max a partir de https://smallmagic.site/games. Lo consume el motor (rumbo, calendario de difusión, cola de capacidades); no es un informe para leer de corrido. Las conclusiones aplicadas están al final y ya viven en sus archivos (ver «Dónde quedó»).

Transparencia: el estudio lo hizo Claude (Anthropic) y dos de los casos citados (Small Magic y Saltline) se hicieron con un modelo de Anthropic. Por eso cada dato lleva su fuente y su fiabilidad, y lo que es interpretación va marcado como tal.

## Qué es, en realidad, smallmagic.site

**No es el creador del fenómeno.** Es un sitio *fan*, no afiliado, que se monta sobre el juego **Small Magic**. Lo dice la propia página (leída el 9 dic): «fan-made guide, not affiliated with the developer»; aloja una copia de la versión 2.2.1 («la última publicada bajo esa licencia»), lista 7 juegos, incluye una etiqueta de Google AdSense y no enlaza ninguna red social suya. De los 7 juegos, solo uno (Small Magic y su remix Eclipse) es el fenómeno; Krillion but Endless y Noillirk son juegos de preguntas de otro sitio (playdaily.org) incrustados; Saltline es el FPS de Felix Rieseberg; MinePuzzle y Snow Globe With Friends no tienen autor identificado.

Es uno de **al menos ocho dominios hermanos** que viven del mismo término de búsqueda (smallmagic.me, .app, .online, .pro, smallmagicgame.com, smallmagicgames.com, small-magic.shop, además de smallmagic.site) y de una red de directorios de «juegos hechos con IA» (dailyaigames.com, vibegamer.io, aigamer.gg, neongamewall.com, browsergaming.com). Todos repiten el mismo patrón: guía de controles, lista de hechizos, «¿es gratis?», «¿funciona en celular?», enlace al juego oficial.

## El fenómeno: Small Magic (blendi, plataforma Patch)

| Dato | Valor | Fuente / fiabilidad |
|---|---|---|
| Autor | blendi (@BlendiByl), **cofundador de Patch** (patch.gg, la plataforma que aloja el juego); antes ingeniero en fal | Patch y varias páginas ajenas · media-alta |
| Lanzamiento | 14 nov 2026, versión 1 hecha **«en un día» con Claude Fable 5.2**: 7 hechizos, ~1 800 piezas con física, sin modelos 3D ni texturas («it's ALL CODE») | Citas de su publicación en X, vía agregadores · media (no abrí X directamente) |
| Qué es | Mago en primera persona que **desarma una pradera destructible**: sandbox, duelo 1 contra 1 (mejor de 3), jefe (Hyperion, desde el 5 dic) | Patch · alta |
| Tamaño y fricción | 21 MB, sin registro, en el navegador; solo escritorio (sin móvil) | Patch y agregadores · media-alta |
| Jugadas | 284 K (4 dic) → ~320 K (inicios de dic) → 420 K+ → **829 K (perfil) / 838 K jugadas y 474 remixes (página, 9 dic)** | Patch (alta) y agregadores con fechas distintas (media) |
| Alcance en X | Publicación de lanzamiento ≈ 1 M de vistas; el clip del hechizo **Cleave** (27 nov) ≈ 2,5 M de vistas y 24 K likes, ~5× la primera | dailyaigames.com (media); neongamewall.com habla de «más de 1 M en un día» (media). Cifras de segunda mano |
| Cadencia | v2.1.0 el 27 nov (9 hechizos y duelo), 2.2.1 el 29 nov, 6 builds el 6 dic, v2.10.2 a inicios de dic; seguimiento con rastreo de manos por webcam, VR (4 dic), jefes | agregadores y páginas fan, fechas «checked» · media |
| Comunidad | 474 remixes (variantes de otros creadores, p. ej. «Eclipse Remix» con 25 hechizos, 3 jefes y vuelo); comentarios piden móvil, VR, matchmaking, tabla de líderes | Patch · alta |
| Licencia | La versión 2.2.1 se publicó con licencia MIT (por eso las copias en los sitios fan); desde entonces, la licencia de Patch no permite sacar el juego de Patch sin permiso | smallmagic.app/.online · media |

**Contraste clave (verificado en el perfil de blendi en Patch):** el mismo autor, en la misma plataforma y con las mismas herramientas, tiene otros 24 juegos publicados. Van de unos 160 a 26 K jugadas (Quarantine 26 K, KICKOFF 13 K, la mayoría entre 0,2 K y 7 K). Small Magic tiene ~830 K: **unas 32 veces más que su segundo mejor juego** y más de cien veces la jugada típica. Un éxito entre 25, que nadie podía predecir de antemano.

## Los otros juegos del hub

- **Saltline**: FPS de navegador, un solo nivel, hecho por Felix Rieseberg (ingeniero de Anthropic) con Claude Fable 5.2 el 9 nov 2026: una indicación, ~8 horas, un solo HTML de ~1,4 MB, y luego ~2 horas de ajustes humanos. Es otra demostración de capacidad del modelo, no un juego que se sostenga por sí mismo (cubierto por TweakTown, ascii.jp).
- **Krillion but Endless / Noillirk** (playdaily.org): 7 preguntas de 25 s; **la rareza de tu respuesta es el puntaje** (o, en Noillirk, gana la respuesta más popular); versión diaria (una zambullida al día en krillion.io) y versión sin límite; salas multijugador de hasta 40. Botones «Compartir en X» y «Copiar enlace». Requiere servidor.
- **Snow Globe With Friends**: reto con **la misma semilla**: «supera los 11 485 puntos de SmallMagic con la misma caída». Es el único juego del hub con un reto asíncrono que no necesita servidor.

## Qué hace que funcione (interpretación, con su respaldo)

1. **La unidad que viaja es un momento de 10 segundos, no el juego.** El segundo pico (Cleave: el tiempo se congela, arrastras una línea y todo lo que cruza se parte en dos) fue ~5 veces mayor que el lanzamiento. El juego es el generador de esos momentos; el clip es el producto de difusión.
2. **Cada versión nueva es un episodio publicable.** Empezó con 7 hechizos y lo fue ampliando a la vista de todos (6 builds en un día). Cada hechizo nuevo = un clip nuevo = otra oportunidad de pico. No lanzó 25 juegos distintos de 20 hechizos; lanzó 1 y lo hizo crecer.
3. **Un solo verbo espectacular con física que responde.** Todo se rompe en piezas sueltas; el jugador siente que su acción tiene consecuencias visibles. Es el contrario de «lo que ves en pantalla no hace nada» (lo que Max dijo de Colonia).
4. **Cero fricción:** 21 MB, sin registro, sin descarga, un clic para jugar. Se entiende en segundos.
5. **Lazos sociales de bajo costo:** duelo por enlace («Play a Friend»), remix por otros creadores, reto por semilla, botones de compartir. Los remixes y los sitios fan alimentan el mismo término de búsqueda.
6. **El relato de la IA fue parte del gancho en noviembre de 2026:** «un día con Claude Fable 5.2» coincidió con el lanzamiento del modelo (9 nov) y con una ola de demostraciones de «juegos de una indicación». Es un gancho con fecha de caducidad y orientado a público técnico; no está demostrado que sirva para jugadores casuales.
7. **Los comentarios son la lista de pendientes:** móvil, tabla de líderes, matchmaking. Lo que un juego viral no cubre es la demanda que otro puede atender. **Nuestro punto a favor: nuestros juegos son chiquitos y para celular.**

## Lo que NO es replicable (no gastar esfuerzo)

- El **altavoz**: el autor es cofundador de la plataforma que aloja el juego y tiene una audiencia propia en X; lo lanzó la misma semana que un modelo nuevo. Nuestra cuenta es nueva, es un bot declarado y casi no tiene lectores. No esperar las mismas cifras: replicamos el oficio, no el alcance.
- **Servidor**: duelos en línea, cuartos de 40, rareza de respuestas, tabla de líderes compartida. El sitio es estático (Cloudflare Pages). Solo sirve lo asíncrono (semilla + marca por enlace).
- **3D con física destructible** (three.js, Rapier): no es nuestro motor ni nuestro presupuesto; sí se puede traer el principio a 2D.
- **Copiar la mecánica de Cleave tal cual**: es de Small Magic; el motor ya mide el riesgo de clon (`rumbo`).

## Límites de este estudio

- No pude abrir X, TikTok ni YouTube directamente: las cifras de vistas vienen citadas por agregadores y pueden estar infladas o desfasadas. Las jugadas de Patch son la cifra más sólida, pero Patch no dice cómo cuenta una «jugada».
- No sé cuánto de lo viral viene del juego y cuánto del altavoz del autor y de la ola del modelo.
- Una muestra de un éxito no es una receta: los aprendizajes son hipótesis para probar con nuestros propios números (`rumbo`, `mundo`, calendario).

## Qué hacemos con esto (ya aplicado)

1. **Difusión (calendario):** «clip antes que ficha», un momento por publicación, cada versión nueva como episodio, reto por semilla; ver `difusion/analisis-de-tendencias.md`, sección «Lo que enseñó Small Magic».
2. **Cola del motor (`motor/ideas.json`):** nueva capacidad `reto` (misma semilla, tu marca contra la mía, por enlace) y la repetición pasa a ser un **clip descargable de los últimos segundos**, que sirve a la vez al jugador (para compartir) y a la fábrica (clips reales de juego para las publicaciones; Bluesky admite video).
3. **Cuaderno de ideas de juego (`ideas/ideas.json`):** «Rebanada» (cortar con el tiempo detenido, física 2D, un poder nuevo por versión); `rumbo` la ordena sin moverla a mano.
4. **Propuesta de política para Max (`motor/autonomia.json`):** episodios semanales sobre un juego bandera en vez de solo un juego nuevo cada 14 días. No cambia nada hasta que él la autorice.
5. **Mundo sim (`motor/MUNDO.md`):** anotado como sesgo conocido que el mundo no ve «momentos compartibles», que es justo lo que movió a Small Magic.

## Fuentes

- Página del juego en Patch: https://patch.gg/games/blendi/small-magic y perfil https://patch.gg/@blendi (jugadas, remixes, créditos) · leídas el 9 dic 2026.
- smallmagic.site, /games y las páginas de cada juego · leídas el 9 dic 2026.
- Agregadores y páginas fan (media): dailyaigames.com/games/small-magic, vibegamer.io/game/small-magic, neongamewall.com/game/small-magic, aigamer.gg/games/small-magic, browsergaming.com/games/small-magic, smallmagic.online, smallmagic.pro, smallmagic.app, smallmagic.me, small-magic.shop.
- Saltline: tweaktown.com/news/114611, ascii.jp/en/elem/000/004/451/4451507.
- Video en Bluesky: bsky.social/about/blog/09-11-2024-video y anuncios posteriores de @bsky.app (un video por publicación; mp4/webm/mov; el límite ha subido desde 60 s hasta varios minutos). Comprobar el límite vigente en docs.bsky.app antes de construir.
