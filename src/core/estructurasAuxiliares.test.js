import { describe, it, expect } from 'vitest';
import { TDA } from './pilasColas.js';
import { crearPartidaLibre, aplicar } from './nivelesPilasColas.js';
import {
  MAXIMO_AUXILIARES,
  agregarAuxiliar,
  quitarAuxiliar,
  mover,
  estructurasDe,
  estructuraPorNombre,
  codigoMovimiento,
} from './estructurasAuxiliares.js';
import { codigoCPilasColas, textoCodigoC } from './codigoCPilasColas.js';

/** Pila (o cola) principal con estos valores, insertados en orden. */
function conValores(tda, valores) {
  let p = crearPartidaLibre(tda);
  for (const v of valores) p = aplicar(p, tda === TDA.PILA ? 'push' : 'enqueue', v).partida;
  return p;
}

const elementos = (p, nombre) => estructuraPorNombre(p, nombre).elementos;
const codigo = (p) => textoCodigoC(codigoCPilasColas({ tda: p.estructura.tipo, historial: p.historial }));

describe('Estructuras auxiliares: agregar y quitar', () => {
  it('agrega aux1, aux2 y aux3 (pila o cola) y no más de 3', () => {
    let p = crearPartidaLibre(TDA.PILA);
    p = agregarAuxiliar(p, TDA.PILA).partida;
    p = agregarAuxiliar(p, TDA.COLA).partida;
    p = agregarAuxiliar(p, TDA.PILA).partida;
    expect(estructurasDe(p).map((e) => [e.nombre, e.estructura.tipo])).toEqual([
      ['pila', 'pila'],
      ['aux1', 'pila'],
      ['aux2', 'cola'],
      ['aux3', 'pila'],
    ]);
    const r = agregarAuxiliar(p, TDA.COLA);
    expect(MAXIMO_AUXILIARES).toBe(3);
    expect(r.mensaje.tipo).toBe('error');
    expect(r.partida.auxiliares).toHaveLength(3);
  });

  it('la declaración entra al código: Stack * aux1 = createStack(); / Queue * aux2 = createQueue();', () => {
    let p = crearPartidaLibre(TDA.PILA);
    p = agregarAuxiliar(p, TDA.PILA).partida;
    p = agregarAuxiliar(p, TDA.COLA).partida;
    expect(codigo(p)).toBe(['Stack * pila = createStack();', 'Stack * aux1 = createStack();', 'Queue * aux2 = createQueue();'].join('\n'));
  });

  it('solo se quita si está vacía', () => {
    let p = agregarAuxiliar(conValores(TDA.PILA, [1]), TDA.PILA).partida;
    p = mover(p, { origen: 'pila', destino: 'aux1' }).partida;
    const r = quitarAuxiliar(p, 'aux1');
    expect(r.mensaje.tipo).toBe('error');
    expect(r.partida.auxiliares).toHaveLength(1);
  });

  it('si nunca se usó, quitarla borra su declaración y el nombre queda libre', () => {
    let p = agregarAuxiliar(crearPartidaLibre(TDA.PILA), TDA.COLA).partida;
    p = quitarAuxiliar(p, 'aux1').partida;
    expect(p.auxiliares).toEqual([]);
    expect(codigo(p)).toBe('Stack * pila = createStack();');
    expect(agregarAuxiliar(p, TDA.PILA).partida.auxiliares[0].nombre).toBe('aux1');
  });

  it('si se usó, su declaración queda en el código y el nombre no se reutiliza', () => {
    let p = agregarAuxiliar(conValores(TDA.PILA, [1]), TDA.PILA).partida;
    p = mover(p, { origen: 'pila', destino: 'aux1' }).partida;
    p = mover(p, { origen: 'aux1', destino: 'pila' }).partida;
    p = quitarAuxiliar(p, 'aux1').partida;
    expect(p.auxiliares).toEqual([]);
    expect(codigo(p)).toContain('Stack * aux1 = createStack();');
    expect(agregarAuxiliar(p, TDA.PILA).partida.auxiliares[0].nombre).toBe('aux2');
  });
});

describe('Mover elementos', () => {
  it('un elemento: push(aux1, pop(pila));', () => {
    let p = agregarAuxiliar(conValores(TDA.PILA, [1, 2, 3]), TDA.PILA).partida;
    const r = mover(p, { origen: 'pila', destino: 'aux1' });
    expect(r.mensaje.tipo).toBe('ok');
    expect(elementos(r.partida, 'pila')).toEqual([1, 2]);
    expect(elementos(r.partida, 'aux1')).toEqual([3]);
    expect(r.partida.historial.at(-1).llamada).toBe('push(aux1, pop(pila))');
  });

  it('k elementos desde arriba: for, y de pila a pila quedan invertidos', () => {
    let p = agregarAuxiliar(conValores(TDA.PILA, [1, 2, 3, 4]), TDA.PILA).partida;
    p = mover(p, { origen: 'pila', destino: 'aux1', cantidad: 3 }).partida;
    expect(elementos(p, 'pila')).toEqual([1]);
    expect(elementos(p, 'aux1')).toEqual([4, 3, 2]);
    expect(p.historial.at(-1).llamada).toBe('for (int i = 0; i < 3; i++) push(aux1, pop(pila))');
  });

  it('todos hasta vaciarla: while (!isEmpty(pila)) ...', () => {
    let p = agregarAuxiliar(conValores(TDA.PILA, [1, 2, 3]), TDA.COLA).partida;
    p = mover(p, { origen: 'pila', destino: 'aux1', cantidad: 3 }).partida;
    expect(elementos(p, 'pila')).toEqual([]);
    expect(elementos(p, 'aux1')).toEqual([3, 2, 1]);
    expect(p.historial.at(-1).llamada).toBe('while (!isEmpty(pila)) enqueue(aux1, pop(pila))');
  });

  it('un solo elemento que vacía la estructura se escribe en una línea, no con while', () => {
    let p = agregarAuxiliar(conValores(TDA.PILA, [7]), TDA.PILA).partida;
    p = mover(p, { origen: 'pila', destino: 'aux1', cantidad: 1 }).partida;
    expect(p.historial.at(-1).modo).toBe('uno');
  });

  it('desde una cola sale el frente: dequeue y enqueue mantienen el orden', () => {
    let p = agregarAuxiliar(conValores(TDA.COLA, ['a', 'b', 'c']), TDA.COLA).partida;
    p = mover(p, { origen: 'cola', destino: 'aux1', cantidad: 2 }).partida;
    expect(elementos(p, 'cola')).toEqual(['c']);
    expect(elementos(p, 'aux1')).toEqual(['a', 'b']);
    expect(p.historial.at(-1).llamada).toBe('for (int i = 0; i < 2; i++) enqueue(aux1, dequeue(cola))');
  });

  it('entre auxiliares y de vuelta a la principal', () => {
    let p = conValores(TDA.PILA, [1, 2]);
    p = agregarAuxiliar(p, TDA.PILA).partida;
    p = agregarAuxiliar(p, TDA.PILA).partida;
    p = mover(p, { origen: 'pila', destino: 'aux1', cantidad: 2 }).partida;
    p = mover(p, { origen: 'aux1', destino: 'aux2', cantidad: 2 }).partida;
    p = mover(p, { origen: 'aux2', destino: 'pila', cantidad: 2 }).partida;
    // Tres traspasos de pila a pila: queda invertida.
    expect(elementos(p, 'pila')).toEqual([2, 1]);
    expect(p.historial.at(-1).llamada).toBe('while (!isEmpty(aux2)) push(pila, pop(aux2))');
  });

  it('desde una estructura vacía muestra el error de siempre y no se aplica', () => {
    const p = agregarAuxiliar(crearPartidaLibre(TDA.PILA), TDA.COLA).partida;
    const r = mover(p, { origen: 'aux1', destino: 'pila' });
    expect(r.mensaje.tipo).toBe('error');
    expect(r.mensaje.textos[0]).toBe('No se puede hacer dequeue: la cola `aux1` está vacía. Revisa antes con isEmpty(aux1).');
    expect(r.partida.historial).toBe(p.historial);
    expect(r.partida.auxiliares).toBe(p.auxiliares);
  });

  it('no mueve más elementos de los que hay, ni a la misma estructura', () => {
    const p = agregarAuxiliar(conValores(TDA.PILA, [1, 2]), TDA.PILA).partida;
    expect(mover(p, { origen: 'pila', destino: 'aux1', cantidad: 3 }).mensaje.tipo).toBe('error');
    expect(mover(p, { origen: 'pila', destino: 'pila' }).mensaje.tipo).toBe('error');
    expect(mover(p, { origen: 'pila', destino: 'aux9' }).mensaje.tipo).toBe('error');
    expect(() => mover(p, { origen: 'pila', destino: 'aux1', cantidad: 0 })).toThrow();
  });

  it('las operaciones de la principal siguen funcionando junto a las auxiliares', () => {
    let p = agregarAuxiliar(conValores(TDA.PILA, [1, 2]), TDA.PILA).partida;
    p = mover(p, { origen: 'pila', destino: 'aux1' }).partida;
    // Mover cambió la pila: pop vuelve a exigir top (profesor, 17-12-2026).
    expect(aplicar(p, 'pop').mensaje.textos[0]).toContain('revisa el tope con `top(pila)`');
    p = aplicar(p, 'top').partida;
    p = aplicar(p, 'pop').partida;
    expect(elementos(p, 'pila')).toEqual([]);
    expect(elementos(p, 'aux1')).toEqual([2]);
  });
});

describe('Código C de los movimientos', () => {
  it('codigoMovimiento escribe una línea, un for o un while', () => {
    const base = { origen: 'cola', destino: 'aux2', tdaOrigen: TDA.COLA, tdaDestino: TDA.PILA };
    expect(codigoMovimiento({ ...base, cantidad: 1, modo: 'uno' })).toBe('push(aux2, dequeue(cola))');
    expect(codigoMovimiento({ ...base, cantidad: 4, modo: 'for' })).toBe('for (int i = 0; i < 4; i++) push(aux2, dequeue(cola))');
    expect(codigoMovimiento({ ...base, cantidad: 4, modo: 'while' })).toBe('while (!isEmpty(cola)) push(aux2, dequeue(cola))');
  });

  it('el panel muestra la declaración, el ciclo y los valores movidos', () => {
    let p = agregarAuxiliar(conValores(TDA.PILA, [1, 2, 3, 4]), TDA.PILA).partida;
    p = mover(p, { origen: 'pila', destino: 'aux1' }).partida;
    p = mover(p, { origen: 'pila', destino: 'aux1', cantidad: 2 }).partida;
    p = mover(p, { origen: 'pila', destino: 'aux1', cantidad: 1 }).partida;
    p = mover(p, { origen: 'aux1', destino: 'pila', cantidad: 4 }).partida;
    expect(codigo(p).split('\n').slice(5)).toEqual([
      'Stack * aux1 = createStack();',
      'push(aux1, pop(pila));  // mueve 4',
      'for (int i = 0; i < 2; i++) push(aux1, pop(pila));  // mueve 3, 2',
      'push(aux1, pop(pila));  // mueve 1',
      'while (!isEmpty(aux1)) push(pila, pop(aux1));  // mueve 1, 2, 3, 4',
    ]);
  });
});
