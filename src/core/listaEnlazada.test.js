import { describe, it, expect } from 'vitest';
import {
  crearEstado,
  evaluar,
  asignar,
  moverHead,
  moverPuntero,
  asignarNext,
  asignarPrev,
  crearNodo,
  asignarDato,
  liberar,
  nodosPerdidos,
  recorrerLista,
  expresionHacia,
  compararConObjetivo,
  ERRORES,
  AVISOS,
} from './listaEnlazada.js';

/** Aplica una secuencia de pasos y falla la prueba si alguno da error. */
function aplicar(estado, pasos) {
  const lineas = [];
  const avisos = [];
  for (const [operacion, ...argumentos] of pasos) {
    const r = operacion(estado, ...argumentos);
    if (!r.ok) throw new Error(`Paso falló: ${r.error.mensaje}`);
    estado = r.estado;
    lineas.push(r.linea);
    avisos.push(...r.avisos);
  }
  return { estado, lineas, avisos };
}

const datos = (estado) => recorrerLista(estado).datos;

describe('crearEstado', () => {
  it('arma la lista inicial enlazada desde head y deja las demás variables en NULL', () => {
    const e = crearEstado({ lista: [3, 5, 7] });
    expect(datos(e)).toEqual([3, 5, 7]);
    expect(e.punteros).toEqual({ head: 'n1', aux: null, nuevo: null });
    expect(e.nodos.n1.prev).toBeNull();
  });

  it('con doble: true enlaza también prev', () => {
    const e = crearEstado({ lista: [1, 2], doble: true });
    expect(e.nodos.n2.prev).toBe('n1');
  });

  it('lista vacía: head = NULL', () => {
    expect(crearEstado().punteros.head).toBeNull();
  });
});

describe('evaluar expresiones', () => {
  const e = crearEstado({ lista: [3, 5, 7] });

  it('sigue next desde una variable', () => {
    expect(evaluar(e, 'head').valor).toBe('n1');
    expect(evaluar(e, 'head->next->next').valor).toBe('n3');
    expect(evaluar(e, 'head->next->next->next').valor).toBeNull();
    expect(evaluar(e, 'NULL').valor).toBeNull();
  });

  it('error al acceder a través de NULL', () => {
    const r = evaluar(e, 'aux->next');
    expect(r.ok).toBe(false);
    expect(r.error.tipo).toBe(ERRORES.ACCESO_NULL);
    expect(r.error.mensaje).toContain('aux vale NULL');
  });

  it('error con variables no declaradas o expresiones inválidas', () => {
    expect(evaluar(e, 'p').error.tipo).toBe(ERRORES.VARIABLE_DESCONOCIDA);
    expect(evaluar(e, 'head->sig').error.tipo).toBe(ERRORES.EXPRESION_INVALIDA);
    expect(evaluar(e, '').error.tipo).toBe(ERRORES.EXPRESION_INVALIDA);
  });
});

describe('crearNodo (malloc)', () => {
  it('crea un nodo nuevo y genera la línea de C', () => {
    const e = crearEstado({ lista: [5] });
    const r = crearNodo(e, 'nuevo');
    expect(r.ok).toBe(true);
    expect(r.linea).toBe('nuevo = (Nodo *) malloc(sizeof(Nodo));');
    expect(r.estado.nodos[r.nodo]).toMatchObject({ dato: null, next: null, prev: null, liberado: false });
    expect(r.estado.punteros.nuevo).toBe(r.nodo);
  });

  it('no modifica el estado anterior (permite deshacer)', () => {
    const e = crearEstado({ lista: [5] });
    crearNodo(e, 'nuevo');
    expect(e.punteros.nuevo).toBeNull();
    expect(Object.keys(e.nodos)).toEqual(['n1']);
  });

  it('avisa si el malloc pisa el único puntero a un nodo', () => {
    let e = crearNodo(crearEstado(), 'nuevo').estado;
    const r = crearNodo(e, 'nuevo');
    expect(r.avisos[0].tipo).toBe(AVISOS.NODO_PERDIDO);
  });
});

describe('asignarDato', () => {
  it('asigna el dato y genera la línea', () => {
    const e = crearNodo(crearEstado(), 'nuevo').estado;
    const r = asignarDato(e, 'nuevo', 4);
    expect(r.linea).toBe('nuevo->dato = 4;');
    expect(r.estado.nodos[r.estado.punteros.nuevo].dato).toBe(4);
  });

  it('error si el puntero vale NULL o el dato no es entero', () => {
    const e = crearEstado();
    expect(asignarDato(e, 'nuevo', 4).error.tipo).toBe(ERRORES.ACCESO_NULL);
    const conNodo = crearNodo(e, 'nuevo').estado;
    expect(asignarDato(conNodo, 'nuevo', 2.5).error.tipo).toBe(ERRORES.DATO_INVALIDO);
  });
});

describe('asignar punteros', () => {
  it('asignar next: nuevo->next = head;', () => {
    const e = crearNodo(crearEstado({ lista: [5] }), 'nuevo').estado;
    const r = asignarNext(e, 'nuevo', 'head');
    expect(r.linea).toBe('nuevo->next = head;');
    expect(r.estado.nodos[r.estado.punteros.nuevo].next).toBe('n1');
  });

  it('asignar prev: head->prev = nuevo;', () => {
    const e = crearNodo(crearEstado({ lista: [5], doble: true }), 'nuevo').estado;
    const r = asignarPrev(e, 'head', 'nuevo');
    expect(r.linea).toBe('head->prev = nuevo;');
    expect(r.estado.nodos.n1.prev).toBe(r.estado.punteros.nuevo);
  });

  it('mover head y mover un auxiliar', () => {
    const e = crearEstado({ lista: [3, 5, 7] });
    let r = moverPuntero(e, 'aux', 'head->next');
    expect(r.linea).toBe('aux = head->next;');
    r = moverPuntero(r.estado, 'aux', 'aux->next');
    expect(r.estado.punteros.aux).toBe('n3');
    expect(moverHead(r.estado, 'aux').linea).toBe('head = aux;');
  });

  it('asignar NULL', () => {
    const e = crearEstado({ lista: [3, 5] });
    const r = asignar(e, 'head->next', 'NULL');
    expect(r.linea).toBe('head->next = NULL;');
    expect(datos(r.estado)).toEqual([3]);
  });

  it('normaliza espacios en la línea de C', () => {
    const e = crearEstado({ lista: [3, 5] });
    expect(asignar(e, ' aux ', ' head -> next ').linea).toBe('aux = head->next;');
  });

  it('error al escribir en el next de NULL', () => {
    const e = crearEstado({ lista: [3] });
    const r = asignar(e, 'aux->next', 'head');
    expect(r.ok).toBe(false);
    expect(r.error.tipo).toBe(ERRORES.ACCESO_NULL);
    expect(r.estado).toBe(e); // la acción no se aplica
  });

  it('error al asignar a NULL', () => {
    expect(asignar(crearEstado(), 'NULL', 'head').error.tipo).toBe(ERRORES.EXPRESION_INVALIDA);
  });

  it('avisa el nodo perdido: head = head->next sin guardar el primero', () => {
    const e = crearEstado({ lista: [3, 5, 7] });
    const r = moverHead(e, 'head->next');
    expect(r.ok).toBe(true);
    expect(r.avisos).toHaveLength(1);
    expect(r.avisos[0]).toMatchObject({ tipo: AVISOS.NODO_PERDIDO, nodos: ['n1'] });
    expect(r.avisos[0].mensaje).toContain('nodo 3 quedó inalcanzable');
  });

  it('avisa cuando se pierde el resto de la lista', () => {
    const e = crearEstado({ lista: [3, 5, 7] });
    const r = asignar(e, 'head->next', 'NULL');
    expect(r.avisos[0].nodos).toEqual(['n2', 'n3']);
    expect(r.avisos[0].mensaje).toContain('Se perdieron 2 nodos (5, 7)');
  });

  it('no avisa si un auxiliar conserva el nodo', () => {
    let e = moverPuntero(crearEstado({ lista: [3, 5] }), 'aux', 'head').estado;
    expect(moverHead(e, 'head->next').avisos).toEqual([]);
  });
});

describe('liberar (free)', () => {
  it('libera el nodo y genera la línea', () => {
    let e = moverPuntero(crearEstado({ lista: [3, 5] }), 'aux', 'head').estado;
    e = moverHead(e, 'head->next').estado;
    const r = liberar(e, 'aux');
    expect(r.linea).toBe('free(aux);');
    expect(r.estado.nodos.n1.liberado).toBe(true);
    expect(r.avisos).toEqual([]);
  });

  it('error: doble free', () => {
    let e = moverPuntero(crearEstado({ lista: [3, 5] }), 'aux', 'head').estado;
    e = moverHead(e, 'head->next').estado;
    e = liberar(e, 'aux').estado;
    expect(liberar(e, 'aux').error.tipo).toBe(ERRORES.DOBLE_FREE);
  });

  it('error: free de NULL', () => {
    expect(liberar(crearEstado(), 'aux').error.tipo).toBe(ERRORES.FREE_NULL);
  });

  it('error: usar un nodo ya liberado', () => {
    let e = moverPuntero(crearEstado({ lista: [3, 5] }), 'aux', 'head').estado;
    e = liberar(e, 'aux').estado;
    const r = evaluar(e, 'aux->next');
    expect(r.error.tipo).toBe(ERRORES.USO_LIBERADO);
    expect(r.error.nodo).toBe('n1');
    expect(r.error.mensaje).toBe('aux apunta al nodo 3, que ya fue liberado con free: no se puede usar.');
    expect(asignarDato(e, 'aux', 1).error.tipo).toBe(ERRORES.USO_LIBERADO);
    expect(asignar(e, 'aux->next', 'NULL').error.tipo).toBe(ERRORES.USO_LIBERADO);
  });

  it('avisa si se libera un nodo que sigue en la lista y si se pierde lo que venía después', () => {
    const e = crearEstado({ lista: [3, 5, 7] });
    const r = liberar(e, 'head');
    const tipos = r.avisos.map((a) => a.tipo);
    expect(tipos).toContain(AVISOS.LIBERADO_EN_USO);
    expect(tipos).toContain(AVISOS.NODO_PERDIDO); // 5 y 7 ya no son alcanzables
  });
});

describe('expresionHacia', () => {
  it('encuentra la expresión más corta para nombrar un nodo', () => {
    let e = crearEstado({ lista: [3, 5, 7] });
    expect(expresionHacia(e, 'n1')).toBe('head');
    expect(expresionHacia(e, 'n3')).toBe('head->next->next');
    e = moverPuntero(e, 'aux', 'head->next').estado;
    expect(expresionHacia(e, 'n3')).toBe('aux->next');
  });

  it('devuelve null para nodos perdidos o liberados', () => {
    const e = moverHead(crearEstado({ lista: [3, 5] }), 'head->next').estado;
    expect(expresionHacia(e, 'n1')).toBeNull();
  });
});

describe('recorrerLista', () => {
  it('detecta una lista circular', () => {
    const e = asignar(crearEstado({ lista: [1, 2] }), 'head->next->next', 'head').estado;
    expect(recorrerLista(e)).toMatchObject({ datos: [1, 2], circular: true });
  });
});

describe('compararConObjetivo', () => {
  it('cumple cuando la lista coincide y no hay fugas', () => {
    expect(compararConObjetivo(crearEstado({ lista: [1, 2] }), { lista: [1, 2] })).toEqual({ cumple: true, problemas: [] });
  });

  it('explica una lista distinta', () => {
    const r = compararConObjetivo(crearEstado({ lista: [1, 2] }), { lista: [0, 1, 2] });
    expect(r.cumple).toBe(false);
    expect(r.problemas[0].mensaje).toBe('La lista quedó 1 → 2 → NULL, pero el objetivo es 0 → 1 → 2 → NULL.');
  });

  it('reporta fugas de memoria', () => {
    const e = moverHead(crearEstado({ lista: [3, 5] }), 'head->next').estado;
    const r = compararConObjetivo(e, { lista: [5] });
    expect(r.problemas.map((p) => p.tipo)).toEqual([AVISOS.NODO_PERDIDO]);
  });

  it('reporta un nodo sacado de la lista que falta liberar, indicando cómo nombrarlo', () => {
    let e = moverPuntero(crearEstado({ lista: [3, 5] }), 'aux', 'head').estado;
    e = moverHead(e, 'head->next').estado;
    const r = compararConObjetivo(e, { lista: [5] });
    expect(r.problemas[0]).toMatchObject({ tipo: 'FALTA_LIBERAR', nodos: ['n1'] });
    expect(r.problemas[0].mensaje).toContain('free(aux)');
  });

  it('sinFugas: false ignora los nodos sueltos', () => {
    const e = moverHead(crearEstado({ lista: [3, 5] }), 'head->next').estado;
    expect(compararConObjetivo(e, { lista: [5], sinFugas: false }).cumple).toBe(true);
  });

  it('reporta listas circulares y listas que pasan por un nodo liberado', () => {
    const circular = asignar(crearEstado({ lista: [1, 2] }), 'head->next->next', 'head').estado;
    expect(compararConObjetivo(circular, { lista: [1, 2] }).problemas[0].tipo).toBe('LISTA_CIRCULAR');
    const enSiMismo = asignar(crearEstado({ lista: [1] }), 'head->next', 'head').estado;
    expect(compararConObjetivo(enSiMismo, { lista: [1] }).problemas[0].mensaje).toBe(
      'La lista no termina en NULL: el next del nodo 1 apunta a sí mismo.',
    );
    const conLiberado = liberar(crearEstado({ lista: [1] }), 'head').estado;
    expect(compararConObjetivo(conLiberado, { lista: [1] }).problemas[0].tipo).toBe('LISTA_CON_LIBERADO');
  });
});

describe('soluciones de los niveles de MVP-06', () => {
  it('Nivel 1: insertar al inicio', () => {
    const { estado, lineas, avisos } = aplicar(crearEstado({ lista: [5, 7] }), [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 3],
      [asignarNext, 'nuevo', 'head'],
      [moverHead, 'nuevo'],
    ]);
    expect(lineas).toEqual([
      'nuevo = (Nodo *) malloc(sizeof(Nodo));',
      'nuevo->dato = 3;',
      'nuevo->next = head;',
      'head = nuevo;',
    ]);
    expect(avisos).toEqual([]);
    expect(compararConObjetivo(estado, { lista: [3, 5, 7] }).cumple).toBe(true);
  });

  it('Nivel 1 en el orden incorrecto pierde la lista', () => {
    const r = aplicar(crearEstado({ lista: [5, 7] }), [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 3],
      [moverHead, 'nuevo'],
    ]);
    expect(r.avisos[0].mensaje).toContain('Se perdieron 2 nodos (5, 7)');
  });

  it('Nivel 2: insertar después de un nodo dado', () => {
    const { estado } = aplicar(crearEstado({ lista: [3, 5, 9] }), [
      [moverPuntero, 'aux', 'head->next'],
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 7],
      [asignarNext, 'nuevo', 'aux->next'],
      [asignarNext, 'aux', 'nuevo'],
    ]);
    expect(compararConObjetivo(estado, { lista: [3, 5, 7, 9] }).cumple).toBe(true);
  });

  it('Nivel 2 en el orden incorrecto pierde el resto de la lista y deja un ciclo', () => {
    const r = aplicar(crearEstado({ lista: [3, 5, 9] }), [
      [moverPuntero, 'aux', 'head->next'],
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 7],
      [asignarNext, 'aux', 'nuevo'],
      [asignarNext, 'nuevo', 'aux->next'],
    ]);
    expect(r.avisos).toHaveLength(1);
    expect(r.avisos[0].mensaje).toBe('El nodo 9 quedó inalcanzable: ningún puntero llega a él (fuga de memoria).');
    const { problemas } = compararConObjetivo(r.estado, { lista: [3, 5, 7, 9] });
    expect(problemas.map((p) => p.mensaje)).toEqual([
      'La lista no termina en NULL: el next del nodo 7 apunta a sí mismo.',
      'El nodo 9 quedó inalcanzable y sin liberar: es una fuga de memoria.',
    ]);
  });

  it('Nivel 3: eliminar un nodo intermedio sin fugas', () => {
    const variables = ['head', 'aux', 'borrar'];
    const { estado, lineas } = aplicar(crearEstado({ variables, lista: [3, 5, 7] }), [
      [moverPuntero, 'aux', 'head'],
      [moverPuntero, 'borrar', 'aux->next'],
      [asignarNext, 'aux', 'borrar->next'],
      [liberar, 'borrar'],
    ]);
    expect(lineas.at(-1)).toBe('free(borrar);');
    expect(compararConObjetivo(estado, { lista: [3, 7] }).cumple).toBe(true);
    expect(nodosPerdidos(estado)).toEqual([]);
  });
});
