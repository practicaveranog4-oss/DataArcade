import { describe, it, expect } from 'vitest';
import {
  NUEVA,
  MAXIMO_VARIABLES,
  crearVariables,
  tipoDeValor,
  literal,
  formatoDe,
  textoVariable,
  declarar,
  asignar,
  imprimir,
  retornar,
  buscarVariable,
} from './variables.js';

describe('variables: tipos y nombres', () => {
  it('el tipo sigue al valor y cada tipo tiene su printf', () => {
    expect(tipoDeValor(5)).toBe('int');
    expect(tipoDeValor('(')).toBe('char');
    expect(tipoDeValor('Ana')).toBe('char *');
    expect(['int', 'char', 'char *'].map(formatoDe)).toEqual(['%d', '%c', '%s']);
    expect([3, '(', 'Ana'].map(literal)).toEqual(['3', "'('", '"Ana"']);
  });

  it('guardar en una variable nueva la declara con el nombre libre del tipo', () => {
    let v = crearVariables();
    let r = asignar(v, NUEVA, 5, 'pop(pila)');
    expect(r.linea).toBe('int x = pop(pila);');
    v = r.vars;
    r = asignar(v, NUEVA, 7, 'pop(pila)');
    expect(r.linea).toBe('int y = pop(pila);');
    expect(asignar(r.vars, NUEVA, '(', 'pop(pila)').linea).toBe('char c = pop(pila);');
    expect(asignar(r.vars, NUEVA, 'Ana', 'dequeue(cola)').linea).toBe('char * s = dequeue(cola);');
  });

  it('reutilizar una variable no la vuelve a declarar', () => {
    const v = asignar(crearVariables(), NUEVA, 5, 'pop(pila)').vars;
    const r = asignar(v, 'x', 9, 'pop(pila)');
    expect(r.linea).toBe('x = pop(pila);');
    expect(r.declarada).toBe(false);
    expect(textoVariable(buscarVariable(r.vars, 'x'))).toBe('x = 9');
  });

  it('no se guarda un valor de otro tipo', () => {
    const v = asignar(crearVariables(), NUEVA, 5, 'pop(pila)').vars;
    const r = asignar(v, 'x', 'Ana', 'dequeue(cola)');
    expect(r.ok).toBe(false);
    expect(r.error.mensaje).toContain('`x` es `int`');
  });

  it(`hay como máximo ${MAXIMO_VARIABLES} variables`, () => {
    let v = crearVariables();
    for (let i = 0; i < MAXIMO_VARIABLES; i++) v = declarar(v).vars;
    expect(declarar(v).ok).toBe(false);
    expect(asignar(v, NUEVA, 1, 'pop(pila)').ok).toBe(false);
  });
});

describe('variables: printf y return', () => {
  it('declarar sin valor deja basura; imprimirla o retornarla es error pedagógico', () => {
    const r = declarar(crearVariables());
    expect(r.linea).toBe('int x;');
    expect(textoVariable(buscarVariable(r.vars, 'x'))).toBe('x = ?');
    expect(imprimir(r.vars, 'x').error.mensaje).toContain('basura');
    expect(retornar(r.vars, 'x').error.mensaje).toContain('basura');
  });

  it('printf usa el formato del tipo y agrega el valor a la salida', () => {
    let v = asignar(crearVariables(), NUEVA, 5, 'pop(pila)').vars;
    v = asignar(v, NUEVA, '(', 'pop(pila)').vars;
    v = asignar(v, NUEVA, 'Ana', 'dequeue(cola)').vars;
    const a = imprimir(v, 'x');
    expect(a.linea).toBe('printf("%d\\n", x);');
    const b = imprimir(a.vars, 'c');
    expect(b.linea).toBe('printf("%c\\n", c);');
    const c = imprimir(b.vars, 's');
    expect(c.linea).toBe('printf("%s\\n", s);');
    expect(c.vars.salida).toEqual(['5', '(', 'Ana']);
  });

  it('solo hay un return', () => {
    const v = asignar(crearVariables(), NUEVA, 9, 'list->head->next->data').vars;
    const r = retornar(v, 'x');
    expect(r.linea).toBe('return x;');
    expect(r.vars.retorno).toEqual({ nombre: 'x', tipo: 'int', valor: 9 });
    expect(retornar(r.vars, 'x').ok).toBe(false);
  });

  it('el estado se puede clonar (historial para Deshacer)', () => {
    const v = asignar(crearVariables(), NUEVA, 5, 'pop(pila)').vars;
    expect(structuredClone(v)).toEqual(v);
  });
});
