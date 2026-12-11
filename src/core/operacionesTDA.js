// Reconoce cuándo el estudiante completó a mano una operación del TDA Lista del Lab 2
// (pushFront, pushCurrent, pushBack, popCurrent, popFront, popBack), para felicitarlo y
// llevarlo a programarla en IDE C.
//
// No se mira la secuencia de clics, sino el resultado: se compara el estado actual con el
// último estado "estable" (memoria sana) del historial. Así vale cualquier orden correcto de
// pasos, y los pasos intermedios (que dejan la memoria a medio enlazar) no cuentan.
// Las reglas son las del Lab 2 (ver DECISIONES.md, sección 5).
import { recorrerLista, compararConObjetivo, campoList, esNodo } from './listaEnlazada.js';
import { OPERACIONES } from './ideC.js';

/**
 * La memoria está sana: la lista termina en NULL, head, tail y los prev están bien,
 * list->current es NULL o un nodo de la lista, y no hay fugas ni nodos sueltos sin liberar.
 */
export function bienFormada(estado) {
  if (!compararConObjetivo(estado).cumple) return false;
  const current = estado.punteros[campoList('current')];
  return !esNodo(current) || recorrerLista(estado).ids.includes(current);
}

function foto(estado) {
  return { ids: recorrerLista(estado).ids, current: estado.punteros[campoList('current')] };
}

const mismaSecuencia = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Los nodos que estaban en la lista conservan su data (no vale "arreglar" cambiando datos). */
function datosIntactos(antes, despues, ids) {
  return ids.every((id) => antes.nodos[id].data === despues.nodos[id].data);
}

function detectarInsercion(antes, despues, A, B) {
  const nuevo = B.ids.find((id) => !A.ids.includes(id));
  if (!nuevo || !mismaSecuencia(B.ids.filter((id) => id !== nuevo), A.ids)) return null;
  if (!Number.isInteger(despues.nodos[nuevo].data)) return null;
  const k = B.ids.indexOf(nuevo);
  const currentIgual = B.current === A.current;
  if (A.current !== null && k > 0 && B.ids[k - 1] === A.current && currentIgual) return 'pushCurrent';
  if (k === 0 && currentIgual) return 'pushFront';
  if (k === B.ids.length - 1 && (currentIgual || B.current === A.ids[A.ids.length - 1])) return 'pushBack';
  return null;
}

function detectarEliminacion(antes, despues, A, B) {
  const quitado = A.ids.find((id) => !B.ids.includes(id));
  if (!quitado || !mismaSecuencia(A.ids.filter((id) => id !== quitado), B.ids)) return null;
  if (!despues.nodos[quitado].liberado) return null;
  const k = A.ids.indexOf(quitado);
  if (A.current === quitado && B.current === (A.ids[k + 1] ?? null)) return 'popCurrent';
  if (k === 0) return 'popFront';
  if (k === A.ids.length - 1) return 'popBack';
  return null;
}

/**
 * Operación del Lab 2 que lleva del estado `antes` al estado `despues`, o null.
 * @returns {null | {id: string, doble: boolean} & typeof OPERACIONES[string]}
 */
export function detectarOperacion(antes, despues) {
  if (!bienFormada(antes) || !bienFormada(despues)) return null;
  const A = foto(antes);
  const B = foto(despues);
  let id = null;
  if (B.ids.length === A.ids.length + 1 && datosIntactos(antes, despues, A.ids)) {
    id = detectarInsercion(antes, despues, A, B);
  } else if (B.ids.length === A.ids.length - 1 && datosIntactos(antes, despues, B.ids)) {
    id = detectarEliminacion(antes, despues, A, B);
  }
  return id ? { id, ...OPERACIONES[id], doble: despues.doble } : null;
}

/**
 * Revisa el historial de una sesión (pasos: [{ estado }...]) después de una acción:
 * si el estado actual está sano, lo compara con el último estado sano anterior.
 */
export function detectarEnPasos(pasos) {
  if (pasos.length < 2) return null;
  const actual = pasos[pasos.length - 1].estado;
  if (!bienFormada(actual)) return null;
  for (let i = pasos.length - 2; i >= 0; i--) {
    if (bienFormada(pasos[i].estado)) return detectarOperacion(pasos[i].estado, actual);
  }
  return null;
}
