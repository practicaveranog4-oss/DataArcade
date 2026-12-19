import { describe, it, expect } from 'vitest';
import {
  TDA,
  ERRORES_TDA,
  OPERACIONES_TDA,
  crearPila,
  crearCola,
  push,
  pop,
  top,
  enqueue,
  dequeue,
  front,
  isEmpty,
  consultarVacia,
} from './pilasColas.js';
import {
  NIVELES_PILAS_COLAS,
  crearPartida,
  crearPartidaLibre,
  normalizarValor,
  aplicar,
  nivelPilasColasPorNumero,
  siguienteNivelPilasColas,
  simboloActual,
  respuestaCorrecta,
  motivoNoBalanceada,
  topRevisado,
} from './nivelesPilasColas.js';

/** Aplica operaciones en orden y devuelve la última { partida, mensaje }. */
function jugar(partida, operaciones) {
  let r = { partida };
  for (const op of operaciones) r = aplicar(r.partida, op);
  return r;
}

describe('Pila', () => {
  it('usa los nombres oficiales push, pop, top, isEmpty', () => {
    expect(OPERACIONES_TDA[TDA.PILA]).toEqual(['push', 'pop', 'top', 'isEmpty']);
  });

  it('el último en entrar es el primero en salir (LIFO)', () => {
    let p = crearPila();
    expect(isEmpty(p)).toBe(true);
    p = push(p, 1).estructura;
    p = push(p, 2).estructura;
    expect(top(p)).toMatchObject({ ok: true, valor: 2, llamada: 'top(pila)' });
    const r = pop(p);
    expect(r).toMatchObject({ ok: true, valor: 2, llamada: 'pop(pila)' });
    expect(r.estructura.elementos).toEqual([1]);
    // pura: la pila original no cambia
    expect(p.elementos).toEqual([1, 2]);
  });

  it('pop y top en una pila vacía dan error', () => {
    expect(pop(crearPila()).error.tipo).toBe(ERRORES_TDA.VACIA);
    expect(top(crearPila()).error.tipo).toBe(ERRORES_TDA.VACIA);
  });

  it('push sobre la capacidad da error y no cambia la pila', () => {
    const llena = crearPila({ capacidad: 2, elementos: [1, 2] });
    const r = push(llena, 3);
    expect(r.ok).toBe(false);
    expect(r.error.tipo).toBe(ERRORES_TDA.LLENA);
    expect(r.estructura).toBe(llena);
  });

  it('no acepta operaciones de cola', () => {
    expect(() => enqueue(crearPila(), 1)).toThrow();
  });
});

describe('Cola', () => {
  it('usa los nombres oficiales enqueue, dequeue, front, isEmpty', () => {
    expect(OPERACIONES_TDA[TDA.COLA]).toEqual(['enqueue', 'dequeue', 'front', 'isEmpty']);
  });

  it('el primero en entrar es el primero en salir (FIFO)', () => {
    let c = crearCola();
    c = enqueue(c, 'Ana').estructura;
    c = enqueue(c, 'Beto').estructura;
    expect(enqueue(c, 'Caro').llamada).toBe('enqueue(cola, "Caro")');
    expect(front(c).valor).toBe('Ana');
    const r = dequeue(c);
    expect(r).toMatchObject({ ok: true, valor: 'Ana', llamada: 'dequeue(cola)' });
    expect(r.estructura.elementos).toEqual(['Beto']);
    expect(consultarVacia(c)).toMatchObject({ valor: false, llamada: 'isEmpty(cola)' });
  });

  it('dequeue en una cola vacía y enqueue con la cola llena dan error', () => {
    expect(dequeue(crearCola()).error.tipo).toBe(ERRORES_TDA.VACIA);
    expect(front(crearCola()).error.tipo).toBe(ERRORES_TDA.VACIA);
    expect(enqueue(crearCola({ capacidad: 1, elementos: ['A'] }), 'B').error.tipo).toBe(ERRORES_TDA.LLENA);
  });

  it('no acepta operaciones de pila', () => {
    expect(() => push(crearCola(), 1)).toThrow();
  });
});

describe('Niveles de Pilas y colas', () => {
  it('hay 4 niveles: pila, cola, pila, pila', () => {
    expect(NIVELES_PILAS_COLAS.map((n) => [n.numero, n.tda])).toEqual([
      [1, 'pila'],
      [2, 'cola'],
      [3, 'pila'],
      [4, 'pila'],
    ]);
    expect(nivelPilasColasPorNumero('2').tda).toBe('cola');
    expect(nivelPilasColasPorNumero(undefined)).toBeUndefined();
    expect(siguienteNivelPilasColas(nivelPilasColasPorNumero(4))).toBeUndefined();
  });

  describe('nivel 1: invertir con una pila', () => {
    const nivel = nivelPilasColasPorNumero(1);

    it('push de todo y luego pop de todo invierte la secuencia', () => {
      const r = jugar(crearPartida(nivel), ['push', 'push', 'push', 'push', 'top', 'pop', 'top', 'pop', 'top', 'pop', 'top', 'pop']);
      expect(r.partida.salida).toEqual([4, 3, 2, 1]);
      expect(r.partida.terminado).toBe(true);
      expect(r.partida.logrado).toBe(true);
      expect(r.mensaje.tipo).toBe('exito');
    });

    it('sacar antes de tiempo avisa y al final no se logra', () => {
      const intermedio = jugar(crearPartida(nivel), ['push', 'top', 'pop']);
      expect(intermedio.mensaje.tipo).toBe('aviso');
      const r = jugar(intermedio.partida, ['push', 'push', 'push', 'top', 'pop', 'top', 'pop', 'top', 'pop']);
      expect(r.partida.logrado).toBe(false);
      expect(r.mensaje.tipo).toBe('error');
    });

    // Regla general de las pilas (profesor, 17-12-2026): pop exige top antes, y otra vez tras cada pop.
    it('pop sin top antes no se ejecuta y pide revisar el tope', () => {
      const dos = jugar(crearPartida(nivel), ['push', 'push']);
      const r = aplicar(dos.partida, 'pop');
      expect(r.mensaje.tipo).toBe('error');
      expect(r.mensaje.textos[0]).toBe('Antes de hacer `pop(pila)`, revisa el tope con `top(pila)`.');
      expect(r.partida.estructura.elementos).toEqual([1, 2]);
      expect(r.partida.salida).toEqual([]);
      expect(topRevisado(dos.partida)).toBe(false);
      // Con top, pop funciona; el siguiente pop vuelve a exigir top.
      let p = aplicar(dos.partida, 'top').partida;
      expect(topRevisado(p)).toBe(true);
      // isEmpty no cambia la pila: el top sigue valiendo.
      p = aplicar(p, 'isEmpty').partida;
      expect(topRevisado(p)).toBe(true);
      p = aplicar(p, 'pop').partida;
      expect(p.salida).toEqual([2]);
      expect(topRevisado(p)).toBe(false);
      expect(aplicar(p, 'pop').mensaje.textos[0]).toContain('revisa el tope');
    });

    it('un push después de top vuelve a exigir top (el tope cambió)', () => {
      const r = jugar(crearPartida(nivel), ['push', 'top', 'push']);
      expect(topRevisado(r.partida)).toBe(false);
      expect(aplicar(r.partida, 'pop').mensaje.tipo).toBe('error');
    });

    it('pop con la pila vacía es un error visible y no cambia nada', () => {
      const inicio = crearPartida(nivel);
      const r = aplicar(inicio, 'pop');
      expect(r.mensaje.tipo).toBe('error');
      // top tampoco se puede: la pila está vacía.
      expect(aplicar(inicio, 'top').mensaje.textos[0]).toContain('está vacía');
      expect(r.partida.salida).toEqual([]);
      expect(r.partida.historial).toEqual([]);
    });

    it('top e isEmpty consultan sin mover elementos', () => {
      const r1 = jugar(crearPartida(nivel), ['push', 'push', 'top']);
      expect(r1.partida.estructura.elementos).toEqual([1, 2]);
      expect(r1.mensaje.textos[0]).toContain('devuelve `2`');
      const r2 = aplicar(r1.partida, 'isEmpty');
      expect(r2.mensaje.textos[0]).toContain('`false`');
    });
  });

  describe('nivel 2: atender clientes con una cola', () => {
    const nivel = nivelPilasColasPorNumero(2);

    it('superar la capacidad de la fila es un error visible', () => {
      const r = jugar(crearPartida(nivel), ['enqueue', 'enqueue', 'enqueue', 'enqueue']);
      expect(r.mensaje.tipo).toBe('error');
      expect(r.mensaje.textos[0]).toContain('llena');
      expect(r.partida.estructura.elementos).toEqual(['Ana', 'Beto', 'Caro']);
      expect(r.partida.entrada[0]).toBe('Dani');
    });

    it('atiende en orden de llegada', () => {
      const ops = ['enqueue', 'enqueue', 'enqueue', 'dequeue', 'enqueue', 'dequeue', 'enqueue', 'dequeue', 'dequeue', 'dequeue'];
      const r = jugar(crearPartida(nivel), ops);
      expect(r.partida.salida).toEqual(['Ana', 'Beto', 'Caro', 'Dani', 'Eli']);
      expect(r.partida.logrado).toBe(true);
      expect(r.partida.historial.map((h) => h.llamada)).toContain('enqueue(cola, "Ana")');
    });

    it('la regla de top antes de pop no aplica a la cola: dequeue no exige front', () => {
      const r = jugar(crearPartida(nivel), ['enqueue', 'dequeue']);
      expect(r.partida.salida).toEqual(['Ana']);
      expect(topRevisado(r.partida)).toBe(true);
    });

    it('dequeue con la fila vacía es un error', () => {
      expect(aplicar(crearPartida(nivel), 'dequeue').mensaje.tipo).toBe('error');
    });
  });

  describe('nivel 3: paréntesis balanceados', () => {
    const nivel = nivelPilasColasPorNumero(3);
    const RONDA_1 = ['push', 'push', 'push', 'top', 'pop', 'top', 'pop', 'top', 'pop'];

    it('procesa ({[]}) paso a paso y la declara balanceada', () => {
      const inicio = crearPartida(nivel);
      expect(simboloActual(inicio)).toBe('(');
      const r = jugar(inicio, RONDA_1);
      expect(r.partida.estructura.elementos).toEqual([]);
      expect(respuestaCorrecta(r.partida)).toBe(true);
      const decidido = aplicar(r.partida, 'balanceada');
      expect(decidido.mensaje.tipo).toBe('ok');
      expect(decidido.partida.ronda).toBe(1);
      expect(simboloActual(decidido.partida)).toBe('(');
    });

    it('no deja apilar un cierre ni hacer pop con una apertura', () => {
      const tres = jugar(crearPartida(nivel), ['push', 'push', 'push']);
      expect(simboloActual(tres.partida)).toBe(']');
      expect(aplicar(tres.partida, 'push').mensaje.tipo).toBe('error');
      expect(aplicar(crearPartida(nivel), 'pop').mensaje.tipo).toBe('error');
    });

    it('ante un cierre, pop sin top no se ejecuta y pide revisar el tope', () => {
      const tres = jugar(crearPartida(nivel), ['push', 'push', 'push']);
      const r = aplicar(tres.partida, 'pop');
      expect(r.mensaje.tipo).toBe('error');
      expect(r.mensaje.textos).toEqual(['Antes de hacer `pop(pila)`, revisa el tope con `top(pila)`.', 'Así ves si hace match con `]`.']);
      expect(r.partida.estructura.elementos).toEqual(['(', '{', '[']);
      expect(r.partida.indice).toBe(3);
    });

    it('top con match: lo dice y habilita pop, que saca el par y avanza; el siguiente pop vuelve a exigir top', () => {
      let r = jugar(crearPartida(nivel), ['push', 'push', 'push', 'top']);
      expect(r.mensaje.tipo).toBe('ok');
      expect(r.mensaje.textos[0]).toBe('`top(pila)` devuelve `[`: hace match con `]`. Sácalo con `pop(pila)` para continuar.');
      expect(r.partida.desajustes).toEqual([]);
      expect(respuestaCorrecta(r.partida)).toBeNull();
      expect(aplicar(r.partida, 'noBalanceada').mensaje.tipo).toBe('info');
      r = aplicar(r.partida, 'pop');
      expect(r.mensaje.textos[0]).toBe('`pop(pila)` devuelve `[`: sale el par `[]`. Siguiente símbolo: `}`.');
      expect(r.partida.estructura.elementos).toEqual(['(', '{']);
      expect(simboloActual(r.partida)).toBe('}');
      expect(aplicar(r.partida, 'pop').mensaje.textos[0]).toContain('revisa el tope');
    });

    it('no deja decidir antes de terminar y corrige un veredicto equivocado', () => {
      expect(aplicar(crearPartida(nivel), 'balanceada').mensaje.tipo).toBe('info');
      const r = jugar(crearPartida(nivel), RONDA_1);
      expect(aplicar(r.partida, 'noBalanceada').mensaje.tipo).toBe('error');
    });

    // Profesor, 17-12-2026: sin match, no hay pop y se decide en ese momento (reemplaza MVP-13).
    const ronda2 = () => jugar(crearPartida(nivel), [...RONDA_1, 'balanceada']).partida;

    it('([)]: top sin match lo dice, no permite pop y habilita la decisión de inmediato', () => {
      const r = jugar(ronda2(), ['push', 'push', 'top']);
      expect(simboloActual(r.partida)).toBe(')');
      expect(r.mensaje.tipo).toBe('aviso');
      expect(r.mensaje.textos).toEqual([
        '`top(pila)` devuelve `[`: no hace match con `)`.',
        'No se puede hacer `pop(pila)`. Decide ahora si la expresión está balanceada.',
      ]);
      expect(r.partida.desajustes).toEqual([{ indice: 2, simbolo: ')', tope: '[' }]);
      expect(respuestaCorrecta(r.partida)).toBe(false);
      expect(motivoNoBalanceada(r.partida)).toBe('Falló en el cierre: `)` no hace match con el tope `[`.');
      // pop no se permite, aunque se haya hecho top; tampoco se sigue recorriendo.
      for (const op of ['pop', 'push', 'top']) {
        const intento = aplicar(r.partida, op);
        expect(intento.mensaje.tipo).toBe('info');
        expect(intento.mensaje.textos[0]).toContain('decide ahora');
        expect(intento.partida.estructura.elementos).toEqual(['(', '[']);
        expect(intento.partida.historial).toHaveLength(3);
      }
    });

    it('([)]: «Sí, balanceada» es un error que explica el cierre; «No está balanceada» supera el nivel sin recorrer el resto', () => {
      const r = jugar(ronda2(), ['push', 'push', 'top']);
      const mal = aplicar(r.partida, 'balanceada');
      expect(mal.mensaje.tipo).toBe('error');
      expect(mal.mensaje.textos[0]).toContain('`)` no hace match con el tope `[`');
      expect(mal.partida.terminado).toBe(false);
      const final = aplicar(r.partida, 'noBalanceada');
      expect(final.mensaje.tipo).toBe('exito');
      expect(final.mensaje.textos[0]).toContain('no está balanceada');
      expect(final.mensaje.textos[0]).toContain('`)` no hace match con el tope `[`');
      expect(final.partida.terminado).toBe(true);
      expect(simboloActual(final.partida)).toBe(')'); // el resto de la expresión no se recorre
      expect(final.partida.historial.map((h) => h.llamada)).toEqual(['push(pila, "(")', 'push(pila, "[")', 'top(pila)']);
      expect(aplicar(final.partida, 'push').mensaje.tipo).toBe('info');
    });

    it('un cierre con la pila vacía no hace match: se decide de inmediato', () => {
      const soloCierre = { ...nivel, expresiones: [')('] };
      const r = aplicar(crearPartida(soloCierre), 'top');
      expect(r.mensaje.tipo).toBe('aviso');
      expect(r.mensaje.textos[0]).toContain('llegó con la pila vacía');
      expect(r.partida.desajustes).toEqual([{ indice: 0, simbolo: ')', tope: null }]);
      expect(r.partida.historial).toEqual([]);
      expect(respuestaCorrecta(r.partida)).toBe(false);
      expect(aplicar(r.partida, 'noBalanceada').mensaje.tipo).toBe('exito');
    });

    it('aperturas sin cierre: todos los cierres hacen match, pero la pila no queda vacía', () => {
      const abierta = { ...nivel, expresiones: ['(()'] };
      const r = jugar(crearPartida(abierta), ['push', 'push', 'top', 'pop']);
      expect(r.partida.desajustes).toEqual([]);
      expect(respuestaCorrecta(r.partida)).toBe(false);
      expect(motivoNoBalanceada(r.partida)).toBe('En la pila quedó la apertura `(` sin cierre.');
    });

    it('el enunciado explica top antes de pop y la decisión inmediata sin match', () => {
      expect(nivel.enunciado).toContain('top');
      expect(nivel.enunciado).toContain('si no hace match, decide en ese momento');
    });
  });

  describe('Práctica libre', () => {
    it('pila: push con valores propios, pop, top e isEmpty, sin objetivo', () => {
      let r = aplicar(crearPartidaLibre('pila'), 'push', 7);
      r = aplicar(r.partida, 'push', 'x');
      expect(r.partida.estructura.elementos).toEqual([7, 'x']);
      expect(aplicar(r.partida, 'pop').mensaje.textos[0]).toContain('revisa el tope');
      r = aplicar(r.partida, 'top');
      expect(r.mensaje.textos[0]).toContain('`x`');
      r = aplicar(r.partida, 'pop');
      expect(r.mensaje.textos[0]).toContain('saca `x` sin guardarlo');
      r = aplicar(r.partida, 'top');
      r = aplicar(r.partida, 'pop');
      expect(aplicar(r.partida, 'isEmpty').mensaje.textos[0]).toContain('`true`');
      expect(aplicar(r.partida, 'pop').mensaje.tipo).toBe('error');
      expect(r.partida.terminado).toBe(false);
    });

    it('cola: enqueue, dequeue y front en orden de llegada', () => {
      let r = aplicar(crearPartidaLibre('cola'), 'enqueue', 1);
      r = aplicar(r.partida, 'enqueue', 2);
      expect(aplicar(r.partida, 'front').mensaje.textos[0]).toContain('`1`');
      r = aplicar(r.partida, 'dequeue');
      expect(r.mensaje.textos[0]).toContain('saca `1` sin guardarlo');
      expect(r.partida.historial.map((h) => h.llamada)).toEqual(['enqueue(cola, 1)', 'enqueue(cola, 2)', 'dequeue(cola)']);
    });

    it('push sin valor válido es un error y no cambia nada', () => {
      const inicio = crearPartidaLibre('pila');
      const r = aplicar(inicio, 'push', null);
      expect(r.mensaje.tipo).toBe('error');
      expect(r.partida.estructura.elementos).toEqual([]);
    });

    it('normaliza los valores escritos', () => {
      expect(normalizarValor(' 42 ')).toBe(42);
      expect(normalizarValor('-3')).toBe(-3);
      expect(normalizarValor('Ana')).toBe('Ana');
      expect(normalizarValor('')).toBeNull();
      expect(normalizarValor('demasiado')).toBeNull();
    });
  });
});
