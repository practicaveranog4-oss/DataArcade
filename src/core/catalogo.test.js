import { describe, it, expect } from 'vitest';
import { CATEGORIAS, estaDisponible, minijuegoPorRuta } from './catalogo.js';
import { RUTAS } from './rutas.js';

const categoria = (id) => CATEGORIAS.find((c) => c.id === id);
const titulos = (lista) => lista.map((m) => m.titulo);

describe('catálogo de minijuegos', () => {
  it('tiene exactamente las categorías Estructuras y TDAs', () => {
    expect(CATEGORIAS.map((c) => c.titulo)).toEqual(['Estructuras', 'TDAs']);
  });

  it('en Estructuras solo Listas enlazadas es jugable', () => {
    const { minijuegos } = categoria('estructuras');
    expect(titulos(minijuegos.filter(estaDisponible))).toEqual(['Listas enlazadas']);
    expect(titulos(minijuegos.filter((m) => !estaDisponible(m)))).toEqual([
      'Tablas hash',
      'Árboles binarios de búsqueda',
      'Árboles AVL',
      'Grafos',
    ]);
  });

  it('en TDAs Pilas y colas es jugable y Mapas está próximamente', () => {
    const { minijuegos } = categoria('tdas');
    expect(titulos(minijuegos.filter(estaDisponible))).toEqual(['Pilas y colas']);
    expect(titulos(minijuegos.filter((m) => !estaDisponible(m)))).toEqual(['Mapas']);
  });

  it('los ids son únicos', () => {
    const ids = CATEGORIAS.flatMap((c) => c.minijuegos.map((m) => m.id));
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('encuentra un minijuego por su ruta', () => {
    expect(minijuegoPorRuta(RUTAS.listas).titulo).toBe('Listas enlazadas');
    expect(minijuegoPorRuta(RUTAS.pilasColas).titulo).toBe('Pilas y colas');
    expect(minijuegoPorRuta('/no-existe')).toBeUndefined();
  });
});
