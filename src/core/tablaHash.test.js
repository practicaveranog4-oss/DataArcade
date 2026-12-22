import { describe, it, expect } from 'vitest';
import {
  ESTADOS,
  ERRORES_HASH,
  hash,
  createMap,
  crearMapaCon,
  insertMap,
  searchMap,
  eraseMap,
  firstMap,
  nextMap,
  enlarge,
  esInvalido,
} from './tablaHash.js';

const OPERACIONES = { insertMap, searchMap, eraseMap, firstMap, nextMap, enlarge };

// Tablas escritas como en el Lab 3: `-` casilla vacía, `clave:valor` par válido, `~clave:valor` o `~` par inválido.
const leer = (tabla, current) =>
  crearMapaCon(
    tabla.split(' ').map((t) => {
      if (t === '-') return null;
      const [key, value] = t.split(':');
      return { key: key.startsWith('~') ? null : key, value: Number(value) };
    }),
    current,
  );
const escribir = ({ buckets }) =>
  buckets.map((p) => (p === null ? '-' : esInvalido(p) ? '~' : p.value === undefined ? p.key : `${p.key}:${p.value}`)).join(' ');
const casillas = (recorrido) => recorrido.map((r) => r.casilla);
const estados = (recorrido) => recorrido.map((r) => r.estado);

// Los tests de las 7 funciones del Lab 3 de IDE C (ejercicios/lab3-hash/ejercicio.json, revisado el
// 22-12-2026). `current` y `retorna` se revisan solo donde el lab los revisa.
const CASOS_LAB3 = [
  { funcion: 'createMap', nombre: 'crea una tabla vacía de 10 casillas', args: [10],
    entra: null,
    sale: '- - - - - - - - - -', size: 0, current: -1 },
  { funcion: 'createMap', nombre: 'con otra capacidad (5)', args: [5],
    entra: null,
    sale: '- - - - -', size: 0, current: -1 },
  { funcion: 'insertMap', nombre: 'sin colisión: «gato» (hash 3) va a la casilla 3', args: ['gato', 7],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -',
    sale: 'olla:4 - case:6 gato:7 cesa:5 - saco:3 carro:2 casa:1 -', size: 7, current: 3 },
  { funcion: 'insertMap', nombre: 'colisión: «mano» (hash 7) avanza hasta la 9', args: ['mano', 7],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -',
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 mano:7', size: 7, current: 9 },
  { funcion: 'insertMap', nombre: 'colisión larga: «pato» (hash 6) avanza tres casillas hasta la 9', args: ['pato', 7],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -',
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 pato:7', size: 7, current: 9 },
  { funcion: 'insertMap', nombre: 'clave repetida: «case» no se inserta', args: ['case', 9],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -',
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -', size: 6 },
  { funcion: 'insertMap', nombre: 'usa la casilla de un par inválido: «uva» (hash 4)', args: ['uva', 7],
    entra: 'olla:4 - case:6 - ~cesa:5 - saco:3 carro:2 casa:1 -',
    sale: 'olla:4 - case:6 - uva:7 - saco:3 carro:2 casa:1 -', size: 6, current: 4 },
  { funcion: 'insertMap', nombre: 'circular: «sol» (hash 6) pasa por la 9 y sigue en la 0', args: ['sol', 7],
    entra: 'olla:4 - - - - - saco:3 carro:2 casa:1 lago:12',
    sale: 'olla:4 sol:7 - - - - saco:3 carro:2 casa:1 lago:12', size: 6, current: 1 },
  { funcion: 'insertMap', nombre: 'con más de 0.7 de carga llama a enlarge', args: ['mano', 8],
    entra: 'olla:4 - case:6 gato:7 cesa:5 - saco:3 carro:2 casa:1 -',
    sale: 'olla:4 - - gato:7 cesa:5 - saco:3 carro:2 casa:1 mano:8 - - case:6 - - - - - - -', size: 8 },
  { funcion: 'searchMap', nombre: 'encuentra «carro» en su casilla (7)', args: ['carro'],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -',
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -', size: 6, current: 7, retorna: 'carro' },
  { funcion: 'searchMap', nombre: 'encuentra «mano» después de una colisión (casilla 9)', args: ['mano'],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 mano:8',
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 mano:8', size: 7, current: 9, retorna: 'mano' },
  { funcion: 'searchMap', nombre: '«holo» (hash 2) no está: retorna NULL', args: ['holo'],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -',
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -', size: 6, retorna: null },
  { funcion: 'searchMap', nombre: 'pasa sobre un par inválido y encuentra «mano»', args: ['mano'],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 ~casa:1 mano:8',
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 ~ mano:8', size: 6, current: 9, retorna: 'mano' },
  { funcion: 'searchMap', nombre: 'se detiene en la casilla vacía: «gato» (hash 3) no se busca más allá', args: ['gato'],
    entra: 'olla:4 - case:6 - gato:7 - saco:3 carro:2 casa:1 -',
    sale: 'olla:4 - case:6 - gato:7 - saco:3 carro:2 casa:1 -', size: 6, retorna: null },
  { funcion: 'searchMap', nombre: 'circular: «sol» (hash 6) está en la casilla 1', args: ['sol'],
    entra: 'olla:4 sol:11 - - - - saco:3 carro:2 casa:1 lago:12',
    sale: 'olla:4 sol:11 - - - - saco:3 carro:2 casa:1 lago:12', size: 6, current: 1, retorna: 'sol' },
  { funcion: 'eraseMap', nombre: 'invalida «olla» (casilla 0)', args: ['olla'],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -',
    sale: '~ - case:6 - cesa:5 - saco:3 carro:2 casa:1 -', size: 5 },
  { funcion: 'eraseMap', nombre: 'invalida «mano», que está después de una colisión', args: ['mano'],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 mano:8',
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 ~', size: 6 },
  { funcion: 'eraseMap', nombre: 'invalida «mano» pasando sobre un par inválido', args: ['mano'],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 ~casa:1 mano:8',
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 ~ ~', size: 5 },
  { funcion: 'eraseMap', nombre: '«holo» no está: la tabla no cambia', args: ['holo'],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -',
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -', size: 6 },
  { funcion: 'firstMap', nombre: 'retorna «olla» (casilla 0)', args: [],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -',
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -', size: 6, current: 0, retorna: 'olla' },
  { funcion: 'firstMap', nombre: 'salta un par inválido: retorna «case» (casilla 2)', args: [],
    entra: '~olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -',
    sale: '~ - case:6 - cesa:5 - saco:3 carro:2 casa:1 -', size: 5, current: 2, retorna: 'case' },
  { funcion: 'firstMap', nombre: 'en una tabla vacía retorna NULL', args: [],
    entra: '- - - - - - - - - -',
    sale: '- - - - - - - - - -', size: 0, current: -1, retorna: null },
  { funcion: 'nextMap', nombre: 'desde la casilla 0 retorna «case» (casilla 2)', args: [],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -', desde: 0,
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -', size: 6, current: 2, retorna: 'case' },
  { funcion: 'nextMap', nombre: 'desde la casilla 7 retorna «casa» (casilla 8)', args: [],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -', desde: 7,
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -', size: 6, current: 8, retorna: 'casa' },
  { funcion: 'nextMap', nombre: 'salta un par inválido: desde la 2 retorna «saco» (casilla 6)', args: [],
    entra: 'olla:4 - case:6 - ~cesa:5 - saco:3 carro:2 casa:1 -', desde: 2,
    sale: 'olla:4 - case:6 - ~ - saco:3 carro:2 casa:1 -', size: 5, current: 6, retorna: 'saco' },
  { funcion: 'nextMap', nombre: 'desde la última ocupada (8) retorna NULL', args: [],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -', desde: 8,
    sale: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -', size: 6, current: 8, retorna: null },
  { funcion: 'enlarge', nombre: 'duplica la capacidad y reubica los 6 pares', args: [],
    entra: 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -',
    sale: 'olla:4 - - - cesa:5 - saco:3 carro:2 casa:1 - - - case:6 - - - - - - -', size: 6 },
  { funcion: 'enlarge', nombre: 'los pares inválidos no se reinsertan', args: [],
    entra: 'olla:4 - case:6 - ~cesa:5 - saco:3 carro:2 casa:1 -',
    sale: 'olla:4 - - - - - saco:3 carro:2 casa:1 - - - case:6 - - - - - - -', size: 5 },
];

// [clave, capacity, hash en C]
const HASH_C = [
  ['gato', 10, 3],
  ['mano', 10, 7],
  ['pato', 10, 6],
  ['sol', 10, 6],
  ['holo', 10, 2],
  ['mano', 20, 7],
  ['Santiago', 10, 2],
  ['estructuradedatosconmuchasletras', 97, 65],
];

const FIGURA = 'olla:4 - case:6 - cesa:5 - saco:3 carro:2 casa:1 -';

describe('Casos del Lab 3', () => {
  it.each(CASOS_LAB3)('$funcion: $nombre', ({ funcion, args, entra, desde, sale, size, current, retorna }) => {
    if (funcion === 'createMap') {
      const mapa = createMap(...args);
      expect(escribir(mapa)).toBe(sale);
      expect(mapa).toMatchObject({ size, capacity: args[0], current });
      return;
    }
    const antes = leer(entra, desde);
    const copia = structuredClone(antes);
    const r = OPERACIONES[funcion](antes, ...args);
    expect(r.ok).toBe(true);
    expect(escribir(r.mapa)).toBe(sale);
    expect(r.mapa.size).toBe(size);
    expect(r.mapa.capacity).toBe(sale.split(' ').length);
    if (current !== undefined) expect(r.mapa.current).toBe(current);
    if (retorna !== undefined) expect(r.par?.key ?? null).toBe(retorna);
    expect(antes).toEqual(copia); // pura: el mapa original no cambia
  });
});

describe('hash', () => {
  // Valores obtenidos compilando hashmap.h del Lab 3 con gcc.
  it.each(HASH_C)('hash("%s", %i) = %i, igual que en C', (key, capacity, esperado) => {
    expect(hash(key, capacity)).toBe(esperado);
  });

  it('no distingue mayúsculas en la posición, pero son claves distintas', () => {
    expect(hash('GATO', 10)).toBe(hash('gato', 10));
    const { mapa } = insertMap(insertMap(createMap(10), 'gato', 1).mapa, 'GATO', 2);
    expect(mapa.size).toBe(2);
    expect(mapa.current).toBe(4);
  });
});

describe('Recorrido del sondeo (para verlo paso a paso)', () => {
  it('insertMap con colisión revisa casilla por casilla', () => {
    const r = insertMap(leer(FIGURA), 'pato', 7);
    expect(casillas(r.recorrido)).toEqual([6, 7, 8, 9]);
    expect(estados(r.recorrido)).toEqual([ESTADOS.OTRA_CLAVE, ESTADOS.OTRA_CLAVE, ESTADOS.OTRA_CLAVE, ESTADOS.VACIA]);
    expect(r).toMatchObject({ insertado: true, casilla: 9, ampliacion: null, llamada: 'insertMap(map, "pato", 7)' });
  });

  it('searchMap pasa sobre un par inválido y da la vuelta', () => {
    const r = searchMap(leer('olla:4 sol:7 - - - - saco:3 ~carro:2 casa:1 lago:12'), 'sol');
    expect(casillas(r.recorrido)).toEqual([6, 7, 8, 9, 0, 1]);
    expect(r.recorrido[1].estado).toBe(ESTADOS.INVALIDA);
    expect(r.recorrido.at(-1).estado).toBe(ESTADOS.ENCONTRADA);
  });

  it('una clave repetida informa dónde está y no cambia el mapa', () => {
    const mapa = leer(FIGURA);
    const r = insertMap(mapa, 'case', 9);
    expect(r).toMatchObject({ ok: true, insertado: false, casilla: 2, recorrido: [] });
    expect(r.mapa).toBe(mapa);
  });

  it('al superar la carga entrega la tabla antes de ampliar y cada par reubicado', () => {
    const r = insertMap(leer('olla:4 - case:6 gato:7 cesa:5 - saco:3 carro:2 casa:1 -'), 'mano', 8);
    expect(escribir(r.ampliacion.antes)).toBe('olla:4 - case:6 gato:7 cesa:5 - saco:3 carro:2 casa:1 mano:8');
    expect(r.ampliacion.reubicados).toHaveLength(8);
    expect(r.ampliacion.reubicados.find((p) => p.key === 'case')).toMatchObject({ desde: 2, casilla: 12 });
  });
});

describe('Casos límite', () => {
  it('no repite una clave que está más allá de un par inválido', () => {
    const mapa = leer('olla:4 - case:6 - cesa:5 - saco:3 carro:2 ~casa:1 mano:8');
    const r = insertMap(mapa, 'mano', 99);
    expect(r).toMatchObject({ insertado: false, casilla: 9 });
    expect(r.mapa).toBe(mapa);
  });

  it('sin casillas NULL, la búsqueda termina al dar una vuelta', () => {
    const r = searchMap(leer('~a:1 ~b:2 ~c:3'), 'gato');
    expect(r).toMatchObject({ ok: true, par: null, vueltaCompleta: true });
    expect(r.recorrido).toHaveLength(3);
  });

  it('insertar y eliminar muchas veces deja la tabla utilizable', () => {
    let mapa = createMap(5);
    for (let i = 0; i < 40; i++) {
      mapa = insertMap(mapa, `clave${i}`, i).mapa;
      mapa = eraseMap(mapa, `clave${i}`).mapa;
    }
    expect(mapa.size).toBe(0);
    mapa = insertMap(mapa, 'gato', 1).mapa;
    expect(searchMap(mapa, 'gato').par).toEqual({ key: 'gato', value: 1 });
    expect(mapa.capacity).toBe(5);
  });

  it('llama a enlarge solo al pasar de 0.7, no al llegar', () => {
    let mapa = createMap(10);
    for (const [i, k] of ['a', 'b', 'c', 'd', 'e', 'f', 'g'].entries()) mapa = insertMap(mapa, k, i).mapa;
    expect(mapa).toMatchObject({ size: 7, capacity: 10 });
    mapa = insertMap(mapa, 'h', 7).mapa;
    expect(mapa).toMatchObject({ size: 8, capacity: 20 });
  });

  it('firstMap y nextMap recorren todos los pares válidos y al final retornan NULL', () => {
    let r = firstMap(leer(FIGURA));
    const claves = [];
    while (r.par) {
      claves.push(r.par.key);
      r = nextMap(r.mapa);
    }
    expect(claves).toEqual(['olla', 'case', 'cesa', 'saco', 'carro', 'casa']);
    expect(r.mapa.current).toBe(8);
  });

  it('no encontrar la clave no cambia el mapa', () => {
    const mapa = leer(FIGURA, 4);
    expect(searchMap(mapa, 'holo').mapa).toBe(mapa);
    expect(eraseMap(mapa, 'holo')).toMatchObject({ ok: true, eliminado: false, mapa });
  });

  it('rechaza claves vacías o con tildes, y valores que no son int', () => {
    const mapa = createMap(10);
    expect(insertMap(mapa, '', 1).error.tipo).toBe(ERRORES_HASH.CLAVE_INVALIDA);
    expect(insertMap(mapa, 'ñandú', 1).error.mensaje).toContain('sin tildes ni ñ');
    expect(searchMap(mapa, undefined).error.tipo).toBe(ERRORES_HASH.CLAVE_INVALIDA);
    expect(insertMap(mapa, 'gato', 1.5)).toMatchObject({ ok: false, mapa, error: { tipo: ERRORES_HASH.VALOR_INVALIDO } });
    expect(insertMap(mapa, 'gato', 2147483648).ok).toBe(false);
  });

  it('rechaza capacidades y current fuera de rango', () => {
    expect(() => createMap(0)).toThrow('Capacidad inválida');
    expect(() => crearMapaCon([null, null], 2)).toThrow('current fuera de la tabla');
  });
});
