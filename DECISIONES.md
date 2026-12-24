# Decisiones importantes

Convenciones y reglas que comparten **DataArcade** (entender la estructura manipulando memoria y
punteros) e **[IDE C](https://practicaveranog4-oss.github.io/ide-c-mejorado/)** (programarla y
probarla en C real). Este archivo es la referencia común: si una decisión cambia, se actualiza aquí
primero, con fecha y motivo, y después el código.

Última actualización: 24-12-2026 (MVP-30: arrastrar en Pilas y colas, detalles y botones que quedan). Antes, 23-12-2026 (Tabla hash: inserción en un solo recorrido; MVP-28 y MVP-29: detalles definidos al implementarlas). Antes, 22-12-2026 (feedback del profesor sobre la app: conservar el estado al cambiar
de pestaña, mover y conectar nodos directamente, seleccionar y arrastrar en Pilas y colas; tarjetas
MVP-26 a MVP-30, sección 6). Antes, 18-12-2026 (copia_pila en Práctica libre de Pilas y colas, con «Mover» y variables; MVP-19: variables, printf, return y nivel 4 de Listas; MVP-18: cortar cualquier flecha; respuestas del profesor sobre MVP-17, MVP-18 y MVP-19: selector
«Guardar en» en `pop` y `dequeue`, `top` como comentario, tipos según el nivel, `return` solo en
los niveles; enlace de Pilas y colas al Lab 1 de IDE C, manteniendo los nombres de DataArcade).
Antes, 17-12-2026 (MVP-17: detalles del laboratorio de Listas). Antes, 17-12-2026 (sesión presencial con el profesor: `top` antes de cada `pop` en
las pilas y, en paréntesis balanceados, decisión inmediata cuando un cierre no hace match; aprobó
sin cambios los tipos reales en el código C, los ciclos en una línea, `top`/`isEmpty` como
comentario y las reglas del nivel 4). Antes, 14-12-2026 (acuerdos de la reunión con el profesor: bloqueo de nodos
inaccesibles, recorrido completo en el caso 2 de paréntesis, código C y varias estructuras en Pilas
y colas, modo laboratorio, variables auxiliares, funciones desbloqueables y Tabla hash como
siguiente módulo; tarjetas MVP-12 a MVP-22, #22 a #32; DataArcade puede tener ejercicios propios
además de los de IDE C).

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
| Un nodo sin liberar al que no llega ningún puntero | Fuga de memoria (nodo inaccesible): el tablero se bloquea y la única acción disponible es **Deshacer** | Bloqueo |
| Liberar un nodo por el que todavía pasa la lista | Aviso | Aviso |

**Nodos inaccesibles (desde el 14-12-2026, MVP-12 #22):** apenas una acción deja un nodo sin liberar
y sin ningún puntero que llegue a él, el tablero se bloquea: el nodo se marca, el mensaje explica la
fuga y todas las acciones quedan deshabilitadas salvo **Deshacer**, que vuelve al estado anterior.
Aplica igual en Práctica libre y en los niveles 1, 2 y 3. Así el estudiante ve la fuga en el
momento en que la provoca, como en C, donde ese nodo ya no se puede recuperar.

Al presionar **Comprobar**, además de los datos de la lista, se revisa que:

- la lista termine en `NULL` (no en un puntero `?` ni en un ciclo);
- ningún nodo de la lista tenga `data` con basura (`?`);
- `list->tail` apunte al último nodo (y `list->head` al primero);
- en lista doble, cada `prev` apunte al nodo anterior y el `prev` del primero sea `NULL`;
- no queden fugas: todo nodo que salió de la lista fue liberado con `free` (un nodo que sigue
  guardado en una variable, como `aux`, no es inaccesible, pero Comprobar exige liberarlo).

**Por qué:** obliga al estudiante a asignar explícitamente cada puntero después de `malloc` y a
inicializar sus variables, que es donde más se equivoca en C.

## 3. Lista doble o simple

- Cada nivel elige `doble: true` (nodos `[prev | data | next]`) o `doble: false` (nodos
  `[data | next]`, sin campo `prev`).
- Los niveles conectados al Lab 2 usan **lista doble**, porque el Lab 2 es una lista doble.
- La lista simple queda para niveles introductorios y como opción en Práctica libre.

## 4. Pilas y colas

Convención oficial confirmada por el profesor el 11-12-2026:

| TDA | Operaciones |
|---|---|
| Pila | `push`, `pop`, `top`, `isEmpty` |
| Cola | `enqueue`, `dequeue`, `front`, `isEmpty` |

- **Pilas y colas enlazan al Lab 1 de IDE C (desde el 18-12-2026):** el compañero de IDE C publicó
  el Lab 1 «Uso de listas y pilas» con `stack.h` y `queue.h` (sección 5), que es lo que se esperaba
  desde el 11-12-2026 para agregar el enlace. Igual que en Listas con el Lab 2: un bloque permanente
  «Si quieres practicar código, pruébalo en IDE C» con el botón «IDE C - Lab 1» (`?ej=lab1-tda`) en
  Práctica libre y en los niveles, y al superar un nivel que coincide con una función del lab, el
  botón «Programa NOMBRE en IDE C» con `&funcion=NOMBRE`. Solo el **nivel 3** coincide
  (`parentesisBalanceados`, paso 5); los niveles 1, 2 y 4 no tienen una función igual en el Lab 1 y
  solo muestran el botón permanente (sección 6, «Ejercicios propios»).
  Qué se descartó y por qué (18-12-2026):
  - **Sin enlace directo en los niveles 1, 2 y 4** (aprobado por el profesor el 22-12-2026): solo se enlaza directo cuando el ejercicio
    coincide exactamente con una función de IDE C, como `parentesisBalanceados` en el nivel 3. Los
    demás no son equivalentes exactos: `invertirLista` opera sobre listas, y `copia_pila` e
    `invertirCola` solo comparten con los niveles el uso de una pila auxiliar.
  - **Sin detección de `invertirCola` en Práctica libre:** a diferencia de Listas enlazadas, aquí
    obligaría a mantener una lógica distinta y más compleja (aceptar solo movimientos con «Mover»,
    porque los elementos no tienen identidad propia, y descartar secuencias simétricas como
    `1, 2, 1`) para un único aviso.
  - **`copia_pila` en Práctica libre (agregado el 18-12-2026, después de MVP-19):** con la pila como
    principal, al completar la copia aparece «¡Felicidades, acabas de implementar un `copia_pila`!»
    con el paso 4 del Lab 1, la firma `void copia_pila(Stack * P1, Stack * P2)` y el botón
    «Prográmalo en IDE C» (`?ej=lab1-tda&funcion=copia_pila`). Condición
    (`src/core/detectarPilasColas.js`): desde el último estado con la pila principal con 2 o más
    elementos y todas las auxiliares vacías, la acción deja la pila principal igual, una pila
    auxiliar con los mismos elementos en el mismo orden y las demás vacías. Entremedio no puede
    haber `push` ni `enqueue` de valores escritos a mano («los mismos punteros, no copies los
    enteros»). Solo avisa en la acción que completa la copia.
  - **«Mover» con variables (para `copia_pila`):** en Práctica libre, el panel «Mover» acepta una
    variable como destino (`int x = pop(aux1);`, o «+ variable» para una nueva) o como origen
    (`push(aux2, x);`, y `x` conserva su valor), siempre de a un elemento. Así el mismo elemento
    puede quedar en dos pilas, como en C. Como los demás movimientos, no exige `top` antes.
  **Los nombres de DataArcade no cambian** (pedido del usuario, 18-12-2026): se mantienen
  `createStack()`, `createQueue()` e `isEmpty`, aprobados por el profesor, aunque el Lab 1 use
  `create_stack()` y `create_queue()` y su `stack.h` no tenga `isEmpty` (sección 7).
- El minijuego tiene **Práctica libre** (selector Pila / Cola, sin objetivo; `push` y `enqueue`
  usan el valor que escribe el estudiante o generan uno) y niveles: 1 invertir una secuencia
  (pila), 2 atender clientes con capacidad 3 (cola), 3 paréntesis balanceados (pila) y, desde el
  14-12-2026, 4 **invertir una pila** (MVP-16 #26): la pila parte con `1, 2, 3, 4` y debe quedar
  invertida en la misma pila usando estructuras auxiliares.
- **Nivel 4: se resuelve con pilas (15-12-2026).** El profesor pidió que el estudiante pueda elegir
  entre pila y cola como auxiliar, porque lo que se necesita es una pila. Una cola también deja la
  pila invertida, así que es una **regla del nivel**, no un error del resultado: si se usó una cola,
  Comprobar explica que este nivel se resuelve con pilas auxiliares, sin decir que la pila quedó
  mal. Con pilas se acepta cualquier solución correcta (por ejemplo, dos auxiliares).
  **Por qué:** el ejercicio practica el uso de pilas; elegir la estructura es parte de lo que se
  evalúa.
  Detalles definidos al implementarlo (16-12-2026, MVP-16): el enunciado no dice qué auxiliar usar;
  «usar una cola» significa moverle o sacarle elementos (agregarla sin usarla no cuenta); en el
  nivel solo quedan `top`, `isEmpty` y Comprobar, porque los elementos se mueven con el panel
  «Mover»; el código C parte con los `push` del estado inicial.
- **`pop` sin `top` previo (22-12-2026, pedido del profesor; MVP-29 #39, implementado el 23-12-2026):**
  `pop` se hace directamente, sin un `top` antes. Cambia la regla del 17-12-2026 que sigue. Vale en
  Práctica libre y en el nivel 1. El nivel 3 mantiene `top` antes de `pop`, porque ahí `top` evalúa
  el match de cada cierre (decidido por el usuario, 22-12-2026). Con la pila vacía, `pop` muestra el
  error de pila vacía.
- **`top` antes de `pop` en las pilas (17-12-2026, pedido del profesor; MVP-23 #33; desde MVP-29 solo
  vale en el nivel 3):** en Práctica libre y en
  los niveles 1 y 3, el botón `pop` solo funciona si antes se revisó el tope con `top`. Si no, el
  `pop` no se ejecuta y aparece «Antes de hacer `pop(pila)`, revisa el tope con `top(pila)`.».
  Después de cada `pop` hay que volver a hacer `top`. No aplica al nivel 4 (no tiene botones
  `push` ni `pop`) ni a las colas (`dequeue` no exige `front`).
  Detalles definidos al implementarlo (17-12-2026): también vuelve a exigir `top` cualquier cambio
  de la pila principal después del `top` (un `push` o un movimiento del panel «Mover» que la toque),
  porque el tope revisado ya no es el actual; `isEmpty` y los movimientos entre auxiliares no lo
  anulan. Se deduce del historial, así Deshacer lo mantiene al día. El panel «Mover» de Práctica
  libre no exige `top`: la regla es para el botón `pop`.
  **Por qué:** el profesor quiere que el estudiante mire qué va a sacar antes de sacarlo.
- **Paréntesis balanceados (nivel 3), desde el 17-12-2026 (pedido del profesor; MVP-23 #33):** las aperturas
  van a la pila con `push`. Al llegar a un cierre (`)`, `]`, `}`), `top` evalúa automáticamente el
  **match** con el tope:
  - **Hace match** (tope `(` y cierre `)`): mensaje de que hizo match y `pop` queda habilitado para
    sacar el par y pasar al siguiente símbolo.
  - **No hace match** (tope `[` y cierre `)`), o la pila está vacía: mensaje de que no hizo match,
    `pop` no se permite y se activan de inmediato «Sí, balanceada» / «No está balanceada», sin
    recorrer el resto de la expresión.
  Si todos los cierres hacen match, la decisión se habilita al procesar el último símbolo (si
  quedan aperturas en la pila, no está balanceada). Reemplaza el recorrido completo de MVP-13 del
  14-12-2026 (sección 9).
  **Por qué:** el profesor quiere que cada cierre se compare con `top` antes de sacar, y que la
  decisión se tome en el momento en que falla el match.
- **Código C equivalente (MVP-14 #24):** un panel «Ver código C», **cerrado por defecto**, muestra
  el código de lo que hace el estudiante (`push(pila, 3);`, `int x = pop(pila);`,
  `enqueue(cola, 7);`). La lista «Llamadas» sigue visible. Tipos y creación **confirmados por el
  profesor el 15-12-2026**: `Stack * pila = createStack();` y `Queue * cola = createQueue();`.
  **Aprobado por el profesor el 17-12-2026, sin cambios:** tipos reales de C (`int`, `char`,
  `char *`), ciclos `for`/`while` en una sola línea sin llaves y `top`/`isEmpty` con el valor
  devuelto como comentario. También aprobó las reglas del nivel 4.
- **Varias estructuras en Práctica libre (MVP-15 #25):** se pueden agregar pilas y colas auxiliares
  (`aux1`, `aux2`…, máximo 3 además de la principal). Mover el elemento de arriba genera
  `push(aux1, pop(pila));`; mover un rango de k elementos desde arriba genera
  `for (int i = 0; i < k; i++) push(aux1, pop(pila));`, y moverlo todo hasta vaciarla genera
  `while (!isEmpty(pila)) push(aux1, pop(pila));` (con `enqueue`/`dequeue` si es una cola).
  Detalles definidos al implementarlo (16-12-2026): «arriba» es el tope en una pila y el frente en
  una cola; mover un solo elemento es una línea aunque vacíe la estructura; se elige cuántos con el
  panel «Mover» o tocando un elemento (desde arriba hasta él). Una auxiliar se quita solo si está
  vacía; si nunca se usó, su declaración sale del código y el nombre queda libre, y si se usó, la
  declaración queda y el nombre no se reutiliza (no se puede declarar dos veces la misma variable).

**Por qué:** usar los mismos nombres que pide el profesor en clases y en las evaluaciones.

## 5. Labs de IDE C

Revisado en el repositorio de IDE C el 10-12-2026 (solo lectura). Cada lab se abre con
`https://practicaveranog4-oss.github.io/ide-c-mejorado/?ej=<id>`.

Desde el 11-12-2026, IDE C también abre directamente una función del Lab 2:

```
https://practicaveranog4-oss.github.io/ide-c-mejorado/?ej=lab2-lista&funcion=NOMBRE
```

Valores de `NOMBRE`: `createList`, `firstList`, `nextList`, `lastList`, `prevList`, `pushFront`,
`pushCurrent` y `popCurrent`. Si el nombre no existe, IDE C abre el Lab 2 normal.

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
| 6 | `pushFront` | Inserta al inicio; actualiza `head` (y `tail` si estaba vacía) | Nivel 1 |
| 7 | `pushCurrent` | Inserta después de `current`; `current` no se mueve; actualiza `tail` si queda al final | Nivel 2 |
| 8 | `popCurrent` | Elimina `current` con `free`, retorna su dato; `current` pasa al siguiente | Nivel 3 |

Funciones de la interfaz que el estudiante no implementa (las da el curso):

- `pushBack` usa `pushCurrent` (deja `current` en `tail` y lo llama) → se enlaza al paso 7.
- `popFront` y `popBack` usan `popCurrent` → se enlazan al paso 8.
- `cleanList` vacía la lista.

### Lab 1. Uso de listas y pilas (`?ej=lab1-tda`)

Revisado el 18-12-2026 (solo lectura). Trae `arraylist.h`, `stack.h` y `queue.h` (pila y cola
hechas sobre la lista, con `void *`). IDE C abre cualquiera de sus funciones con `&funcion=NOMBRE`.

```c
void push(Stack * stack, void * data);
void * top(Stack * stack);        // mira el tope, no lo saca
void * pop(Stack * stack);        // saca el tope y lo devuelve
void enqueue(Queue * queue, void * data);
void * front(Queue * queue);      // mira el frente, no lo saca
void * dequeue(Queue * queue);    // saca el frente y lo devuelve
int isEmpty(Queue * queue);
```

| Paso | Función | En DataArcade |
|---|---|---|
| 1 a 3 | `crea_lista`, `sumaLista`, `eliminaElementos` | — (listas del Lab 1) |
| 4 | `copia_pila` | — |
| 5 | `parentesisBalanceados` | Nivel 3 de Pilas y colas |
| Extra 1 a 5 | `maximoLista`, `invertirLista`, `pilasIguales`, `eliminaDuplicados`, `invertirCola` | — |

### Otros labs (para los minijuegos que vienen)

| Lab | Id | Funciones |
|---|---|---|
| Lab 3. Tabla hash | `lab3-hash` | `createMap`, `insertMap`, `searchMap`, `eraseMap`, `firstMap`, `nextMap`, `enlarge` |
| Lab 4. Árbol binario de búsqueda | `lab4-arbol` | `createTreeMap`, `searchTreeMap`, `insertTreeMap`, `minimum`, `removeNode`, `firstTreeMap`, `nextTreeMap`, `upperBound` |

Cuando se construyan los minijuegos de tablas hash y ABB, usar los nombres de estos labs
(`HashMap` con `buckets`, `size`, `capacity`, `current` y `Pair` con `key`, `value`; `TreeMap` con
`root`, `current` y `TreeNode` con `pair`, `left`, `right`, `parent`).

### Tabla hash: siguiente módulo (desde el 14-12-2026)

Acordado con el profesor: Tablas hash es el próximo módulo del menú (MVP-21 #31 y MVP-22 #32).
Sigue el Lab 3 de IDE C (revisado el 14-12-2026, solo lectura):

- Direccionamiento abierto con **sondeo lineal circular** y la misma función `hash` del Lab 3.
- `insertMap` no inserta claves repetidas y llama a `enlarge` si `size > 0.7 * capacity`.
- `eraseMap` no libera el par: lo invalida con `key = NULL` (se dibuja `~`, como en IDE C).
- `searchMap` pasa los pares inválidos y se detiene en una casilla `NULL`.
- `enlarge` duplica `capacity` y reinserta los pares válidos.
- El botón hacia IDE C abre `?ej=lab3-hash&funcion=NOMBRE`: confirmado por el compañero de IDE C
  el 15-12-2026 (abre directo la función).
- `value` es `int` en el juego, como `data` en Listas: confirmado por el profesor el 15-12-2026.
- **Prioridades del profesor (22-12-2026)** para la vista y la Práctica libre (MVP-22 #32) y los niveles
  (MVP-31 #41):
  - **Aplicar la función hash, con varias para elegir.** Se elige una al iniciar la práctica y no
    cambia hasta reiniciar. **Por qué:** con otra función, los pares ya guardados quedarían en
    casillas que la búsqueda no revisa. Aceptadas por el profesor el
    22-12-2026 para claves de texto: la del Lab 3, la suma de los códigos de las letras y la primera
    letra (choca mucho). Sugirió sumar funciones para claves numéricas, como los métodos de la
    división y de la multiplicación: van en la misma MVP-22, después de las de texto, y si se alarga
    pasan a una tarjeta aparte (usuario, 22-12-2026). Se elige primero el tipo de clave y después la
    función. Las claves numéricas son un ejercicio propio, sin enlace a IDE C, porque el Lab 3 usa
    texto. Los niveles usan siempre la función del Lab 3, para que las casillas coincidan con IDE C.
  - **Práctica libre:** ver paso a paso cómo se inserta y se elimina, con y sin colisiones; cómo se
    agranda la tabla (`enlarge`), y las operaciones de recorrido (`firstMap` y `nextMap`).
  - **Niveles:** el estudiante hace paso a paso las funciones (insertar, eliminar, buscar…), no solo
    mira el resultado.
- Detalles definidos al programar el modelo (MVP-21, 22-12-2026), donde el Lab 3 no revisa o no dice:
  - `insertMap` busca primero la clave hasta una casilla `NULL` y después usa la primera casilla
    disponible. Así no la repite aunque esté más allá de un par inválido.
    **En la vista, la inserción se muestra en un solo recorrido (23-12-2026, para MVP-22 #32):** desde
    `hash(key)`, se guarda la primera casilla disponible (`NULL` o par inválido) y se sigue hasta
    encontrar la clave, llegar a una casilla `NULL` o dar una vuelta completa; solo si la clave no
    aparece, el par va en la casilla guardada. Hoy el modelo lo hace en dos recorridos, con el mismo
    resultado. **Por qué:** es como lo describió el compañero de IDE C el 23-12-2026, y así el
    estudiante ve lo mismo que después programa. Ese caso no tenía test en IDE C; él lo agregará.
  - Si no queda ninguna casilla `NULL` (solo pares válidos e inválidos), la búsqueda termina al dar
    una vuelta completa. **Por qué:** sin ese límite, en C sería un ciclo infinito.
  - `eraseMap` deja `current` en la casilla que invalidó, porque usa `searchMap`. Tras `enlarge`,
    `current` queda en el último par reinsertado. Si la clave no está, `current` no cambia.
  - Las claves van sin tildes ni ñ: con esos caracteres, `tolower` recibe un `char` negativo y el
    resultado de `hash` depende de la biblioteca de C.

## 6. Integración entre DataArcade e IDE C

- **Complementariedad:** DataArcade sirve para entender la estructura moviendo punteros a mano; IDE C,
  para implementarla y probarla en código real.
- **Ejercicios propios (desde el 14-12-2026):** DataArcade no se limita a las funciones de los labs
  de IDE C. Puede tener ejercicios, niveles y operaciones propias para practicar la materia (por
  ejemplo, buscar un dato en una lista). El enlace a IDE C es un complemento que aparece solo
  cuando la operación coincide con una función de un lab; si no coincide, no hay botón hacia IDE
  C. Las operaciones propias siguen la convención de nombres del curso (sección 1).
  **Por qué:** el objetivo es practicar Estructura de Datos, no solo preparar el Lab 2.
- **Detección de operaciones:** cuando el estudiante completa en DataArcade los pasos equivalentes
  a una función del Lab 2 en **Práctica libre**, el juego la reconoce y lo felicita (p. ej.
  «¡Felicidades, acabas de implementar un `pushFront`!»). En los niveles no hay felicitación
  automática: el estudiante valida su solución con **Comprobar** (ver «Niveles» más abajo). Se reconoce por el resultado (estado antes y después), no por una
  secuencia fija de clics, así que vale cualquier orden correcto de pasos. Solo se felicita si no
  hay fugas ni punteros `?` en la lista y si `head`, `tail`, `current` y los `prev` quedaron como
  los deja la función del curso.
- **Comportamiento esperado:** se reconocen las operaciones del Lab 2 y las operaciones propias
  que DataArcade defina (ver «Ejercicios propios»); el resto no se felicita. Por ejemplo, eliminar
  un nodo del medio sin usar `list->current` no se felicita, porque en el Lab 2 esa operación es
  `popCurrent`. Con los toques el estudiante nunca sigue ni copia un puntero `?` (toca nodos
  directamente); esos errores los bloquea el modelo por si más adelante se agrega escribir código.
- **Botón hacia IDE C:** junto a la felicitación, un botón «Prográmalo en IDE C» abre en otra
  pestaña la función del Lab 2 con `?ej=lab2-lista&funcion=NOMBRE` (sección 5) e indica el paso
  (por ejemplo, «Lab 2 · paso 6: `pushFront`»). `pushBack` abre `pushCurrent`; `popFront` y
  `popBack` abren `popCurrent`, porque así se implementan en el Lab 2.
- **Niveles de Listas enlazadas (MVP-06):** nivel 1 `pushFront`, nivel 2 `pushCurrent`, nivel 3
  `popCurrent`, en lista doble. Se definen como datos (`src/core/nivelesListas.js`); al superar un
  nivel con **Comprobar** aparece «¡Nivel N superado!» con dos botones: «Programa NOMBRE en
  IDE C» (con `&funcion=`) y «Siguiente: nivel N+1».
  Desde el 18-12-2026 hay un **nivel 4 «Buscar el mayor»** (MVP-19): ejercicio propio con
  variables y `return`, sin botón hacia IDE C (sección 6, «Variables auxiliares»).
- **Acceso permanente a IDE C:** en Listas enlazadas (Práctica libre y niveles) hay siempre un
  bloque «Si quieres practicar código, pruébalo en IDE C» con el botón «IDE C - Lab 2», que abre
  `?ej=lab2-lista` (sin `&funcion=`) en otra pestaña.
- **Pilas y colas:** enlazan al Lab 1 desde el 18-12-2026, con el mismo estilo que Listas: botón
  permanente «IDE C - Lab 1» y, al superar el nivel 3, «Programa parentesisBalanceados en IDE C»
  (sección 4).

### Modo laboratorio y elementos para todos los TDAs (desde el 14-12-2026)

- **Modo laboratorio** es la Práctica libre de cada minijuego: sin objetivo, para construir y
  probar. Los niveles mantienen su objetivo y se validan con Comprobar.
- **Listas enlazadas como laboratorio visual (MVP-17 #27):** botón «Crear nodo», que hace `malloc`
  en una variable local nueva o libre (`nuevo`, `nuevo2`…) con todos los campos en `?`; conexión
  estilo diagrama tocando un campo puntero y luego el nodo destino; `list->head`, `list->tail`,
  `list->current` y `aux` siempre visibles y manipulables. Mover un nodo en el tablero es solo
  visual: no cambia ningún puntero.
  Detalles definidos al implementarlo (17-12-2026), en Práctica libre (desde MVP-27, los niveles usan
  el mismo lienzo):
  - «Crear nodo» usa la primera variable `nuevo`, `nuevo2`… que esté **libre**: vale `NULL` o `?`,
    apunta a un nodo liberado, o su nodo sigue accesible por otro puntero (por ejemplo, ya quedó en
    la lista). Así reasignarla no provoca una fuga. Si la variable ya existe, la línea es
    `nuevo = (Node *) malloc(sizeof(Node));`; si no, se declara:
    `Node * nuevo2 = (Node *) malloc(sizeof(Node));`. Máximo 5 variables `nuevo`; con las 5
    ocupadas, el juego explica cómo liberar una y no cambia nada. Deshacer quita el nodo y la
    declaración.
  - La Práctica libre parte solo con `aux` como variable local: `nuevo` aparece con el primer
    «Crear nodo», con su declaración en el código C.
  - El tablero es un lienzo: cada nodo se queda donde está aunque cambien los punteros. La lista
    inicial va en la primera fila y cada nodo creado, en la primera casilla libre desde la segunda.
    Como los nodos ya no están en fila, sobre el lienzo se muestra la lista desde `list->head`
    (`1 → 3 → 5 → 7 → NULL`). Los nodos liberados o perdidos quedan en su lugar, marcados.
  - El nodo se mueve manteniéndolo presionado en cualquier punto (MVP-27; antes, con un asa ⠿), o con
    las flechas del teclado desde una de sus celdas (con Mayús, más rápido). La posición no se escribe en el código ni pasa
    por Deshacer; solo Reiniciar la vuelve a la inicial (desde MVP-26, la lista doble y la simple
    conservan cada una sus posiciones).
- **Cortar un enlace (MVP-18 #28)** equivale a asignar `NULL` (`nuevo->next = NULL;`). Tocar la
  flecha la selecciona y muestra «Cortar (= NULL)»; en escritorio, también doble clic. Si el corte
  deja un nodo inaccesible, se bloquea el tablero (sección 2). El botón `NULL` sigue disponible
  para el mismo fin.
  Confirmado por el profesor el 18-12-2026: **se puede cortar cualquier flecha** (`next`, `prev`,
  `list->head`, `list->tail`, `list->current` y variables locales como `aux = NULL;`).
  Detalles definidos al implementarlo (18-12-2026), en Práctica libre y en los niveles:
  - Tocar una flecha equivale a tocar la celda o variable de donde sale: selecciona ese puntero, y
    después también se puede tocar un nodo para reasignarlo. «Cortar (= NULL)» aparece sobre el
    punto medio de la flecha y escribe la línea de C; Deshacer la quita.
  - Cada flecha tiene un área táctil invisible de 44 px de alto. Las celdas y las variables
    quedan encima, así que siguen respondiendo como antes. En la lista doble, `next` y `prev` van
    muy juntas: la franja de 44 px de `next` queda hacia arriba y la de `prev` hacia abajo, sin
    taparse.
  - El doble clic solo vale con mouse (en el celular, tocar y luego «Cortar»). Se reconoce por el
    conteo de clics del navegador, porque el primer clic redibuja el tablero.
  - Las flechas que salen de un nodo liberado o perdido no se pueden cortar (en C ya no hay forma
    de nombrar ese nodo). Con el tablero bloqueado (sección 2) tampoco: solo Deshacer.
- **Variables auxiliares (MVP-19 #29):** se puede guardar un dato en una variable
  en pantalla (`int x = pop(pila);`, `int x = aux->data;`) y después imprimirlo (en una zona
  «Salida») o retornarlo (`return x;`). Una variable sin asignar parte en `?` e imprimirla o
  retornarla es error pedagógico, como en la sección 2. Las variables y su valor se ven en la
  visualización (`x = 10`). Respuestas del profesor del 18-12-2026 y lo decidido a partir de ellas:
  - **Tipos según el nivel:** la variable usa el tipo de dato de cada nivel: `int` con `%d`,
    `char *` con `%s` (nombres del nivel 2 de Colas) y `char` con `%c` (símbolos del nivel 3 de
    Pilas), por ejemplo `char c = pop(pila);` y `printf("%c\n", c);`.
  - **Selector «Guardar en» en `pop` y `dequeue`:** al sacar un elemento, el estudiante elige una
    variable que ya existe, una nueva (+) o no guardar, y se genera `int x = pop(pila);`,
    `x = pop(pila);` o `pop(pila);`. **Por qué:** en IDE C `pop` y `dequeue` retornan `void *` con el
    dato que sacan (sección 5), y en C se puede ignorar lo que retorna una función.
  - **`top` (y `front`) siguen mostrando su valor como comentario**, como lo aprobó el profesor el
    17-12-2026, respetando el tipo de cada nivel. Así el estudiante elige la variable una sola vez
    por elemento.
  - **`return` solo en los niveles:** un solo `return` por ejercicio; en Práctica libre no existe,
    porque ahí no hay una función que terminar.
  - **En qué niveles:** las variables van en los niveles donde el ejercicio las necesite, no en
    todos.
  - **Implementado (MVP-19, 18-12-2026; alcance elegido por el usuario):**
    - **Dónde:** variables y `printf` en la Práctica libre de Pilas y colas y de Listas. Los
      niveles 1 a 3 de ambos minijuegos siguen igual (su objetivo no necesita variables: en Pilas
      y colas `pop` sigue escribiendo solo `int x = pop(pila);` o `char c = pop(pila);`).
    - **Pilas y colas:** el selector «Guardar … en» (`x`, `y`, «+ nueva», «no guardar») está
      siempre a la vista sobre el panel «Variables» y vale para el próximo `pop` o `dequeue`. Parte
      en «+ nueva» y después queda en la última variable usada (un solo toque, como antes).
      Guardar un valor en una variable de otro tipo es un error y no saca nada de la estructura.
    - **Listas:** al tocar el `data` de un nodo, el panel ofrece cambiarlo o «O guarda
      `list->head->data` en: x · + nueva» (`int x = list->head->data;`). Copiar un `data` con basura
      o de un nodo liberado es error (sección 2). Solo hay variables `int`, como `data`.
    - **Panel «Variables»:** cada variable con su valor (`int x = 9`, `int y = ?`), su botón
      `printf` y la zona «Salida»; «+ int» declara una variable sin valor (`int y;`). Máximo 5
      variables, con nombres de C según el tipo: `x, y, z…` (`int`), `c, d…` (`char`), `s, t…`
      (`char *`). Las variables viven en el estado de cada paso, así que Deshacer y Reiniciar las
      mantienen al día. La lógica es `src/core/variables.js`, pensada para reutilizarla en Tabla hash.
    - **Nivel 4 de Listas «Buscar el mayor»** (ejercicio propio, sin botón hacia IDE C): la lista
      `4 → 9 → 2 → 7` debe quedar igual; el estudiante guarda el dato mayor en una variable y toca
      `return`. Al hacer `return` la función termina: el nivel se comprueba solo y quedan solo
      Deshacer y Reiniciar. La pista sugiere recorrer con `list->current`, pero no se exige.
  - **`copia_pila` (decidido el 18-12-2026 para después de MVP-19, ya agregado):** la detección
    en Práctica libre usa las variables a través de «Mover» (sección 4).
- **Funciones desbloqueables (MVP-20 #30):** cuando el modo laboratorio reconoce una operación
  clave resuelta sin errores (por ejemplo `pushBack` en Listas o `searchMap` en Tabla hash), queda
  como botón que la aplica en un paso y escribe la llamada en el código C. Dura la sesión;
  guardarla entre visitas depende de EXTRA-03 (#11).
- **Feedback del profesor del 22-12-2026 (MVP-26 a MVP-30):** le gustó cómo se ve la app y pidió
  una interacción más directa y con menos botones. Hasta que se cierre cada
  tarjeta (estado en `PROGRESO.md`), la app sigue como se describe en el resto de este archivo.
  - **Conservar el estado (MVP-26):** cambiar de pestaña no reinicia. Se conserva por separado lo
    hecho en la Práctica libre y en cada nivel, y también en lista doble / simple y en Pila / Cola.
    Dura la visita: vive en memoria y se pierde al recargar. **Diferencia con EXTRA-03 (#11):**
    EXTRA-03 guarda en `localStorage`, entre visitas, los niveles completados y las estrellas; no
    guarda tableros a medio resolver. Son tarjetas distintas y ninguna depende de la otra.
    Detalles definidos al implementarlo (22-12-2026): al volver se abre la última variante usada;
    también se conservan el mensaje en pantalla y el valor escrito para `push` o `enqueue`, pero no
    un puntero a medio elegir. Un tablero bloqueado sigue bloqueado al volver. «Reiniciar» borra
    solo lo que se está viendo y, en Listas, se habilita también si solo se movieron nodos.
  - **Mover nodos (MVP-27):** se mueven manteniendo presionado cualquier punto del nodo, sin el asa
    ⠿, en Práctica libre y en los niveles. Sigue siendo solo visual: no cambia punteros ni escribe
    código. Detalles definidos al implementarlo (22-12-2026):
    - **Con el dedo** hay que mantener presionado un instante (0,22 s) y el nodo se marca con un borde;
      si el dedo se desliza antes, se desplaza la página o el tablero. **Con mouse** basta presionar y
      mover.
    - Un toque corto sigue seleccionando. Soltar un nodo, o mantenerlo presionado sin moverlo, no
      selecciona, no conecta ni abre el panel del `data`.
    - En los niveles desaparecen los carriles «Fuera de la lista» y «Memoria perdida o liberada»: cada
      nodo se queda en su lugar, marcado como perdido o liberado.
    - Con el tablero bloqueado o después de `return`, los nodos no se mueven.
    - Entre nodos a distinta altura, `next` sale por la derecha y `prev` por la izquierda, para que la
      flecha no quede detrás de los nodos.
    - **Mejora pendiente:** al arrastrar un nodo hacia el borde derecho o inferior, el tablero no se
      desplaza solo y el nodo se va escondiendo hasta usar las barras. No bloqueó el cierre (usuario,
      22-12-2026). Conviene resolverlo en `componentes/arrastre.js`, para que sirva también en MVP-30.
  - **Conectar nodos (MVP-28):** se toca el nodo de origen y luego el de destino. Si el nodo tiene
    `next` y `prev`, se elige cuál; si tiene solo `next`, es directo. El panel del `data` se abre con
    una acción aparte, para que no compita con ese toque (decidido por el usuario, 22-12-2026).
    Detalles acordados con el usuario al implementarlo (23-12-2026), en Práctica libre y niveles:
    - Tocar un nodo lo deja como origen con `next` marcado: tocar luego otro nodo conecta de
      inmediato. En la lista doble, `prev` se elige con un toque más. **Por qué:** es lo más cercano a
      «tocar un nodo y luego el otro», como lo pidió el profesor.
    - Bajo el nodo elegido aparecen `prev` y `next` (solo en la lista doble) y `data…`, que abre su
      panel. También se puede tocar directamente una celda `next` o `prev`.
    - Con un origen elegido, sirve cualquier parte del nodo de destino, también sus celdas. Para
      partir de otro nodo hay que tocar de nuevo el origen o usar «Cancelar»; tocar un campo de `list`
      o una variable sí cambia el origen, porque nunca son destino.
    - Con los toques ya no se puede dejar un nodo apuntando a sí mismo (`aux->next = aux;`): tocar el
      mismo nodo quita la selección. Ningún nivel ni operación del Lab 2 lo usa.
    - Mientras se elige el destino, el tablero no cambia de lugar.
    - «Cortar (= NULL)» y los botones del nodo elegido se ubican en el lugar libre más cercano: no
      tapan nodos, variables ni la «Lista desde list->head», aunque los nodos estén muy juntos
      (ajuste pedido por el usuario en la prueba del 23-12-2026).
    - Las variables `int` se dibujan arriba en el tablero, sobre los punteros, para que las flechas no
      las crucen, con `printf` y, en los niveles que lo piden, `return`. La «Salida» queda bajo el
      tablero. En el panel del `data`, «Guardar en» pasa a «Asignar a».
  - **Seleccionar una pila o cola (MVP-29):** tocando la estructura, no un botón. Detalles acordados
    con el usuario al implementarlo (23-12-2026):
    - La primera estructura tocada es el origen y la segunda, el destino. Al empezar no hay nada
      seleccionado y «Mover» está deshabilitado hasta elegir ambos. Agregar una auxiliar no la
      selecciona.
    - Tocar de nuevo el origen quita la selección; tocar de nuevo el destino quita solo el destino, y
      tocar una tercera estructura lo reemplaza.
    - Tocar un elemento del origen (o el primero que se toca) elige cuántos mover, desde arriba hasta
      él. Si ya hay un origen, tocar un elemento de otra estructura la marca como destino.
    - Después de «Mover», la selección se mantiene mientras al origen le queden elementos y se limpia
      cuando se vacía.
    - Origen y destino llevan una etiqueta con su nombre, además del borde continuo o punteado.
    - Con el teclado se elige con el botón del nombre de cada estructura, y el foco se conserva.
  - **Mover elementos entre pilas y colas (MVP-30):** arrastrándolos, y con los botones mínimos
    necesarios. Genera el mismo código que el panel «Mover» y, como él, no exige `top` antes
    (sección 4). Confirmado por el profesor el 22-12-2026: arrastrar cuenta como
    `push(aux, pop(pila))`, porque `pop` retorna el tope y lo elimina. Si el estudiante quiere
    guardar el tope en una variable, tiene que hacerlo antes de arrastrar. Por eso se agrega, solo
    en Práctica libre y de forma opcional, `int x = top(pila);` (decidido por el usuario,
    22-12-2026); el botón `top` sigue mostrando su valor como comentario.
    Detalles definidos al implementarlo (24-12-2026):
    - Lo arrastrado se ve junto al puntero, con «Mueve N» si son varios, y el lugar donde se puede
      soltar se marca. Con el dedo hay que mantener presionado un instante, como en Listas; si se
      desliza antes, se desplaza la página. Cerca del borde superior o inferior, la página avanza sola.
    - Soltar fuera de un destino, en la misma estructura o de variable a variable no cambia nada. En una
      variable cabe un solo elemento: soltar varios lo avisa y no mueve ninguno. Escape cancela.
    - Tocar el tope o el frente en Práctica libre deja su estructura como origen y muestra «Asignar a».
      Si ya había otro origen, la marca como destino.
    - Con origen y destino elegidos aparece «Mover», con el código que escribirá, y pasa un elemento por
      vez. Mover varios (`for`, `while`) se hace solo arrastrando.
    - Las variables van arriba de las pilas y colas, cerca del tope, para alcanzarlas en el celular.
      «+ variable» recibe un elemento en una variable nueva; tocada sin un origen, declara `int x;`.
    - **Botones que se quitan:** el panel «Mover» («Desde variable», «Hacia variable», −, + y «Todos»),
      porque se reemplaza por arrastrar; «Guardar en» y «no guardar», porque el profesor no lo aprobó;
      «+ int», porque lo cubre «+ variable»; y «Quitar» mientras la auxiliar tiene elementos, porque
      antes aparecía deshabilitado.
    - **Botones que quedan:** las operaciones de la interfaz (`push`, `pop`, `top`, `isEmpty` y las de la
      cola), que son lo que se aprende; «+ Pila auxiliar» y «+ Cola auxiliar», porque no hay otra forma
      de crearlas; `printf`; Deshacer y Reiniciar; «Ver código C» e «IDE C - Lab 1»; y, en los niveles,
      Comprobar y las dos respuestas de paréntesis.
  - **Respuestas del profesor a las consultas pendientes (22-12-2026):**
    - **Niveles 1, 2 y 4 de Pilas y colas sin enlace directo a IDE C:** aprobado.
    - **Tabla hash:** qué priorizar del Lab 3, en la sección 5.
    - **Selector «Guardar en»: no lo aprobó** (segunda respuesta del 22-12-2026). Guardar en una
      variable le parece raro y poco intuitivo así. Propone tocar el elemento y que aparezca la
      opción de asignarlo a una variable, y que la variable se vea en el cuadro del dibujo. Acordado
      con el usuario (22-12-2026), en MVP-30 (#40):
      - Tocar el tope o el frente ofrece «Asignar a» una variable: `int x = top(pila);` o
        `int x = front(cola);`, sin sacar el elemento.
      - Arrastrar el elemento a una variable lo saca y lo guarda: `int x = pop(pila);`.
      - Las variables se dibujan junto a las pilas y colas. El selector «Guardar en» desaparece y los
        botones escriben solo `pop(pila);` y `dequeue(cola);`.
      - En Listas, las variables también pasan al dibujo, en MVP-28 (#38).
  - **Orden:** MVP-21, MVP-26, MVP-27 y, si alcanza, MVP-29 en la semana del 21 al 24-12-2026;
    después MVP-28, MVP-30, MVP-22, MVP-31, MVP-25 y MVP-20. **Por qué** MVP-22 se posterga: su vista debe
    nacer con la nueva forma de interactuar. Los niveles del libro (MVP-25 #35) se numeran desde
    MVP-32.
- **Orden de trabajo:** primero las reglas y ajustes de Pilas y colas y de Listas, después los
  elementos transversales y Tabla hash; las tarjetas EXTRA y los detalles cosméticos quedan para
  el final.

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
- En el Lab 1, la pila y la cola se crean con `create_stack()` y `create_queue()`, guardan `void *`
  y `stack.h` no tiene `isEmpty`. DataArcade mantiene `createStack()`, `createQueue()` e
  `isEmpty` (aprobados por el profesor) y guarda el tipo de cada nivel (`int`, `char`, `char *`).

## 8. Bibliografía

- Reema Thareja, *Data Structures Using C* (Oxford University Press). Recomendado por el profesor
  el 11-12-2026 como base conceptual del juego (listas enlazadas, pilas y colas). Cuando el juego
  explique un concepto, la explicación debe ser coherente con este libro; si difiere en nombres,
  mandan los del curso (secciones 1 y 4).

## 9. Decisiones reemplazadas

| Fecha | Decisión anterior | Reemplazada por |
|---|---|---|
| 09-12-2026 | `struct nodo` con `int dato`, `next`, `prev`, tipo `Nodo`; variables `head`, `aux` y `nuevo` sueltas | Convención del Lab 2 (sección 1), 10-12-2026 |
| 09-12-2026 | `malloc` deja `next` y `prev` en `NULL` (simplificación) | `malloc` deja basura `?` (sección 2), 10-12-2026 |
| MVP-07 original | Pila `push`/`pop`/`tope`/`estaVacia`; Cola `encolar`/`desencolar`/`frente` | Nombres de la sección 4, 10-12-2026 |
| 10-12-2026 | Cola `pushBack`/`popFront`/`front`; `isEmpty` provisorio | Convención confirmada por el profesor: Cola `enqueue`/`dequeue`/`front`, `isEmpty` oficial (sección 4), 11-12-2026 |
| 10-12-2026 | «Prográmalo en IDE C» abre solo el lab (`?ej=lab2-lista`) | Abre la función con `&funcion=NOMBRE` (secciones 5 y 6), 11-12-2026 |
| 10-12-2026 | Pilas y colas con botón «¿Cómo se programa?» hacia el Lab 2 (equivalencia con `pushFront`, `pushBack`, `popFront`, `firstList`) | Sin enlace a IDE C hasta que exista un lab de pilas y colas (sección 4), 11-12-2026 |
| 11-12-2026 | Felicitación automática también dentro de los niveles de Listas enlazadas | Solo en Práctica libre; en los niveles se valida con Comprobar (sección 6), 11-12-2026 |
| 11-12-2026 | Paréntesis balanceados: se puede declarar «No está balanceada» apenas falla un cierre (parada temprana) | Caso 2 con recorrido completo con `top` y `pop`; la decisión se habilita al final (sección 4), 14-12-2026, por pedido del profesor |
| 11-12-2026 | Solo se reconocen operaciones del Lab 2 | También ejercicios y operaciones propias de DataArcade; el enlace a IDE C solo cuando la función coincide con un lab (sección 6), 14-12-2026 |
| 10-12-2026 | Nodo inaccesible: solo un aviso de fuga y se sigue jugando | Bloqueo inmediato del tablero con Deshacer como única salida, en Práctica libre y niveles (sección 2), 14-12-2026 |
| 14-12-2026 | Nivel 4 «Invertir una pila»: cualquier solución correcta, con pila o cola auxiliar | Se elige pila o cola, pero el nivel se resuelve con pilas; con cola, Comprobar explica la regla (sección 4), 15-12-2026, por pedido del profesor |
| 14-12-2026 | Paréntesis balanceados, caso 2: recorrido completo con `top` y `pop` aunque no coincida; la decisión se habilita al final (MVP-13) | `top` evalúa el match; sin match no hay `pop` y se decide de inmediato (sección 4), 17-12-2026, por pedido del profesor |
| 11-12-2026 | Pilas y colas sin enlace a IDE C (no había lab de pilas y colas) | Botón «IDE C - Lab 1» y, en el nivel 3, «Programa parentesisBalanceados en IDE C» (secciones 4 y 6), 18-12-2026 |
| 14-12-2026 | Variables auxiliares solo `int` | Tipo de dato de cada nivel (`int`, `char *`, `char`), selector «Guardar en» en `pop`/`dequeue` y `return` solo en niveles (sección 6), 18-12-2026, respuestas del profesor |
| 10-12-2026 | `pop` se puede hacer sin revisar antes el tope | `top` antes de cada `pop` en Práctica libre y niveles 1 y 3 (sección 4), 17-12-2026, por pedido del profesor |
| 17-12-2026 | Los nodos se mueven con un asa (⠿) y solo en Práctica libre; los niveles usan un tablero por filas | Se mueven manteniendo presionado el nodo, en Práctica libre y niveles (sección 6, MVP-27), 22-12-2026, por pedido del profesor |
| 17-12-2026 | Para conectar se toca un campo puntero y luego el nodo; tocar el `data` abre su panel | Se toca el nodo de origen y luego el de destino; el panel del `data` se abre aparte (sección 6, MVP-28), 22-12-2026, por pedido del profesor |
| 16-12-2026 | Origen, destino y cantidad se eligen con botones en el panel «Mover» | Tocar la estructura para seleccionarla y arrastrar los elementos (sección 6, MVP-29 y MVP-30), 22-12-2026, por pedido del profesor |
| 09-12-2026 | Cambiar de pestaña, de lista doble a simple o de Pila a Cola parte de cero | Cada una conserva su estado durante la visita; solo Reiniciar borra (sección 6, MVP-26), 22-12-2026, por pedido del profesor |
| 17-12-2026 | `top` antes de cada `pop` en Práctica libre y niveles 1 y 3 | `pop` directo en Práctica libre y nivel 1; en el nivel 3 se mantiene `top` (sección 4, MVP-29), 22-12-2026, por pedido del profesor |
| 18-12-2026 | Selector «Guardar en» para `pop` y `dequeue` | Tocar el elemento y asignarlo a una variable, o arrastrarlo a ella; variables en el dibujo (sección 6, MVP-30), 22-12-2026, por pedido del profesor |
