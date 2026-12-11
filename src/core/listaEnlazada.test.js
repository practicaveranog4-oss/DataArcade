import { describe, it, expect } from 'vitest';
import {
  BASURA,
  crearEstado,
  evaluar,
  asignar,
  asignarCampoList,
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
  describirValor,
  ubicarExpresion,
  ERRORES,
  AVISOS,
  PROBLEMAS,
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
const tipos = (resultado) => resultado.problemas.map((p) => p.tipo);

describe('crearEstado', () => {
  it('crea la List con head y tail, y deja las variables locales con basura', () => {
    const e = crearEstado({ lista: [3, 5, 7] });
    expect(datos(e)).toEqual([3, 5, 7]);
    expect(e.punteros).toEqual({
      'list->head': 'n1',
      'list->tail': 'n3',
      'list->current': null,
      nuevo: BASURA,
      aux: BASURA,
    });
  });

  it('lista doble (por omisión): enlaza prev', () => {
    const e = crearEstado({ lista: [1, 2] });
    expect(e.doble).toBe(true);
    expect(e.nodos.n1.prev).toBeNull();
    expect(e.nodos.n2.prev).toBe('n1');
  });

  it('lista simple: sin prev', () => {
    const e = crearEstado({ lista: [1, 2], doble: false });
    expect(e.doble).toBe(false);
    expect(e.nodos.n2.prev).toBeNull();
  });

  it('current según la posición indicada', () => {
    expect(crearEstado({ lista: [1, 2, 3], current: 1 }).punteros['list->current']).toBe('n2');
    expect(() => crearEstado({ lista: [1], current: 3 })).toThrow();
  });

  it('lista vacía: head, tail y current en NULL', () => {
    const e = crearEstado();
    expect([e.punteros['list->head'], e.punteros['list->tail'], e.punteros['list->current']]).toEqual([null, null, null]);
  });

  it('rechaza nombres de variables reservados', () => {
    expect(() => crearEstado({ locales: ['list'] })).toThrow();
    expect(() => crearEstado({ locales: ['1x'] })).toThrow();
  });
});

describe('evaluar expresiones', () => {
  const e = crearEstado({ lista: [3, 5, 7] });

  it('sigue next y prev desde los campos de list', () => {
    expect(evaluar(e, 'list->head').valor).toBe('n1');
    expect(evaluar(e, 'list->head->next->next').valor).toBe('n3');
    expect(evaluar(e, 'list->tail->prev').valor).toBe('n2');
    expect(evaluar(e, 'list->tail->next').valor).toBeNull();
    expect(evaluar(e, 'NULL').valor).toBeNull();
  });

  it('una variable sin inicializar vale basura', () => {
    expect(evaluar(e, 'aux').valor).toBe(BASURA);
  });

  it('error al seguir un puntero NULL', () => {
    const r = evaluar(e, 'list->current->next');
    expect(r.error.tipo).toBe(ERRORES.ACCESO_NULL);
    expect(r.error.mensaje).toContain('list->current vale NULL');
  });

  it('error al seguir un puntero con basura', () => {
    const r = evaluar(e, 'aux->next');
    expect(r.ok).toBe(false);
    expect(r.error.tipo).toBe(ERRORES.ACCESO_BASURA);
    expect(r.error.mensaje).toBe(
      'aux tiene basura (?): no fue inicializado, así que aux->next no se puede usar. Primero asígnale un nodo o NULL.',
    );
  });

  it('error con variables no declaradas o expresiones inválidas', () => {
    expect(evaluar(e, 'p').error.tipo).toBe(ERRORES.VARIABLE_DESCONOCIDA);
    expect(evaluar(e, 'head').error.tipo).toBe(ERRORES.VARIABLE_DESCONOCIDA);
    expect(evaluar(e, 'list').error.tipo).toBe(ERRORES.EXPRESION_INVALIDA);
    expect(evaluar(e, 'list->primero').error.tipo).toBe(ERRORES.EXPRESION_INVALIDA);
    expect(evaluar(e, 'list->head->sig').error.tipo).toBe(ERRORES.EXPRESION_INVALIDA);
    expect(evaluar(e, '').error.tipo).toBe(ERRORES.EXPRESION_INVALIDA);
  });

  it('en lista simple no existe prev', () => {
    const simple = crearEstado({ lista: [1, 2], doble: false });
    expect(evaluar(simple, 'list->tail->prev').error.tipo).toBe(ERRORES.CAMPO_INEXISTENTE);
    expect(asignarPrev(simple, 'list->head', 'NULL').error.tipo).toBe(ERRORES.CAMPO_INEXISTENTE);
  });
});

describe('crearNodo (malloc)', () => {
  it('crea un nodo con data, next y prev en basura, y genera la línea de C', () => {
    const r = crearNodo(crearEstado({ lista: [3] }), 'nuevo');
    expect(r.ok).toBe(true);
    expect(r.linea).toBe('nuevo = (Node *) malloc(sizeof(Node));');
    expect(r.estado.punteros.nuevo).toBe(r.nodo);
    expect(r.estado.nodos[r.nodo]).toMatchObject({ data: BASURA, next: BASURA, prev: BASURA });
  });

  it('en lista simple el nodo no tiene prev', () => {
    const r = crearNodo(crearEstado({ doble: false }), 'nuevo');
    expect(r.estado.nodos[r.nodo]).toMatchObject({ data: BASURA, next: BASURA, prev: null });
  });

  it('no modifica el estado anterior (permite deshacer)', () => {
    const antes = crearEstado({ lista: [3] });
    crearNodo(antes, 'nuevo');
    expect(antes.punteros.nuevo).toBe(BASURA);
    expect(Object.keys(antes.nodos)).toEqual(['n1']);
  });

  it('avisa si el malloc pisa el único puntero a un nodo', () => {
    const { estado } = aplicar(crearEstado(), [[crearNodo, 'nuevo']]);
    const r = crearNodo(estado, 'nuevo');
    expect(r.avisos[0].tipo).toBe(AVISOS.NODO_PERDIDO);
  });

  it('error al hacer malloc sobre el next de un puntero con basura', () => {
    expect(crearNodo(crearEstado(), 'aux->next').error.tipo).toBe(ERRORES.ACCESO_BASURA);
  });
});

describe('asignarDato', () => {
  it('asigna data y genera la línea', () => {
    const { estado, lineas } = aplicar(crearEstado(), [[crearNodo, 'nuevo'], [asignarDato, 'nuevo', 4]]);
    expect(lineas[1]).toBe('nuevo->data = 4;');
    expect(estado.nodos[estado.punteros.nuevo].data).toBe(4);
  });

  it('error si el puntero vale NULL o basura, o si el dato no es entero', () => {
    const e = crearEstado({ lista: [1] });
    expect(asignarDato(e, 'list->current', 2).error.tipo).toBe(ERRORES.ACCESO_NULL);
    expect(asignarDato(e, 'aux', 2).error.tipo).toBe(ERRORES.ACCESO_BASURA);
    expect(asignarDato(e, 'list->head', 2.5).error.tipo).toBe(ERRORES.DATO_INVALIDO);
  });
});

describe('asignar punteros', () => {
  it('asignar next y prev de un nodo nuevo', () => {
    const { lineas, estado } = aplicar(crearEstado({ lista: [5] }), [
      [crearNodo, 'nuevo'],
      [asignarNext, 'nuevo', 'list->head'],
      [asignarPrev, 'list->head', 'nuevo'],
    ]);
    expect(lineas.slice(1)).toEqual(['nuevo->next = list->head;', 'list->head->prev = nuevo;']);
    expect(estado.nodos.n1.prev).toBe(estado.punteros.nuevo);
  });

  it('mover campos de list y variables locales', () => {
    const { estado, lineas } = aplicar(crearEstado({ lista: [3, 5] }), [
      [moverPuntero, 'aux', 'list->head'],
      [asignarCampoList, 'current', 'aux->next'],
      [asignarCampoList, 'head', 'list->current'],
    ]);
    expect(lineas).toEqual(['aux = list->head;', 'list->current = aux->next;', 'list->head = list->current;']);
    expect(estado.punteros['list->head']).toBe('n2');
  });

  it('asignar NULL y normalizar espacios', () => {
    const r = asignar(crearEstado({ lista: [3, 5] }), ' list->head -> next ', '  NULL ');
    expect(r.linea).toBe('list->head->next = NULL;');
  });

  it('error al copiar un valor basura', () => {
    const { estado } = aplicar(crearEstado({ lista: [3] }), [[crearNodo, 'nuevo']]);
    const r = asignar(estado, 'aux', 'nuevo->next');
    expect(r.ok).toBe(false);
    expect(r.error.tipo).toBe(ERRORES.COPIA_BASURA);
    expect(r.error.mensaje).toBe(
      'nuevo->next tiene basura (?): copiarlo a aux no sirve, porque no apunta a ningún nodo. Primero asígnale a nuevo->next un nodo o NULL.',
    );
    expect(asignar(estado, 'list->current', 'aux').error.tipo).toBe(ERRORES.COPIA_BASURA);
  });

  it('error al escribir a través de NULL o basura, y al asignar a NULL', () => {
    const e = crearEstado({ lista: [3] });
    expect(asignar(e, 'list->head->next->next', 'NULL').error.tipo).toBe(ERRORES.ACCESO_NULL);
    expect(asignar(e, 'aux->next', 'NULL').error.tipo).toBe(ERRORES.ACCESO_BASURA);
    expect(asignar(e, 'NULL', 'list->head').error.tipo).toBe(ERRORES.EXPRESION_INVALIDA);
  });

  it('avisa el nodo perdido: list->head = list->head->next sin guardar el primero', () => {
    const r = asignarCampoList(crearEstado({ lista: [3, 5, 7], doble: false }), 'head', 'list->head->next');
    expect(r.ok).toBe(true);
    expect(r.avisos).toEqual([
      { tipo: AVISOS.NODO_PERDIDO, nodos: ['n1'], mensaje: 'El nodo 3 quedó inalcanzable: ningún puntero llega a él (fuga de memoria).' },
    ]);
  });

  it('en lista doble el prev del segundo todavía llega al primero', () => {
    const r = asignarCampoList(crearEstado({ lista: [3, 5, 7] }), 'head', 'list->head->next');
    expect(r.avisos).toEqual([]);
  });
});

describe('liberar (free)', () => {
  it('libera el nodo y genera la línea', () => {
    const { estado, lineas } = aplicar(crearEstado({ lista: [3, 5] }), [
      [moverPuntero, 'aux', 'list->head'],
      [asignarCampoList, 'head', 'aux->next'],
      [asignarPrev, 'list->head', 'NULL'],
      [liberar, 'aux'],
    ]);
    expect(lineas.at(-1)).toBe('free(aux);');
    expect(estado.nodos.n1.liberado).toBe(true);
  });

  it('error pedagógico: free(NULL)', () => {
    const r = liberar(crearEstado(), 'list->head');
    expect(r.error.tipo).toBe(ERRORES.FREE_NULL);
    expect(r.error.mensaje).toBe(
      'list->head vale NULL: free(list->head) intenta liberar un puntero vacío. No hay ningún nodo que liberar.',
    );
  });

  it('error pedagógico: free de un puntero con basura', () => {
    const r = liberar(crearEstado(), 'aux');
    expect(r.error.tipo).toBe(ERRORES.FREE_BASURA);
    expect(r.error.mensaje).toContain('aux tiene basura (?)');
  });

  it('error: doble free y uso de un nodo liberado', () => {
    const { estado } = aplicar(crearEstado({ lista: [3] }), [
      [moverPuntero, 'aux', 'list->head'],
      [asignarCampoList, 'head', 'NULL'],
      [asignarCampoList, 'tail', 'NULL'],
      [liberar, 'aux'],
    ]);
    expect(liberar(estado, 'aux').error.tipo).toBe(ERRORES.DOBLE_FREE);
    expect(asignarDato(estado, 'aux', 1).error.tipo).toBe(ERRORES.USO_LIBERADO);
  });

  it('avisa si se libera un nodo por el que todavía pasa la lista', () => {
    const r = liberar(crearEstado({ lista: [3, 5] }), 'list->head');
    expect(r.ok).toBe(true);
    expect(r.avisos.map((a) => a.tipo)).toContain(AVISOS.LIBERADO_EN_USO);
  });
});

describe('expresionHacia y describirValor', () => {
  it('encuentra la expresión más corta para nombrar un nodo', () => {
    const e = crearEstado({ lista: [3, 5, 7] });
    expect(expresionHacia(e, 'n1')).toBe('list->head');
    expect(expresionHacia(e, 'n2')).toBe('list->head->next');
    expect(expresionHacia(e, 'n3')).toBe('list->tail');
  });

  it('no sigue punteros con basura y devuelve null para nodos perdidos', () => {
    const { estado } = aplicar(crearEstado({ doble: false }), [[crearNodo, 'nuevo'], [crearNodo, 'nuevo']]);
    expect(expresionHacia(estado, 'n1')).toBeNull();
    expect(expresionHacia(estado, 'n2')).toBe('nuevo');
  });

  it('describe NULL, basura y nodos', () => {
    const e = crearEstado({ lista: [3] });
    expect(describirValor(e, null)).toBe('vale NULL');
    expect(describirValor(e, BASURA)).toBe('tiene basura (?)');
    expect(describirValor(e, 'n1')).toBe('apunta al nodo 3');
  });
});

describe('recorrerLista', () => {
  it('detecta una lista circular', () => {
    const { estado } = aplicar(crearEstado({ lista: [1, 2] }), [[asignarNext, 'list->tail', 'list->head']]);
    expect(recorrerLista(estado).circular).toBe(true);
  });

  it('se detiene en un next con basura', () => {
    const { estado } = aplicar(crearEstado({ lista: [1] }), [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 2],
      [asignarNext, 'list->tail', 'nuevo'],
    ]);
    const r = recorrerLista(estado);
    expect(r.datos).toEqual([1, 2]);
    expect(r.basura).toBe(estado.punteros.nuevo);
  });
});

describe('compararConObjetivo', () => {
  it('cumple cuando la lista, tail y prev coinciden y no hay fugas', () => {
    expect(compararConObjetivo(crearEstado({ lista: [1, 2] }), { lista: [1, 2] })).toEqual({ cumple: true, problemas: [] });
  });

  it('explica una lista distinta', () => {
    const r = compararConObjetivo(crearEstado({ lista: [1, 2] }), { lista: [2, 1] });
    expect(r.problemas[0].mensaje).toBe('La lista quedó 1 → 2 → NULL, pero el objetivo es 2 → 1 → NULL.');
  });

  it('reporta una lista que termina en basura', () => {
    const { estado } = aplicar(crearEstado({ lista: [1] }), [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 2],
      [asignarNext, 'list->tail', 'nuevo'],
    ]);
    const r = compararConObjetivo(estado, { lista: [1, 2] });
    expect(r.problemas[0]).toMatchObject({
      tipo: PROBLEMAS.LISTA_CON_BASURA,
      mensaje: 'La lista no termina en NULL: el next del nodo 2 tiene basura (?). Asígnale NULL o el nodo que corresponde.',
    });
  });

  it('revisa list->tail', () => {
    const { estado } = aplicar(crearEstado({ lista: [1, 2] }), [[asignarCampoList, 'tail', 'list->head']]);
    const r = compararConObjetivo(estado, { lista: [1, 2] });
    expect(r.problemas).toEqual([
      {
        tipo: PROBLEMAS.TAIL_INCORRECTO,
        nodos: ['n1'],
        mensaje: 'list->tail debe apuntar al último nodo (el nodo 2), pero apunta al nodo 1.',
      },
    ]);
  });

  it('revisa los prev en lista doble (y no en simple)', () => {
    const { estado } = aplicar(crearEstado({ lista: [1, 2] }), [[asignarPrev, 'list->tail', 'NULL']]);
    expect(compararConObjetivo(estado, { lista: [1, 2] }).problemas[0].mensaje).toBe(
      'El prev del nodo 2 debe apuntar al nodo 1, pero vale NULL.',
    );
    const { estado: primero } = aplicar(crearEstado({ lista: [1, 2] }), [[asignarPrev, 'list->head', 'list->tail']]);
    expect(compararConObjetivo(primero, { lista: [1, 2] }).problemas[0].mensaje).toBe(
      'El nodo 1 es el primero, así que su prev debe valer NULL, pero apunta al nodo 2.',
    );
  });

  it('revisa list->current solo si el objetivo lo indica', () => {
    const e = crearEstado({ lista: [1, 2, 3], current: 0 });
    expect(compararConObjetivo(e, { lista: [1, 2, 3] }).cumple).toBe(true);
    expect(compararConObjetivo(e, { lista: [1, 2, 3], current: 0 }).cumple).toBe(true);
    expect(compararConObjetivo(e, { lista: [1, 2, 3], current: 2 }).problemas[0].mensaje).toBe(
      'list->current debe apuntar al nodo 3, pero apunta al nodo 1.',
    );
    expect(tipos(compararConObjetivo(e, { lista: [1, 2, 3], current: null }))).toEqual([PROBLEMAS.CURRENT_INCORRECTO]);
  });

  it('reporta fugas y nodos sacados de la lista que falta liberar', () => {
    const { estado } = aplicar(crearEstado({ lista: [1, 2], doble: false }), [
      [moverPuntero, 'aux', 'list->head'],
      [asignarCampoList, 'head', 'aux->next'],
      [crearNodo, 'nuevo'],
      [crearNodo, 'nuevo'],
    ]);
    const r = compararConObjetivo(estado, { lista: [2] });
    expect(r.problemas.map((p) => p.mensaje)).toEqual([
      'El nodo ? quedó inalcanzable y sin liberar: es una fuga de memoria.',
      'El nodo 1 ya no está en la lista, pero falta liberarlo con free(aux).',
      'El nodo ? ya no está en la lista, pero falta liberarlo con free(nuevo).',
    ]);
    expect(compararConObjetivo(estado, { lista: [2], sinFugas: false }).cumple).toBe(true);
  });

  it('reporta listas circulares y listas que pasan por un nodo liberado', () => {
    const { estado: circular } = aplicar(crearEstado({ lista: [1] }), [[asignarNext, 'list->head', 'list->head']]);
    expect(tipos(compararConObjetivo(circular, { lista: [1] }))).toEqual([PROBLEMAS.LISTA_CIRCULAR]);
    const conLiberado = liberar(crearEstado({ lista: [1] }), 'list->head').estado;
    expect(tipos(compararConObjetivo(conLiberado, { lista: [1] }))).toEqual([PROBLEMAS.LISTA_CON_LIBERADO]);
  });
});

describe('soluciones de los niveles de MVP-06 (lista doble, como el Lab 2)', () => {
  it('Nivel 1 · pushFront', () => {
    const { estado, lineas, avisos } = aplicar(crearEstado({ lista: [5, 7] }), [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 3],
      [asignarNext, 'nuevo', 'list->head'],
      [asignarPrev, 'nuevo', 'NULL'],
      [asignarPrev, 'list->head', 'nuevo'],
      [asignarCampoList, 'head', 'nuevo'],
    ]);
    expect(lineas).toEqual([
      'nuevo = (Node *) malloc(sizeof(Node));',
      'nuevo->data = 3;',
      'nuevo->next = list->head;',
      'nuevo->prev = NULL;',
      'list->head->prev = nuevo;',
      'list->head = nuevo;',
    ]);
    expect(avisos).toEqual([]);
    expect(compararConObjetivo(estado, { lista: [3, 5, 7] }).cumple).toBe(true);
  });

  it('Nivel 1 sin asignar nuevo->prev: el prev queda con basura', () => {
    const { estado } = aplicar(crearEstado({ lista: [5, 7] }), [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 3],
      [asignarNext, 'nuevo', 'list->head'],
      [asignarPrev, 'list->head', 'nuevo'],
      [asignarCampoList, 'head', 'nuevo'],
    ]);
    expect(compararConObjetivo(estado, { lista: [3, 5, 7] }).problemas.map((p) => p.mensaje)).toEqual([
      'El nodo 3 es el primero, así que su prev debe valer NULL, pero tiene basura (?).',
    ]);
  });

  it('Nivel 2 · pushCurrent (insertar después de list->current)', () => {
    const { estado } = aplicar(crearEstado({ lista: [3, 5, 9], current: 1 }), [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 7],
      [asignarNext, 'nuevo', 'list->current->next'],
      [asignarPrev, 'nuevo', 'list->current'],
      [asignarPrev, 'list->current->next', 'nuevo'],
      [asignarNext, 'list->current', 'nuevo'],
    ]);
    expect(compararConObjetivo(estado, { lista: [3, 5, 7, 9], current: 1 }).cumple).toBe(true);
  });

  it('Nivel 2 en el orden incorrecto deja un ciclo', () => {
    const r = aplicar(crearEstado({ lista: [3, 5, 9], current: 1 }), [
      [crearNodo, 'nuevo'],
      [asignarDato, 'nuevo', 7],
      [asignarNext, 'list->current', 'nuevo'],
      [asignarNext, 'nuevo', 'list->current->next'],
    ]);
    expect(compararConObjetivo(r.estado, { lista: [3, 5, 7, 9] }).problemas[0].mensaje).toBe(
      'La lista no termina en NULL: el next del nodo 7 apunta a sí mismo.',
    );
  });

  it('Nivel 3 · popCurrent (eliminar un nodo intermedio sin fugas)', () => {
    const { estado, lineas } = aplicar(crearEstado({ lista: [3, 5, 7], current: 1 }), [
      [moverPuntero, 'aux', 'list->current'],
      [asignarNext, 'aux->prev', 'aux->next'],
      [asignarPrev, 'aux->next', 'aux->prev'],
      [asignarCampoList, 'current', 'aux->next'],
      [liberar, 'aux'],
    ]);
    expect(lineas).toEqual([
      'aux = list->current;',
      'aux->prev->next = aux->next;',
      'aux->next->prev = aux->prev;',
      'list->current = aux->next;',
      'free(aux);',
    ]);
    expect(compararConObjetivo(estado, { lista: [3, 7], current: 1 }).cumple).toBe(true);
    expect(nodosPerdidos(estado)).toEqual([]);
  });
});

describe('ubicarExpresion', () => {
  it('ubica variables, campos de list y campos de nodos', () => {
    const e = crearEstado({ lista: [3, 5] });
    expect(ubicarExpresion(e, 'aux')).toEqual({ variable: 'aux' });
    expect(ubicarExpresion(e, 'list->tail')).toEqual({ variable: 'list->tail' });
    expect(ubicarExpresion(e, 'list->head->next')).toEqual({ nodo: 'n1', campo: 'next' });
    expect(ubicarExpresion(e, 'list->tail->prev')).toEqual({ nodo: 'n2', campo: 'prev' });
  });

  it('devuelve null si no se puede ubicar', () => {
    const e = crearEstado({ lista: [3] });
    expect(ubicarExpresion(e, 'NULL')).toBeNull();
    expect(ubicarExpresion(e, 'x->next')).toBeNull();
    expect(ubicarExpresion(e, 'aux->next')).toBeNull();
    expect(ubicarExpresion(e, 'no válida')).toBeNull();
  });

  it('los errores del modelo traen la expresión con problema', () => {
    const { estado } = aplicar(crearEstado({ lista: [3] }), [[crearNodo, 'nuevo']]);
    const r = asignar(estado, 'aux', 'nuevo->next');
    expect(ubicarExpresion(estado, r.error.expresion)).toEqual({ nodo: estado.punteros.nuevo, campo: 'next' });
  });
});

describe('compararConObjetivo sin lista (práctica libre)', () => {
  it('reporta un data con basura dentro de la lista', () => {
    const { estado } = aplicar(crearEstado({ lista: [5] }), [
      [crearNodo, 'nuevo'],
      [asignarNext, 'nuevo', 'list->head'],
      [asignarPrev, 'nuevo', 'NULL'],
      [asignarPrev, 'list->head', 'nuevo'],
      [asignarCampoList, 'head', 'nuevo'],
    ]);
    expect(compararConObjetivo(estado).problemas.map((p) => p.mensaje)).toEqual([
      'El data del nodo en la posición 1 de la lista tiene basura (?): asígnale un valor.',
    ]);
  });

  it('solo revisa que la memoria esté sana', () => {
    expect(compararConObjetivo(crearEstado({ lista: [3, 5] })).cumple).toBe(true);
    const { estado } = aplicar(crearEstado({ lista: [3, 5] }), [[crearNodo, 'nuevo']]);
    expect(tipos(compararConObjetivo(estado))).toEqual([PROBLEMAS.FALTA_LIBERAR]);
    const { estado: sinTail } = aplicar(crearEstado({ lista: [3, 5] }), [[asignarCampoList, 'tail', 'NULL']]);
    expect(tipos(compararConObjetivo(sinTail))).toEqual([PROBLEMAS.TAIL_INCORRECTO]);
  });
});
