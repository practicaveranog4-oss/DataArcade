import { describe, it, expect } from 'vitest';
import { aplicar, crearPartidaLibre } from './nivelesPilasColas.js';
import { agregarAuxiliar, mover } from './estructurasAuxiliares.js';
import { codigoCPilasColas } from './codigoCPilasColas.js';
import { detectarEnPartidas } from './detectarPilasColas.js';
import { NUEVA } from './variables.js';

/** Aplica acciones y devuelve todas las partidas (como el historial de la vista). */
function jugar(acciones, tda = 'pila') {
  const partidas = [crearPartidaLibre(tda)];
  const ultima = () => partidas[partidas.length - 1];
  const detectadas = [];
  for (const accion of acciones) {
    const [tipo, ...args] = accion;
    let r;
    if (tipo === 'aux') r = agregarAuxiliar(ultima(), args[0]);
    else if (tipo === 'mover') r = mover(ultima(), args[0]);
    else r = aplicar(ultima(), tipo, args[0], args[1]);
    if (r.mensaje.tipo === 'error') throw new Error(r.mensaje.textos[0]);
    partidas.push(r.partida);
    detectadas.push(detectarEnPartidas(partidas));
  }
  return { partidas, detectadas, final: ultima() };
}

// Pila 1, 2, 3 (3 arriba). Se pasa todo a aux1 (queda al revés) y, de a uno, se saca de aux1 a x
// y se hace push de x en pila y en aux2.
const LLENAR = [['push', 1], ['push', 2], ['push', 3], ['aux', 'pila'], ['aux', 'pila']];
const COPIAR = [
  ['mover', { origen: 'pila', destino: 'aux1', cantidad: 3 }],
  ...[0, 1, 2].flatMap((i) => [
    ['mover', { origen: 'aux1', destino: i === 0 ? NUEVA : 'x' }],
    ['mover', { origen: 'x', destino: 'pila' }],
    ['mover', { origen: 'x', destino: 'aux2' }],
  ]),
];

describe('Mover con variables (MVP-19)', () => {
  it('estructura → variable y variable → estructura, con su código C', () => {
    const { final } = jugar([...LLENAR, ['mover', { origen: 'pila', destino: NUEVA }], ['mover', { origen: 'x', destino: 'aux1' }]]);
    expect(final.estructura.elementos).toEqual([1, 2]);
    expect(final.auxiliares[0].estructura.elementos).toEqual([3]);
    expect(final.variables.lista[0]).toMatchObject({ nombre: 'x', valor: 3 });
    const lineas = codigoCPilasColas({ tda: 'pila', historial: final.historial }).map((l) => l.codigo).slice(-2);
    expect(lineas).toEqual(['int x = pop(pila);', 'push(aux1, x);']);
  });

  it('no se puede mover desde una variable sin valor ni entre dos variables', () => {
    const { final } = jugar([...LLENAR, ['declarar']]);
    expect(mover(final, { origen: 'x', destino: 'aux1' }).mensaje.tipo).toBe('error');
    const conX = jugar([...LLENAR, ['mover', { origen: 'pila', destino: NUEVA }]]).final;
    expect(mover(conX, { origen: 'x', destino: NUEVA }).mensaje.tipo).toBe('error');
  });
});

describe('detección de copia_pila en Práctica libre', () => {
  it('se reconoce en la acción que completa la copia, con la pila original igual', () => {
    const { detectadas, final } = jugar([...LLENAR, ...COPIAR, ['top']]);
    expect(final.estructura.elementos).toEqual([1, 2, 3]);
    expect(final.auxiliares.map((a) => a.estructura.elementos)).toEqual([[], [1, 2, 3]]);
    const avisos = detectadas.map((d, i) => d && i).filter((x) => x !== null && x !== false);
    expect(avisos).toEqual([LLENAR.length + COPIAR.length - 1]); // solo el último push(aux2, x)
    expect(detectadas[LLENAR.length + COPIAR.length - 1]).toMatchObject({ id: 'copia_pila', paso: 4, copia: 'aux2' });
  });

  it('copiar escribiendo los valores a mano no cuenta (no son los mismos punteros)', () => {
    const { detectadas } = jugar([
      ...LLENAR,
      ['mover', { origen: 'pila', destino: 'aux1', cantidad: 3 }],
      ['mover', { origen: 'aux1', destino: 'pila', cantidad: 3 }],
      ['push', 9], // cualquier valor escrito entremedio invalida la copia
      ['top'], ['pop', undefined, { guardarEn: null }],
    ]);
    expect(detectadas.every((d) => d === null)).toBe(true);
  });

  it('si la copia queda al revés, no se reconoce', () => {
    const { detectadas } = jugar([
      ...LLENAR,
      ...[0, 1, 2].flatMap((i) => [
        ['mover', { origen: 'pila', destino: i === 0 ? NUEVA : 'x' }],
        ['mover', { origen: 'x', destino: 'aux1' }],
        ['mover', { origen: 'x', destino: 'aux2' }],
      ]),
    ]);
    expect(detectadas.every((d) => d === null)).toBe(true);
  });

  it('con una cola como principal no se reconoce', () => {
    const { detectadas } = jugar([['enqueue', 1], ['enqueue', 2], ['aux', 'pila']], 'cola');
    expect(detectadas.every((d) => d === null)).toBe(true);
  });
});
