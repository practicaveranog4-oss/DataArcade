// Posición de cada nodo en el lienzo de la Práctica libre de Listas (modo laboratorio, MVP-17).
// Es solo visual: mover un nodo no cambia ningún puntero ni el código C, y no pasa por Deshacer.
// Lógica pura (sin DOM) para poder probarla con Vitest.
import { recorrerLista } from './listaEnlazada.js';

/** Tamaño de una casilla del lienzo: el nodo más el espacio para sus flechas. */
export function medidasLienzo(doble) {
  return { ancho: doble ? 256 : 210, alto: 132 };
}

/** Margen que se deja a la derecha y abajo del último nodo (para los lazos de las flechas). */
const MARGEN = { derecha: 24, abajo: 70 };

/** ¿Hay algún nodo ya ubicado que choque con la casilla (x, y)? */
function ocupada(posiciones, x, y, { ancho, alto }) {
  return Object.values(posiciones).some((p) => Math.abs(p.x - x) < ancho * 0.75 && Math.abs(p.y - y) < alto * 0.75);
}

/** Primera casilla libre de la fila `fila` (o de las siguientes), de izquierda a derecha. */
function casillaLibre(posiciones, medidas, fila, desdeColumna = 0) {
  for (let f = fila; ; f++) {
    for (let c = f === fila ? desdeColumna : 0; c < 12; c++) {
      const x = c * medidas.ancho;
      const y = f * medidas.alto;
      if (!ocupada(posiciones, x, y, medidas)) return { x, y };
    }
  }
}

/**
 * Completa las posiciones de los nodos que todavía no tienen una y quita las de nodos que ya no
 * existen (por ejemplo, tras Deshacer un «Crear nodo»). Los nodos ya ubicados no se mueven.
 * - Los nodos de la lista inicial van en la primera fila, en orden desde list->head.
 * - Un nodo de la lista que aparece después se pone a la derecha del nodo anterior, si cabe.
 * - Un nodo fuera de la lista (recién creado) va en la primera casilla libre desde la segunda fila.
 * @param {object} estado estado del modelo de memoria
 * @param {Record<string, {x:number,y:number}>} anteriores posiciones ya conocidas
 * @returns {Record<string, {x:number,y:number}>} posiciones nuevas (no modifica `anteriores`)
 */
export function ubicarNodos(estado, anteriores = {}) {
  const medidas = medidasLienzo(estado.doble);
  const posiciones = {};
  for (const id of Object.keys(estado.nodos)) if (anteriores[id]) posiciones[id] = { ...anteriores[id] };

  const enLista = recorrerLista(estado).ids;
  enLista.forEach((id, i) => {
    if (posiciones[id]) return;
    const previo = posiciones[enLista[i - 1]];
    const aLaDerecha = previo ? { x: previo.x + medidas.ancho, y: previo.y } : { x: 0, y: 0 };
    posiciones[id] = ocupada(posiciones, aLaDerecha.x, aLaDerecha.y, medidas)
      ? casillaLibre(posiciones, medidas, previo ? Math.round(previo.y / medidas.alto) : 0)
      : aLaDerecha;
  });
  for (const id of Object.keys(estado.nodos)) {
    if (!posiciones[id]) posiciones[id] = casillaLibre(posiciones, medidas, 1);
  }
  return posiciones;
}

/** Ajusta una posición arrastrada: nunca a la izquierda ni arriba del lienzo, y en enteros. */
export function limitarPosicion({ x, y }) {
  return { x: Math.max(0, Math.round(x)), y: Math.max(0, Math.round(y)) };
}

/** Tamaño mínimo del lienzo para que quepan todos los nodos y sus flechas. */
export function tamañoLienzo(posiciones, doble) {
  const { ancho, alto } = medidasLienzo(doble);
  const valores = Object.values(posiciones);
  const derecha = Math.max(0, ...valores.map((p) => p.x)) + ancho - 60 + MARGEN.derecha;
  const abajo = Math.max(0, ...valores.map((p) => p.y)) + alto - 60 + MARGEN.abajo;
  return { ancho: derecha, alto: valores.length ? abajo : 72 };
}
