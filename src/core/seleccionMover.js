// Selección de origen y destino tocando las pilas y colas (MVP-29 #39), para mover elementos entre
// ellas en Práctica libre y en el nivel 4. Lógica pura (sin DOM); reglas en DECISIONES.md, sección 6.
//
//   { origen, destino, cantidad }   origen y destino: nombre de una estructura o de una variable, o
//                                   null si falta elegirlo; cantidad: cuántos elementos desde arriba
//
// La primera estructura tocada es el origen y la segunda, el destino.

export const SIN_SELECCION = Object.freeze({ origen: null, destino: null, cantidad: 1 });

/** Se tocó la estructura `nombre`, en cualquier parte que no sea un elemento del origen. */
export function tocarEstructura(seleccion, nombre) {
  if (seleccion.origen === nombre) return SIN_SELECCION; // tocar el origen de nuevo quita la selección
  if (!seleccion.origen) return { ...SIN_SELECCION, origen: nombre };
  // Tocar otra vez el destino lo quita; tocar una tercera estructura lo reemplaza.
  return { ...seleccion, destino: seleccion.destino === nombre ? null : nombre };
}

/**
 * Se tocó un elemento de `nombre`, el número `cantidad` desde arriba. En el origen (o si aún no hay
 * origen) elige cuántos mover; en otra estructura equivale a tocar la estructura.
 */
export function tocarElemento(seleccion, nombre, cantidad) {
  if (!seleccion.origen) return { origen: nombre, destino: null, cantidad };
  if (seleccion.origen === nombre) return { ...seleccion, cantidad };
  return tocarEstructura(seleccion, nombre);
}

/** Se tocó una variable en «Desde»: queda como origen (de a un elemento); de nuevo, se quita. */
export function tocarVariableOrigen(seleccion, nombre, estructuras) {
  if (seleccion.origen === nombre) return SIN_SELECCION;
  // De variable a variable no se puede: solo se conserva el destino si es una estructura.
  return { origen: nombre, destino: estructuras.includes(seleccion.destino) ? seleccion.destino : null, cantidad: 1 };
}

/** Se tocó una variable (o «+ variable») en «Hacia»: queda como destino; de nuevo, se quita. */
export function tocarVariableDestino(seleccion, nombre) {
  return { ...seleccion, destino: seleccion.destino === nombre ? null : nombre };
}

/**
 * Quita de la selección lo que ya no existe (por ejemplo, tras Deshacer) y limita la cantidad.
 * @param {object} seleccion
 * @param {object} actual
 * @param {{nombre: string, total: number}[]} actual.estructuras con cuántos elementos tiene cada una
 * @param {string[]} [actual.variables] variables que se pueden usar, incluida la opción de crear una
 */
export function ajustarSeleccion(seleccion, { estructuras, variables = [] }) {
  if (estructuras.length < 2) return SIN_SELECCION; // sin auxiliares no hay entre qué mover
  const existe = (n) => estructuras.some((e) => e.nombre === n) || variables.includes(n);
  if (!existe(seleccion.origen)) return SIN_SELECCION;
  const total = estructuras.find((e) => e.nombre === seleccion.origen)?.total ?? 1;
  return {
    origen: seleccion.origen,
    destino: existe(seleccion.destino) ? seleccion.destino : null,
    cantidad: Math.max(1, Math.min(seleccion.cantidad, total)),
  };
}

/**
 * Después de mover: se mantiene la selección mientras al origen le queden elementos, para repetir
 * con un toque, y se limpia cuando se vacía. Una variable de origen conserva su valor: no se vacía.
 * @param {number|null} quedan elementos que le quedan al origen (null si es una variable)
 * @param {string} [destino] destino para el próximo movimiento (la variable recién creada)
 */
export function trasMover(seleccion, quedan, destino = seleccion.destino) {
  return quedan === 0 ? SIN_SELECCION : { ...seleccion, destino, cantidad: 1 };
}
