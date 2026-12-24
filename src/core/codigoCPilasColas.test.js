import { describe, it, expect } from 'vitest';
import { TDA } from './pilasColas.js';
import { codigoCPilasColas, textoCodigoC, literalC, tipoC, declaracionC } from './codigoCPilasColas.js';
import { NIVELES_PILAS_COLAS, aplicar, crearPartida, crearPartidaLibre } from './nivelesPilasColas.js';
import { agregarAuxiliar, asignarDesdeArriba, mover, quitarAuxiliar } from './estructurasAuxiliares.js';
import { NUEVA } from './variables.js';

/** Aplica operaciones ([op], [op, valor] o [mover, movimiento]) y devuelve la partida final. */
function jugar(partida, operaciones) {
  let p = partida;
  for (const paso of operaciones) {
    const [op, valor] = Array.isArray(paso) ? paso : [paso];
    p = (typeof op === 'function' ? op(p, valor) : aplicar(p, op, valor)).partida;
  }
  return p;
}
/** Arrastrar el elemento de arriba a una variable: saca y guarda. */
const sacarA = (origen, destino = NUEVA) => [mover, { origen, destino }];

/** Código C de una partida, como texto. */
const codigo = (p) =>
  textoCodigoC(codigoCPilasColas({ tda: p.estructura.tipo, capacidad: p.estructura.capacidad, historial: p.historial }));

const nivel = (n) => NIVELES_PILAS_COLAS.find((x) => x.numero === n);

describe('Código C: declaración', () => {
  it('usa Stack * pila = createStack(); y Queue * cola = createQueue(); (confirmados el 15-12-2026)', () => {
    expect(declaracionC(TDA.PILA).codigo).toBe('Stack * pila = createStack();');
    expect(declaracionC(TDA.COLA).codigo).toBe('Queue * cola = createQueue();');
  });

  it('sin acciones, solo muestra la declaración', () => {
    expect(codigo(crearPartidaLibre(TDA.PILA))).toBe('Stack * pila = createStack();');
  });

  it('anota la capacidad como comentario', () => {
    expect(codigo(crearPartida(nivel(2)))).toBe('Queue * cola = createQueue();  // capacidad: 3');
  });
});

describe('Código C: literales y tipos', () => {
  it('números como int, un carácter como char y texto como char *', () => {
    expect(tipoC(3)).toEqual({ tipo: 'int', variable: 'x' });
    expect(tipoC('(')).toEqual({ tipo: 'char', variable: 'c' });
    expect(tipoC('Ana')).toEqual({ tipo: 'char *', variable: 's' });
  });

  it('escribe literales válidos en C', () => {
    expect(literalC(-4)).toBe('-4');
    expect(literalC('(')).toBe("'('");
    expect(literalC("'")).toBe("'\\''");
    expect(literalC('\\')).toBe("'\\\\'");
    expect(literalC('Ana')).toBe('"Ana"');
    expect(literalC('di"jo')).toBe('"di\\"jo"');
  });
});

describe('Código C: una línea por acción', () => {
  it('pila en Práctica libre: push, int x = pop, top e isEmpty', () => {
    const p = jugar(crearPartidaLibre(TDA.PILA), [['push', 3], ['push', 5], 'top', sacarA('pila'), 'isEmpty']);
    expect(codigo(p)).toBe(
      [
        'Stack * pila = createStack();',
        'push(pila, 3);',
        'push(pila, 5);',
        'top(pila);  // devuelve 5',
        'int x = pop(pila);  // x vale 5',
        'isEmpty(pila);  // devuelve 0 (falso)',
      ].join('\n'),
    );
  });

  it('cola en Práctica libre: enqueue, dequeue, front e isEmpty verdadero', () => {
    const p = jugar(crearPartidaLibre(TDA.COLA), [['enqueue', 7], 'front', sacarA('cola'), 'isEmpty']);
    expect(codigo(p)).toBe(
      [
        'Queue * cola = createQueue();',
        'enqueue(cola, 7);',
        'front(cola);  // devuelve 7',
        'int x = dequeue(cola);  // x vale 7',
        'isEmpty(cola);  // devuelve 1 (verdadero)',
      ].join('\n'),
    );
  });

  it('arrastrar a una variable nueva, a la misma otra vez, y el botón pop sin guardar (MVP-30)', () => {
    const p = jugar(crearPartidaLibre(TDA.PILA), [
      ['push', 1], ['push', 2], ['push', 3],
      'top', sacarA('pila'),
      'top', sacarA('pila', 'x'),
      'top', 'pop',
    ]);
    const lineas = codigoCPilasColas({ tda: TDA.PILA, historial: p.historial }).map((l) => l.codigo);
    expect(lineas.filter((l) => l.includes('pop'))).toEqual(['int x = pop(pila);', 'x = pop(pila);', 'pop(pila);']);
    expect(p.variables.lista).toEqual([{ nombre: 'x', tipo: 'int', asignada: true, valor: 2 }]);
  });

  it('con valores de distinto tipo cada variable nueva toma su tipo y su nombre', () => {
    const p = jugar(crearPartidaLibre(TDA.PILA), [['push', 1], ['push', 'hola'], 'top', sacarA('pila'), 'top', sacarA('pila')]);
    const lineas = codigoCPilasColas({ tda: TDA.PILA, historial: p.historial }).map((l) => l.codigo);
    expect(lineas.filter((l) => l.includes('pop'))).toEqual(['char * s = pop(pila);', 'int x = pop(pila);']);
  });

  it('guardar en una variable de otro tipo es un error y no saca nada', () => {
    const p = jugar(crearPartidaLibre(TDA.PILA), [['push', 1], ['push', 'hola'], 'top', sacarA('pila'), 'top']);
    const r = mover(p, { origen: 'pila', destino: 's' });
    expect(r.mensaje.tipo).toBe('error');
    expect(r.partida.estructura.elementos).toEqual([1]);
  });

  it('declarar e imprimir variables (MVP-19): int y; y printf con el formato del tipo', () => {
    const p = jugar(crearPartidaLibre(TDA.COLA), [['enqueue', 'Ana'], sacarA('cola'), ['printf', 's'], ['declarar']]);
    expect(codigo(p).split('\n').slice(-3)).toEqual([
      'char * s = dequeue(cola);  // s vale "Ana"',
      'printf("%s\\n", s);',
      'int x;',
    ]);
    expect(p.variables.salida).toEqual(['Ana']);
    expect(aplicar(p, 'printf', 'x').mensaje.textos[0]).toContain('basura');
  });

  it('declarar o imprimir no anula un top ya revisado', () => {
    const p = jugar(crearPartidaLibre(TDA.PILA), [['push', 4], 'top', ['declarar']]);
    expect(aplicar(p, 'pop').mensaje.tipo).toBe('ok');
  });

  it('asignar el tope o el frente a una variable no saca el elemento (MVP-30)', () => {
    const p = jugar(crearPartidaLibre(TDA.PILA), [
      ['push', 1], ['push', 2],
      [asignarDesdeArriba, { origen: 'pila', destino: NUEVA }],
      [agregarAuxiliar, TDA.COLA],
      [mover, { origen: 'pila', destino: 'aux1' }],
      [asignarDesdeArriba, { origen: 'pila', destino: 'x' }],
      [asignarDesdeArriba, { origen: 'aux1', destino: 'x' }],
    ]);
    expect(p.estructura.elementos).toEqual([1]);
    expect(p.auxiliares[0].estructura.elementos).toEqual([2]);
    expect(codigo(p).split('\n').slice(3)).toEqual([
      'int x = top(pila);  // x vale 2',
      'Queue * aux1 = createQueue();',
      'enqueue(aux1, pop(pila));  // mueve 2',
      'x = top(pila);  // x vale 1',
      'x = front(aux1);  // x vale 2',
    ]);
  });

  it('asignar desde una estructura vacía o a otro tipo es un error y no cambia nada', () => {
    const vacia = crearPartidaLibre(TDA.PILA);
    expect(asignarDesdeArriba(vacia, { origen: 'pila', destino: NUEVA }).mensaje.tipo).toBe('error');
    const p = jugar(vacia, [['push', 1], sacarA('pila'), ['push', 'hola']]);
    const r = asignarDesdeArriba(p, { origen: 'pila', destino: 'x' });
    expect(r.mensaje.tipo).toBe('error');
    expect(r.partida.historial).toBe(p.historial);
  });

  it('quitar una auxiliar usada solo con variables mantiene su declaración', () => {
    const p = jugar(crearPartidaLibre(TDA.PILA), [
      ['push', 1], sacarA('pila'), [agregarAuxiliar, TDA.PILA], [mover, { origen: 'x', destino: 'aux1' }], sacarA('aux1', 'x'), [quitarAuxiliar, 'aux1'],
    ]);
    expect(p.auxiliares).toEqual([]);
    expect(codigo(p)).toContain('Stack * aux1 = createStack();');
  });

  it('las operaciones que fallan no generan código', () => {
    const p = jugar(crearPartidaLibre(TDA.PILA), ['pop', 'top', ['push', 4]]);
    expect(codigo(p)).toBe('Stack * pila = createStack();\npush(pila, 4);');
  });

  it('lanza un error si recibe una operación desconocida', () => {
    expect(() => codigoCPilasColas({ tda: TDA.PILA, historial: [{ operacion: 'vaciar' }] })).toThrow('vaciar');
  });
});

describe('Código C en los niveles', () => {
  it('nivel 1: invertir la secuencia', () => {
    const p = jugar(crearPartida(nivel(1)), ['push', 'push', 'top', 'pop']);
    expect(codigo(p)).toBe(
      ['Stack * pila = createStack();', 'push(pila, 1);', 'push(pila, 2);', 'top(pila);  // devuelve 2', 'int x = pop(pila);  // x vale 2'].join('\n'),
    );
  });

  it('nivel 2: los clientes son texto (char *)', () => {
    const p = jugar(crearPartida(nivel(2)), ['enqueue', 'dequeue']);
    expect(codigo(p)).toBe(
      ['Queue * cola = createQueue();  // capacidad: 3', 'enqueue(cola, "Ana");', 'char * s = dequeue(cola);  // s vale "Ana"'].join('\n'),
    );
  });

  it('nivel 3: los símbolos son char', () => {
    const p = jugar(crearPartida(nivel(3)), ['push', 'top']);
    expect(codigo(p)).toBe(['Stack * pila = createStack();', "push(pila, '(');", "top(pila);  // devuelve '('"].join('\n'));
  });
});
