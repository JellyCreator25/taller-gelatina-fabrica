# Diseño de la plantilla «canales»

Estado: primera versión (en crudo). Se publica con la excepción del dueño del 1 de diciembre de 2026 y se mejora sobre la marcha. El análisis de originalidad (18 de noviembre de 2026) tiene el visto bueno de Max; sus reglas de diseño están abajo.

## Núcleo (declarado en `plantilla.json`)

- Género: gestión · Verbo: conectar · Objetivo: sobrevivir

## Qué hace el jugador, una y otra vez (una frase)

Arrastra un canal desde cada molde nuevo hasta un plato de su mismo sabor y forma, gastando la gelatina de canal que se va recuperando, antes de que algo se desborde.

## Por qué es divertido (la tensión o la decisión central)

La longitud del canal es el recurso: un camino largo cuesta gelatina que quizá no tengas cuando aparezca el siguiente molde, y un canal puesto ocupa celdas que después estorban a los demás (no se cruzan). Hay que decidir qué plato recibe cada molde (compartir ahorra gelatina pero carga al plato), cuándo quitar un canal para trazarlo mejor (devuelve la mitad de su costo) y cuánto reservar. El ritmo sube cada día y cada entrega suena como una nota de la escala; cuando algo está a punto de desbordarse, suena mal.

## Referencias y qué mejora esta plantilla frente a cada una

La regla de la casa es que cada juego sea una mejora respecto de lo que lo inspira, no una copia con otro tema.

- Mini Motorways y Mini Metro (de un estudio que vigila las copias): el género de conectar orígenes con destinos mientras aparecen cosas nuevas → aquí el recurso es la longitud del canal (no hay carreteras ilimitadas), cada sabor tiene forma además de color (se juega sin distinguir colores), el mundo es una rejilla de gelatina y no un mapa cenital de ciudad, cada entrega toca una nota de la escala y el mapa del día sale de una semilla por fecha, compartible sin servidor.

Reglas de diseño que no se rompen: el nombre nunca lleva «Mini», «Motorways» ni «Metro»; nada de mapas de ciudades reales ni la misma estructura de modos; no debe subirse a portales de juegos (riesgo alto de clon).

## Qué la distingue de las plantillas que ya existen (arena, colonia, compas, gelatina, rebote, torre)

Es la única donde el jugador traza rutas en tiempo real bajo presión creciente, y la única con un recurso espacial (la rejilla se llena) además de uno temporal (la gelatina que se recupera).

## Qué puede cambiar entre juegos de esta plantilla sin que sea una variante

Lo que sí varía (en `parametros`): el tamaño del ritmo (días, velocidad, recarga, tamaños de cola), la meta de días, los máximos de moldes y platos y los sabores. Lo que no: el núcleo (canales sobre rejilla que se pagan con su longitud). Los puentes, las estaciones o los modos de dificultad serán módulos de la misma plantilla; un juego que solo cambie el tema no es un juego nuevo: va como paquete.

## Plan de pruebas automáticas (`prueba.js`) y de bots (`bots.js`)

`prueba.js` juega con entradas reales sobre un mapa fijo: que soltar fuera de un plato no cree nada ni gaste gelatina; que arrastrar de un molde a su plato cree el canal y cobre su largo; que las gelatinas lleguen y se entreguen; que tocar un canal lo quite y devuelva la mitad; que con los días aparezcan moldes y platos; y que un molde sin canal se desborde, aparezca el final con su motivo y Reintentar vuelva a empezar. Los bots juegan cientos de partidas: una que traza al azar (la base), un cartógrafo que busca el camino más corto al plato menos cargado (la solucionadora) y una persona distraída (la humana). Comprueban que se puede completar el mapa (12 días), que la rejilla y los canales se mantienen consistentes y que el resultado es determinista. Lo que no se puede medir con bots: si se siente justo y si engancha.

## Textos y chino

Todo texto visible va por `X.t()` y existe en español, inglés y chino con las mismas marcas `{n}`. El chino solo usa caracteres de GB2312, y una persona hablante nativa lo revisa antes de publicar.
