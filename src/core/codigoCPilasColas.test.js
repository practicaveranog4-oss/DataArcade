import { describe, it, expect } from 'vitest';
import { TDA } from './pilasColas.js';
import { codigoCPilasColas, textoCodigoC, literalC, tipoC, declaracionC } from './codigoCPilasColas.js';
import { NIVELES_PILAS_COLAS, aplicar, crearPartida, crearPartidaLibre, NUEVA } from './nivelesPilasColas.js';

/** Aplica operaciones ([op], [op, valor] o [op, valor, opciones]) y devuelve la partida final. */
function jugar(partida, operaciones) {
  let p = partida;
  for (const paso of operaciones) {
    const [op, valor, opciones] = Array.isArray(paso) ? paso : [paso];
    p = aplicar(p, op, valor, opciones).partida;
  }
  return p;
}
const nueva = { guardarEn: NUEVA };
const en = (nombre) => ({ guardarEn: nombre });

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
    const p = jugar(crearPartidaLibre(TDA.PILA), [['push', 3], ['push', 5], 'top', ['pop', undefined, nueva], 'isEmpty']);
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
    const p = jugar(crearPartidaLibre(TDA.COLA), [['enqueue', 7], 'front', ['dequeue', undefined, nueva], 'isEmpty']);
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

  it('selector «Guardar en» (MVP-19): variable nueva, la misma otra vez o no guardar', () => {
    const p = jugar(crearPartidaLibre(TDA.PILA), [
      ['push', 1], ['push', 2], ['push', 3],
      'top', ['pop', undefined, nueva],
      'top', ['pop', undefined, en('x')],
      'top', ['pop', undefined, { guardarEn: null }],
    ]);
    const lineas = codigoCPilasColas({ tda: TDA.PILA, historial: p.historial }).map((l) => l.codigo);
    expect(lineas.filter((l) => l.includes('pop'))).toEqual(['int x = pop(pila);', 'x = pop(pila);', 'pop(pila);']);
    expect(p.variables.lista).toEqual([{ nombre: 'x', tipo: 'int', asignada: true, valor: 2 }]);
  });

  it('con valores de distinto tipo cada variable nueva toma su tipo y su nombre', () => {
    const p = jugar(crearPartidaLibre(TDA.PILA), [['push', 1], ['push', 'hola'], 'top', ['pop', undefined, nueva], 'top', ['pop', undefined, nueva]]);
    const lineas = codigoCPilasColas({ tda: TDA.PILA, historial: p.historial }).map((l) => l.codigo);
    expect(lineas.filter((l) => l.includes('pop'))).toEqual(['char * s = pop(pila);', 'int x = pop(pila);']);
  });

  it('guardar en una variable de otro tipo es un error y no saca nada', () => {
    const p = jugar(crearPartidaLibre(TDA.PILA), [['push', 1], ['push', 'hola'], 'top', ['pop', undefined, nueva], 'top']);
    const r = aplicar(p, 'pop', undefined, en('s'));
    expect(r.mensaje.tipo).toBe('error');
    expect(r.partida.estructura.elementos).toEqual([1]);
  });

  it('declarar e imprimir variables (MVP-19): int y; y printf con el formato del tipo', () => {
    const p = jugar(crearPartidaLibre(TDA.COLA), [['enqueue', 'Ana'], ['dequeue', undefined, nueva], ['printf', 's'], ['declarar']]);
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
    expect(aplicar(p, 'pop', undefined, nueva).mensaje.tipo).toBe('ok');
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
