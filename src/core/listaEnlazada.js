// Simulación de la memoria de C para listas enlazadas.
//
// Representa lo que pasa en un programa como este:
//
//   typedef struct nodo {
//       int dato;
//       struct nodo *next;
//       struct nodo *prev;
//   } Nodo;
//
//   Nodo *head, *aux, *nuevo;
//
// - Los nodos viven en un "heap" (estado.nodos), identificados por un id interno (n1, n2...).
// - Las variables puntero (head, aux, nuevo...) guardan el id del nodo al que apuntan o null (NULL).
// - Igual que en C, a un nodo solo se llega a través de una expresión que parte de una
//   variable: `head`, `aux->next`, `head->next->next`... Si ninguna expresión llega a un nodo,
//   ese nodo está perdido (fuga de memoria).
//
// Todas las operaciones son puras: reciben un estado y devuelven uno nuevo sin modificar
// el anterior (así la interfaz puede ofrecer "Deshacer" guardando el historial).
//
// Resultado de cada operación:
//   { ok: true,  estado, linea, avisos }   // linea: código C equivalente
//   { ok: false, estado, error }           // estado: el mismo de antes (la acción no se aplica)
//
// Simplificación: `malloc` deja `next` y `prev` en NULL (en C real quedarían con basura).

export const CAMPOS_PUNTERO = ['next', 'prev'];

/** Tipos de error grave: la acción no se aplica. */
export const ERRORES = {
  EXPRESION_INVALIDA: 'EXPRESION_INVALIDA',
  VARIABLE_DESCONOCIDA: 'VARIABLE_DESCONOCIDA',
  ACCESO_NULL: 'ACCESO_NULL',
  USO_LIBERADO: 'USO_LIBERADO',
  DOBLE_FREE: 'DOBLE_FREE',
  FREE_NULL: 'FREE_NULL',
  DATO_INVALIDO: 'DATO_INVALIDO',
};

/** Tipos de aviso: la acción se aplica, pero dejó un problema. */
export const AVISOS = {
  NODO_PERDIDO: 'NODO_PERDIDO',
  LIBERADO_EN_USO: 'LIBERADO_EN_USO',
};

const IDENTIFICADOR = /^[A-Za-z_][A-Za-z0-9_]*$/;

// ---------------------------------------------------------------------------
// Creación del estado
// ---------------------------------------------------------------------------

/**
 * Crea el estado inicial de un nivel.
 * @param {object} opciones
 * @param {string[]} [opciones.variables] variables puntero declaradas (siempre incluye head)
 * @param {number[]} [opciones.lista] datos de la lista inicial, enlazada desde head
 * @param {boolean} [opciones.doble] si es true, también enlaza los punteros prev
 */
export function crearEstado({ variables = ['head', 'aux', 'nuevo'], lista = [], doble = false } = {}) {
  const nombres = ['head', ...variables.filter((v) => v !== 'head')];
  for (const nombre of nombres) {
    if (!IDENTIFICADOR.test(nombre)) throw new Error(`Nombre de variable inválido: ${nombre}`);
  }
  const estado = { nodos: {}, punteros: {}, siguienteId: 1 };
  for (const nombre of nombres) estado.punteros[nombre] = null;

  let anterior = null;
  for (const dato of lista) {
    const id = `n${estado.siguienteId++}`;
    estado.nodos[id] = { id, dato, next: null, prev: doble ? anterior : null, liberado: false };
    if (anterior) estado.nodos[anterior].next = id;
    else estado.punteros.head = id;
    anterior = id;
  }
  return estado;
}

// ---------------------------------------------------------------------------
// Expresiones: `head`, `aux->next`, `head->next->prev`, `NULL`
// ---------------------------------------------------------------------------

/** Convierte un texto en { nulo } o { base, campos }. Lanza si no es válido. */
export function parsearExpresion(texto) {
  const limpio = String(texto ?? '').trim();
  if (limpio === 'NULL') return { nulo: true };
  const partes = limpio.split('->').map((p) => p.trim());
  const [base, ...campos] = partes;
  if (!IDENTIFICADOR.test(base) || campos.some((c) => !CAMPOS_PUNTERO.includes(c))) {
    throw new ErrorExpresion(limpio);
  }
  return { nulo: false, base, campos };
}

class ErrorExpresion extends Error {}

/** Texto C normalizado de una expresión parseada. */
function textoDe(expr) {
  return expr.nulo ? 'NULL' : [expr.base, ...expr.campos].join('->');
}

function nombreNodo(estado, id) {
  const dato = estado.nodos[id]?.dato;
  return `el nodo ${dato ?? '?'}`;
}

/** Contracciones del español: "a el nodo" → "al nodo", "de el nodo" → "del nodo". */
function contraer(texto) {
  return texto.replace(/\ba el nodo\b/g, 'al nodo').replace(/\bde el nodo\b/g, 'del nodo');
}

function fallo(estado, tipo, mensaje, extra = {}) {
  return { ok: false, estado, error: { tipo, mensaje: contraer(mensaje), ...extra } };
}

/**
 * Evalúa una expresión y entrega el id del nodo al que apunta (o null si vale NULL).
 * Desreferenciar NULL o un nodo liberado es un error, como en C.
 * @returns {{ok: true, valor: string|null} | {ok: false, error: object}}
 */
export function evaluar(estado, texto) {
  let expr;
  try {
    expr = parsearExpresion(texto);
  } catch {
    return fallo(estado, ERRORES.EXPRESION_INVALIDA, `"${texto}" no es una expresión válida.`);
  }
  return evaluarParseada(estado, expr);
}

function evaluarParseada(estado, expr) {
  if (expr.nulo) return { ok: true, valor: null };
  if (!(expr.base in estado.punteros)) {
    return fallo(estado, ERRORES.VARIABLE_DESCONOCIDA, `La variable ${expr.base} no está declarada en este nivel.`);
  }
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

// ---------------------------------------------------------------------------
// Análisis de memoria
// ---------------------------------------------------------------------------

/** Ids de los nodos a los que se puede llegar desde alguna variable (sin pasar por liberados). */
export function alcanzables(estado) {
  const vistos = new Set();
  const pendientes = Object.values(estado.punteros).filter((id) => id !== null);
  while (pendientes.length) {
    const id = pendientes.pop();
    if (vistos.has(id)) continue;
    vistos.add(id);
    const nodo = estado.nodos[id];
    if (nodo.liberado) continue; // no se puede seguir a través de un nodo liberado
    for (const campo of CAMPOS_PUNTERO) if (nodo[campo] !== null) pendientes.push(nodo[campo]);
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
 * Recorre la lista desde head siguiendo next.
 * @returns {{ids: string[], datos: number[], circular: boolean, liberado: string|null}}
 *   circular: si el recorrido vuelve a un nodo ya visitado (no termina en NULL);
 *   liberado: id del primer nodo liberado que se encontró (el recorrido se detiene ahí).
 */
export function recorrerLista(estado) {
  const ids = [];
  const visitados = new Set();
  let actual = estado.punteros.head;
  while (actual !== null) {
    if (visitados.has(actual)) return { ids, datos: datosDe(estado, ids), circular: true, liberado: null };
    if (estado.nodos[actual].liberado) return { ids, datos: datosDe(estado, ids), circular: false, liberado: actual };
    visitados.add(actual);
    ids.push(actual);
    actual = estado.nodos[actual].next;
  }
  return { ids, datos: datosDe(estado, ids), circular: false, liberado: null };
}

function datosDe(estado, ids) {
  return ids.map((id) => estado.nodos[id].dato);
}

/**
 * Expresión más corta que llega a un nodo partiendo de una variable (p. ej. "aux->next").
 * Sirve para que la interfaz traduzca "tocar un nodo" a código C. Devuelve null si el nodo
 * está perdido o liberado (no se puede nombrar).
 */
export function expresionHacia(estado, idNodo) {
  if (!estado.nodos[idNodo] || estado.nodos[idNodo].liberado) return null;
  const cola = Object.entries(estado.punteros)
    .filter(([, id]) => id !== null)
    .map(([nombre, id]) => [id, nombre]);
  const vistos = new Set();
  while (cola.length) {
    const [id, texto] = cola.shift();
    if (id === idNodo) return texto;
    if (vistos.has(id) || estado.nodos[id].liberado) continue;
    vistos.add(id);
    for (const campo of CAMPOS_PUNTERO) {
      const destino = estado.nodos[id][campo];
      if (destino !== null) cola.push([destino, `${texto}->${campo}`]);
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
    const nombres = perdidos.map((id) => despues.nodos[id].dato ?? '?').join(', ');
    avisos.push({
      tipo: AVISOS.NODO_PERDIDO,
      nodos: perdidos,
      mensaje: contraer(
        perdidos.length === 1
          ? `${capitalizar(nombreNodo(despues, perdidos[0]))} quedó inalcanzable: ningún puntero llega a él (fuga de memoria).`
          : `Se perdieron ${perdidos.length} nodos (${nombres}): ningún puntero llega a ellos (fuga de memoria).`,
      ),
    });
  }
  return avisos;
}

function capitalizar(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Resuelve el lado izquierdo de una asignación de puntero.
 * Devuelve dónde escribir: { variable } o { nodo, campo }.
 */
function resolverDestino(estado, texto) {
  let expr;
  try {
    expr = parsearExpresion(texto);
  } catch {
    return fallo(estado, ERRORES.EXPRESION_INVALIDA, `"${texto}" no es una expresión válida.`);
  }
  if (expr.nulo) return fallo(estado, ERRORES.EXPRESION_INVALIDA, 'No se puede asignar un valor a NULL.');
  if (!(expr.base in estado.punteros)) {
    return fallo(estado, ERRORES.VARIABLE_DESCONOCIDA, `La variable ${expr.base} no está declarada en este nivel.`);
  }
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
 * Cubre mover head (`head = nuevo`), mover un auxiliar (`aux = aux->next`)
 * y asignar next/prev (`nuevo->next = head`, `aux->next = NULL`).
 */
export function asignar(estado, destinoTexto, origenTexto) {
  const destino = resolverDestino(estado, destinoTexto);
  if (!destino.ok) return destino;
  const origen = evaluar(estado, origenTexto);
  if (!origen.ok) return origen;

  const nuevo = clonar(estado);
  escribir(nuevo, destino, origen.valor);
  const linea = `${textoDe(destino.expr)} = ${textoDe(parsearExpresion(origenTexto))};`;
  return { ok: true, estado: nuevo, linea, avisos: avisosNuevos(estado, nuevo) };
}

/** Atajos con nombre para la interfaz (todas son asignaciones de puntero). */
export const moverHead = (estado, origen) => asignar(estado, 'head', origen);
export const moverPuntero = (estado, variable, origen) => asignar(estado, variable, origen);
export const asignarNext = (estado, nodo, origen) => asignar(estado, `${nodo}->next`, origen);
export const asignarPrev = (estado, nodo, origen) => asignar(estado, `${nodo}->prev`, origen);

/** `destino = (Nodo *) malloc(sizeof(Nodo));` Crea un nodo nuevo en el heap. */
export function crearNodo(estado, destinoTexto = 'nuevo') {
  const destino = resolverDestino(estado, destinoTexto);
  if (!destino.ok) return destino;

  const nuevo = clonar(estado);
  const id = `n${nuevo.siguienteId++}`;
  nuevo.nodos[id] = { id, dato: null, next: null, prev: null, liberado: false };
  escribir(nuevo, destino, id);
  const linea = `${textoDe(destino.expr)} = (Nodo *) malloc(sizeof(Nodo));`;
  return { ok: true, estado: nuevo, linea, avisos: avisosNuevos(estado, nuevo), nodo: id };
}

/** `expr->dato = valor;` */
export function asignarDato(estado, exprTexto, valor) {
  if (!Number.isInteger(valor)) {
    return fallo(estado, ERRORES.DATO_INVALIDO, 'El dato debe ser un número entero.');
  }
  let expr;
  try {
    expr = parsearExpresion(exprTexto);
  } catch {
    return fallo(estado, ERRORES.EXPRESION_INVALIDA, `"${exprTexto}" no es una expresión válida.`);
  }
  const evaluado = evaluarParseada(estado, expr);
  if (!evaluado.ok) return evaluado;
  const problema = problemaAlDesreferenciar(estado, evaluado.valor, textoDe(expr), `${textoDe(expr)}->dato`);
  if (problema) return problema;

  const nuevo = clonar(estado);
  nuevo.nodos[evaluado.valor].dato = valor;
  return { ok: true, estado: nuevo, linea: `${textoDe(expr)}->dato = ${valor};`, avisos: [] };
}

/** `free(expr);` Libera el nodo al que apunta la expresión. */
export function liberar(estado, exprTexto) {
  let expr;
  try {
    expr = parsearExpresion(exprTexto);
  } catch {
    return fallo(estado, ERRORES.EXPRESION_INVALIDA, `"${exprTexto}" no es una expresión válida.`);
  }
  const evaluado = evaluarParseada(estado, expr);
  if (!evaluado.ok) return evaluado;
  const id = evaluado.valor;
  const texto = textoDe(expr);
  if (id === null) {
    return fallo(estado, ERRORES.FREE_NULL, `${texto} vale NULL: free(${texto}) no libera ningún nodo.`, { expresion: texto });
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
      mensaje: `Liberaste ${nombreNodo(nuevo, id)}, pero la lista todavía pasa por él: primero hay que sacarlo de la lista.`,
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
 * @param {number[]} objetivo.lista datos que debe tener la lista desde head, en orden
 * @param {boolean} [objetivo.sinFugas=true] exige que todo nodo fuera de la lista esté liberado
 * @returns {{cumple: boolean, problemas: {tipo: string, mensaje: string, nodos?: string[]}[]}}
 */
export function compararConObjetivo(estado, { lista, sinFugas = true }) {
  const problemas = [];
  const recorrido = recorrerLista(estado);

  if (recorrido.liberado) {
    problemas.push({
      tipo: 'LISTA_CON_LIBERADO',
      nodos: [recorrido.liberado],
      mensaje: `La lista pasa por ${nombreNodo(estado, recorrido.liberado)}, que ya fue liberado.`,
    });
  } else if (recorrido.circular) {
    const ultimo = recorrido.ids[recorrido.ids.length - 1];
    const destino = estado.nodos[ultimo].next === ultimo ? 'apunta a sí mismo' : 'vuelve a un nodo anterior';
    problemas.push({
      tipo: 'LISTA_CIRCULAR',
      nodos: [ultimo],
      mensaje: `La lista no termina en NULL: el next de ${nombreNodo(estado, ultimo)} ${destino}.`,
    });
  } else if (!mismosDatos(recorrido.datos, lista)) {
    problemas.push({
      tipo: 'LISTA_DISTINTA',
      mensaje: `La lista quedó ${formatoLista(recorrido.datos)}, pero el objetivo es ${formatoLista(lista)}.`,
    });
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
    const enLista = new Set(recorrido.ids);
    const sueltos = Object.values(estado.nodos).filter(
      (n) => !n.liberado && !enLista.has(n.id) && !perdidos.includes(n.id),
    );
    for (const nodo of sueltos) {
      const nombre = expresionHacia(estado, nodo.id);
      problemas.push({
        tipo: 'FALTA_LIBERAR',
        nodos: [nodo.id],
        mensaje: `${capitalizar(nombreNodo(estado, nodo.id))} ya no está en la lista, pero falta liberarlo con free(${nombre}).`,
      });
    }
  }

  for (const problema of problemas) problema.mensaje = contraer(problema.mensaje);
  return { cumple: problemas.length === 0, problemas };
}

function mismosDatos(a, b) {
  return a.length === b.length && a.every((dato, i) => dato === b[i]);
}

function formatoLista(datos) {
  return datos.length ? `${datos.join(' → ')} → NULL` : 'vacía (head = NULL)';
}
