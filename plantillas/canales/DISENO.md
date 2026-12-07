# Diseño de la plantilla «canales» (juego: Reparto Gelatina)

Estado: versión 0.2.0, rehecha el 1 de diciembre de 2026 por petición de Max. La 0.1.0 era un juego de unir puntos (casi toda la partida se pasaba esperando); esta es un juego de reparto con tráfico, intersecciones y una dinámica que se gana aguantando. El análisis de originalidad (18 de noviembre de 2026) tiene el visto bueno de Max; sus reglas de diseño están abajo.

## Núcleo (declarado en `plantilla.json`)

- Género: gestión · Verbo: conectar · Objetivo: sobrevivir

## Cómo se gana (regla de la casa: cada juego se gana con una dinámica)

No hay día final: se gana aguantando. Cada día llegan una casa o una gelatería nuevas y el ritmo sube (hasta 1,3 s por gelatina por gelatería), así que cualquier red acaba por quedarse corta y el marcador es cuántos días se resiste. La reputación (empieza en 70) sube con cada entrega y baja con los pedidos que se enfrían, las gelatinas derramadas y las gelaterías desbordadas; a cero se acaban los pedidos. El «día 12» (`hito_dias`) existe solo como hito de prueba para los bots; quien juega no lo ve y no hay pantalla de victoria. **Pendiente (pedido de Max):** quitarlo del todo cuando los bots midan supervivencia (mediana de días aguantados) en lugar de una meta.

Bucle de mecánicas que se influyen: gelatina de obra (se recupera con el tiempo) → calles, puentes, glorietas y desvíos → flujo de repartos por la red → entregas, derrames y colas → reputación → qué se construye después. Hay decisiones sucesivas (a qué casa darle calle primero, dónde cruzar, dónde partir el flujo con una glorieta, cuándo fijar su palanca, cuándo borrar y recuperar la mitad) y consecuencias (una glorieta mal puesta mezcla sabores y derrama; un puente solo cabe en un tramo recto).

## Qué hace el jugador, una y otra vez (una frase)

Construye calles de la gelatería a las casas de su sabor, parte el flujo con glorietas y desvíos para que ninguna casa se quede sin pedido, y reacciona a lo que llega (casa nueva, hora pico, atasco).

## Por qué es divertido (la tensión o la decisión central)

La red es compartida: cada calle, cruce y glorieta cambia el reparto de todas las demás, y el presupuesto de obra obliga a elegir qué conectar ya y qué dejar para después. Las intersecciones no son decoración: sin puente no se cruzan sabores, sin glorieta una gelatería no puede servir a dos casas, y una glorieta pegada a otra calle contamina. Los repartidores tienen cara y reaccionan (caen, se amontonan, se asustan en la hora pico), cada entrega toca una nota de la escala y cuando algo está a punto de fallar suena mal.

## Reglas del tablero (resumen, por si las cambia un juego derivado)

- Rejilla de 14 × 11. Gelaterías a la izquierda, casas a la derecha. Las dos primeras y las dos últimas columnas son rampas de entrada: solo se pisan de frente y en filas que ya tienen gelatería o casa (así nada tapa el solar donde nace la siguiente).
- Calles de un solo sentido; dos carriles por celda; se unen por los lados (una calle puede terminar en el costado de otra).
- Puente (día 3): solo sobre un tramo recto; las dos calles se cruzan sin mezclarse. Glorieta (día 2): reparte por turnos entre sus salidas y se puede fijar con la palanca; solo alimenta calles que arrancan en ella (a las que ninguna otra calle alimenta) o la que seguía de frente. Desvío (día 6): manda un sabor por el lado.
- Las gelaterías y las casas nuevas nacen en filas cuya salida está libre; una gelatería nueva siempre nace con su casa y nunca antes de que haya sitio para ambas.

## Referencias y qué mejora esta plantilla frente a cada una

La regla de la casa es que cada juego sea una mejora respecto de lo que lo inspira, no una copia con otro tema.

- Mini Motorways y Mini Metro (de un estudio que vigila las copias): el género de conectar orígenes con destinos mientras aparecen cosas nuevas → aquí las calles son de un solo sentido y se pagan con gelatina de obra que se recupera, el flujo se reparte con glorietas con palanca y desvíos por sabor (no solo se amplía la red), las casas piden con paciencia y hora pico, cada sabor tiene forma además de color (se juega sin distinguir colores), los repartidores tienen cara y reaccionan, cada entrega toca una nota de la escala y el mapa del día sale de una semilla por fecha, compartible sin servidor.

Reglas de diseño que no se rompen: el nombre nunca lleva «Mini», «Motorways» ni «Metro»; nada de mapas de ciudades reales ni la misma estructura de modos; no debe subirse a portales de juegos (riesgo alto de clon).

## Qué la distingue de las plantillas que ya existen (arena, colonia, compas, gelatina, rebote, torre)

Es la única donde el jugador construye infraestructura compartida en tiempo real bajo presión creciente, y la única con un recurso espacial (la rejilla se llena de calles) además de uno temporal (la obra que se recupera).

## Qué puede cambiar entre juegos de esta plantilla sin que sea una variante

Lo que sí varía (en `parametros`): ritmo (día, velocidad, recarga, tamaños de cola), pacientes y penas, máximos de gelaterías y casas, días en que se desbloquea cada herramienta y la hora pico. Lo que no: el núcleo (reparto sobre una rejilla con calles pagadas con obra, intersecciones y reputación). Un juego que solo cambie el tema no es un juego nuevo: va como paquete.

## Plan de pruebas automáticas (`prueba.js`) y de bots (`bots.js`)

`prueba.js` juega con ratón y teclado reales sobre un mapa fijo: que doblar en la rampa no ponga nada; que arrastrar de la gelatería a su casa ponga una calle por celda y las conecte; que el puente no se pueda usar antes de su día; que los repartos lleguen y se entreguen; que cruzar una calle recta ponga un puente y no corte el reparto; que la tecla 3 elija la glorieta y un clic la ponga; que borrar (tecla 5) la quite y devuelva obra; que el cartógrafo pase del día 12 sin pantalla de victoria; y que sin calles se acaben los pedidos, aparezca el final con su motivo y Reintentar vuelva a empezar.

Los bots (`bots.js`) juegan cientos de partidas: una que construye al azar (la base), un cartógrafo que calcula el flujo, conecta lo que falta con el camino más barato (con puentes) y parte flujo con glorietas (la solucionadora, ~70 % de las partidas hasta el hito) y una persona distraída que mira a ratos (la humana, ~40 %). Comprueban que se puede llegar al hito, que el mapa y los carriles se mantienen consistentes y que el resultado es determinista. Lo que no se puede medir con bots: si se siente justo y si engancha.

## Textos y chino

Todo texto visible va por `X.t()` y existe en español, inglés y chino con las mismas marcas `{n}`. El chino solo usa caracteres de GB2312, y una persona hablante nativa lo revisa antes de publicar.
