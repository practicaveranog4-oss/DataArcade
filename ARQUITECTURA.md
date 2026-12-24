# Arquitectura de DataArcade

Cómo está construida la app. Qué debe hacer está en [SPEC.md](SPEC.md) y las reglas compartidas
con IDE C, en [DECISIONES.md](DECISIONES.md).

Última actualización: 22-12-2026.

## Tecnología

- **JavaScript sin framework** (módulos ES), HTML y CSS.
- **Vite** para el servidor de desarrollo y la compilación (`base: '/DataArcade/'`).
- **Vitest** para las pruebas unitarias: 145 pruebas en 8 archivos (14-12-2026).
- **GitHub Actions** (`.github/workflows/deploy.yml`): en cada push a `main` instala, corre las
  pruebas, compila y publica en GitHub Pages. Si una prueba falla, no se publica.

## Principio: lógica pura separada de la interfaz

```
src/
  core/   lógica del juego, sin DOM: modelos, reglas, niveles, rutas (se prueba con Vitest)
  ui/     interfaz: pantallas, estilos e interacción (lee y dibuja lo que entrega core)
  main.js punto de entrada: carga los estilos y monta la app
```

- `core` no importa nada de `ui`. Cada operación del modelo recibe un estado y devuelve un
  resultado nuevo, sin modificar el anterior: `{ ok: true, estado, linea, avisos }` o
  `{ ok: false, error, mensaje }`. `linea` es la línea de C equivalente.
- Deshacer y Reiniciar funcionan porque la sesión guarda la lista de estados anteriores.
- Niveles, catálogo de minijuegos y operaciones de IDE C se definen **como datos**: agregar un
  nivel o un minijuego es sumar una entrada.
- Las rutas usan hash (`#/listas`, `#/pilas-colas?nivel=2`) para que recargar en GitHub Pages no
  dé error 404.

## Módulos actuales

### `src/core`

| Módulo | Qué hace |
|---|---|
| `listaEnlazada.js` | Simulación de la memoria de C con la convención del Lab 2: `malloc` con basura `?`, asignación de punteros, `data`, `free`, nodos alcanzables y perdidos, recorrido y comparación con el objetivo de un nivel |
| `accionesLista.js` | Traduce los toques (puntero y luego destino) a operaciones del modelo; «Crear nodo» del laboratorio (`crearNodoLibre`); sesión con historial para Deshacer y Reiniciar |
| `posicionesLista.js` | Posición visual de cada nodo en el lienzo de Listas, en Práctica libre y niveles (MVP-17, MVP-27): ubica los nodos nuevos sin mover los demás; no toca punteros ni el historial |
| `conexionLista.js` | Qué hace un toque en un nodo de Listas: elegirlo como origen, cambiar de puntero, soltarlo o conectar (MVP-28) |
| `ubicarBoton.js` | Lugar libre más cercano para un botón flotante del tablero de Listas, sin tapar nodos ni textos (MVP-28) |
| `seleccionMover.js` | Origen y destino elegidos tocando las pilas, colas y variables (MVP-29, MVP-30): alternativa a arrastrar, en Práctica libre y nivel 4 |
| `nivelesListas.js` | Niveles 1 a 3 de Listas (`pushFront`, `pushCurrent`, `popCurrent`) como datos |
| `operacionesTDA.js` | Reconoce por el resultado (estado antes y después) cuándo el estudiante completó una operación del Lab 2 en Práctica libre |
| `ideC.js` | Todo lo que depende de IDE C en un solo lugar: enlaces `?ej=<lab>&funcion=<nombre>` y equivalencias (`pushBack` → `pushCurrent`) |
| `pilasColas.js` | Modelos de Pila y Cola con los nombres del profesor, capacidad opcional y errores |
| `nivelesPilasColas.js` | Niveles 1 a 3 de Pilas y colas (traspaso y paréntesis) y la lógica de una partida |
| `tablaHash.js` | Tabla hash del Lab 3 (`HashMap`, `Pair`): sondeo lineal circular, pares inválidos y `enlarge`. Cada operación entrega las casillas revisadas, para mostrar el sondeo paso a paso en MVP-22 |
| `memoriaPantallas.js` | Memoria de la visita (MVP-26): cada vista guarda su estado al salir y lo recupera al volver, por pantalla (Práctica libre o nivel) y variante (doble / simple, Pila / Cola). Se crea en `ui/app.js`; no usa `localStorage` |
| `catalogo.js` | Minijuegos por categoría; `ruta: null` = «Próximamente» |
| `rutas.js` | Rutas con hash y sus parámetros |

### `src/ui`

| Módulo | Qué hace |
|---|---|
| `app.js` | Dibuja la pantalla según la ruta: menú o minijuego. Evita el zoom por doble toque en iPhone |
| `listas/vistaListas.js` | Tablero de Listas: caja `List * list`, nodos, variables locales, panel de código C, Deshacer, memoria perdida o liberada |
| `listas/flechas.js` | Flechas SVG de los punteros, recalculadas al cambiar el estado, el tamaño o la posición de un nodo |
| `pilasColas/vistaPilasColas.js` | Pila vertical y cola horizontal animadas, lista «Llamadas», Deshacer y Reiniciar |
| `componentes/arrastre.js` | Arrastre manteniendo presionado (MVP-27): distingue el toque corto, el desplazamiento de la página y el arrastre, con mouse y con el dedo. Lo usan Listas y Pilas y colas (MVP-30), donde además desplaza la página al llegar al borde |
| `componentes/mensaje.js` | Mensajes de retroalimentación comunes (éxito, felicitación, aviso, error) |
| `estilos.css` y los `.css` de cada minijuego | Estilos; botones y celdas de al menos 44 × 44 px |

## Cambios previstos (semana del 15-12-2026 y siguiente)

Propuesta de dónde va cada tarjeta nueva; se ajusta al implementarla.

| Tarjeta | Cambio en la arquitectura |
|---|---|
| MVP-12 (#22) | `accionesLista.js`: estado «bloqueado» de la sesión cuando `nodosPerdidos` no está vacío; solo `deshacer` lo saca. La vista deshabilita todo salvo Deshacer |
| MVP-13 (#23) | `nivelesPilasColas.js`: en el caso 2, registrar desajustes y habilitar la decisión solo al final |
| MVP-14 (#24) | Nuevo `core/codigoPilasColas.js`: genera el código C desde el historial de la partida. Panel desplegable en la vista |
| MVP-15 (#25) | Partida con varias estructuras (principal y auxiliares) y operación «mover k elementos», que genera `for` o `while` |
| MVP-16 (#26) | Nivel 4 como datos en `nivelesPilasColas.js` |
| MVP-17 y MVP-18 (#27, #28) | Práctica libre de Listas como laboratorio: posición visual de cada nodo en `posicionesLista.js` (no cambia punteros), «Crear nodo» (`crearNodoLibre`, hecho en MVP-17) y «Cortar (= NULL)» como acciones de `accionesLista.js` |
| MVP-19 (#29) | Nuevo `core/variables.js`, común a todos los minijuegos: variables `int`, `printf` y `return` con sus líneas de C |
| MVP-20 (#30) | Nuevo `core/funcionesDesbloqueables.js`: registra las operaciones reconocidas (Lab 2 y propias) y las aplica en un paso |
| MVP-22 (#32) | Nueva `ui/hash/vistaHash.js`; `core/tablaHash.js` acepta la función hash elegida; ruta `#/hash`; la tarjeta del menú deja de ser «Próximamente» |
| MVP-31 (#41) | Nuevo `core/nivelesHash.js`: niveles como datos y validación de cada paso |
