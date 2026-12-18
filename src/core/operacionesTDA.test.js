import { describe, it, expect } from 'vitest';
import {
  crearEstado,
  crearNodo,
  asignarDato,
  asignarNext,
  asignarPrev,
  asignarCampoList,
  moverPuntero,
  liberar,
} from './listaEnlazada.js';
import { bienFormada, detectarOperacion, detectarEnPasos } from './operacionesTDA.js';
import { OPERACIONES, LABS, enlaceLab, enlaceFuncion, enlaceOperacion, URL_IDE_C, operacionNivelPilasColas } from './ideC.js';

/** Aplica pasos y devuelve el historial completo [{ estado }...], como una sesión. */
function historial(config, pasos) {
  const lista = [{ estado: crearEstado(config) }];
  for (const [operacion, ...args] of pasos) {
    const r = operacion(lista[lista.length - 1].estado, ...args);
    if (!r.ok) throw new Error(`Paso falló: ${r.error.mensaje}`);
    lista.push({ estado: r.estado });
  }
  return lista;
}

/** Operación detectada en cada paso del historial (null en los intermedios). */
const detecciones = (h) => h.map((_, i) => detectarEnPasos(h.slice(0, i + 1))?.id ?? null);
const ultima = (h) => detectarEnPasos(h)?.id ?? null;

const PUSH_FRONT = [
  [crearNodo, 'nuevo'],
  [asignarDato, 'nuevo', 1],
  [asignarNext, 'nuevo', 'list->head'],
  [asignarPrev, 'nuevo', 'NULL'],
  [asignarPrev, 'list->head', 'nuevo'],
  [asignarCampoList, 'head', 'nuevo'],
];

describe('bienFormada', () => {
  it('acepta una lista sana y rechaza memoria a medio enlazar', () => {
    expect(bienFormada(crearEstado({ lista: [1, 2] }))).toBe(true);
    expect(bienFormada(crearNodo(crearEstado({ lista: [1] }), 'nuevo').estado)).toBe(false);
  });

  it('rechaza list->current colgando de un nodo liberado', () => {
    const h = historial({ lista: [1, 2], current: 0 }, [
      [moverPuntero, 'aux', 'list->head'],
      [asignarCampoList, 'head', 'aux->next'],
      [asignarPrev, 'list->head', 'NULL'],
      [liberar, 'aux'],
    ]);
    expect(bienFormada(h.at(-1).estado)).toBe(false);
  });
});

describe('inserciones', () => {
  it('pushFront en lista doble, solo al completar el último paso', () => {
    const h = historial({ lista: [3, 5, 7] }, PUSH_FRONT);
    expect(detecciones(h)).toEqual([null, null, null, null, null, null, 'pushFront']);
  });

  it('pushFront en cualquier orden correcto', () => {
    const h = historial({ lista: [3, 5] }, [
      [crearNodo, 'nuevo'],
      [asignarPrev, 'nuevo', 'NULL'],
      [asignarNext, 'nuevo', 'list->head'],
      [asignarPrev, 'list->head', 'nuevo'],
      [asignarCampoList, 'head', 'nuevo'],
      [asignarDato, 'nuevo', 1],
    ]);
    expect(ultima(h)).toBe('pushFront');
  });

  it('pushFront en lista simple y en lista vacía', () => {
    const simple = historial({ lista: [3], doble: false }, [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 1],
      [asignarNext, 'nuevo', 'list->head'],
      [asignarCampoList, 'head', 'nuevo'],
    ]);
    expect(detectarEnPasos(simple)).toMatchObject({ id: 'pushFront', doble: false });
    const vacia = historial({}, [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 7],
      [asignarNext, 'nuevo', 'NULL'],
      [asignarPrev, 'nuevo', 'NULL'],
      [asignarCampoList, 'head', 'nuevo'],
      [asignarCampoList, 'tail', 'nuevo'],
    ]);
    expect(ultima(vacia)).toBe('pushFront');
  });

  it('pushFront sin prev, sin tail en lista vacía o con data basura no cuenta', () => {
    const sinPrev = historial({ lista: [3] }, PUSH_FRONT.filter(([op, n]) => !(op === asignarPrev && n === 'list->head')));
    expect(ultima(sinPrev)).toBeNull();
    const sinTail = historial({}, [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 7],
      [asignarNext, 'nuevo', 'NULL'],
      [asignarPrev, 'nuevo', 'NULL'],
      [asignarCampoList, 'head', 'nuevo'],
    ]);
    expect(ultima(sinTail)).toBeNull();
    const sinDato = historial({ lista: [3] }, PUSH_FRONT.filter(([op]) => op !== asignarDato));
    expect(ultima(sinDato)).toBeNull();
  });

  it('pushCurrent: inserta después de current y current no se mueve', () => {
    const h = historial({ lista: [3, 5, 9], current: 1 }, [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 7],
      [asignarNext, 'nuevo', 'list->current->next'],
      [asignarPrev, 'nuevo', 'list->current'],
      [asignarPrev, 'list->current->next', 'nuevo'],
      [asignarNext, 'list->current', 'nuevo'],
    ]);
    expect(ultima(h)).toBe('pushCurrent');
  });

  it('pushCurrent al final actualiza tail', () => {
    const h = historial({ lista: [3, 5], current: 1 }, [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 7],
      [asignarNext, 'nuevo', 'NULL'],
      [asignarPrev, 'nuevo', 'list->current'],
      [asignarNext, 'list->current', 'nuevo'],
      [asignarCampoList, 'tail', 'nuevo'],
    ]);
    expect(ultima(h)).toBe('pushCurrent');
  });

  it('pushBack: al final, sin current', () => {
    const h = historial({ lista: [3, 5] }, [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 7],
      [asignarNext, 'nuevo', 'NULL'],
      [asignarPrev, 'nuevo', 'list->tail'],
      [asignarNext, 'list->tail', 'nuevo'],
      [asignarCampoList, 'tail', 'nuevo'],
    ]);
    expect(detectarEnPasos(h)).toMatchObject({ id: 'pushBack', paso: 7, funcion: 'pushCurrent' });
  });

  it('insertar en el medio sin usar current no es una operación del Lab 2', () => {
    const h = historial({ lista: [3, 5, 9] }, [
      [moverPuntero, 'aux', 'list->head->next'],
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 7],
      [asignarNext, 'nuevo', 'aux->next'],
      [asignarPrev, 'nuevo', 'aux'],
      [asignarPrev, 'aux->next', 'nuevo'],
      [asignarNext, 'aux', 'nuevo'],
    ]);
    expect(ultima(h)).toBeNull();
  });
});

describe('eliminaciones', () => {
  const POP_CURRENT = [
    [moverPuntero, 'aux', 'list->current'],
    [asignarNext, 'aux->prev', 'aux->next'],
    [asignarPrev, 'aux->next', 'aux->prev'],
    [asignarCampoList, 'current', 'aux->next'],
    [liberar, 'aux'],
  ];

  it('popCurrent: elimina current, lo libera y current pasa al siguiente', () => {
    const h = historial({ lista: [3, 5, 7], current: 1 }, POP_CURRENT);
    expect(detecciones(h)).toEqual([null, null, null, null, null, 'popCurrent']);
  });

  it('popCurrent sin mover current, o sin free, no cuenta', () => {
    const sinMover = historial({ lista: [3, 5, 7], current: 1 }, [
      [moverPuntero, 'aux', 'list->current'],
      [asignarCampoList, 'current', 'NULL'],
      [asignarNext, 'aux->prev', 'aux->next'],
      [asignarPrev, 'aux->next', 'aux->prev'],
      [liberar, 'aux'],
    ]);
    expect(ultima(sinMover)).toBeNull();
    const sinFree = historial({ lista: [3, 5, 7], current: 1 }, POP_CURRENT.slice(0, -1));
    expect(ultima(sinFree)).toBeNull();
  });

  it('popCurrent del último deja current en NULL; del único deja la lista vacía', () => {
    const ultimoNodo = historial({ lista: [3, 5], current: 1 }, [
      [moverPuntero, 'aux', 'list->current'],
      [asignarCampoList, 'tail', 'aux->prev'],
      [asignarNext, 'list->tail', 'NULL'],
      [asignarCampoList, 'current', 'NULL'],
      [liberar, 'aux'],
    ]);
    expect(ultima(ultimoNodo)).toBe('popCurrent');
    const unico = historial({ lista: [3], current: 0 }, [
      [moverPuntero, 'aux', 'list->current'],
      [asignarCampoList, 'head', 'NULL'],
      [asignarCampoList, 'tail', 'NULL'],
      [asignarCampoList, 'current', 'NULL'],
      [liberar, 'aux'],
    ]);
    expect(ultima(unico)).toBe('popCurrent');
  });

  it('popFront y popBack', () => {
    const front = historial({ lista: [3, 5, 7] }, [
      [moverPuntero, 'aux', 'list->head'],
      [asignarCampoList, 'head', 'aux->next'],
      [asignarPrev, 'list->head', 'NULL'],
      [liberar, 'aux'],
    ]);
    expect(detectarEnPasos(front)).toMatchObject({ id: 'popFront', paso: 8 });
    const back = historial({ lista: [3, 5, 7] }, [
      [moverPuntero, 'aux', 'list->tail'],
      [asignarCampoList, 'tail', 'aux->prev'],
      [asignarNext, 'list->tail', 'NULL'],
      [liberar, 'aux'],
    ]);
    expect(ultima(back)).toBe('popBack');
  });

  it('eliminar un nodo del medio sin current no es una operación del Lab 2', () => {
    const h = historial({ lista: [3, 5, 7] }, [
      [moverPuntero, 'aux', 'list->head->next'],
      [asignarNext, 'list->head', 'list->tail'],
      [asignarPrev, 'list->tail', 'list->head'],
      [liberar, 'aux'],
    ]);
    expect(ultima(h)).toBeNull();
  });
});

describe('detectarOperacion', () => {
  it('cambiar datos o mover current no es una operación', () => {
    const e = crearEstado({ lista: [3, 5] });
    expect(detectarOperacion(e, asignarDato(e, 'list->head', 9).estado)).toBeNull();
    expect(detectarOperacion(e, asignarCampoList(e, 'current', 'list->head').estado)).toBeNull();
  });

  it('dos operaciones seguidas se reconocen por separado', () => {
    const h = historial({ lista: [5] }, [...PUSH_FRONT, ...PUSH_FRONT]);
    expect(detecciones(h).filter(Boolean)).toEqual(['pushFront', 'pushFront']);
  });
});

describe('ideC', () => {
  it('enlaza al Lab 2 y conoce los pasos de cada operación', () => {
    expect(enlaceLab(LABS.lista)).toBe(`${URL_IDE_C}?ej=lab2-lista`);
    expect(OPERACIONES.pushFront.paso).toBe(6);
    expect(OPERACIONES.pushCurrent.paso).toBe(7);
    expect(OPERACIONES.popCurrent.paso).toBe(8);
    expect(OPERACIONES.popBack.funcion).toBe('popCurrent');
  });

  it('abre la función del Lab 2 con ?ej=lab2-lista&funcion=', () => {
    const base = `${URL_IDE_C}?ej=lab2-lista`;
    expect(enlaceFuncion('pushFront')).toBe(`${base}&funcion=pushFront`);
    expect(enlaceFuncion('firstList')).toBe(`${base}&funcion=firstList`);
    // Una función que IDE C no abre directamente lleva al Lab 2 normal.
    expect(enlaceFuncion('cleanList')).toBe(base);
  });

  it('pushBack lleva a pushCurrent y popFront/popBack a popCurrent', () => {
    const base = `${URL_IDE_C}?ej=lab2-lista&funcion=`;
    expect(enlaceOperacion(OPERACIONES.pushFront)).toBe(`${base}pushFront`);
    expect(enlaceOperacion(OPERACIONES.pushCurrent)).toBe(`${base}pushCurrent`);
    expect(enlaceOperacion(OPERACIONES.pushBack)).toBe(`${base}pushCurrent`);
    expect(enlaceOperacion(OPERACIONES.popCurrent)).toBe(`${base}popCurrent`);
    expect(enlaceOperacion(OPERACIONES.popFront)).toBe(`${base}popCurrent`);
    expect(enlaceOperacion(OPERACIONES.popBack)).toBe(`${base}popCurrent`);
  });

  it('Pilas y colas enlaza al Lab 1; solo el nivel 3 abre una función (parentesisBalanceados)', () => {
    expect(enlaceLab(LABS.pilas)).toBe(`${URL_IDE_C}?ej=lab1-tda`);
    const op = operacionNivelPilasColas(3);
    expect(op.paso).toBe(5);
    expect(enlaceOperacion(op)).toBe(`${URL_IDE_C}?ej=lab1-tda&funcion=parentesisBalanceados`);
    expect([1, 2, 4].map(operacionNivelPilasColas)).toEqual([null, null, null]);
  });
});
