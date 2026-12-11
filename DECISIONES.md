# Decisiones importantes

Convenciones y reglas que comparten **DataArcade** (entender la estructura manipulando memoria y
punteros) e **[IDE C](https://practicaveranog4-oss.github.io/ide-c-mejorado/)** (programarla y
probarla en C real). Este archivo es la referencia común: si una decisión cambia, se actualiza aquí
primero, con fecha y motivo, y después el código.

Última actualización: 10-12-2026 (sesión presencial con el profesor y acuerdo con IDE C).

## 1. Nombres: convención del Lab 2

Se usan los nombres del laboratorio que evalúa el profesor (Lab 2 de IDE C, `list.h`):

```c
typedef struct Node Node;
typedef struct List List;

struct Node {
    int data;     // en el Lab 2 es void *; en el juego, int (autorizado por el profesor)
    Node * next;  // siguiente nodo
    Node * prev;  // nodo anterior (solo en lista doble)
};

struct List {
    Node * head;    // primer nodo
    Node * tail;    // último nodo
    Node * current; // nodo actual del recorrido
};
```

- Cada nivel parte con una `List * list` ya creada (como después de `createList()` y las
  inserciones que pide el nivel). El estudiante la manipula con `list->head`, `list->tail` y
  `list->current`.
- Las variables locales auxiliares son de tipo `Node *` (por ejemplo `nuevo`, `aux`) y cada nivel
  declara solo las que necesita.
- El código C que muestra el juego usa estos nombres:
  `nuevo = (Node *) malloc(sizeof(Node));`, `nuevo->data = 5;`, `nuevo->next = list->head;`.

**Por qué:** que lo que el estudiante manipula en DataArcade sea lo mismo que después escribe en
IDE C y en el laboratorio evaluado.

## 2. Reglas de memoria

DataArcade muestra el código C equivalente, pero no lo ejecuta: simula la memoria con estas reglas.

| Situación | En DataArcade | Tipo |
|---|---|---|
| `malloc` de un nodo | `data`, `next` y `prev` quedan con **basura**, que se muestra como `?` | Estado |
| Variable local sin inicializar (`Node * aux;`) | Parte en `?` | Estado |
| Seguir un puntero `?` (`aux->next` con `aux` en `?`) | Error: la acción no se aplica | Error pedagógico |
| Copiar un valor `?` a otro puntero (`aux = nuevo->next;`) | Error: la acción no se aplica | Error pedagógico |
| Seguir un puntero `NULL` | Error: la acción no se aplica | Error |
| `free(NULL)` | Error: se intentó liberar un puntero vacío | Error pedagógico |
| `free` de un puntero `?` | Error: se intentó liberar un puntero no inicializado | Error pedagógico |
| `free` de un nodo ya liberado (doble free) | Error | Error |
| Usar un nodo ya liberado | Error | Error |
| Un nodo sin liberar al que no llega ningún puntero | Aviso: fuga de memoria (nodo perdido) | Aviso |
| Liberar un nodo por el que todavía pasa la lista | Aviso | Aviso |

Al presionar **Comprobar**, además de los datos de la lista, se revisa que:

- la lista termine en `NULL` (no en un puntero `?` ni en un ciclo);
- ningún nodo de la lista tenga `data` con basura (`?`);
- `list->tail` apunte al último nodo (y `list->head` al primero);
- en lista doble, cada `prev` apunte al nodo anterior y el `prev` del primero sea `NULL`;
- no queden fugas: todo nodo que salió de la lista fue liberado con `free`.

**Por qué:** obliga al estudiante a asignar explícitamente cada puntero después de `malloc` y a
inicializar sus variables, que es donde más se equivoca en C.

## 3. Lista doble o simple

- Cada nivel elige `doble: true` (nodos `[prev | data | next]`) o `doble: false` (nodos
  `[data | next]`, sin campo `prev`).
- Los niveles conectados al Lab 2 usan **lista doble**, porque el Lab 2 es una lista doble.
- La lista simple queda para niveles introductorios y como opción en Práctica libre.

## 4. Pilas y colas

IDE C no tiene un lab de pilas ni de colas (revisado el 10-12-2026). Se usan estos nombres:

| TDA | Operaciones | Cómo se programa con la lista del Lab 2 |
|---|---|---|
| Pila | `push`, `pop`, `top` | `pushFront`, `popFront`, `firstList` |
| Cola | `pushBack`, `popFront`, `front` | `pushBack`, `popFront`, `firstList` |

Para consultar si está vacía se usa `isEmpty` de forma provisoria (el curso no define un nombre).

## 5. Labs de IDE C

Revisado en el repositorio de IDE C el 10-12-2026 (solo lectura). Cada lab se abre con
`https://practicaveranog4-oss.github.io/ide-c-mejorado/?ej=<id>`.

### Lab 2. Lista enlazada (`?ej=lab2-lista`)

Lista **doble**. `createNode(data)` crea un nodo con `next` y `prev` en `NULL`.
La interfaz (`list.h`) tiene 12 funciones; el estudiante implementa 8, en este orden de pasos:

| Paso | Función | Qué hace | En DataArcade |
|---|---|---|---|
| 1 | `createList` | Crea la lista con `head`, `tail` y `current` en `NULL` | La `list` inicial de cada nivel |
| 2 | `firstList` | `current` al primer nodo; retorna su dato | Mover `list->current` |
| 3 | `nextList` | `current` al siguiente; retorna su dato | Mover `list->current` |
| 4 | `lastList` | `current` al último nodo; retorna su dato | Mover `list->current` |
| 5 | `prevList` | `current` al anterior; retorna su dato | Mover `list->current` |
| 6 | `pushFront` | Inserta al inicio; actualiza `head` (y `tail` si estaba vacía) | Nivel 1 · se felicita |
| 7 | `pushCurrent` | Inserta después de `current`; `current` no se mueve; actualiza `tail` si queda al final | Nivel 2 · se felicita |
| 8 | `popCurrent` | Elimina `current` con `free`, retorna su dato; `current` pasa al siguiente | Nivel 3 · se felicita |

Funciones de la interfaz que el estudiante no implementa (las da el curso):

- `pushBack` usa `pushCurrent` (deja `current` en `tail` y lo llama) → se enlaza al paso 7.
- `popFront` y `popBack` usan `popCurrent` → se enlazan al paso 8.
- `cleanList` vacía la lista.

### Otros labs (para los minijuegos que vienen)

| Lab | Id | Funciones |
|---|---|---|
| Lab 3. Tabla hash | `lab3-hash` | `createMap`, `insertMap`, `searchMap`, `eraseMap`, `firstMap`, `nextMap`, `enlarge` |
| Lab 4. Árbol binario de búsqueda | `lab4-arbol` | `createTreeMap`, `searchTreeMap`, `insertTreeMap`, `minimum`, `removeNode`, `firstTreeMap`, `nextTreeMap`, `upperBound` |

Cuando se construyan los minijuegos de tablas hash y ABB, usar los nombres de estos labs
(`HashMap` con `buckets`, `size`, `capacity`, `current` y `Pair` con `key`, `value`; `TreeMap` con
`root`, `current` y `TreeNode` con `pair`, `left`, `right`, `parent`).

## 6. Integración entre DataArcade e IDE C

- **Complementariedad:** DataArcade sirve para entender la estructura moviendo punteros a mano; IDE C,
  para implementarla y probarla en código real.
- **Detección de operaciones:** cuando el estudiante completa en DataArcade los pasos equivalentes
  a una función del Lab 2, el juego la reconoce y lo felicita (p. ej. «¡Felicidades, acabas de
  implementar un `pushFront`!»). Se reconoce por el resultado (estado antes y después), no por una
  secuencia fija de clics, así que vale cualquier orden correcto de pasos. Solo se felicita si no
  hay fugas ni punteros `?` en la lista y si `head`, `tail`, `current` y los `prev` quedaron como
  los deja la función del curso.
- **Comportamiento esperado:** solo se reconocen operaciones del Lab 2. Por ejemplo, eliminar un
  nodo del medio sin usar `list->current` no se felicita, porque en el Lab 2 esa operación es
  `popCurrent`. Con los toques el estudiante nunca sigue ni copia un puntero `?` (toca nodos
  directamente); esos errores los bloquea el modelo por si más adelante se agrega escribir código.
- **Botón hacia IDE C:** junto a la felicitación, un botón «Prográmalo en IDE C» abre el lab
  correspondiente en otra pestaña e indica el paso (por ejemplo, «Lab 2 · paso 6: `pushFront`»).
- **Pendiente con IDE C:** hoy solo se puede abrir un lab (`?ej=`), no una función. Si IDE C agrega
  un parámetro para abrir el paso (por ejemplo `&fn=pushFront`), DataArcade lo usará.

## 7. Diferencias con C real y con IDE C

Para explicarlas si un estudiante nota la diferencia al pasar de un proyecto al otro:

- `free(NULL)` es válido en C (no hace nada). DataArcade lo marca como error a propósito, para que
  el estudiante note que intentó liberar un puntero vacío.
- Copiar un valor basura no detiene un programa en C; DataArcade lo marca como error para que se
  vea el problema antes de que cause otro.
- En el Lab 2, `data` es `void *`; en DataArcade es `int`, para no complicar la interfaz.
- `createNode` (Lab 2) deja `next` y `prev` en `NULL`; `malloc` directo, que es lo que usa
  DataArcade, los deja con basura.
- IDE C también marca los punteros basura con `?` en su visualización: es la misma notación.

## 8. Decisiones reemplazadas

| Fecha | Decisión anterior | Reemplazada por |
|---|---|---|
| 09-12-2026 | `struct nodo` con `int dato`, `next`, `prev`, tipo `Nodo`; variables `head`, `aux` y `nuevo` sueltas | Convención del Lab 2 (sección 1), 10-12-2026 |
| 09-12-2026 | `malloc` deja `next` y `prev` en `NULL` (simplificación) | `malloc` deja basura `?` (sección 2), 10-12-2026 |
| MVP-07 original | Pila `push`/`pop`/`tope`/`estaVacia`; Cola `encolar`/`desencolar`/`frente` | Nombres de la sección 4, 10-12-2026 |
