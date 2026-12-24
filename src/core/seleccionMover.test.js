import { describe, it, expect } from 'vitest';
import { SIN_SELECCION, tocarEstructura, tocarVariable, ajustarSeleccion, trasMover } from './seleccionMover.js';

const sel = (origen, destino = null) => ({ origen, destino });

describe('Seleccionar tocando las estructuras (MVP-29)', () => {
  it('la primera tocada es el origen y la segunda, el destino', () => {
    const uno = tocarEstructura(SIN_SELECCION, 'pila');
    expect(uno).toEqual(sel('pila'));
    expect(tocarEstructura(uno, 'aux1')).toEqual(sel('pila', 'aux1'));
  });

  it('tocar de nuevo el origen quita la selección', () => {
    expect(tocarEstructura(sel('pila', 'aux1'), 'pila')).toEqual(SIN_SELECCION);
  });

  it('una tercera estructura reemplaza al destino, y tocar el destino lo quita', () => {
    expect(tocarEstructura(sel('pila', 'aux1'), 'aux2')).toEqual(sel('pila', 'aux2'));
    expect(tocarEstructura(sel('pila', 'aux1'), 'aux1')).toEqual(sel('pila'));
  });

  it('una variable es el destino si hay una estructura de origen; si no, el origen', () => {
    const nombres = ['pila', 'aux1'];
    expect(tocarVariable(SIN_SELECCION, 'x', nombres)).toEqual(sel('x'));
    expect(tocarVariable(sel('pila'), 'x', nombres)).toEqual(sel('pila', 'x'));
    expect(tocarVariable(sel('pila', 'aux1'), 'x', nombres)).toEqual(sel('pila', 'x'));
    expect(tocarVariable(sel('pila', 'x'), 'x', nombres)).toEqual(sel('pila'));
    expect(tocarVariable(sel('x', 'aux1'), 'x', nombres)).toEqual(SIN_SELECCION);
    expect(tocarEstructura(sel('x'), 'aux1')).toEqual(sel('x', 'aux1'));
  });

  it('nunca queda de variable a variable: otra variable reemplaza al origen', () => {
    expect(tocarVariable(sel('x'), 'y', ['pila'])).toEqual(sel('y'));
    expect(tocarVariable(sel('x', 'pila'), 'y', ['pila'])).toEqual(sel('y'));
  });

  it('al ajustar se quita lo que ya no existe', () => {
    expect(ajustarSeleccion(sel('pila', 'aux1'), ['pila', 'aux1'])).toEqual(sel('pila', 'aux1'));
    expect(ajustarSeleccion(sel('pila', 'aux2'), ['pila', 'aux1'])).toEqual(sel('pila'));
    expect(ajustarSeleccion(sel('aux2', 'pila'), ['pila', 'aux1'])).toEqual(SIN_SELECCION);
    expect(ajustarSeleccion(sel('x', 'pila'), ['pila', 'x'])).toEqual(sel('x', 'pila'));
  });

  it('sin otra estructura ni variables no hay entre qué mover (nivel 4 sin auxiliares)', () => {
    expect(ajustarSeleccion(sel('pila'), ['pila'])).toEqual(SIN_SELECCION);
  });

  it('después de mover se mantiene si quedan elementos y se limpia si el origen se vació', () => {
    expect(trasMover(sel('pila', 'aux1'), 1)).toEqual(sel('pila', 'aux1'));
    expect(trasMover(sel('pila', 'aux1'), 0)).toEqual(SIN_SELECCION);
    expect(trasMover(sel('x', 'aux1'), null)).toEqual(sel('x', 'aux1'));
    expect(trasMover(sel('pila', '+'), 2, 'x')).toEqual(sel('pila', 'x'));
  });
});
