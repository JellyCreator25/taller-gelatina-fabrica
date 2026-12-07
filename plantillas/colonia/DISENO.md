# Diseño de la plantilla «colonia»

Estado: primera versión (en crudo). Se publica con la excepción del dueño del 1 de diciembre de 2026 y se mejora sobre la marcha.

## Núcleo (declarado en `plantilla.json`)

- Género: idle-incremental · Verbo: elegir · Objetivo: construir-algo

## Qué hace el jugador, una y otra vez (una frase)

Bate la gelatina para juntar jalea, la gasta en edificios que producen solos y, cuando el Consejo lo pide, firma un decreto entre dos opciones que no se pueden deshacer, hasta llegar a la Coronación.

## Por qué es divertido (la tensión o la decisión central)

En un incremental normal todo mejora y la decisión es solo «qué compro primero». Aquí hay cuatro momentos en los que se elige entre dos reglas nuevas y se renuncia a la otra para siempre: una te vuelve más activo (batir ×5) o más pasivo, una favorece a los moldes o a los palacios, una abarata todo o lo hace rendir más a un costo mayor, una te da un empujón seguro o una corona más grande y más cara. Ninguna opción es siempre la mejor: depende de cuánto batas y de lo que ya compraste (la economía está calibrada para que, a un ritmo medio de batida, la diferencia entre opciones sea de unos pocos puntos porcentuales, salvo el primer decreto, que depende de si juegas activo o pasivo). Como la partida tiene final (unos 10 a 15 minutos) y el reinado cambia según lo atrevido que fuiste, dan ganas de volver a jugar para coleccionar los cinco.

## Referencias y qué mejora esta plantilla frente a cada una

La regla de la casa es que cada juego sea una mejora respecto de lo que lo inspira, no una copia con otro tema.

- Cookie Clicker: el género y la idea de comprar edificios que producen solos → aquí la partida acaba, y las decisiones no son solo «más grande», sino reglas excluyentes y permanentes.
- Universal Paperclips: un incremental que cuenta una historia y termina → aquí el final es corto y rejugable, y cada decreto cambia la economía de forma visible (los efectos se muestran con números antes de elegir).

## Qué la distingue de las plantillas que ya existen (arena, compas, gelatina, rebote, torre)

Es la única de tiempo largo y sin habilidad manual: no se juega con reflejos ni con puntería, sino con decisiones de economía; no se puede perder, y la rejugabilidad viene de los reinados.

## Qué puede cambiar entre juegos de esta plantilla sin que sea una variante

Lo que sí varía: los edificios (cantidad, costos, producción), el crecimiento del costo, la meta, los umbrales y los decretos (qué hace cada opción, con efectos estructurados en `parametros`), y los textos. Lo que no: el núcleo (batir, comprar, decretos excluyentes y permanentes, final). Un juego que solo cambie el tema (otra gelatina con otro nombre) no es un juego nuevo: va como paquete o modo.

## Plan de pruebas automáticas (`prueba.js`) y de bots (`bots.js`)

`prueba.js` juega con entradas reales: batir con botón, espacio y toque; comprar con botón y con la tecla 1; que no se compre sin alcanzar; que aparezca el primer decreto al pasar de su umbral y que se cierre al elegir; que el guardado vuelva al recargar; que una partida entera llegue a la Coronación con el reinado correcto y se pueda empezar otra, y que reiniciar pida confirmación. Los bots (`bots.js`) juegan cientos de partidas con tiempo simulado: una política que compra a ciegas (la base), una que compra por mejor retorno y elige el decreto que más produce (la solucionadora) y una distraída (la humana). Comprueban que siempre se llega a la Coronación, que la jalea se conserva y que no hay más decretos que umbrales superados. Lo que no se puede medir con bots: si la elección de decretos se siente significativa y si la partida engancha; eso lo dicen las personas que jueguen.

## Textos y chino

Todo texto visible va por `X.t()` y existe en español, inglés y chino con las mismas marcas `{n}`. El chino solo usa caracteres de GB2312, y una persona hablante nativa lo revisa antes de publicar.
