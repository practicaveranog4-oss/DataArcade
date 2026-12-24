// Reconoce en la Práctica libre de Pilas y colas una función del Lab 1 de IDE C hecha a mano,
// como detectarEnPasos() en Listas enlazadas (operacionesTDA.js). Por ahora: copia_pila
// (Lab 1, paso 4), agregada el 18-12-2026 después de MVP-19 (DECISIONES.md, sección 4).
//
// copia_pila(P1, P2): P2 (vacía) termina con los mismos elementos que P1, en el mismo orden, y P1
// queda como estaba. «Los mismos punteros, no copies los enteros»: entre el estado de partida y el
// final no se puede agregar ningún valor escrito a mano (push o enqueue con el campo de valor);
// solo se mueve entre estructuras, se guarda en variables y se hace push de variables.
//
// Lógica pura (sin DOM): recibe la lista de partidas de la vista (una por acción, para Deshacer).
import { TDA } from './pilasColas.js';
import { OPERACIONES_LAB1_LIBRE } from './ideC.js';

/** Acciones que agregan un valor nuevo (escrito a mano): no valen para copiar. */
const AGREGAN_VALOR = ['push', 'enqueue'];

const iguales = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

/** Estado de partida: la pila principal con 2 o más elementos y todas las auxiliares vacías. */
function esPartida(p) {
  return p.estructura.tipo === TDA.PILA && p.estructura.elementos.length >= 2 && (p.auxiliares ?? []).every((a) => a.estructura.elementos.length === 0);
}

/**
 * Nombre de la pila auxiliar que quedó como copia de la principal de `inicio`, o null.
 * La principal debe estar igual que en `inicio`, una pila auxiliar igual a ella y las demás vacías.
 */
function copiaDe(inicio, p) {
  const original = inicio.estructura.elementos;
  if (p.estructura.tipo !== TDA.PILA || !iguales(p.estructura.elementos, original)) return null;
  const conElementos = (p.auxiliares ?? []).filter((a) => a.estructura.elementos.length > 0);
  if (conElementos.length !== 1) return null;
  const [copia] = conElementos;
  return copia.estructura.tipo === TDA.PILA && iguales(copia.estructura.elementos, original) ? copia.nombre : null;
}

/**
 * Revisa las partidas después de una acción. Si la última acción completó una copia de la pila
 * principal, devuelve la operación del Lab 1 con el nombre de la copia: { ...copia_pila, copia }.
 * Solo avisa en la acción que la completa (no se repite con top, printf, etc.).
 */
export function detectarEnPartidas(partidas) {
  if (partidas.length < 2) return null;
  const actual = partidas[partidas.length - 1];
  const previa = partidas[partidas.length - 2];
  if (actual.historial.length === previa.historial.length) return null;
  // Último estado de partida antes de la acción.
  let i = partidas.length - 2;
  while (i >= 0 && !esPartida(partidas[i])) i--;
  if (i < 0) return null;
  const inicio = partidas[i];
  const entre = actual.historial.slice(inicio.historial.length);
  if (entre.some((h) => AGREGAN_VALOR.includes(h.operacion))) return null;
  const copia = copiaDe(inicio, actual);
  if (!copia || copiaDe(inicio, previa)) return null;
  return { ...OPERACIONES_LAB1_LIBRE.copia_pila, copia, original: actual.estructura.elementos.length };
}
