# Progreso de DataArcade

Avance por funcionalidad y por tarjeta. El día a día está en la bitácora; los requisitos, en
[SPEC.md](SPEC.md).

Última actualización: 24-12-2026. Versión publicada: commit `2db9a59` (MVP-08), en
https://practicaveranog4-oss.github.io/DataArcade/.

## En números

- Tarjetas MVP: 27 cerradas y 4 abiertas (MVP-20, MVP-22, MVP-25 y MVP-31). Tarjetas EXTRA: 8 abiertas.
- Pruebas unitarias: 317, todas pasan.
- Prueba en dispositivos reales: 15 de 15 casos aprobados en Android (Chrome), iPhone (Safari) y
  computador (11-12-2026; detalle en el README).

## Por funcionalidad

| Funcionalidad | Estado | Qué falta |
|---|---|---|
| Menú con Estructuras y TDAs | Publicado | Abrir «Tablas hash» (MVP-22) |
| Listas enlazadas: Práctica libre y niveles 1 a 3 | Publicado (con bloqueo de nodos inaccesibles, MVP-12; Práctica libre como laboratorio con «Crear nodo» y lienzo con nodos que se arrastran, MVP-17; cortar cualquier flecha, MVP-18) | — |
| Pilas y colas: Práctica libre y niveles 1 a 4 | Publicado (código C desplegable, MVP-14; varias estructuras con ciclos, MVP-15; nivel 4 «Invertir una pila», MVP-16; `top` antes de `pop` y decisión inmediata sin match en paréntesis, MVP-23, que reemplaza el recorrido completo de MVP-13; `pop` sin `top` previo en Práctica libre y nivel 1, MVP-29; elementos y variables que se arrastran, MVP-30) | — |
| Conexión con IDE C (Lab 2 en Listas y Lab 1 en Pilas y colas, por función) | Publicado (Lab 1 desde el 18-12-2026, MVP-24: botón permanente, nivel 3 → `parentesisBalanceados` y `copia_pila` en Práctica libre) | Lab 3 con Tabla hash (MVP-22) |
| Celular y computador | Publicado y probado | Revisar en 360 px cada tarjeta nueva |
| Variables y funciones desbloqueables (todos los TDAs) | Variables, `printf` y `return` publicados (MVP-19: Práctica libre de Listas y de Pilas y colas, nivel 4 de Listas) | MVP-20 |
| Tabla hash | Modelo del Lab 3 listo, sin pantalla todavía (MVP-21) | MVP-22 (vista y Práctica libre) y MVP-31 (niveles) |
| Interacción más directa (feedback del profesor, 22-12-2026) | El estado se conserva al cambiar de pestaña (MVP-26); los nodos se mueven manteniéndolos presionados, también en los niveles (MVP-27); las pilas y colas se eligen tocándolas (MVP-29); los nodos se conectan tocando uno y luego otro (MVP-28); los elementos de pilas y colas se arrastran (MVP-30) | Mejora pendiente: en Listas, desplazar el tablero solo al arrastrar un nodo hacia el borde |

## Tarjetas cerradas

| Tarjeta | Qué | Fecha | Commit |
|---|---|---|---|
| MVP-01 (#1) | Proyecto base y publicación automática | 09-12-2026 | `d120bb0` |
| MVP-02 (#2) | Menú con Estructuras y TDAs | 09-12-2026 | `9554f6e` |
| MVP-03 (#3) | Lógica de lista enlazada con pruebas | 09-12-2026 | `1198c4a` |
| MVP-04 (#4) | Vista e interacción de Listas (táctil y mouse) | 09-12-2026 | `e949fd3` |
| MVP-09 (#17) | Decisiones compartidas con IDE C | 10-12-2026 | `a716ecf` |
| MVP-10 (#18) | Convención del Lab 2 y basura tras `malloc` | 10-12-2026 | `0fae54e` |
| MVP-05 (#5) | Retroalimentación y Comprobar | 10-12-2026 | `2d8f48f` |
| MVP-11 (#19) | Detección de operaciones y enlace a IDE C | 10-12-2026 | `2d8f48f` |
| MVP-06 (#6) | Niveles 1 a 3 de Listas | 11-12-2026 | `8187cc4` |
| MVP-07 (#7) | Pilas y colas: Práctica libre y 3 niveles | 11-12-2026 | `8187cc4` |
| MVP-08 (#8) | Prueba en celular y computador | 11-12-2026 | `2db9a59` |
| MVP-13 (#23) | Paréntesis balanceados: caso 2 con recorrido completo | 15-12-2026 | `284d2d7` |
| MVP-12 (#22) | Bloqueo inmediato de nodos inaccesibles en Listas | 15-12-2026 | `80ef77f` |
| MVP-14 (#24) | Código C equivalente en Pilas y colas (panel desplegable) | 16-12-2026 | `ae6bf94` |
| MVP-15 (#25) | Varias pilas y colas en Práctica libre, con ciclos en el código C | 16-12-2026 | `2504276` |
| MVP-16 (#26) | Nivel 4 de Pilas y colas: «Invertir una pila» | 16-12-2026 | `6a2e4e7` |
| MVP-23 (#33) | `top` antes de `pop` y decisión inmediata sin match en paréntesis (profesor, 17-12-2026) | 17-12-2026 | `d065592` |
| MVP-17 (#27) | Listas: laboratorio visual («Crear nodo», conectar con clic, lienzo con arrastre) | 17-12-2026 | `f83996f` |
| MVP-18 (#28) | Listas: cortar cualquier flecha (= NULL), con área táctil de 44 px y doble clic | 18-12-2026 | `8669392` |
| MVP-19 (#29) | Variables con `printf` y `return` (Práctica libre y nivel 4 de Listas «Buscar el mayor») | 18-12-2026 | `bd7a5d4` |
| MVP-24 (#34) | Pilas y colas: IDE C - Lab 1 (botón, nivel 3 y `copia_pila` con variables en «Mover») | 18-12-2026 | `c5e88a9`, `0b6bfb8` |
| MVP-21 (#31) | Tabla hash: modelo del Lab 3 con pruebas | 22-12-2026 | `0d92b9d` |
| MVP-26 (#36) | Conservar el estado al cambiar de pestaña | 22-12-2026 | `422f4a9` |
| MVP-27 (#37) | Listas: mover nodos manteniendo presionado, también en los niveles | 22-12-2026 | `1f4d9e7` |
| MVP-29 (#39) | Pilas y colas: seleccionar tocando la estructura y `pop` sin `top` previo | 23-12-2026 | `a4c0247` |
| MVP-28 (#38) | Listas: conectar tocando un nodo y luego otro; variables en el tablero | 23-12-2026 | `61d63b7` |
| MVP-30 (#40) | Pilas y colas: arrastrar elementos y variables, botones mínimos | 24-12-2026 | `c6c73a8` |

## Semana del 21 al 24-12-2026 y siguiente

Reorganizada el 22-12-2026 con el feedback del profesor (`DECISIONES.md`, sección 6). El jueves 24 se
trabaja hasta las 13:00 y el viernes 25 es feriado.

| Orden | Tarjeta | Qué | Estado |
|---|---|---|---|
| 1 | MVP-21 (#31) | Tabla hash: modelo del Lab 3 | Cerrada (22-12-2026) |
| 2 | MVP-26 (#36) | Conservar el estado al cambiar de pestaña | Cerrada (22-12-2026) |
| 3 | MVP-27 (#37) | Listas: mover nodos manteniendo presionado | Cerrada (22-12-2026) |
| 4 | MVP-29 (#39) | Pilas y colas: seleccionar tocando la estructura y `pop` sin `top` previo | Cerrada (23-12-2026) |
| 5 | MVP-28 (#38) | Listas: conectar tocando un nodo y luego otro | Cerrada (23-12-2026), adelantada |
| 6 | MVP-30 (#40) | Pilas y colas: arrastrar elementos, botones mínimos | Cerrada (24-12-2026), adelantada |
| 7 | MVP-22 (#32) | Tabla hash: vista y Práctica libre paso a paso | Semana siguiente |
| 8 | MVP-31 (#41) | Tabla hash: niveles paso a paso con enlace a IDE C | Semana siguiente |
| 9 | MVP-25 (#35) | Niveles nuevos a partir del libro | Semana siguiente |
| 10 | MVP-20 (#30) | Funciones desbloqueables | Semana siguiente |

## Semana del 15 al 18-12-2026

Orden de trabajo (una persona, una tarjeta tras otra). Acordado con el profesor el 14-12-2026; días
ajustados el 15-12-2026 por la sesión presencial con el profesor del jueves 17-12 en la mañana: lo
que se le muestra queda listo el miércoles, y el nivel 4 se hace después, con su feedback. El
16-12-2026 se adelantó y publicó MVP-16 para mostrar la app completa en la sesión; los ajustes que
pida el profesor sobre las tarjetas de la semana irán en commits nuevos.

| Prioridad | Tarjeta | Qué | Estado |
|---|---|---|---|
| 1 | MVP-13 (#23) | Pilas y colas: caso 2 del nivel 3 con recorrido completo | Cerrada (15-12-2026) |
| 2 | MVP-12 (#22) | Listas: bloqueo inmediato de nodos inaccesibles | Cerrada (15-12-2026) |
| 3 | MVP-14 (#24) | Pilas y colas: código C en panel desplegable | Cerrada (16-12-2026) |
| 4 | MVP-15 (#25) | Pilas y colas: varias estructuras y ciclos | Cerrada (16-12-2026) |
| 5 | MVP-16 (#26) | Pilas y colas: nivel 4 «Invertir una pila» | Cerrada (16-12-2026) |
| — | MVP-23 (#33) | Pilas y colas: `top` antes de `pop` y decisión inmediata sin match (pedido del profesor el 17-12-2026) | Cerrada (17-12-2026) |
| — | MVP-24 (#34) | Pilas y colas: integración con IDE C - Lab 1 (botón, nivel 3 y `copia_pila`) | Cerrada (18-12-2026) |
| 6 | MVP-17 (#27) | Listas: laboratorio visual | Cerrada (17-12-2026) |
| 7 | MVP-18 (#28) | Listas: cortar enlaces | Cerrada (18-12-2026) |
| 8 | MVP-19 (#29) | Variables con `printf` y `return` | Cerrada (18-12-2026) |
| 9 | MVP-20 (#30) | Funciones desbloqueables | Semana siguiente |
| 10 | MVP-21 (#31) | Tabla hash: modelo del Lab 3 | Semana siguiente |
| 11 | MVP-22 (#32) | Tabla hash: vista, niveles y enlace a IDE C | Semana siguiente |

Las tarjetas EXTRA-01 a EXTRA-08 (#9 a #16) y los detalles cosméticos van al final.
