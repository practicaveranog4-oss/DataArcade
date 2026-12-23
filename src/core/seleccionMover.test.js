import { describe, it, expect } from 'vitest';
import {
  SIN_SELECCION,
  tocarEstructura,
  tocarElemento,
  tocarVariableOrigen,
  tocarVariableDestino,
  ajustarSeleccion,
  trasMover,
} from './seleccionMover.js';

const sel = (origen, destino = null, cantidad = 1) => ({ origen, destino, cantidad });

describe('Seleccionar tocando las estructuras (MVP-29)', () => {
  it('la primera tocada es el origen y la segunda, el destino', () => {
    const uno = tocarEstructura(SIN_SELECCION, 'pila');
    expect(uno).toEqual(sel('pila'));
    expect(tocarEstructura(uno, 'aux1')).toEqual(sel('pila', 'aux1'));
  });

  it('tocar de nuevo el origen quita la selección', () => {
    expect(tocarEstructura(sel('pila', 'aux1', 3), 'pila')).toEqual(SIN_SELECCION);
  });

  it('una tercera estructura reemplaza al destino, y tocar el destino lo quita', () => {
    expect(tocarEstructura(sel('pila', 'aux1', 2), 'aux2')).toEqual(sel('pila', 'aux2', 2));
    expect(tocarEstructura(sel('pila', 'aux1', 2), 'aux1')).toEqual(sel('pila', null, 2));
  });

  it('un elemento elige el origen y cuántos mover; en otra estructura, la marca como destino', () => {
    const tres = tocarElemento(SIN_SELECCION, 'pila', 3);
    expect(tres).toEqual(sel('pila', null, 3));
    expect(tocarElemento(tres, 'pila', 2)).toEqual(sel('pila', null, 2));
    expect(tocarElemento(tres, 'aux1', 4)).toEqual(sel('pila', 'aux1', 3));
  });

  it('las variables se eligen y se quitan con sus botones, nunca de variable a variable', () => {
    const nombres = ['pila', 'aux1'];
    expect(tocarVariableOrigen(sel('pila', 'aux1', 2), 'x', nombres)).toEqual(sel('x', 'aux1'));
    expect(tocarVariableOrigen(sel('pila', 'x'), 'x', nombres)).toEqual(sel('x'));
    expect(tocarVariableOrigen(sel('x', 'aux1'), 'x', nombres)).toEqual(SIN_SELECCION);
    expect(tocarVariableDestino(sel('pila'), 'x')).toEqual(sel('pila', 'x'));
    expect(tocarVariableDestino(sel('pila', 'x'), 'x')).toEqual(sel('pila'));
    expect(tocarEstructura(sel('x'), 'aux1')).toEqual(sel('x', 'aux1'));
  });

  it('al ajustar se quita lo que ya no existe y se limita la cantidad', () => {
    const estructuras = [{ nombre: 'pila', total: 2 }, { nombre: 'aux1', total: 0 }];
    expect(ajustarSeleccion(sel('pila', 'aux1', 5), { estructuras })).toEqual(sel('pila', 'aux1', 2));
    expect(ajustarSeleccion(sel('pila', 'aux2'), { estructuras })).toEqual(sel('pila'));
    expect(ajustarSeleccion(sel('aux2', 'pila'), { estructuras })).toEqual(SIN_SELECCION);
    expect(ajustarSeleccion(sel('aux1', 'pila', 3), { estructuras })).toEqual(sel('aux1', 'pila', 1));
    expect(ajustarSeleccion(sel('x', 'pila'), { estructuras, variables: ['x'] })).toEqual(sel('x', 'pila'));
    expect(ajustarSeleccion(sel('pila'), { estructuras: estructuras.slice(0, 1) })).toEqual(SIN_SELECCION);
  });

  it('después de mover se mantiene si quedan elementos y se limpia si el origen se vació', () => {
    expect(trasMover(sel('pila', 'aux1', 2), 1)).toEqual(sel('pila', 'aux1', 1));
    expect(trasMover(sel('pila', 'aux1', 3), 0)).toEqual(SIN_SELECCION);
    expect(trasMover(sel('x', 'aux1'), null)).toEqual(sel('x', 'aux1'));
    expect(trasMover(sel('pila', '+'), 2, 'x')).toEqual(sel('pila', 'x'));
  });
});
