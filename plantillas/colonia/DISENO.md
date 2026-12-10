# Diseño de la plantilla «colonia» (juego: Colonia Gelatina)

Estado: versión 0.2.0, rehecha el 10 de diciembre de 2026 por petición de Max. La 0.1.0 era un idle (se batía una gelatina y casi nada pasaba en pantalla: «el juego juego, o sea lo que ves en la pantalla no hace nada»). Esta es un simulador de colonia de una sola pantalla: personajes chiquitos con carácter que caminan, trabajan, se cansan y se derriten, y que quien juega dirige arrastrándolos.

## Núcleo (declarado en `plantilla.json`)

- Género: simulador-colonia · Verbo: arrastrar · Objetivo: construir-algo
- `simulador-colonia` es un valor nuevo del vocabulario (anotado en `catalogo/vocabulario.json → ampliaciones`, 10 dic 2026): personajes autónomos con necesidades trabajan solos en un mundo que el jugador dirige y construye. No es «gestion» (administrar recursos en una red, como Canales) porque lo que se decide es dónde se pone a cada personaje y a qué prestarle atención en tiempo real.

## Cómo se gana (regla de la casa: cada juego se gana con una dinámica)

Se gana sirviendo el Banquete: entregar 80 gelatinas al Palacio (la meta sube con el último decreto, ×1,25 si se elige la opción atrevida). Se pierde si la paciencia del Rey llega a cero: baja sin parar (más rápido a medida que avanza la partida) y sube 15 puntos con cada gelatina entregada. Una colonia sin dirección cae hacia los 260 s; con buen juego el Banquete tarda unos 11 minutos.

Bucle de mecánicas que se influyen: Charco (gotas de jalea) → recolectores → almacén (tope) → cocineros (receta de 3 de jalea, 5,5 s) → gelatinas listas → repartidores → Palacio → paciencia del Rey. Alrededor: el ánimo de cada gelatinito (se desgasta trabajando, se recupera descansando en plazas y bajo sombrillas; con el ánimo en el piso hace huelga), las moscas (roban jalea, gelatinas y gotas, y hay que espantarlas a tiempo), la ola de calor (avisa 6 s antes, derrite a quien se queda al sol; se responde con sombrillas, con la Siesta global o refugiando gente), el carácter de cada uno (el glotón se come la carga, el despistado se queda mirando mariposas y hay que despertarlo, el valiente espanta moscas solo, el bailarín anima a los demás) y la jalea, que es a la vez el dinero (adoptar cuesta 18 y sube ×1,4; seis lotes: casita, plaza, rana, sombrilla, cocina extra, almacén extra) y el ingrediente de la cocina. Esa doble función es la tensión de la economía: gastar jalea en adoptar o construir es no cocinarla.

Decisiones sucesivas y consecuencias: a quién se arrastra a qué puesto y cuándo se cambia (si se acumulan gelatinas listas hacen falta repartidores; si falta jalea, recolectores), qué se construye primero (casita para poder adoptar, plaza para el ánimo, cocina cuando el cuello de botella es cocinar), cuándo se pide la Siesta (tiene enfriamiento), cuándo se premia a un huelguista (cuesta 6 de jalea), a qué mosca se toca primero (las que cargan botín), y cuatro decretos excluyentes y permanentes (cuando el avance llega a 12, 32, 52 y 68 entregas el mundo se detiene hasta elegir). La opción A de cada decreto es la prudente y la B la atrevida; el reinado final depende de cuántas B se eligieron (cinco reinados).

## Qué hace el jugador, una y otra vez (una frase)

Arrastra a cada gelatinito al puesto que hace falta (Charco, Cocina, Palacio), espanta moscas, apaga el calor con sombra y siesta, gasta la jalea en adoptar y construir, y de vez en cuando firma un decreto, mientras el Rey se impacienta.

## Por qué es divertido (la tensión o la decisión central)

La pantalla siempre está pasando algo: los gelatinitos caminan, cargan, cocinan, bailan, se distraen, se desmayan de calor. Quien juega no maneja números, maneja personas diminutas con nombre y manías, y casi todos los problemas se ven (una mosca que se lleva una gelatina, un grupo apretado bajo la sombrilla, el Rey con cara de enojo). Hay presión, pero no castigo injusto: el Rey no baja durante un decreto pendiente y la partida se guarda sola. Con 16 combinaciones de decretos todas ganables, cada decreto es una apuesta: más ritmo a costa del desgaste, moscas más agresivas por más gotas, receta más cara pero más rendidora, menos calor o una meta más grande con un Rey menos paciente.

## Reglas del mundo (resumen, por si las cambia un juego derivado)

- Mundo de 800×480 que avanza en pasos fijos de 50 ms; todo el azar sale de una semilla guardada en la partida, así que es determinista y se guarda y restaura entero.
- Población máxima 4 + 2 por casita (hasta 4 casitas). Límite de lotes: 6.
- Gelatinitos: oficio (recolector, cocinero, repartidor, libre), estado (ir, trabajar, descansar, huelga, distraído, derretido), ánimo y carácter. Asignar oficio se hace arrastrando al puesto o con las teclas 1 a 3.
- Mosca: aparece desde los 40 s, más seguido con el tiempo; posada roba una gota, jalea del almacén o una gelatina; se espanta con un toque o con la tecla espacio.
- Calor: primera ola hacia los 110 s, luego cada 70 a 110 s; avisa y dura 16 s; las ranas atrapan moscas; las sombrillas y la Siesta protegen.
- Rey: paciencia 100, 45 s de gracia, drenaje que crece con el progreso; +15 por gelatina entregada.

## Referencias y qué mejora esta plantilla frente a cada una

La regla de la casa es que cada juego sea una mejora respecto de lo que lo inspira, no una copia con otro tema.

- Oxygen Not Included y RimWorld: colonias con personajes autónomos y necesidades → aquí cabe en una pantalla y en unos 10 minutos, se dirige arrastrando en lugar de con menús de prioridades y tiene un final claro (el Banquete) y un reloj (el Rey).
- Overcooked: logística frenética con una cadena corta → aquí la cadena (Charco, Cocina, Palacio) se mantiene por personajes que trabajan solos y quien juega reasigna y apaga incendios (moscas, calor, huelgas) en lugar de hacerlo todo con las manos.
- Cookie Clicker (la versión 0.1.0): el idle se descartó porque casi no se podía hacer nada; los decretos excluyentes y permanentes sí se conservan.

## Qué la distingue de las plantillas que ya existen (arena, canales, compas, gelatina, rebote, torre)

Es la única donde los personajes actúan por su cuenta y quien juega los dirige en tiempo real; no depende de puntería ni de reflejos finos (las moscas dan tiempo), pero sí de leer la pantalla y reaccionar. Canales es una red de calles que se resiste; aquí es una colonia con gente.

## Qué puede cambiar entre juegos de esta plantilla sin que sea una variante

Lo que sí varía: los edificios y sus costos y máximos, la receta, los tiempos de la cocina, la frecuencia de moscas y calor, las curvas del Rey, la meta y los umbrales, los decretos (qué hace cada opción, con efectos multiplicativos en `parametros.decretos`) y los textos. Lo que no: el núcleo (personajes autónomos que se asignan arrastrando, jalea como dinero e ingrediente, el Rey como reloj, decretos excluyentes y permanentes). Un juego que solo cambie el tema (otra colonia con otro nombre) no es un juego nuevo: va como paquete o modo.

## Plan de pruebas automáticas (`prueba.js`) y de bots (`bots.js`)

`prueba.js` juega con entradas reales en escritorio y en celular: arrastra a un gelatinito con el ratón al Palacio, la Cocina y el Charco (y comprueba que cambia de oficio y que soltarlo en el suelo no lo cambia), toca una gota y una mosca (con el dedo en celular), elige un lote y construye con la tecla 1 y con un botón, adopta, pide la siesta, elige el primer decreto con la tecla 2, recarga y comprueba que la colonia guardada vuelve, deja caer una colonia sin dirección (el Rey se harta), sirve el Banquete completo con la política «alcalde» y comprueba la pantalla final, y reiniciar pide confirmación.

Los bots (`bots.js`) juegan cientos de partidas con tiempo simulado de 400 ms por decisión: una que actúa al azar (la base, no debe ganar nunca), un alcalde que reasigna oficios según el cuello de botella, espanta moscas, pide la siesta al aviso del calor, premia huelguistas, construye en orden y decide los decretos (la solucionadora, ~90 %) y una persona distraída que mira la pantalla a ratos (la humana, ~45 %). Comprueban que todas las combinaciones de decretos se pueden ganar, que la jalea se conserva, que no hay entidades fuera de rango y que el resultado es determinista. Lo que no se puede medir con bots: si las manías de los gelatinitos son graciosas y si el Rey enoja o divierte; eso lo dicen las personas que jueguen.

## Textos y chino

Todo texto visible va por `X.t()` y existe en español, inglés y chino con las mismas marcas `{n}`. El chino solo usa caracteres de GB2312, y una persona hablante nativa lo revisa antes de publicar.
