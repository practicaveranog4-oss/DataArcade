// Simulación de la memoria de C para listas enlazadas, con la convención del Lab 2 de IDE C
// (ver DECISIONES.md):
//
//   typedef struct Node Node;
//   struct Node { int data; Node * next; Node * prev; };   // prev solo en lista doble
//
//   typedef struct List List;
//   struct List { Node * head; Node * tail; Node * current; };
//
//   List * list;          // ya creada al comenzar el nivel
//   Node * nuevo, * aux;  // variables locales del nivel, sin inicializar (basura)
//
// - Los nodos viven en un "heap" (estado.nodos), identificados por un id interno (n1, n2...).
// - estado.punteros guarda cada lugar que el estudiante puede nombrar directamente:
//   los campos de la lista ('list->head', 'list->tail', 'list->current') y las variables
//   locales ('nuevo', 'aux'...). Cada uno vale el id de un nodo, null (NULL) o BASURA ('?').
// - Igual que en C, a un nodo solo se llega con una expresión que parte de uno de esos lugares:
//   `list->head`, `aux->next`, `list->head->next->prev`... Si ninguna llega, el nodo está perdido.
// - malloc deja data, next y prev con basura, y las variables locales parten con basura:
//   el estudiante debe asignarlos antes de usarlos.
//
// Todas las operaciones son puras: reciben un estado y devuelven uno nuevo sin modificar
// el anterior (así la interfaz puede ofrecer "Deshacer" guardando el historial).
//
// Resultado de cada operación:
//   { ok: true,  estado, linea, avisos }   // linea: código C equivalente
//   { ok: false, estado, error }           // estado: el mismo de antes (la acción no se aplica)

/** Valor de un puntero o dato no inicializado (basura). Se muestra como `?`, igual que en IDE C. */
export const BASURA = '?';

/** Nombre de la variable `List *` y sus campos. */
export const LIST = 'list';
export const CAMPOS_LIST = ['head', 'tail', 'current'];

/** Campos puntero de un nodo (prev solo existe en lista doble). */
export const CAMPOS_PUNTERO = ['next', 'prev'];

/** Tipos de error: la acción no se aplica. */
export const ERRORES = {
  EXPRESION_INVALIDA: 'EXPRESION_INVALIDA',
  VARIABLE_DESCONOCIDA: 'VARIABLE_DESCONOCIDA',
  CAMPO_INEXISTENTE: 'CAMPO_INEXISTENTE',
  ACCESO_NULL: 'ACCESO_NULL',
  ACCESO_BASURA: 'ACCESO_BASURA',
  COPIA_BASURA: 'COPIA_BASURA',
  USO_LIBERADO: 'USO_LIBERADO',
  DOBLE_FREE: 'DOBLE_FREE',
  FREE_NULL: 'FREE_NULL',
  FREE_BASURA: 'FREE_BASURA',
  DATO_INVALIDO: 'DATO_INVALIDO',
};

/** Tipos de aviso: la acción se aplica, pero dejó un problema. */
export const AVISOS = {
  NODO_PERDIDO: 'NODO_PERDIDO',
  LIBERADO_EN_USO: 'LIBERADO_EN_USO',
};

/** Problemas que reporta Comprobar (además de NODO_PERDIDO). */
export const PROBLEMAS = {
  LISTA_CON_LIBERADO: 'LISTA_CON_LIBERADO',
  LISTA_CON_BASURA: 'LISTA_CON_BASURA',
  LISTA_CIRCULAR: 'LISTA_CIRCULAR',
  LISTA_DISTINTA: 'LISTA_DISTINTA',
  TAIL_INCORRECTO: 'TAIL_INCORRECTO',
  PREV_INCORRECTO: 'PREV_INCORRECTO',
  CURRENT_INCORRECTO: 'CURRENT_INCORRECTO',
  DATA_BASURA: 'DATA_BASURA',
  FALTA_LIBERAR: 'FALTA_LIBERAR',
};

const IDENTIFICADOR = /^[A-Za-z_][A-Za-z0-9_]*$/;
const RESERVADOS = new Set([LIST, 'NULL', 'malloc', 'free', 'sizeof', 'Node', 'List']);

/** Indica si un valor de puntero apunta a un nodo (no es NULL ni basura). */
export const esNodo = (valor) => valor !== null && valor !== BASURA;

/** Nombre en C de un campo de la lista: 'list->head'. */
export const campoList = (campo) => `${LIST}->${campo}`;

/** Lugares de la lista, en el orden en que se muestran. */
export const LUGARES_LIST = CAMPOS_LIST.map(campoList);

// ---------------------------------------------------------------------------
// Creación del estado
// ---------------------------------------------------------------------------

/**
 * Crea el estado inicial de un nivel: una List ya creada con los datos indicados.
 * @param {object} opciones
 * @param {string[]} [opciones.locales] variables locales `Node *` (parten con basura)
 * @param {number[]} [opciones.lista] datos de la lista inicial, de head a tail
 * @param {boolean} [opciones.doble] true: lista doble [prev | data | next]; false: simple [data | next]
 * @param {number|null} [opciones.current] posición del nodo al que apunta list->current (o null)
 */
export function crearEstado({ locales = ['nuevo', 'aux'], lista = [], doble = true, current = null } = {}) {
  for (const nombre of locales) {
    if (!IDENTIFICADOR.test(nombre) || RESERVADOS.has(nombre)) throw new Error(`Nombre de variable inválido: ${nombre}`);
  }
  if (current !== null && !(Number.isInteger(current) && current >= 0 && current < lista.length)) {
    throw new Error(`current fuera de la lista: ${current}`);
  }
  const estado = { doble, nodos: {}, punteros: {}, siguienteId: 1 };
  for (const lugar of LUGARES_LIST) estado.punteros[lugar] = null;
  for (const nombre of locales) estado.punteros[nombre] = BASURA;

  const ids = [];
  for (const data of lista) {
    const id = `n${estado.siguienteId++}`;
    const anterior = ids[ids.length - 1] ?? null;
    estado.nodos[id] = { id, data, next: null, prev: doble ? anterior : null, liberado: false };
    if (anterior) estado.nodos[anterior].next = id;
    ids.push(id);
  }
  estado.punteros[campoList('head')] = ids[0] ?? null;
  estado.punteros[campoList('tail')] = ids[ids.length - 1] ?? null;
  estado.punteros[campoList('current')] = current === null ? null : ids[current];
  return estado;
}

/** Campos puntero que existen en los nodos de este estado. */
export function camposNodo(estado) {
  return estado.doble ? CAMPOS_PUNTERO : ['next'];
}

// ---------------------------------------------------------------------------
// Expresiones: `list->head`, `aux->next`, `list->head->next->prev`, `NULL`
// ---------------------------------------------------------------------------

class ErrorExpresion extends Error {}

/**
 * Convierte un texto en { nulo } o { base, campos }. `base` es un lugar de estado.punteros
 * ('list->head', 'aux'...) y `campos`, los next/prev que se siguen desde él. Lanza si no es válido.
 */
export function parsearExpresion(texto) {
  const limpio = String(texto ?? '').trim();
  if (limpio === 'NULL') return { nulo: true };
  const partes = limpio.split('->').map((p) => p.trim());
  let base = partes.shift();
  if (base === LIST) {
    const campo = partes.shift();
    if (!CAMPOS_LIST.includes(campo)) throw new ErrorExpresion(limpio);
    base = campoList(campo);
  } else if (!IDENTIFICADOR.test(base)) {
    throw new ErrorExpresion(limpio);
  }
  if (partes.some((c) => !CAMPOS_PUNTERO.includes(c))) throw new ErrorExpresion(limpio);
  return { nulo: false, base, campos: partes };
}

/** Texto C normalizado de una expresión parseada. */
function textoDe(expr) {
  return expr.nulo ? 'NULL' : [expr.base, ...expr.campos].join('->');
}

function nombreNodo(estado, id) {
  const data = estado.nodos[id]?.data;
  return `el nodo ${data ?? '?'}`;
}

/** Contracciones del español: "a el nodo" → "al nodo", "de el nodo" → "del nodo". */
function contraer(texto) {
  return texto.replace(/\ba el nodo\b/g, 'al nodo').replace(/\bde el nodo\b/g, 'del nodo');
}

function capitalizar(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Describe a dónde apunta un valor: "vale NULL", "tiene basura (?)", "apunta al nodo 5". */
export function describirValor(estado, valor) {
  if (valor === null) return 'vale NULL';
  if (valor === BASURA) return 'tiene basura (?)';
  const liberado = estado.nodos[valor].liberado ? ', que ya fue liberado' : '';
  return contraer(`apunta a ${nombreNodo(estado, valor)}${liberado}`);
}

function fallo(estado, tipo, mensaje, extra = {}) {
  return { ok: false, estado, error: { tipo, mensaje: contraer(mensaje), ...extra } };
}

function parsear(estado, texto) {
  let expr;
  try {
    expr = parsearExpresion(texto);
  } catch {
    return fallo(estado, ERRORES.EXPRESION_INVALIDA, `"${texto}" no es una expresión válida.`);
  }
  if (expr.nulo) return { ok: true, expr };
  if (!(expr.base in estado.punteros)) {
    return fallo(estado, ERRORES.VARIABLE_DESCONOCIDA, `La variable ${expr.base} no está declarada en este nivel.`);
  }
  if (!estado.doble && expr.campos.includes('prev')) {
    return fallo(estado, ERRORES.CAMPO_INEXISTENTE, 'En una lista simple los nodos no tienen prev: solo data y next.');
  }
  return { ok: true, expr };
}

/**
 * Evalúa una expresión y entrega a qué apunta: id de un nodo, null (NULL) o BASURA.
 * Seguir (->) un puntero NULL, con basura o hacia un nodo liberado es un error, como en C.
 * @returns {{ok: true, valor: string|null} | {ok: false, error: object}}
 */
export function evaluar(estado, texto) {
  const p = parsear(estado, texto);
  if (!p.ok) return p;
  return evaluarParseada(estado, p.expr);
}

function evaluarParseada(estado, expr) {
  if (expr.nulo) return { ok: true, valor: null };
  let valor = estado.punteros[expr.base];
  let recorrido = expr.base;
  for (const campo of expr.campos) {
    const problema = problemaAlDesreferenciar(estado, valor, recorrido, `${recorrido}->${campo}`);
    if (problema) return problema;
    valor = estado.nodos[valor][campo];
    recorrido = `${recorrido}->${campo}`;
  }
  return { ok: true, valor };
}

/** Revisa si se puede usar `->` sobre `valor` (que es lo que vale la expresión `recorrido`). */
function problemaAlDesreferenciar(estado, valor, recorrido, uso) {
  if (valor === null) {
    return fallo(
      estado,
      ERRORES.ACCESO_NULL,
      `Acceso a NULL: ${recorrido} vale NULL, así que ${uso} no existe.`,
      { expresion: recorrido },
    );
  }
  if (valor === BASURA) {
    return fallo(
      estado,
      ERRORES.ACCESO_BASURA,
      `${recorrido} tiene basura (?): no fue inicializado, así que ${uso} no se puede usar. Primero asígnale un nodo o NULL.`,
      { expresion: recorrido },
    );
  }
  if (estado.nodos[valor].liberado) {
    return fallo(
      estado,
      ERRORES.USO_LIBERADO,
      `${recorrido} apunta a ${nombreNodo(estado, valor)}, que ya fue liberado con free: no se puede usar.`,
      { expresion: recorrido, nodo: valor },
    );
  }
  return null;
}

/**
 * Dónde está, en pantalla, el puntero que nombra una expresión: un lugar con nombre
 * ({ variable: 'aux' }) o un campo de un nodo ({ nodo: 'n2', campo: 'next' }).
 * Sirve para resaltar el elemento con problema. Devuelve null si no se puede ubicar.
 */
export function ubicarExpresion(estado, texto) {
  let expr;
  try {
    expr = parsearExpresion(texto);
  } catch {
    return null;
  }
  if (expr.nulo || !(expr.base in estado.punteros)) return null;
  if (expr.campos.length === 0) return { variable: expr.base };
  const dueño = evaluarParseada(estado, { nulo: false, base: expr.base, campos: expr.campos.slice(0, -1) });
  if (!dueño.ok || !esNodo(dueño.valor)) return null;
  return { nodo: dueño.valor, campo: expr.campos[expr.campos.length - 1] };
}

// ---------------------------------------------------------------------------
// Análisis de memoria
// ---------------------------------------------------------------------------

/** Ids de los nodos a los que se puede llegar desde algún puntero (sin pasar por liberados). */
export function alcanzables(estado) {
  const vistos = new Set();
  const pendientes = Object.values(estado.punteros).filter(esNodo);
  while (pendientes.length) {
    const id = pendientes.pop();
    if (vistos.has(id)) continue;
    vistos.add(id);
    const nodo = estado.nodos[id];
    if (nodo.liberado) continue; // no se puede seguir a través de un nodo liberado
    for (const campo of camposNodo(estado)) if (esNodo(nodo[campo])) pendientes.push(nodo[campo]);
  }
  return vistos;
}

/** Nodos sin liberar a los que ya no llega ningún puntero: fugas de memoria. */
export function nodosPerdidos(estado) {
  const llegan = alcanzables(estado);
  return Object.values(estado.nodos)
    .filter((n) => !n.liberado && !llegan.has(n.id))
    .map((n) => n.id);
}

/**
 * Recorre la lista desde list->head siguiendo next.
 * @returns {{ids: string[], datos: number[], circular: boolean, liberado: string|null, basura: string|null}}
 *   circular: el recorrido vuelve a un nodo ya visitado (no termina en NULL);
 *   liberado: id del primer nodo liberado que se encontró (el recorrido se detiene ahí);
 *   basura: id del nodo cuyo next tiene basura (el recorrido se detiene ahí).
 */
export function recorrerLista(estado) {
  const ids = [];
  const visitados = new Set();
  const fin = (extra) => ({ ids, datos: ids.map((id) => estado.nodos[id].data), circular: false, liberado: null, basura: null, ...extra });
  let actual = estado.punteros[campoList('head')];
  while (actual !== null) {
    if (actual === BASURA) return fin({ basura: ids[ids.length - 1] ?? campoList('head') });
    if (visitados.has(actual)) return fin({ circular: true });
    if (estado.nodos[actual].liberado) return fin({ liberado: actual });
    visitados.add(actual);
    ids.push(actual);
    actual = estado.nodos[actual].next;
  }
  return fin();
}

/**
 * Expresión más corta que llega a un nodo partiendo de un puntero (p. ej. "list->head->next").
 * Sirve para que la interfaz traduzca "tocar un nodo" a código C. Devuelve null si el nodo
 * está perdido o liberado (no se puede nombrar).
 */
export function expresionHacia(estado, idNodo) {
  if (!estado.nodos[idNodo] || estado.nodos[idNodo].liberado) return null;
  const cola = Object.entries(estado.punteros)
    .filter(([, id]) => esNodo(id))
    .map(([nombre, id]) => [id, nombre]);
  const vistos = new Set();
  while (cola.length) {
    const [id, texto] = cola.shift();
    if (id === idNodo) return texto;
    if (vistos.has(id) || estado.nodos[id].liberado) continue;
    vistos.add(id);
    for (const campo of camposNodo(estado)) {
      const destino = estado.nodos[id][campo];
      if (esNodo(destino)) cola.push([destino, `${texto}->${campo}`]);
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Operaciones atómicas
// ---------------------------------------------------------------------------

function clonar(estado) {
  return structuredClone(estado);
}

/** Avisos nuevos que dejó una operación (comparando antes y después). */
function avisosNuevos(antes, despues) {
  const avisos = [];
  const perdidosAntes = new Set(nodosPerdidos(antes));
  const perdidos = nodosPerdidos(despues).filter((id) => !perdidosAntes.has(id));
  if (perdidos.length) {
    const nombres = perdidos.map((id) => despues.nodos[id].data ?? '?').join(', ');
    avisos.push({
      tipo: AVISOS.NODO_PERDIDO,
      nodos: perdidos,
      mensaje: contraer(
        perdidos.length === 1
          ? `${capitalizar(nombreNodo(despues, perdidos[0]))} quedó inaccesible: ningún puntero llega a él (fuga de memoria).`
          : `Se perdieron ${perdidos.length} nodos (${nombres}): ningún puntero llega a ellos (fuga de memoria).`,
      ),
    });
  }
  return avisos;
}

/**
 * Resuelve el lado izquierdo de una asignación de puntero.
 * Devuelve dónde escribir: { variable } (un lugar de estado.punteros) o { nodo, campo }.
 */
function resolverDestino(estado, texto) {
  const p = parsear(estado, texto);
  if (!p.ok) return p;
  const { expr } = p;
  if (expr.nulo) return fallo(estado, ERRORES.EXPRESION_INVALIDA, 'No se puede asignar un valor a NULL.');
  if (expr.campos.length === 0) return { ok: true, expr, variable: expr.base };

  const dueño = { nulo: false, base: expr.base, campos: expr.campos.slice(0, -1) };
  const campo = expr.campos[expr.campos.length - 1];
  const evaluado = evaluarParseada(estado, dueño);
  if (!evaluado.ok) return evaluado;
  const problema = problemaAlDesreferenciar(estado, evaluado.valor, textoDe(dueño), textoDe(expr));
  if (problema) return problema;
  return { ok: true, expr, nodo: evaluado.valor, campo };
}

function escribir(estado, destino, valor) {
  if (destino.variable) estado.punteros[destino.variable] = valor;
  else estado.nodos[destino.nodo][destino.campo] = valor;
}

/**
 * Asignación de punteros: `destino = origen;`
 * Cubre mover los campos de la lista (`list->head = nuevo`), mover un auxiliar
 * (`aux = aux->next`) y asignar next/prev (`nuevo->next = list->head`, `aux->prev = NULL`).
 * Copiar un valor basura es un error pedagógico: no apunta a ningún nodo.
 */
export function asignar(estado, destinoTexto, origenTexto) {
  const destino = resolverDestino(estado, destinoTexto);
  if (!destino.ok) return destino;
  const p = parsear(estado, origenTexto);
  if (!p.ok) return p;
  const origen = evaluarParseada(estado, p.expr);
  if (!origen.ok) return origen;
  const izquierda = textoDe(destino.expr);
  const derecha = textoDe(p.expr);
  if (origen.valor === BASURA) {
    return fallo(
      estado,
      ERRORES.COPIA_BASURA,
      `${derecha} tiene basura (?): copiarlo a ${izquierda} no sirve, porque no apunta a ningún nodo. Primero asígnale a ${derecha} un nodo o NULL.`,
      { expresion: derecha },
    );
  }

  const nuevo = clonar(estado);
  escribir(nuevo, destino, origen.valor);
  return { ok: true, estado: nuevo, linea: `${izquierda} = ${derecha};`, avisos: avisosNuevos(estado, nuevo) };
}

/** Atajos con nombre (todas son asignaciones de puntero). */
export const asignarCampoList = (estado, campo, origen) => asignar(estado, campoList(campo), origen);
export const moverPuntero = (estado, variable, origen) => asignar(estado, variable, origen);
export const asignarNext = (estado, nodo, origen) => asignar(estado, `${nodo}->next`, origen);
export const asignarPrev = (estado, nodo, origen) => asignar(estado, `${nodo}->prev`, origen);

/**
 * `destino = (Node *) malloc(sizeof(Node));` Crea un nodo nuevo en el heap.
 * Como en C, sus campos quedan con basura: data, next y prev valen `?`.
 */
export function crearNodo(estado, destinoTexto = 'nuevo') {
  const destino = resolverDestino(estado, destinoTexto);
  if (!destino.ok) return destino;

  const nuevo = clonar(estado);
  const id = `n${nuevo.siguienteId++}`;
  nuevo.nodos[id] = { id, data: BASURA, next: BASURA, prev: estado.doble ? BASURA : null, liberado: false };
  escribir(nuevo, destino, id);
  const linea = `${textoDe(destino.expr)} = (Node *) malloc(sizeof(Node));`;
  return { ok: true, estado: nuevo, linea, avisos: avisosNuevos(estado, nuevo), nodo: id };
}

/**
 * `Node * nombre = (Node *) malloc(sizeof(Node));` Declara una variable local nueva y le asigna un
 * nodo recién creado, con basura en todos sus campos (modo laboratorio, MVP-17).
 */
export function declararNodo(estado, nombre) {
  if (!IDENTIFICADOR.test(nombre) || RESERVADOS.has(nombre)) {
    return fallo(estado, ERRORES.EXPRESION_INVALIDA, `Nombre de variable inválido: ${nombre}`);
  }
  if (nombre in estado.punteros) {
    return fallo(estado, ERRORES.EXPRESION_INVALIDA, `La variable ${nombre} ya está declarada.`);
  }
  const conVariable = clonar(estado);
  conVariable.punteros[nombre] = BASURA;
  const r = crearNodo(conVariable, nombre);
  return { ...r, linea: `Node * ${r.linea}`, avisos: avisosNuevos(estado, r.estado) };
}

/** `expr->data = valor;` */
export function asignarDato(estado, exprTexto, valor) {
  if (!Number.isInteger(valor)) {
    return fallo(estado, ERRORES.DATO_INVALIDO, 'El dato (data) debe ser un número entero.');
  }
  const p = parsear(estado, exprTexto);
  if (!p.ok) return p;
  const { expr } = p;
  const evaluado = evaluarParseada(estado, expr);
  if (!evaluado.ok) return evaluado;
  const problema = problemaAlDesreferenciar(estado, evaluado.valor, textoDe(expr), `${textoDe(expr)}->data`);
  if (problema) return problema;

  const nuevo = clonar(estado);
  nuevo.nodos[evaluado.valor].data = valor;
  return { ok: true, estado: nuevo, linea: `${textoDe(expr)}->data = ${valor};`, avisos: [] };
}

/** `free(expr);` Libera el nodo al que apunta la expresión. */
export function liberar(estado, exprTexto) {
  const p = parsear(estado, exprTexto);
  if (!p.ok) return p;
  const { expr } = p;
  const evaluado = evaluarParseada(estado, expr);
  if (!evaluado.ok) return evaluado;
  const id = evaluado.valor;
  const texto = textoDe(expr);
  if (id === null) {
    return fallo(
      estado,
      ERRORES.FREE_NULL,
      `${texto} vale NULL: free(${texto}) intenta liberar un puntero vacío. No hay ningún nodo que liberar.`,
      { expresion: texto },
    );
  }
  if (id === BASURA) {
    return fallo(
      estado,
      ERRORES.FREE_BASURA,
      `${texto} tiene basura (?): no fue inicializado, así que free(${texto}) intentaría liberar una dirección cualquiera.`,
      { expresion: texto },
    );
  }
  if (estado.nodos[id].liberado) {
    return fallo(
      estado,
      ERRORES.DOBLE_FREE,
      `Doble free: ${nombreNodo(estado, id)} ya había sido liberado.`,
      { expresion: texto, nodo: id },
    );
  }

  const nuevo = clonar(estado);
  nuevo.nodos[id].liberado = true;
  const avisos = avisosNuevos(estado, nuevo);
  if (recorrerLista(nuevo).liberado === id) {
    avisos.push({
      tipo: AVISOS.LIBERADO_EN_USO,
      nodos: [id],
      mensaje: contraer(`Liberaste ${nombreNodo(nuevo, id)}, pero la lista todavía pasa por él: primero hay que sacarlo de la lista.`),
    });
  }
  return { ok: true, estado: nuevo, linea: `free(${texto});`, avisos };
}

// ---------------------------------------------------------------------------
// Comparación con el objetivo de un nivel
// ---------------------------------------------------------------------------

/**
 * Compara el estado con el objetivo de un nivel.
 * @param {object} objetivo
 * @param {number[]} [objetivo.lista] datos que debe tener la lista desde list->head, en orden
 *   (si no se indica, solo se revisa que la memoria esté sana: práctica libre)
 * @param {boolean} [objetivo.sinFugas=true] exige que todo nodo fuera de la lista esté liberado
 * @param {number|null} [objetivo.current] si se indica, posición a la que debe apuntar list->current (null: NULL)
 * @returns {{cumple: boolean, problemas: {tipo: string, mensaje: string, nodos?: string[]}[]}}
 *
 * Si la lista está bien armada desde head, revisa además que ningún data tenga basura,
 * list->tail, los prev (en lista doble) y list->current.
 */
export function compararConObjetivo(estado, { lista, sinFugas = true, current } = {}) {
  const problemas = [];
  const recorrido = recorrerLista(estado);
  const { ids } = recorrido;

  if (recorrido.liberado) {
    problemas.push({
      tipo: PROBLEMAS.LISTA_CON_LIBERADO,
      nodos: [recorrido.liberado],
      mensaje: `La lista pasa por ${nombreNodo(estado, recorrido.liberado)}, que ya fue liberado.`,
    });
  } else if (recorrido.basura) {
    const ultimo = recorrido.basura;
    problemas.push({
      tipo: PROBLEMAS.LISTA_CON_BASURA,
      nodos: estado.nodos[ultimo] ? [ultimo] : [],
      mensaje: `La lista no termina en NULL: el next de ${nombreNodo(estado, ultimo)} tiene basura (?). Asígnale NULL o el nodo que corresponde.`,
    });
  } else if (recorrido.circular) {
    const ultimo = ids[ids.length - 1];
    const destino = estado.nodos[ultimo].next === ultimo ? 'apunta a sí mismo' : 'vuelve a un nodo anterior';
    problemas.push({
      tipo: PROBLEMAS.LISTA_CIRCULAR,
      nodos: [ultimo],
      mensaje: `La lista no termina en NULL: el next de ${nombreNodo(estado, ultimo)} ${destino}.`,
    });
  } else if (lista !== undefined && !mismosDatos(recorrido.datos, lista)) {
    problemas.push({
      tipo: PROBLEMAS.LISTA_DISTINTA,
      mensaje: `La lista quedó ${formatoLista(recorrido.datos)}, pero el objetivo es ${formatoLista(lista)}.`,
    });
  } else {
    problemas.push(...problemasDeEnlaces(estado, ids, current));
  }

  if (sinFugas) {
    const perdidos = nodosPerdidos(estado);
    for (const id of perdidos) {
      problemas.push({
        tipo: AVISOS.NODO_PERDIDO,
        nodos: [id],
        mensaje: `${capitalizar(nombreNodo(estado, id))} quedó inalcanzable y sin liberar: es una fuga de memoria.`,
      });
    }
    const enLista = new Set(ids);
    const sueltos = Object.values(estado.nodos).filter(
      (n) => !n.liberado && !enLista.has(n.id) && !perdidos.includes(n.id),
    );
    for (const nodo of sueltos) {
      const nombre = expresionHacia(estado, nodo.id);
      problemas.push({
        tipo: PROBLEMAS.FALTA_LIBERAR,
        nodos: [nodo.id],
        mensaje: `${capitalizar(nombreNodo(estado, nodo.id))} ya no está en la lista, pero falta liberarlo con free(${nombre}).`,
      });
    }
  }

  for (const problema of problemas) problema.mensaje = contraer(problema.mensaje);
  return { cumple: problemas.length === 0, problemas };
}

/** data, tail, prev y current de una lista que ya está bien armada desde head. */
function problemasDeEnlaces(estado, ids, current) {
  const problemas = [];
  ids.forEach((id, i) => {
    if (estado.nodos[id].data !== BASURA) return;
    problemas.push({
      tipo: PROBLEMAS.DATA_BASURA,
      nodos: [id],
      mensaje: `El data del nodo en la posición ${i + 1} de la lista tiene basura (?): asígnale un valor.`,
    });
  });
  const esperado = (valor) => (valor === null ? 'NULL' : nombreNodo(estado, valor));

  const tail = estado.punteros[campoList('tail')];
  const ultimo = ids[ids.length - 1] ?? null;
  if (tail !== ultimo) {
    problemas.push({
      tipo: PROBLEMAS.TAIL_INCORRECTO,
      nodos: esNodo(tail) ? [tail] : [],
      mensaje:
        ultimo === null
          ? `La lista quedó vacía, así que list->tail debe valer NULL, pero ${describirValor(estado, tail)}.`
          : `list->tail debe apuntar al último nodo (${esperado(ultimo)}), pero ${describirValor(estado, tail)}.`,
    });
  }

  if (estado.doble) {
    ids.forEach((id, i) => {
      const anterior = ids[i - 1] ?? null;
      const prev = estado.nodos[id].prev;
      if (prev === anterior) return;
      problemas.push({
        tipo: PROBLEMAS.PREV_INCORRECTO,
        nodos: [id],
        mensaje:
          anterior === null
            ? `${capitalizar(nombreNodo(estado, id))} es el primero, así que su prev debe valer NULL, pero ${describirValor(estado, prev)}.`
            : `El prev de ${nombreNodo(estado, id)} debe apuntar a ${esperado(anterior)}, pero ${describirValor(estado, prev)}.`,
      });
    });
  }

  if (current !== undefined) {
    const debe = current === null ? null : (ids[current] ?? null);
    const actual = estado.punteros[campoList('current')];
    if (actual !== debe) {
      problemas.push({
        tipo: PROBLEMAS.CURRENT_INCORRECTO,
        nodos: esNodo(actual) ? [actual] : [],
        mensaje:
          debe === null
            ? `list->current debe valer NULL, pero ${describirValor(estado, actual)}.`
            : `list->current debe apuntar a ${esperado(debe)}, pero ${describirValor(estado, actual)}.`,
      });
    }
  }
  return problemas;
}

function mismosDatos(a, b) {
  return a.length === b.length && a.every((dato, i) => dato === b[i]);
}

function formatoLista(datos) {
  return datos.length ? `${datos.join(' → ')} → NULL` : 'vacía (list->head = NULL)';
}
