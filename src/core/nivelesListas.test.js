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
} from './nivelesListas.js';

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
  it('hay 3 niveles en orden, en lista doble, con su operación del Lab 2', () => {
    expect(NIVELES_LISTAS.map((n) => n.numero)).toEqual([1, 2, 3]);
    expect(NIVELES_LISTAS.map((n) => n.operacion)).toEqual(['pushFront', 'pushCurrent', 'popCurrent']);
    for (const nivel of NIVELES_LISTAS) {
      expect(nivel.inicial.doble).toBe(true);
      expect(nivel.enunciado).toBeTruthy();
      // El estado inicial todavía no cumple el objetivo.
      expect(comprobarNivel(nivel, crearEstado(nivel.inicial)).cumple).toBe(false);
    }
  });

  for (const nivel of NIVELES_LISTAS) {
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
    expect(siguienteNivel(nivelPorNumero(3))).toBeUndefined();
    expect(textoObjetivo(nivelPorNumero(2))).toBe('3 → 5 → 7 → 9 → NULL');
    expect(textoCurrentObjetivo(nivelPorNumero(1))).toBe('NULL');
    expect(textoCurrentObjetivo(nivelPorNumero(3))).toBe('el nodo 7');
    expect(operacionDelNivel(nivelPorNumero(3))).toMatchObject({ id: 'popCurrent', paso: 8, funcion: 'popCurrent' });
  });
});
