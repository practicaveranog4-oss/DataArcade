// Modelo de los TDA Pila y Cola (MVP-07), con los nombres oficiales del curso
// (confirmados por el profesor el 11-12-2026, ver DECISIONES.md, sección 4):
//
//   Pila: push, pop, top, isEmpty
//   Cola: enqueue, dequeue, front, isEmpty
//
// El estudiante usa cada TDA solo a través de estas operaciones, sin ver la implementación.
// Todas las funciones son puras: reciben una estructura y devuelven una nueva.
//
// Resultado de cada operación:
//   { ok: true,  estructura, valor?, argumento?, llamada }   // llamada: cómo se escribe, p. ej. "pop(pila)";
//                                                          // argumento: el valor insertado (push, enqueue)
//   { ok: false, estructura, error, llamada }    // la estructura queda igual

export const TDA = { PILA: 'pila', COLA: 'cola' };

export const ERRORES_TDA = {
  VACIA: 'VACIA',
  LLENA: 'LLENA',
};

/** Operaciones de cada TDA, en el orden en que se muestran los botones. */
export const OPERACIONES_TDA = {
  [TDA.PILA]: ['push', 'pop', 'top', 'isEmpty'],
  [TDA.COLA]: ['enqueue', 'dequeue', 'front', 'isEmpty'],
};

/**
 * Crea una pila o una cola.
 * @param {'pila'|'cola'} tipo
 * @param {object} [opciones]
 * @param {number|null} [opciones.capacidad] máximo de elementos (null: sin límite)
 * @param {Array} [opciones.elementos] contenido inicial; pila: del fondo al tope; cola: del frente al final
 */
export function crear(tipo, { capacidad = null, elementos = [] } = {}) {
  if (!Object.values(TDA).includes(tipo)) throw new Error(`TDA desconocido: ${tipo}`);
  if (capacidad !== null && !(Number.isInteger(capacidad) && capacidad > 0)) throw new Error('Capacidad inválida');
  if (capacidad !== null && elementos.length > capacidad) throw new Error('Más elementos que la capacidad');
  return { tipo, capacidad, elementos: [...elementos] };
}

export const crearPila = (opciones) => crear(TDA.PILA, opciones);
export const crearCola = (opciones) => crear(TDA.COLA, opciones);

export const isEmpty = (estructura) => estructura.elementos.length === 0;
export const estaLlena = (estructura) =>
  estructura.capacidad !== null && estructura.elementos.length >= estructura.capacidad;

/** Texto de un valor en una llamada: los textos van entre comillas, como en C. */
const literal = (valor) => (typeof valor === 'string' ? `"${valor}"` : String(valor));

function errorVacia(estructura, operacion) {
  const nombre = estructura.tipo === TDA.PILA ? 'la pila' : 'la cola';
  return {
    ok: false,
    estructura,
    llamada: `${operacion}(${estructura.tipo})`,
    error: {
      tipo: ERRORES_TDA.VACIA,
      mensaje: `No se puede hacer ${operacion}: ${nombre} está vacía. Revisa antes con isEmpty(${estructura.tipo}).`,
    },
  };
}

function errorLlena(estructura, operacion, valor) {
  const nombre = estructura.tipo === TDA.PILA ? 'La pila' : 'La cola';
  return {
    ok: false,
    estructura,
    llamada: `${operacion}(${estructura.tipo}, ${literal(valor)})`,
    error: {
      tipo: ERRORES_TDA.LLENA,
      mensaje: `${nombre} está llena (capacidad ${estructura.capacidad}): no cabe ${literal(valor)}. Primero saca un elemento.`,
    },
  };
}

function exigirTipo(estructura, tipo, operacion) {
  if (estructura.tipo !== tipo) throw new Error(`${operacion} no es una operación de ${estructura.tipo}`);
}

/** Inserta en el tope (pila) o al final (cola). */
function insertar(estructura, operacion, valor) {
  if (estaLlena(estructura)) return errorLlena(estructura, operacion, valor);
  return {
    ok: true,
    estructura: { ...estructura, elementos: [...estructura.elementos, valor] },
    argumento: valor,
    llamada: `${operacion}(${estructura.tipo}, ${literal(valor)})`,
  };
}

// ---------------------------------------------------------------------------
// Pila: el tope es el último elemento del arreglo
// ---------------------------------------------------------------------------

export function push(pila, valor) {
  exigirTipo(pila, TDA.PILA, 'push');
  return insertar(pila, 'push', valor);
}

export function pop(pila) {
  exigirTipo(pila, TDA.PILA, 'pop');
  if (isEmpty(pila)) return errorVacia(pila, 'pop');
  return {
    ok: true,
    estructura: { ...pila, elementos: pila.elementos.slice(0, -1) },
    valor: pila.elementos[pila.elementos.length - 1],
    llamada: 'pop(pila)',
  };
}

export function top(pila) {
  exigirTipo(pila, TDA.PILA, 'top');
  if (isEmpty(pila)) return errorVacia(pila, 'top');
  return { ok: true, estructura: pila, valor: pila.elementos[pila.elementos.length - 1], llamada: 'top(pila)' };
}

// ---------------------------------------------------------------------------
// Cola: el frente es el primer elemento del arreglo
// ---------------------------------------------------------------------------

export function enqueue(cola, valor) {
  exigirTipo(cola, TDA.COLA, 'enqueue');
  return insertar(cola, 'enqueue', valor);
}

export function dequeue(cola) {
  exigirTipo(cola, TDA.COLA, 'dequeue');
  if (isEmpty(cola)) return errorVacia(cola, 'dequeue');
  return { ok: true, estructura: { ...cola, elementos: cola.elementos.slice(1) }, valor: cola.elementos[0], llamada: 'dequeue(cola)' };
}

export function front(cola) {
  exigirTipo(cola, TDA.COLA, 'front');
  if (isEmpty(cola)) return errorVacia(cola, 'front');
  return { ok: true, estructura: cola, valor: cola.elementos[0], llamada: 'front(cola)' };
}

/** isEmpty como operación (para el historial): valor true o false. */
export function consultarVacia(estructura) {
  return { ok: true, estructura, valor: isEmpty(estructura), llamada: `isEmpty(${estructura.tipo})` };
}
