import { describe, it, expect } from 'vitest';
import { ubicarNodos, limitarPosicion, tamañoLienzo, medidasLienzo } from './posicionesLista.js';
import { crearEstado } from './listaEnlazada.js';
import { crearNodoLibre, liberarObjetivo, reasignar } from './accionesLista.js';
import { NIVELES_LISTAS } from './nivelesListas.js';

// MVP-17: posición visual de los nodos en el lienzo de la Práctica libre de Listas.
const LAB = { locales: ['aux'], lista: [3, 5, 7], doble: true };
const { ancho, alto } = medidasLienzo(true);

describe('ubicarNodos', () => {
  it('la lista inicial queda en la primera fila, en orden desde list->head', () => {
    expect(ubicarNodos(crearEstado(LAB))).toEqual({
      n1: { x: 0, y: 0 },
      n2: { x: ancho, y: 0 },
      n3: { x: 2 * ancho, y: 0 },
    });
  });

  it('un nodo creado va en la segunda fila, y el siguiente a su derecha', () => {
    let e = crearNodoLibre(crearEstado(LAB)).estado;
    let p = ubicarNodos(e, ubicarNodos(crearEstado(LAB)));
    expect(p.n4).toEqual({ x: 0, y: alto });
    e = crearNodoLibre(e).estado;
    p = ubicarNodos(e, p);
    expect(p.n5).toEqual({ x: ancho, y: alto });
  });

  it('cambiar punteros no mueve los nodos ya ubicados (posición solo visual)', () => {
    let e = crearNodoLibre(crearEstado(LAB)).estado;
    const antes = ubicarNodos(e, ubicarNodos(crearEstado(LAB)));
    e = reasignar(e, { nodo: 'n4', campo: 'next' }, { nodo: 'n1' }).estado;
    e = reasignar(e, { variable: 'list->head' }, { nodo: 'n4' }).estado;
    expect(ubicarNodos(e, antes)).toEqual(antes);
  });

  it('respeta las posiciones arrastradas y olvida los nodos que ya no existen', () => {
    const e = crearEstado(LAB);
    const p = ubicarNodos(e, { n2: { x: 40, y: 300 }, n9: { x: 1, y: 1 } });
    expect(p.n2).toEqual({ x: 40, y: 300 });
    expect(p.n9).toBeUndefined();
    expect(p.n3).toEqual({ x: 80 + ancho - 40, y: 300 });
  });

  it('si la casilla a la derecha está ocupada, busca la primera libre', () => {
    const p = ubicarNodos(crearEstado(LAB), { n1: { x: 0, y: 0 }, n3: { x: ancho, y: 0 } });
    expect(p.n2).toEqual({ x: 2 * ancho, y: 0 });
  });
});

describe('Niveles en el lienzo (MVP-27)', () => {
  it.each(NIVELES_LISTAS)('nivel $numero: la lista parte en una fila, sin nodos encimados', ({ inicial }) => {
    const p = Object.values(ubicarNodos(crearEstado(inicial)));
    expect(p).toHaveLength(inicial.lista.length);
    p.forEach(({ x, y }, i) => expect({ x, y }).toEqual({ x: i * ancho, y: 0 }));
  });

  it('un nodo sacado de la lista y liberado se queda en su lugar', () => {
    let e = crearEstado(NIVELES_LISTAS[2].inicial);
    const antes = ubicarNodos(e);
    e = reasignar(e, { variable: 'aux' }, { nodo: 'n2' }).estado;
    e = reasignar(e, { nodo: 'n1', campo: 'next' }, { nodo: 'n3' }).estado;
    e = reasignar(e, { nodo: 'n3', campo: 'prev' }, { nodo: 'n1' }).estado;
    e = reasignar(e, { variable: 'list->current' }, { nodo: 'n3' }).estado;
    e = liberarObjetivo(e, { variable: 'aux' }).estado;
    expect(e.nodos.n2.liberado).toBe(true);
    expect(ubicarNodos(e, antes)).toEqual(antes);
  });
});

describe('limitarPosicion y tamañoLienzo', () => {
  it('no deja un nodo fuera del lienzo por la izquierda ni por arriba', () => {
    expect(limitarPosicion({ x: -30.4, y: 12.6 })).toEqual({ x: 0, y: 13 });
  });

  it('el lienzo crece hasta el nodo más lejano', () => {
    const t = tamañoLienzo({ n1: { x: 0, y: 0 }, n2: { x: 500, y: 300 } }, true);
    expect(t.ancho).toBeGreaterThan(500 + 150);
    expect(t.alto).toBeGreaterThan(300 + 56);
  });
});
