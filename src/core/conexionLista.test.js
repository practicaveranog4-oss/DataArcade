import { describe, it, expect } from 'vitest';
import { tocarNodo } from './conexionLista.js';
import { crearSesion, estadoActual, reasignar } from './accionesLista.js';

const next = { nodo: 'n1', campo: 'next' };

describe('Conectar tocando un nodo y luego otro (MVP-28)', () => {
  it('el primer nodo tocado queda como origen, con next', () => {
    expect(tocarNodo(null, 'n1')).toEqual({ fuente: next });
  });

  it('tocar una celda sin origen elige ese puntero', () => {
    expect(tocarNodo(null, 'n1', 'prev')).toEqual({ fuente: { nodo: 'n1', campo: 'prev' } });
    expect(tocarNodo(null, 'n1', 'next')).toEqual({ fuente: next });
  });

  it('con un origen, cualquier parte del otro nodo es el destino', () => {
    for (const campo of [null, 'next', 'prev']) {
      expect(tocarNodo(next, 'n2', campo)).toEqual({ destino: { nodo: 'n2' } });
      expect(tocarNodo({ variable: 'aux' }, 'n2', campo)).toEqual({ destino: { nodo: 'n2' } });
    }
  });

  it('en el nodo de origen: la otra celda cambia de puntero y lo demás quita la selección', () => {
    expect(tocarNodo(next, 'n1', 'prev')).toEqual({ fuente: { nodo: 'n1', campo: 'prev' } });
    expect(tocarNodo(next, 'n1', 'next')).toEqual({ fuente: null });
    expect(tocarNodo(next, 'n1')).toEqual({ fuente: null });
  });

  it('dos toques escriben la misma línea de C que antes', () => {
    const estado = estadoActual(crearSesion({ lista: [3, 5, 7], doble: true, locales: ['aux'] }));
    const [a, , c] = Object.keys(estado.nodos);
    const { fuente } = tocarNodo(null, a);
    const { destino } = tocarNodo(fuente, c, 'prev');
    expect(reasignar(estado, fuente, destino).linea).toBe('list->head->next = list->tail;');
  });
});
