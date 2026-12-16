import { describe, it, expect } from 'vitest';
import { TDA } from './pilasColas.js';
import {
  NIVELES_PILAS_COLAS,
  crearPartida,
  aplicar,
  nivelPilasColasPorNumero,
  siguienteNivelPilasColas,
} from './nivelesPilasColas.js';
import { agregarAuxiliar, mover } from './estructurasAuxiliares.js';
import { codigoCPilasColas, textoCodigoC } from './codigoCPilasColas.js';

const nivel4 = () => nivelPilasColasPorNumero(4);

/** Ejecuta pasos: ['aux', tda] | ['mover', origen, destino, cantidad] | [operacion]. */
function jugar(pasos) {
  let r = { partida: crearPartida(nivel4()) };
  for (const [accion, ...args] of pasos) {
    if (accion === 'aux') r = agregarAuxiliar(r.partida, args[0]);
    else if (accion === 'mover') r = mover(r.partida, { origen: args[0], destino: args[1], cantidad: args[2] });
    else r = aplicar(r.partida, accion);
  }
  return r;
}

const CON_DOS_PILAS = [
  ['aux', TDA.PILA],
  ['aux', TDA.PILA],
  ['mover', 'pila', 'aux1', 4],
  ['mover', 'aux1', 'aux2', 4],
  ['mover', 'aux2', 'pila', 4],
];

describe('Nivel 4: invertir una pila', () => {
  it('está definido como datos: pila con 1, 2, 3, 4 (4 arriba) que debe quedar 4, 3, 2, 1', () => {
    const n = nivel4();
    expect(n).toMatchObject({ tipo: 'invertirPila', tda: TDA.PILA, inicial: [1, 2, 3, 4], objetivo: [4, 3, 2, 1] });
    expect(NIVELES_PILAS_COLAS.at(-1)).toBe(n);
    expect(siguienteNivelPilasColas(nivelPilasColasPorNumero(3))).toBe(n);
    expect(siguienteNivelPilasColas(n)).toBeUndefined();
  });

  it('la partida parte con la pila llena y sin auxiliares', () => {
    const p = crearPartida(nivel4());
    expect(p.estructura.elementos).toEqual([1, 2, 3, 4]);
    expect(p.auxiliares).toEqual([]);
  });

  it('con dos pilas auxiliares y tres traspasos completos se supera', () => {
    const r = jugar([...CON_DOS_PILAS, ['comprobar']]);
    expect(r.partida.estructura.elementos).toEqual([4, 3, 2, 1]);
    expect(r.mensaje.tipo).toBe('exito');
    expect(r.partida.terminado).toBe(true);
    expect(r.partida.logrado).toBe(true);
  });

  it('acepta otras soluciones correctas con pilas (de a un elemento)', () => {
    const pasos = [['aux', TDA.PILA], ['aux', TDA.PILA]];
    for (let i = 0; i < 4; i++) pasos.push(['mover', 'pila', 'aux1', 1]);
    for (let i = 0; i < 4; i++) pasos.push(['mover', 'aux1', 'aux2', 1]);
    pasos.push(['mover', 'aux2', 'pila', 2], ['mover', 'aux2', 'pila', 2], ['comprobar']);
    expect(jugar(pasos).mensaje.tipo).toBe('exito');
  });

  it('si la pila no está invertida, lo dice y da una pista', () => {
    const r = jugar([['aux', TDA.PILA], ['mover', 'pila', 'aux1', 4], ['mover', 'aux1', 'pila', 4], ['comprobar']]);
    expect(r.mensaje.tipo).toBe('error');
    expect(r.mensaje.textos[0]).toContain('todavía no está invertida');
    expect(r.partida.terminado).toBe(false);
  });

  it('avisa si las auxiliares todavía tienen elementos', () => {
    const r = jugar([['aux', TDA.PILA], ['aux', TDA.PILA], ['mover', 'pila', 'aux1', 1], ['mover', 'pila', 'aux2', 1], ['comprobar']]);
    expect(r.mensaje.tipo).toBe('error');
    expect(r.mensaje.textos[1]).toBe('Además, `aux1` y `aux2` todavía tienen elementos: al terminar, las auxiliares deben quedar vacías.');
  });

  it('con una cola auxiliar explica la regla, sin decir que la pila quedó mal', () => {
    // Pila → cola → pila también invierte la pila.
    const r = jugar([['aux', TDA.COLA], ['mover', 'pila', 'aux1', 4], ['mover', 'aux1', 'pila', 4], ['comprobar']]);
    expect(r.partida.estructura.elementos).toEqual([4, 3, 2, 1]);
    expect(r.mensaje.tipo).toBe('info');
    expect(r.mensaje.textos.join(' ')).toContain('se resuelve con pilas auxiliares');
    expect(r.mensaje.textos.join(' ')).not.toMatch(/mal|incorrect|no está invertida/);
    expect(r.partida.terminado).toBe(false);
  });

  it('una cola agregada pero no usada no cuenta', () => {
    const r = jugar([['aux', TDA.COLA], ...CON_DOS_PILAS.map((p) => (p[0] === 'mover' ? p.map((x) => (x === 'aux1' ? 'aux2' : x === 'aux2' ? 'aux3' : x)) : p)), ['comprobar']]);
    expect(r.mensaje.tipo).toBe('exito');
  });

  it('push y pop no se usan en este nivel; top e isEmpty sí', () => {
    let r = jugar([['pop']]);
    expect(r.mensaje.tipo).toBe('info');
    expect(r.partida.estructura.elementos).toEqual([1, 2, 3, 4]);
    r = jugar([['top']]);
    expect(r.partida.historial.at(-1)).toMatchObject({ operacion: 'top', valor: 4 });
  });

  it('al terminar no se puede seguir jugando', () => {
    const r = jugar([...CON_DOS_PILAS, ['comprobar'], ['top']]);
    expect(r.mensaje.tipo).toBe('info');
    expect(r.mensaje.textos[0]).toContain('ya terminó');
  });

  it('el código C muestra el estado inicial y la solución con ciclos', () => {
    const { partida } = jugar(CON_DOS_PILAS);
    const codigo = textoCodigoC(
      codigoCPilasColas({ tda: TDA.PILA, historial: partida.historial, inicial: partida.nivel.inicial }),
    );
    expect(codigo).toBe(
      [
        'Stack * pila = createStack();',
        'push(pila, 1);',
        'push(pila, 2);',
        'push(pila, 3);',
        'push(pila, 4);  // estado inicial del nivel',
        'Stack * aux1 = createStack();',
        'Stack * aux2 = createStack();',
        'while (!isEmpty(pila)) push(aux1, pop(pila));  // mueve 4, 3, 2, 1',
        'while (!isEmpty(aux1)) push(aux2, pop(aux1));  // mueve 1, 2, 3, 4',
        'while (!isEmpty(aux2)) push(pila, pop(aux2));  // mueve 4, 3, 2, 1',
      ].join('\n'),
    );
  });
});
