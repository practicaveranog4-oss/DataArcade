// Selección de origen y destino tocando las pilas, las colas y las variables (MVP-29 #39 y
// MVP-30 #40), en Práctica libre y en el nivel 4. Es la alternativa a arrastrar: con origen y
// destino elegidos aparece «Mover», que pasa un elemento. Mover varios se hace arrastrando.
// Lógica pura (sin DOM); reglas en DECISIONES.md, sección 6.
//
//   { origen, destino }   nombre de una estructura o de una variable, o null si falta elegirlo
//
// La primera estructura tocada es el origen y la segunda, el destino.

export const SIN_SELECCION = Object.freeze({ origen: null, destino: null });

/** Se tocó la estructura `nombre`, en cualquier parte. */
export function tocarEstructura(seleccion, nombre) {
  if (seleccion.origen === nombre) return SIN_SELECCION; // tocar el origen de nuevo quita la selección
  if (!seleccion.origen) return { origen: nombre, destino: null };
  // Tocar otra vez el destino lo quita; tocar una tercera estructura lo reemplaza.
  return { ...seleccion, destino: seleccion.destino === nombre ? null : nombre };
}

/**
 * Se tocó una variable (o «+ variable»). Con una estructura de origen, es el destino; si no, queda
 * como origen. De variable a variable no se puede.
 * @param {string[]} estructuras nombres de las pilas y colas
 */
export function tocarVariable(seleccion, nombre, estructuras) {
  if (seleccion.origen === nombre) return SIN_SELECCION;
  if (!estructuras.includes(seleccion.origen)) return { origen: nombre, destino: null };
  return { ...seleccion, destino: seleccion.destino === nombre ? null : nombre };
}

/**
 * Quita de la selección lo que ya no existe (por ejemplo, tras Deshacer).
 * @param {object} seleccion
 * @param {string[]} nombres estructuras y variables que se pueden usar, incluida la opción de crear una
 */
export function ajustarSeleccion(seleccion, nombres) {
  if (nombres.length < 2 || !nombres.includes(seleccion.origen)) return SIN_SELECCION;
  return { origen: seleccion.origen, destino: nombres.includes(seleccion.destino) ? seleccion.destino : null };
}

/**
 * Después de «Mover»: se mantiene la selección mientras al origen le queden elementos, para repetir
 * con un toque, y se limpia cuando se vacía. Una variable de origen conserva su valor: no se vacía.
 * @param {number|null} quedan elementos que le quedan al origen (null si es una variable)
 * @param {string} [destino] destino para el próximo movimiento (la variable recién creada)
 */
export function trasMover(seleccion, quedan, destino = seleccion.destino) {
  return quedan === 0 ? SIN_SELECCION : { ...seleccion, destino };
}
