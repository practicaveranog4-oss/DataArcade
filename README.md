# DataArcade

Juego educativo interactivo para la asignatura Estructura de Datos.

**Jugar en línea:** https://practicaveranog4-oss.github.io/DataArcade/

Complementa a [IDE C](https://practicaveranog4-oss.github.io/ide-c-mejorado/): en DataArcade se
entiende la estructura moviendo punteros; en IDE C se programa en C. Las convenciones que comparten
(nombres del Lab 2, reglas de `malloc` y `free`) están en [DECISIONES.md](DECISIONES.md).

Documentación técnica: [SPEC.md](SPEC.md) (qué hace y qué debe cumplir),
[ARQUITECTURA.md](ARQUITECTURA.md) (cómo está construida) y [PROGRESO.md](PROGRESO.md) (avance
por funcionalidad y por tarjeta).

## Cómo ejecutarlo en tu computador

Requisitos: [Node.js](https://nodejs.org/) 20.19 o superior (recomendado 22).

```bash
npm install        # instala dependencias (solo la primera vez)
npm run dev        # servidor de desarrollo: abre http://localhost:5173/DataArcade/
npm test           # pruebas unitarias (Vitest)
npm run build      # genera el sitio final en dist/
npm run preview    # sirve dist/ para revisarlo como quedará publicado
```

Para probarlo en tu celular en la misma red Wi-Fi: `npm run dev -- --host` y abre la
dirección "Network" que muestra la terminal.

## Estructura del proyecto

```
src/
  core/   lógica del juego, sin depender de la interfaz (se prueba con Vitest),
          incluido el código C equivalente de Pilas y colas (codigoCPilasColas.js)
          y las estructuras auxiliares (estructurasAuxiliares.js, seleccionMover.js)
  ui/     interfaz: pantallas, estilos e interacción
  main.js punto de entrada
.github/workflows/deploy.yml   publica en GitHub Pages en cada push a main
```

Las rutas usan hash (`#/listas`, `#/pilas-colas`) para que recargar la página en GitHub
Pages no dé error 404.

## Lista de verificación en celular y computador (MVP-08)

Probar con la versión publicada (https://practicaveranog4-oss.github.io/DataArcade/) en los tres
navegadores. Marcar cada caso con ✅ (funciona), ❌ (falla: anotar qué pasó) o — (no aplica).

| # | Caso | Chrome (Android) | Safari (iPhone) | Escritorio |
|---|---|---|---|---|
| 1 | El menú carga y las tarjetas «Listas enlazadas» y «Pilas y colas» abren su minijuego; las de «Próximamente» no se pueden tocar | ✅ | ✅ | ✅ |
| 2 | Todo botón, pestaña y celda de nodo se toca sin errar al vecino (mínimo 44 × 44 px) | ✅ | ✅ | ✅ |
| 3 | Tocar dos veces seguidas un botón (p. ej. `push`, o un puntero en el tablero) no hace zoom | ✅ | ✅ ¹ | ✅ |
| 4 | Pellizcar para hacer zoom sí funciona (accesibilidad) | ✅ | ✅ | — |
| 5 | Escribir en `data` (Listas) o en el valor de `push`/`enqueue` (Pilas) no hace zoom automático | ✅ | ✅ | — |
| 6 | No hay scroll horizontal de la página; solo el tablero de Listas se desliza de lado cuando la lista no cabe | ✅ | ✅ | ✅ |
| 7 | En vertical: Listas (práctica libre y niveles 1 a 3) y Pilas y colas (práctica libre y niveles 1 a 3) se pueden jugar completos | ✅ | ✅ | — |
| 8 | En horizontal: lo mismo que el caso 7; la cabecera se compacta y el mensaje queda junto a los botones de Pilas y colas | ✅ | ✅ | — |
| 9 | Al girar el celular en medio de un nivel no se pierde lo hecho y las flechas de Listas se redibujan bien | ✅ | ✅ | — |
| 10 | Listas, Comprobar en un nivel superado: «Programa NOMBRE en IDE C» abre el Lab 2 en la función correcta (`&funcion=pushFront`, `pushCurrent` o `popCurrent`) en otra pestaña | ✅ | ✅ | ✅ |
| 11 | Listas, Práctica libre: la felicitación «Prográmalo en IDE C» abre la función correcta (`pushBack` → `pushCurrent`; `popFront`/`popBack` → `popCurrent`) | ✅ | ✅ | ✅ |
| 12 | Botón «IDE C - Lab 2» (Listas): abre `?ej=lab2-lista` en otra pestaña | ✅ | ✅ | ✅ |
| 13 | Después de abrir IDE C se puede volver a DataArcade (cambiando de pestaña) y el nivel sigue como estaba | ✅ | ✅ | ✅ |
| 14 | Las animaciones de Pilas y colas se ven fluidas; con «reducir movimiento» activado en el sistema no hay animación | ✅ ² | ✅ ² | ✅ ² |
| 15 | «Volver al menú» y las pestañas de niveles funcionan, y el botón Atrás del navegador vuelve a la pantalla anterior | ✅ | ✅ | ✅ |

**Resultado en dispositivos reales (11-12-2026)**: los 15 casos aprobados en Android (Chrome),
iPhone (Safari) y computador, sobre la versión publicada.

1. En la primera pasada (commit `48fd951`), el doble toque hacía zoom en el menú principal en
   iPhone (Safari). Se corrigió con un manejador de clic en el contenedor de la app (commit
   `e8eb6d7`, ver `src/ui/app.js`) y se volvió a probar: ya no hace zoom.
2. Animaciones fluidas en los tres; el ajuste «Reducir movimiento» del sistema no se probó.

Revisión automática (Chrome, 11-12-2026), en 360 × 780, 390 × 844, 780 × 360, 844 × 390 y
1280 × 800, en las 9 pantallas (menú, Listas libre y niveles 1 a 3, Pilas y colas libre y
niveles 1 a 3): ningún elemento tocable mide menos de 44 × 44 px y ninguna pantalla tiene scroll
horizontal.

## Pruebas manuales por tarjeta

### MVP-30 (#40): arrastrar elementos en Pilas y colas

Pedido por el profesor el 22-12-2026. Aprobada por el usuario el 24-12-2026 en la página privada de
prueba, en computador y en celular (8 de 8 casos). Revisión automática en 360 × 740 y 1280 × 800: sin
scroll horizontal de la página ni errores.

| # | Caso | Resultado |
|---|---|---|
| 1 | Arrastrar el tope a una auxiliar, luego uno de más abajo y luego todos: una línea, `for` y `while` | ✅ |
| 2 | Soltar fuera de un destino no cambia nada | ✅ |
| 3 | Tocar el tope y «Asignar a» una variable no lo saca (`top`); arrastrar otro elemento a esa variable sí (`pop`) | ✅ |
| 4 | Arrastrar una variable a una pila y usar `printf` | ✅ |
| 5 | Sin arrastrar: tocar origen, destino y «Mover» | ✅ |
| 6 | `copia_pila` completa arrastrando: sale la felicitación con el botón a IDE C | ✅ |
| 7 | Nivel 4 resuelto con pilas; con una cola, Comprobar explica la regla | ✅ |
| 8 | Celular: deslizar rápido sobre un elemento desplaza la página y no lo arrastra | ✅ |

### MVP-28 (#38): conectar tocando un nodo y luego otro

Pedido por el profesor el 22-12-2026. Aprobada por el usuario el 23-12-2026 en la página privada de
prueba, en computador y en celular (9 de 9 casos). Revisión automática en 360 × 740 y 1280 × 800: sin
scroll horizontal de la página ni errores.

| # | Caso | Resultado |
|---|---|---|
| 1 | Lista doble: tocar un nodo y luego otro conecta con `next` y escribe su línea de C | ✅ |
| 2 | Elegir `prev` y tocar la celda `next` de otro nodo conecta `prev` con ese nodo, sin que el tablero se mueva entre toques; con nodos casi pegados o uno debajo del otro, «Cortar (= NULL)», `prev`, `next` y `data…` no tapan nada (ajustado durante la prueba) | ✅ |
| 3 | Tocar el mismo nodo dos veces, o «Cancelar», quita la selección | ✅ |
| 4 | Tocar `aux` o `list->head` y luego un nodo conecta como antes | ✅ |
| 5 | `data…` permite cambiar el valor o «Asignar a» una variable, que aparece en el tablero; `printf` la muestra en «Salida» | ✅ |
| 6 | Lista simple: usa `next` directo y bajo el nodo solo sale `data…` | ✅ |
| 7 | `NULL`, `malloc`, `free`, cortar una flecha y el bloqueo por fuga siguen igual; Deshacer desbloquea | ✅ |
| 8 | «Crear nodo» y un `pushFront` completo: sale la felicitación con el botón a IDE C | ✅ |
| 9 | Niveles 1 a 4 completados con el gesto nuevo; el 4 termina con `return` | ✅ |

### MVP-29 (#39): seleccionar pilas y colas tocándolas y `pop` sin `top` previo

Pedido por el profesor el 22-12-2026. Aprobada por el usuario el 23-12-2026 en la página privada de
prueba, en computador y en celular (8 de 8 casos). Revisión automática en 360 × 740 y 1280 × 800: sin
scroll horizontal ni errores en la página. Reemplaza los casos 1 y 2 de MVP-23.

| # | Caso | Resultado |
|---|---|---|
| 1 | Práctica libre y nivel 1: `pop` sin `top`, varias veces seguidas; con la pila vacía, avisa que está vacía | ✅ |
| 2 | Nivel 3: `pop` ante un cierre, sin `top`, sigue pidiendo revisar el tope | ✅ |
| 3 | Práctica libre con 2 auxiliares: la primera estructura tocada queda como «Origen» y la segunda como «Destino», también vacías | ✅ |
| 4 | Tocar una tercera reemplaza el destino; tocar el destino lo quita; tocar el origen borra la selección | ✅ |
| 5 | Tocar el segundo elemento de `pila` y luego un elemento de otra estructura con elementos: mueve 2 y la otra es el destino | ✅ |
| 6 | «Mover» hasta vaciar el origen: la selección se mantiene mientras quedan elementos y se limpia al vaciarse | ✅ |
| 7 | Nivel 4 resuelto tocando las estructuras | ✅ |
| 8 | Computador: elegir con Tab y Enter, sin perder el foco | ✅ |

### MVP-17 (#27): laboratorio visual de Listas (crear nodo y conectar con clic)

Aprobada por el usuario el 17-12-2026 en la página privada de prueba (4 de 4 casos). Revisión
automática en 360 × 900 y 1280 × 900: arrastre con mouse, toque y teclado; ningún elemento tocable
mide menos de 44 × 44 px; sin scroll horizontal de la página ni errores en la consola. Los niveles
1 a 3 mantienen su tablero por filas.

| # | Caso | Resultado |
|---|---|---|
| 1 | Lista doble, «Crear nodo» y `pushFront` completo: declara `Node * nuevo = (Node *) malloc(sizeof(Node));` y el nodo aparece con `?`; `data` en `1`, `prev` en `NULL`, `next` al `3`, `prev` del `3` al nuevo y `head` al nuevo, y sale la felicitación de `pushFront` | ✅ |
| 2 | Reutilizar `nuevo` y declarar `nuevo2`: el segundo «Crear nodo» reutiliza `nuevo` (ya en la lista) y el tercero declara `nuevo2` | ✅ |
| 3 | Arrastrar nodos en el lienzo desde el asa `⠿`: las flechas siguen al nodo, sin escribir código ni pasar por Deshacer | ✅ |
| 4 | Bloqueo por fuga: dejar `nuevo2 = NULL` sin enlazar su nodo bloquea el tablero con solo Deshacer activo, y Deshacer lo recupera | ✅ |

### MVP-23 (#33): `top` antes de `pop` y decisión inmediata sin match en paréntesis

Ajuste pedido por el profesor en la sesión presencial del 17-12-2026. Aprobada por el usuario el
17-12-2026 en la página privada de prueba (4 de 4 casos). Revisión automática en 360 × 740 y
1280 × 800: sin scroll horizontal ni errores en la consola.

| # | Caso | Resultado |
|---|---|---|
| 1 | Práctica libre, Pila: `pop` sin `top` no se ejecuta y pide revisar el tope con `top`; después de `top` deja sacar, y el siguiente `pop` vuelve a exigir `top` | ✅ |
| 2 | Nivel 1 · Pila: respeta la regla de `top` antes de `pop`, y sigue mostrando el aviso propio del nivel cuando el primer elemento en salir no es el `4` | ✅ |
| 3 | Nivel 3, expresión 1 `({[]})` (con match): ante cada cierre exige `top`, confirma el match y permite `pop` hasta completar y pasar a la expresión 2 | ✅ |
| 4 | Nivel 3, expresión 2 `([)]` (sin match): `top` avisa que no hace match, marca el cierre en rojo y activa de inmediato «Sí, balanceada» / «No está balanceada». El botón `pop` no se ve deshabilitado: al presionarlo no hace la acción y muestra que no hizo match y que hay que decidir si está balanceada | ✅ |

### MVP-16 (#26): nivel 4 «Invertir una pila»

Aprobada por el usuario el 16-12-2026 en la página privada de prueba (4 de 4 casos). Revisión
automática en 360 × 900 y 1280 × 900: sin scroll horizontal ni errores en la consola; al superar el
nivel quedan deshabilitados todos los controles salvo Deshacer, Reiniciar y «Volver al menú».

| # | Caso | Resultado |
|---|---|---|
| 1 | Al completar el nivel 3 aparece «Siguiente: nivel 4» y lleva a Nivel 4 · Pila | ✅ |
| 2 | Comprobar antes de invertir muestra el estado actual de la pila (`4, 3, 2, 1` de arriba hacia abajo) y la pista sobre cuántos traspasos entre pilas se necesitan | ✅ |
| 3 | Invertir con una cola auxiliar (`pila` → `aux1` → `pila`): Comprobar no dice que la pila quedó mal, explica que el nivel se resuelve con pilas auxiliares y sugiere Deshacer o Reiniciar | ✅ |
| 4 | Dos pilas auxiliares y tres traspasos completos con Todos (`pila` → `aux1` → `aux2` → `pila`): el código C muestra los `push` iniciales y los tres `while`, solo quedan `top`, `isEmpty` y Comprobar, y sale «¡Nivel 4 superado!» | ✅ |

### MVP-15 (#25): varias pilas y colas en Práctica libre, con ciclos en el código C

Aprobada por el usuario el 16-12-2026 en la página privada de prueba (4 de 4 casos). Revisión
automática en 360 × 900 y 1280 × 900: sin scroll horizontal ni errores en la consola.

| # | Caso | Resultado |
|---|---|---|
| 1 | Pila: agregar `aux1` (pila), `aux2` (cola) y `aux3` (pila); al llegar a 3 de 3 se deshabilitan los botones; quitar `aux3` sin usarla borra su declaración del código C | ✅ |
| 2 | Mover 1 elemento (`push(aux1, pop(pila));`), 2 tocando el segundo desde arriba (`for (int i = 0; i < 2; i++) push(aux1, pop(pila));`, origen en amarillo y destino con borde punteado verde) y todos de `aux1` a `aux2` (`while (!isEmpty(aux1)) enqueue(aux2, pop(aux1));`), con el comentario de los valores movidos | ✅ |
| 3 | Mover desde `aux1` vacía muestra el error sin cambiar el código; Quitar deshabilitado mientras `aux2` tiene elementos; quitar `aux1` ya usada mantiene su declaración y la siguiente auxiliar recibe un nombre nuevo; Deshacer revierte elementos y código | ✅ |
| 4 | Cola: 3 `enqueue` y una cola auxiliar; mover 2 con `for` y todos de vuelta con `while` genera `dequeue(cola)` y `dequeue(aux1)` | ✅ |

### MVP-14 (#24): código C equivalente en un panel desplegable

Aprobada por el usuario el 16-12-2026 en la página privada de prueba (4 de 4 casos). Revisión
automática en 360 × 900 y 1280 × 900, en Práctica libre y niveles 1 a 3: el panel parte cerrado
(`aria-expanded="false"`), el botón mide 44 px de alto; sin scroll horizontal ni errores en la consola.

| # | Caso | Resultado |
|---|---|---|
| 1 | Práctica libre, Pila: parte con `Stack * pila = createStack();`, `top` e `isEmpty` muestran su retorno como comentario, `int x = pop(pila);` se declara solo en el primer `pop` y después se reutiliza `x = pop(pila);`; Deshacer y Reiniciar actualizan el código | ✅ |
| 2 | Con el panel abierto, cambiar a Cola lo mantiene abierto y muestra `Queue * cola = createQueue();` con `enqueue`, `front`, `dequeue` e `isEmpty` | ✅ |
| 3 | Nivel 1 genera enteros sin comillas; nivel 2 agrega `// capacidad: 3` y usa texto entre comillas dobles (`enqueue(cola, "Ana");`, `char * s = dequeue(cola);`) | ✅ |
| 4 | Nivel 3: los símbolos son `char` con comillas simples (`push(pila, '(');`, `char c = pop(pila);`) | ✅ |

### MVP-13 (#23): caso 2 de paréntesis balanceados con recorrido completo

Aprobada por el usuario el 15-12-2026 en la página privada de prueba (5 de 5 casos). Revisión
automática en 360 × 900 y 1280 × 900: sin scroll horizontal ni errores en la consola.

| # | Caso | Resultado |
|---|---|---|
| 1 | Nivel 3, caso 1 `({[]})`: push, push, push, pop, pop, pop y «Sí, balanceada» funciona como antes | ✅ |
| 2 | Caso 2 `([)]`: tras push, push, los botones del veredicto están deshabilitados | ✅ |
| 3 | `pop` con `)`: aviso «`)` no cierra a `[`», el cierre queda marcado en rojo y se puede seguir | ✅ |
| 4 | Segundo `pop`: segundo desajuste, «Era el último símbolo» y se habilita el veredicto | ✅ |
| 5 | «Sí, balanceada» es un error que explica los 2 desajustes; «No está balanceada» supera el nivel con el resumen; Deshacer funciona en medio del caso | ✅ |

### MVP-12 (#22): bloqueo inmediato de nodos inaccesibles en Listas

Aprobada por el usuario el 15-12-2026 en la página privada de prueba (4 de 4 casos). Revisión
automática en 360 × 900 y 1280 × 900, en Práctica libre y nivel 3: con el tablero bloqueado solo
Deshacer queda activo; sin scroll horizontal ni errores en la consola.

| # | Caso | Resultado |
|---|---|---|
| 1 | Nivel 3: `prev` del nodo 5 → `NULL` y `head` → nodo 5 bloquea el tablero al instante, marca el nodo 3 como inaccesible y deshabilita los demás controles; Deshacer lo vuelve accesible y desbloquea | ✅ |
| 2 | Práctica libre, lista simple: `head` → nodo 7 deja inaccesibles los nodos 3 y 5 a la vez y bloquea; Deshacer recupera y, al repetir la acción, vuelve a bloquearse | ✅ |
| 3 | Nivel 3: guardar el nodo 3 en `aux` antes de desconectarlo no bloquea, y se puede liberar con `free` | ✅ |
| 4 | Nivel 1 resuelto normalmente con Comprobar → «¡Nivel superado!» (sin regresiones) | ✅ |

## Privacidad

El sitio no usa analítica, cookies ni formularios: no recopila ningún dato.
