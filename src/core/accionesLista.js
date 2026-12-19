// Traduce las acciones de la interfaz (tocar un puntero y luego su destino) a operaciones
// del modelo de memoria, y lleva el historial para poder deshacer.
// Es lógica pura: no toca el DOM, así se puede probar con Vitest.
import {
  asignar,
  crearNodo,
  declararNodo,
  asignarDato,
  liberar,
  expresionHacia,
  recorrerLista,
  alcanzables,
  crearEstado,
  nodosPerdidos,
  BASURA,
  ERRORES,
} from './listaEnlazada.js';
import {
  crearVariables,
  asignar as asignarVariable,
  declarar as declararVariable,
  imprimir as imprimirVariable,
  retornar as retornarVariable,
} from './variables.js';

/** Error de interacción (no es un error de C, sino algo que no se puede expresar). */
export const ERROR_NO_NOMBRABLE = 'NO_NOMBRABLE';

/** Error al usar una variable int (MVP-19): tipo, máximo de variables, basura al imprimir… */
export const ERROR_VARIABLE = 'VARIABLE';

/** La acción es válida en C pero no cambia nada (p. ej. `aux = NULL;` cuando aux ya vale NULL). */
export const SIN_CAMBIO = 'SIN_CAMBIO';

function sinCambio(estado, mensaje) {
  return { ok: false, estado, error: { tipo: SIN_CAMBIO, mensaje } };
}

/** Valor actual del puntero tocado, o undefined si no se puede leer (nodo liberado). */
function valorFuente(estado, fuente) {
  if (fuente.variable) return estado.punteros[fuente.variable];
  const nodo = estado.nodos[fuente.nodo];
  return nodo.liberado ? undefined : nodo[fuente.campo ?? 'next'];
}

function descripcionDestino(estado, idNodo) {
  if (idNodo === null) return 'NULL';
  return `el nodo ${estado.nodos[idNodo].data}`;
}

/**
 * Nombre en C para llegar a un nodo: la expresión más corta desde una variable.
 * Si el nodo ya fue liberado, se acepta una variable que todavía apunte a él
 * (puntero colgante), para que el modelo pueda reportar el uso de memoria liberada.
 */
export function nombrar(estado, idNodo) {
  const expresion = expresionHacia(estado, idNodo);
  if (expresion) return expresion;
  const variable = Object.keys(estado.punteros).find((v) => estado.punteros[v] === idNodo);
  return variable ?? null;
}

function noNombrable(estado, mensaje, idNodo) {
  return { ok: false, estado, error: { tipo: ERROR_NO_NOMBRABLE, mensaje, nodo: idNodo } };
}

/** Lado izquierdo en C de un puntero tocado: un campo de list, una variable o el next/prev de un nodo. */
function expresionFuente(estado, fuente) {
  if (fuente.variable) return { ok: true, texto: fuente.variable };
  const dueño = nombrar(estado, fuente.nodo);
  if (!dueño) {
    return noNombrable(
      estado,
      'Ese nodo está perdido: ninguna variable llega a él, así que ya no se puede modificar.',
      fuente.nodo,
    );
  }
  return { ok: true, texto: `${dueño}->${fuente.campo ?? 'next'}` };
}

/**
 * Reasigna un puntero.
 * @param fuente  { variable: 'aux' | 'list->head' } o { nodo: 'n2', campo: 'next' | 'prev' }
 * @param destino { nodo: 'n3' } | { nulo: true } | { malloc: true }
 */
export function reasignar(estado, fuente, destino) {
  const izquierda = expresionFuente(estado, fuente);
  if (!izquierda.ok) return izquierda;

  if (destino.malloc) return crearNodo(estado, izquierda.texto);

  const valorNuevo = destino.nulo ? null : destino.nodo;
  if (valorFuente(estado, fuente) === valorNuevo) {
    return sinCambio(
      estado,
      `${izquierda.texto} ya apunta a ${descripcionDestino(estado, valorNuevo)}: esa asignación no cambia nada, así que no se agregó al código.`.replace(
        'a el nodo',
        'al nodo',
      ),
    );
  }
  if (destino.nulo) return asignar(estado, izquierda.texto, 'NULL');

  const derecha = nombrar(estado, destino.nodo);
  if (!derecha) {
    return noNombrable(
      estado,
      'No se puede apuntar a ese nodo: está perdido y ninguna variable llega a él.',
      destino.nodo,
    );
  }
  return asignar(estado, izquierda.texto, derecha);
}

/** Variables que usa «Crear nodo»: nuevo, nuevo2, nuevo3… (MVP-17). */
export const MAX_VARIABLES_NUEVO = 5;
const nombreNuevo = (i) => (i === 1 ? 'nuevo' : `nuevo${i}`);

/**
 * ¿Se puede reutilizar la variable para un malloc sin perder memoria? Sí si vale NULL o basura,
 * si apunta a un nodo liberado o si a su nodo todavía llega otro puntero.
 */
export function variableLibre(estado, variable) {
  const valor = estado.punteros[variable];
  if (valor === null || valor === BASURA) return true;
  const sinElla = { ...estado, punteros: { ...estado.punteros, [variable]: null } };
  return nodosPerdidos(sinElla).length === nodosPerdidos(estado).length;
}

/**
 * Botón «Crear nodo» del laboratorio (MVP-17): hace malloc en la primera variable nuevo, nuevo2…
 * que esté libre (`nuevo = (Node *) malloc(sizeof(Node));`) o, si ninguna lo está, declara la
 * siguiente (`Node * nuevo2 = (Node *) malloc(sizeof(Node));`). El nodo parte con `?` en todo.
 */
export function crearNodoLibre(estado) {
  for (let i = 1; i <= MAX_VARIABLES_NUEVO; i++) {
    const nombre = nombreNuevo(i);
    if (!(nombre in estado.punteros)) return declararNodo(estado, nombre);
    if (variableLibre(estado, nombre)) return crearNodo(estado, nombre);
  }
  return sinCambio(
    estado,
    `Ya usas ${MAX_VARIABLES_NUEVO} variables nuevo y todas sostienen un nodo que solo ellas alcanzan. Enlaza alguno a la lista o deja su variable en NULL para reutilizarla.`,
  );
}

/** Cambia el dato de un nodo: `expr->data = valor;` */
export function cambiarDato(estado, idNodo, valor) {
  const expresion = nombrar(estado, idNodo);
  if (!expresion) return noNombrable(estado, 'Ese nodo está perdido: ya no se puede modificar.', idNodo);
  const nodo = estado.nodos[idNodo];
  if (!nodo.liberado && nodo.data === valor) {
    return sinCambio(estado, `${expresion}->data ya vale ${valor}: no se agregó nada al código.`);
  }
  return asignarDato(estado, expresion, valor);
}

/** Libera con free lo que apunta una variable ({ variable }) o un nodo tocado ({ nodo }). */
export function liberarObjetivo(estado, objetivo) {
  if (objetivo.variable) return liberar(estado, objetivo.variable);
  const expresion = nombrar(estado, objetivo.nodo);
  if (!expresion) {
    return noNombrable(
      estado,
      'Ese nodo está perdido: sin un puntero que llegue a él no se puede llamar a free (por eso es una fuga).',
      objetivo.nodo,
    );
  }
  return liberar(estado, expresion);
}

/**
 * Agrupa los nodos para dibujarlos:
 * - lista: en orden desde list->head siguiendo next
 * - fuera: alcanzables desde alguna variable pero fuera de la lista (p. ej. el nodo recién creado)
 * - perdidos: sin liberar y sin ningún puntero que llegue (fugas)
 * - liberados: ya pasaron por free
 */
export function clasificarNodos(estado) {
  const lista = recorrerLista(estado).ids;
  const enLista = new Set(lista);
  const llegan = alcanzables(estado);
  const fuera = [];
  const perdidos = [];
  const liberados = [];
  for (const nodo of Object.values(estado.nodos)) {
    if (enLista.has(nodo.id)) continue;
    if (nodo.liberado) liberados.push(nodo.id);
    else if (llegan.has(nodo.id)) fuera.push(nodo.id);
    else perdidos.push(nodo.id);
  }
  return { lista, fuera, perdidos, liberados };
}

// ---------------------------------------------------------------------------
// Variables int, printf y return (MVP-19, variables.js)
// ---------------------------------------------------------------------------
// Viven en estado.variables (se crea al usarlas por primera vez), así Deshacer y Reiniciar las
// mantienen al día junto con la memoria.

/** Variables del estado (vacías si todavía no se usó ninguna). */
export const variablesDe = (estado) => estado.variables ?? crearVariables();

function conVariables(estado, vars) {
  const nuevo = structuredClone(estado);
  nuevo.variables = vars;
  return nuevo;
}

const errorVariable = (estado, mensaje) => ({ ok: false, estado, error: { tipo: ERROR_VARIABLE, mensaje } });

/**
 * `int x = aux->data;` (o `x = aux->data;`): guarda el data de un nodo en una variable.
 * `destino` es el nombre de una variable que existe o NUEVA.
 */
export function guardarDato(estado, idNodo, destino) {
  const expresion = nombrar(estado, idNodo);
  if (!expresion) return noNombrable(estado, 'Ese nodo está perdido: ninguna variable llega a él, así que no se puede leer su data.', idNodo);
  const nodo = estado.nodos[idNodo];
  if (nodo.liberado) {
    return { ok: false, estado, error: { tipo: ERRORES.USO_LIBERADO, mensaje: `${expresion} apunta a un nodo ya liberado: leer su data es usar memoria liberada.`, nodo: idNodo } };
  }
  if (nodo.data === BASURA) {
    return {
      ok: false,
      estado,
      error: { tipo: ERRORES.COPIA_BASURA, mensaje: `${expresion}->data tiene basura (?): copiarla a una variable no sirve. Primero asígnale un valor.`, nodo: idNodo },
    };
  }
  const r = asignarVariable(variablesDe(estado), destino, nodo.data, `${expresion}->data`);
  if (!r.ok) return errorVariable(estado, r.error.mensaje);
  return { ok: true, estado: conVariables(estado, r.vars), linea: r.linea, avisos: [], variable: r.nombre };
}

/** `int y;`: declara una variable int sin valor (queda con basura). */
export function declararInt(estado) {
  const r = declararVariable(variablesDe(estado), 'int');
  if (!r.ok) return errorVariable(estado, r.error.mensaje);
  return { ok: true, estado: conVariables(estado, r.vars), linea: r.linea, avisos: [], variable: r.nombre };
}

/** `printf("%d\n", x);` */
export function imprimirInt(estado, nombre) {
  const r = imprimirVariable(variablesDe(estado), nombre);
  if (!r.ok) return errorVariable(estado, r.error.mensaje);
  return { ok: true, estado: conVariables(estado, r.vars), linea: r.linea, avisos: [], texto: r.texto };
}

/** `return x;`: termina el ejercicio (solo en los niveles que lo piden). */
export function retornarInt(estado, nombre) {
  const r = retornarVariable(variablesDe(estado), nombre);
  if (!r.ok) return errorVariable(estado, r.error.mensaje);
  return { ok: true, estado: conVariables(estado, r.vars), linea: r.linea, avisos: [], valor: r.valor };
}

// ---------------------------------------------------------------------------
// Sesión: estado actual + historial para Deshacer y Reiniciar
// ---------------------------------------------------------------------------

/** Crea una sesión a partir de la configuración inicial (la misma que recibe crearEstado). */
export function crearSesion(configuracion) {
  return { configuracion, pasos: [{ estado: crearEstado(configuracion), linea: null }] };
}

export function estadoActual(sesion) {
  return sesion.pasos[sesion.pasos.length - 1].estado;
}

/** Líneas de C de todas las acciones aplicadas, en orden. */
export function lineas(sesion) {
  return sesion.pasos.slice(1).map((p) => p.linea);
}

/**
 * Bloqueo por fuga de memoria (MVP-12): si el estado actual tiene nodos sin liberar a los que no
 * llega ningún puntero, el tablero queda bloqueado y la única salida es Deshacer.
 * Devuelve { nodos, mensaje } o null si no hay bloqueo.
 */
export function bloqueo(sesion) {
  const estado = estadoActual(sesion);
  const nodos = nodosPerdidos(estado);
  if (!nodos.length) return null;
  const datos = nodos.map((id) => estado.nodos[id].data ?? '?');
  const mensaje =
    nodos.length === 1
      ? `El nodo ${datos[0]} quedó inaccesible: ningún puntero llega a él y no se liberó con free, así que es una fuga de memoria. En C ya no se podría recuperar. Usa Deshacer para volver atrás.`
      : `Los nodos ${datos.slice(0, -1).join(', ')} y ${datos[datos.length - 1]} quedaron inaccesibles: ningún puntero llega a ellos y no se liberaron con free, así que son fugas de memoria. En C ya no se podrían recuperar. Usa Deshacer para volver atrás.`;
  return { nodos, mensaje };
}

export const estaBloqueada = (sesion) => bloqueo(sesion) !== null;

/** Valor retornado con return ({ nombre, tipo, valor }) o null: después de return no hay más acciones. */
export const retornoDe = (sesion) => variablesDe(estadoActual(sesion)).retorno;

/**
 * Agrega el resultado de una operación exitosa. Si falló, si el tablero está bloqueado por una
 * fuga (solo se puede deshacer) o si la función ya terminó con return, la sesión queda igual.
 */
export function registrar(sesion, resultado) {
  if (!resultado.ok || estaBloqueada(sesion) || retornoDe(sesion)) return sesion;
  return { ...sesion, pasos: [...sesion.pasos, { estado: resultado.estado, linea: resultado.linea }] };
}

export function puedeDeshacer(sesion) {
  return sesion.pasos.length > 1;
}

export function deshacer(sesion) {
  return puedeDeshacer(sesion) ? { ...sesion, pasos: sesion.pasos.slice(0, -1) } : sesion;
}

/** Reiniciar no está disponible con el tablero bloqueado: la única salida es Deshacer. */
export function reiniciar(sesion) {
  if (estaBloqueada(sesion)) return sesion;
  return crearSesion(sesion.configuracion);
}
