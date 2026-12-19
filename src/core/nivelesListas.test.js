import { describe, it, expect } from 'vitest';
import { crearEstado, crearNodo, asignar, asignarDato, liberar } from './listaEnlazada.js';
import { detectarEnPasos } from './operacionesTDA.js';
import {
  NIVELES_LISTAS,
  nivelPorNumero,
  siguienteNivel,
  operacionDelNivel,
  textoObjetivo,
  textoCurrentObjetivo,
  comprobarNivel,
  pideRetorno,
} from './nivelesListas.js';
import { guardarDato, retornarInt, imprimirInt, crearSesion, registrar, estadoActual, retornoDe, lineas, deshacer } from './accionesLista.js';
import { NUEVA } from './variables.js';

/** Aplica pasos [funcion, ...args] desde el estado inicial del nivel; devuelve el historial. */
function jugar(nivel, pasos) {
  const historial = [{ estado: crearEstado(nivel.inicial) }];
  for (const [operacion, ...args] of pasos) {
    const r = operacion(historial[historial.length - 1].estado, ...args);
    if (!r.ok) throw new Error(`Paso falló: ${r.error.mensaje}`);
    historial.push({ estado: r.estado });
  }
  return historial;
}
const final = (h) => h[h.length - 1].estado;

const SOLUCIONES = {
  1: [
    [crearNodo, 'nuevo'],
    [asignarDato, 'nuevo', 3],
    [asignar, 'nuevo->prev', 'NULL'],
    [asignar, 'nuevo->next', 'list->head'],
    [asignar, 'list->head->prev', 'nuevo'],
    [asignar, 'list->head', 'nuevo'],
  ],
  2: [
    [crearNodo, 'nuevo'],
    [asignarDato, 'nuevo', 7],
    [asignar, 'nuevo->next', 'list->current->next'],
    [asignar, 'nuevo->prev', 'list->current'],
    [asignar, 'list->current->next->prev', 'nuevo'],
    [asignar, 'list->current->next', 'nuevo'],
  ],
  3: [
    [asignar, 'aux', 'list->current'],
    [asignar, 'list->current->prev->next', 'list->current->next'],
    [asignar, 'list->current->next->prev', 'list->current->prev'],
    [asignar, 'list->current', 'list->current->next'],
    [liberar, 'aux'],
  ],
};

describe('niveles de Listas enlazadas', () => {
  it('hay 4 niveles en orden, en lista doble: 3 del Lab 2 y uno propio con return (MVP-19)', () => {
    expect(NIVELES_LISTAS.map((n) => n.numero)).toEqual([1, 2, 3, 4]);
    expect(NIVELES_LISTAS.map((n) => n.operacion)).toEqual(['pushFront', 'pushCurrent', 'popCurrent', null]);
    for (const nivel of NIVELES_LISTAS) {
      expect(nivel.inicial.doble).toBe(true);
      expect(nivel.enunciado).toBeTruthy();
      // El estado inicial todavía no cumple el objetivo.
      expect(comprobarNivel(nivel, crearEstado(nivel.inicial)).cumple).toBe(false);
    }
  });

  for (const nivel of NIVELES_LISTAS.filter((n) => n.operacion)) {
    it(`nivel ${nivel.numero}: la solución cumple el objetivo y se reconoce como ${nivel.operacion}`, () => {
      const h = jugar(nivel, SOLUCIONES[nivel.numero]);
      expect(comprobarNivel(nivel, final(h))).toEqual({ cumple: true, problemas: [] });
      expect(detectarEnPasos(h)?.id).toBe(nivel.operacion);
    });
  }

  it('nivel 3: sin free hay una fuga y no se cumple', () => {
    const nivel = nivelPorNumero(3);
    const h = jugar(nivel, SOLUCIONES[3].slice(0, -1));
    const { cumple, problemas } = comprobarNivel(nivel, final(h));
    expect(cumple).toBe(false);
    expect(problemas.map((p) => p.tipo)).toContain('FALTA_LIBERAR');
  });

  it('nivel 2: si current se mueve, no se cumple', () => {
    const nivel = nivelPorNumero(2);
    const h = jugar(nivel, [...SOLUCIONES[2], [asignar, 'list->current', 'list->current->next']]);
    expect(comprobarNivel(nivel, final(h)).problemas.map((p) => p.tipo)).toContain('CURRENT_INCORRECTO');
  });

  it('nivel 1: olvidar el prev del antiguo primero no se cumple', () => {
    const nivel = nivelPorNumero(1);
    const pasos = SOLUCIONES[1].filter(([, destino]) => destino !== 'list->head->prev');
    const { problemas } = comprobarNivel(nivel, final(jugar(nivel, pasos)));
    expect(problemas.map((p) => p.tipo)).toContain('PREV_INCORRECTO');
  });

  it('busca niveles, el siguiente y arma los textos del objetivo', () => {
    expect(nivelPorNumero('2').operacion).toBe('pushCurrent');
    expect(nivelPorNumero(9)).toBeUndefined();
    expect(siguienteNivel(nivelPorNumero(1)).numero).toBe(2);
    expect(siguienteNivel(nivelPorNumero(3)).numero).toBe(4);
    expect(siguienteNivel(nivelPorNumero(4))).toBeUndefined();
    expect(operacionDelNivel(nivelPorNumero(4))).toBeNull();
    expect(textoCurrentObjetivo(nivelPorNumero(4))).toBeNull();
    expect(pideRetorno(nivelPorNumero(4))).toBe(true);
    expect(pideRetorno(nivelPorNumero(1))).toBe(false);
    expect(textoObjetivo(nivelPorNumero(2))).toBe('3 → 5 → 7 → 9 → NULL');
    expect(textoCurrentObjetivo(nivelPorNumero(1))).toBe('NULL');
    expect(textoCurrentObjetivo(nivelPorNumero(3))).toBe('el nodo 7');
    expect(operacionDelNivel(nivelPorNumero(3))).toMatchObject({ id: 'popCurrent', paso: 8, funcion: 'popCurrent' });
  });
});

describe('nivel 4 de Listas: Buscar el mayor (variables y return, MVP-19)', () => {
  const nivel = nivelPorNumero(4);
  const paso = (sesion, resultado) => registrar(sesion, resultado);

  it('recorrer con current, guardar el data y retornarlo cumple el objetivo', () => {
    let s = crearSesion(nivel.inicial);
    s = paso(s, asignar(estadoActual(s), 'list->current', 'list->head'));
    s = paso(s, asignar(estadoActual(s), 'list->current', 'list->current->next'));
    const id = estadoActual(s).punteros['list->current'];
    s = paso(s, guardarDato(estadoActual(s), id, NUEVA));
    s = paso(s, retornarInt(estadoActual(s), 'x'));
    expect(lineas(s).slice(-2)).toEqual(['int x = list->current->data;', 'return x;']);
    expect(retornoDe(s)).toMatchObject({ nombre: 'x', valor: 9 });
    expect(comprobarNivel(nivel, estadoActual(s))).toEqual({ cumple: true, problemas: [] });
  });

  it('después de return no se registran más acciones; Deshacer lo quita', () => {
    let s = crearSesion(nivel.inicial);
    s = paso(s, guardarDato(estadoActual(s), estadoActual(s).punteros['list->head'], NUEVA));
    s = paso(s, retornarInt(estadoActual(s), 'x'));
    const antes = lineas(s).length;
    s = paso(s, imprimirInt(estadoActual(s), 'x'));
    expect(lineas(s).length).toBe(antes);
    expect(comprobarNivel(nivel, estadoActual(s)).problemas[0].tipo).toBe('RETORNO_DISTINTO');
    s = deshacer(s);
    expect(retornoDe(s)).toBeNull();
  });

  it('sin return, o cambiando la lista, no se cumple', () => {
    const inicio = crearEstado(nivel.inicial);
    expect(comprobarNivel(nivel, inicio).problemas[0].tipo).toBe('SIN_RETORNO');
    let e = asignarDato(inicio, 'list->head', 9).estado;
    e = guardarDato(e, e.punteros['list->head'], NUEVA).estado;
    e = retornarInt(e, 'x').estado;
    expect(comprobarNivel(nivel, e).problemas.map((p) => p.tipo)).toContain('LISTA_DISTINTA');
  });

  it('guardar data con basura o de un nodo liberado es error', () => {
    let e = crearNodo(crearEstado(nivel.inicial), 'aux').estado;
    expect(guardarDato(e, e.punteros.aux, NUEVA).error.tipo).toBe('COPIA_BASURA');
    e = asignarDato(e, 'aux', 1).estado;
    e = liberar(e, 'aux').estado;
    expect(guardarDato(e, e.punteros.aux, NUEVA).error.tipo).toBe('USO_LIBERADO');
  });
});
