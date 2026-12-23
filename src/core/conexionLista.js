// Conectar nodos de Listas tocando uno y luego otro (MVP-28 #38). Lógica pura (sin DOM): dado el
// puntero elegido como origen y el nodo que se tocó, dice qué hacer. Reglas en DECISIONES.md, sección 6.
//
//   fuente: { variable } | { nodo, campo: 'next' | 'prev' } | null

/** Puntero con el que parte un nodo al tocarlo. En la lista doble se puede cambiar a prev. */
export const CAMPO_INICIAL = 'next';

/**
 * Se tocó el nodo `nodo`; `campo` es 'next' o 'prev' si fue en una de esas celdas, o null si fue en
 * su data. Devuelve { fuente } con la selección que queda (null: ninguna) o { destino } si hay que
 * conectar el origen con ese nodo.
 */
export function tocarNodo(fuente, nodo, campo = null) {
  if (!fuente) return { fuente: { nodo, campo: campo ?? CAMPO_INICIAL } };
  // Con un origen elegido, sirve cualquier parte del nodo de destino.
  if (fuente.nodo !== nodo) return { destino: { nodo } };
  // En el mismo nodo: su otra celda cambia de puntero; lo demás quita la selección.
  if (campo && campo !== fuente.campo) return { fuente: { nodo, campo } };
  return { fuente: null };
}
