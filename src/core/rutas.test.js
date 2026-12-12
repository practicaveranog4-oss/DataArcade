import { describe, it, expect } from 'vitest';
import { parsearRuta, parsearParametros, hrefDe, RUTAS } from './rutas.js';

describe('parsearRuta', () => {
  it('sin hash lleva al inicio', () => {
    expect(parsearRuta('')).toBe(RUTAS.inicio);
    expect(parsearRuta('#')).toBe(RUTAS.inicio);
    expect(parsearRuta('#/')).toBe(RUTAS.inicio);
    expect(parsearRuta(undefined)).toBe(RUTAS.inicio);
  });

  it('reconoce las rutas de los minijuegos', () => {
    expect(parsearRuta('#/listas')).toBe(RUTAS.listas);
    expect(parsearRuta('#/pilas-colas')).toBe(RUTAS.pilasColas);
  });

  it('tolera barra final, mayúsculas, falta de barra inicial y parámetros', () => {
    expect(parsearRuta('#/listas/')).toBe(RUTAS.listas);
    expect(parsearRuta('#/LISTAS')).toBe(RUTAS.listas);
    expect(parsearRuta('#listas')).toBe(RUTAS.listas);
    expect(parsearRuta('#/pilas-colas?nivel=2')).toBe(RUTAS.pilasColas);
  });

  it('devuelve null para rutas desconocidas', () => {
    expect(parsearRuta('#/arboles')).toBeNull();
    expect(parsearRuta('#/listas/extra')).toBeNull();
  });
});

describe('hrefDe', () => {
  it('antepone # a la ruta', () => {
    expect(hrefDe(RUTAS.listas)).toBe('#/listas');
  });

  it('lee y escribe parámetros del hash', () => {
    expect(parsearRuta('#/listas?nivel=2')).toBe('/listas');
    expect(parsearParametros('#/listas?nivel=2')).toEqual({ nivel: '2' });
    expect(parsearParametros('#/listas')).toEqual({});
    expect(parsearParametros('')).toEqual({});
    expect(hrefDe('/listas', { nivel: 2 })).toBe('#/listas?nivel=2');
    expect(hrefDe('/listas', {})).toBe('#/listas');
  });
});
