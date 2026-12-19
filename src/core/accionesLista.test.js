import { describe, it, expect } from 'vitest';
import {
  nombrar,
  reasignar,
  cambiarDato,
  liberarObjetivo,
  clasificarNodos,
  crearSesion,
  estadoActual,
  lineas,
  registrar,
  deshacer,
  reiniciar,
  puedeDeshacer,
  bloqueo,
  estaBloqueada,
  ERROR_NO_NOMBRABLE,
  SIN_CAMBIO,
  crearNodoLibre,
  variableLibre,
  MAX_VARIABLES_NUEVO,
} from './accionesLista.js';
import { crearEstado, recorrerLista, compararConObjetivo, ERRORES, nodosPerdidos } from './listaEnlazada.js';
import { detectarEnPasos } from './operacionesTDA.js';
import { nivelPorNumero } from './nivelesListas.js';

const datos = (estado) => recorrerLista(estado).datos;
const HEAD = { variable: 'list->head' };

describe('nombrar', () => {
  it('usa la expresión más corta y acepta punteros colgantes a nodos liberados', () => {
    let e = crearEstado({ lista: [3, 5, 7] });
    expect(nombrar(e, 'n2')).toBe('list->head->next');
    e = reasignar(e, { variable: 'aux' }, { nodo: 'n1' }).estado;
    e = reasignar(e, HEAD, { nodo: 'n2' }).estado;
    e = reasignar(e, { nodo: 'n2', campo: 'prev' }, { nulo: true }).estado;
    e = liberarObjetivo(e, { variable: 'aux' }).estado;
    expect(nombrar(e, 'n1')).toBe('aux');
  });
});

describe('reasignar (toque-toque)', () => {
  it('variable → nodo', () => {
    const r = reasignar(crearEstado({ lista: [3, 5] }), { variable: 'aux' }, { nodo: 'n2' });
    expect(r.linea).toBe('aux = list->tail;');
  });

  it('campo de list → nodo', () => {
    const r = reasignar(crearEstado({ lista: [3, 5, 7] }), { variable: 'list->current' }, { nodo: 'n2' });
    expect(r.linea).toBe('list->current = list->head->next;');
  });

  it('next y prev de un nodo → NULL', () => {
    const e = crearEstado({ lista: [3, 5, 7] });
    expect(reasignar(e, { nodo: 'n2' }, { nulo: true }).linea).toBe('list->head->next->next = NULL;');
    expect(reasignar(e, { nodo: 'n2', campo: 'prev' }, { nulo: true }).linea).toBe('list->head->next->prev = NULL;');
  });

  it('puntero → malloc', () => {
    const r = reasignar(crearEstado({ lista: [3] }), { variable: 'nuevo' }, { malloc: true });
    expect(r.linea).toBe('nuevo = (Node *) malloc(sizeof(Node));');
  });

  it('pushFront solo con toques (lista doble)', () => {
    let r = reasignar(crearEstado({ lista: [5, 7] }), { variable: 'nuevo' }, { malloc: true });
    const idNuevo = r.nodo;
    const pasos = [r.linea];
    const siguiente = (resultado) => {
      r = resultado;
      pasos.push(r.linea);
    };
    siguiente(cambiarDato(r.estado, idNuevo, 3));
    siguiente(reasignar(r.estado, { nodo: idNuevo }, { nodo: 'n1' }));
    siguiente(reasignar(r.estado, { nodo: idNuevo, campo: 'prev' }, { nulo: true }));
    siguiente(reasignar(r.estado, { nodo: 'n1', campo: 'prev' }, { nodo: idNuevo }));
    siguiente(reasignar(r.estado, HEAD, { nodo: idNuevo }));
    expect(pasos).toEqual([
      'nuevo = (Node *) malloc(sizeof(Node));',
      'nuevo->data = 3;',
      'nuevo->next = list->head;',
      'nuevo->prev = NULL;',
      'list->head->prev = nuevo;',
      'list->head = nuevo;',
    ]);
    expect(datos(r.estado)).toEqual([3, 5, 7]);
    expect(compararConObjetivo(r.estado, { lista: [3, 5, 7] }).cumple).toBe(true);
  });

  it('no permite tocar el next de un nodo perdido ni apuntar a él', () => {
    const e = reasignar(crearEstado({ lista: [3, 5], doble: false }), HEAD, { nodo: 'n2' }).estado;
    expect(reasignar(e, { nodo: 'n1' }, { nulo: true }).error.tipo).toBe(ERROR_NO_NOMBRABLE);
    expect(reasignar(e, { variable: 'aux' }, { nodo: 'n1' }).error.tipo).toBe(ERROR_NO_NOMBRABLE);
  });

  it('propaga los errores del modelo (seguir basura, uso de nodo liberado)', () => {
    let e = reasignar(crearEstado({ lista: [3, 5] }), { variable: 'nuevo' }, { malloc: true }).estado;
    expect(reasignar(e, { variable: 'aux' }, { nodo: 'n1' }).ok).toBe(true);
    e = reasignar(e, { variable: 'aux' }, { nodo: 'n1' }).estado;
    e = reasignar(e, HEAD, { nodo: 'n2' }).estado;
    e = reasignar(e, { nodo: 'n2', campo: 'prev' }, { nulo: true }).estado;
    e = liberarObjetivo(e, { nodo: 'n1' }).estado;
    expect(reasignar(e, { nodo: 'n1' }, { nulo: true }).error.tipo).toBe(ERRORES.USO_LIBERADO);
  });
});

describe('asignaciones que no cambian nada', () => {
  it('avisa si el puntero ya vale NULL y no genera línea', () => {
    const r = reasignar(crearEstado({ lista: [3] }), { variable: 'list->current' }, { nulo: true });
    expect(r.ok).toBe(false);
    expect(r.error.tipo).toBe(SIN_CAMBIO);
    expect(r.error.mensaje).toBe('list->current ya apunta a NULL: esa asignación no cambia nada, así que no se agregó al código.');
  });

  it('una variable con basura sí cambia al asignarle NULL', () => {
    expect(reasignar(crearEstado(), { variable: 'aux' }, { nulo: true }).linea).toBe('aux = NULL;');
  });

  it('avisa si el puntero ya apunta a ese nodo (variable, next o prev)', () => {
    const e = crearEstado({ lista: [3, 5] });
    expect(reasignar(e, HEAD, { nodo: 'n1' }).error.mensaje).toBe(
      'list->head ya apunta al nodo 3: esa asignación no cambia nada, así que no se agregó al código.',
    );
    expect(reasignar(e, { nodo: 'n1' }, { nodo: 'n2' }).error.tipo).toBe(SIN_CAMBIO);
    expect(reasignar(e, { nodo: 'n2', campo: 'prev' }, { nodo: 'n1' }).error.tipo).toBe(SIN_CAMBIO);
  });

  it('avisa si el dato ya tiene ese valor', () => {
    const r = cambiarDato(crearEstado({ lista: [3] }), 'n1', 3);
    expect(r.error).toMatchObject({ tipo: SIN_CAMBIO, mensaje: 'list->head->data ya vale 3: no se agregó nada al código.' });
  });

  it('malloc nunca es una asignación sin cambio', () => {
    expect(reasignar(crearEstado(), { variable: 'nuevo' }, { malloc: true }).ok).toBe(true);
  });
});

describe('cambiarDato y liberarObjetivo', () => {
  it('cambia el dato del nodo tocado', () => {
    const r = cambiarDato(crearEstado({ lista: [3, 5, 7] }), 'n2', 8);
    expect(r.linea).toBe('list->head->next->data = 8;');
  });

  it('libera tocando un nodo o una variable; doble free se detecta', () => {
    let e = reasignar(crearEstado({ lista: [3, 5], doble: false }), { variable: 'aux' }, { nodo: 'n1' }).estado;
    e = reasignar(e, HEAD, { nodo: 'n2' }).estado;
    const r = liberarObjetivo(e, { nodo: 'n1' });
    expect(r.linea).toBe('free(aux);');
    expect(liberarObjetivo(r.estado, { variable: 'aux' }).error.tipo).toBe(ERRORES.DOBLE_FREE);
  });

  it('free(NULL) y free de una variable con basura son errores', () => {
    const e = crearEstado();
    expect(liberarObjetivo(e, HEAD).error.tipo).toBe(ERRORES.FREE_NULL);
    expect(liberarObjetivo(e, { variable: 'aux' }).error.tipo).toBe(ERRORES.FREE_BASURA);
  });

  it('no se puede liberar un nodo perdido', () => {
    const e = reasignar(crearEstado({ lista: [3, 5], doble: false }), HEAD, { nodo: 'n2' }).estado;
    expect(liberarObjetivo(e, { nodo: 'n1' }).error.tipo).toBe(ERROR_NO_NOMBRABLE);
  });
});

describe('clasificarNodos', () => {
  it('separa lista, fuera de la lista, perdidos y liberados', () => {
    let e = crearEstado({ lista: [3, 5, 7], doble: false });
    e = reasignar(e, { variable: 'nuevo' }, { malloc: true }).estado; // n4 fuera
    e = reasignar(e, { variable: 'aux' }, { nodo: 'n2' }).estado;
    e = reasignar(e, { nodo: 'n1' }, { nodo: 'n3' }).estado; // 5 sale de la lista, aux lo mantiene
    e = reasignar(e, { variable: 'nuevo' }, { nulo: true }).estado; // n4 perdido
    expect(clasificarNodos(e)).toEqual({ lista: ['n1', 'n3'], fuera: ['n2'], perdidos: ['n4'], liberados: [] });
    e = liberarObjetivo(e, { variable: 'aux' }).estado;
    expect(clasificarNodos(e).liberados).toEqual(['n2']);
  });
});

describe('sesión con deshacer y reiniciar', () => {
  it('registra líneas, deshace y reinicia', () => {
    let s = crearSesion({ lista: [3, 5] });
    expect(puedeDeshacer(s)).toBe(false);
    s = registrar(s, reasignar(estadoActual(s), { variable: 'aux' }, { nodo: 'n2' }));
    s = registrar(s, reasignar(estadoActual(s), { nodo: 'n1' }, { nulo: true }));
    expect(lineas(s)).toEqual(['aux = list->tail;', 'list->head->next = NULL;']);
    s = deshacer(s);
    expect(lineas(s)).toEqual(['aux = list->tail;']);
    expect(datos(estadoActual(s))).toEqual([3, 5]);
    s = reiniciar(s);
    expect(lineas(s)).toEqual([]);
  });

  it('una acción con error no se registra', () => {
    const s = crearSesion({ lista: [3] });
    const r = liberarObjetivo(estadoActual(s), { variable: 'aux' });
    expect(r.ok).toBe(false);
    expect(registrar(s, r)).toBe(s);
  });

  it('deshacer sin pasos no cambia nada', () => {
    const s = crearSesion({ lista: [3] });
    expect(deshacer(s)).toBe(s);
  });
});

describe('bloqueo por fuga de memoria (MVP-12)', () => {
  /** Aplica en la sesión una reasignación hecha sobre el estado actual. */
  const tocar = (sesion, fuente, destino) => registrar(sesion, reasignar(estadoActual(sesion), fuente, destino));

  it('Práctica libre: apenas un nodo queda inaccesible, el tablero se bloquea', () => {
    let s = crearSesion({ lista: [3, 5], doble: false });
    expect(bloqueo(s)).toBeNull();
    s = tocar(s, HEAD, { nodo: 'n2' }); // list->head = list->tail; el nodo 3 se pierde
    const b = bloqueo(s);
    expect(b.nodos).toEqual(['n1']);
    expect(b.mensaje).toContain('El nodo 3 quedó inaccesible');
    expect(b.mensaje).toContain('Usa Deshacer');
    expect(estaBloqueada(s)).toBe(true);
  });

  it('con el tablero bloqueado no se registra ninguna acción ni se puede reiniciar; solo deshacer', () => {
    let s = crearSesion({ lista: [3, 5], doble: false });
    s = tocar(s, HEAD, { nodo: 'n2' });
    const pasos = s.pasos.length;
    const otra = tocar(s, { variable: 'list->current' }, { nodo: 'n2' });
    expect(otra.pasos.length).toBe(pasos);
    expect(reiniciar(s)).toBe(s);
    const deshecha = deshacer(s);
    expect(estaBloqueada(deshecha)).toBe(false);
    expect(datos(estadoActual(deshecha))).toEqual([3, 5]);
    // Desbloqueado, se puede seguir jugando.
    expect(tocar(deshecha, { variable: 'list->current' }, { nodo: 'n2' }).pasos.length).toBe(2);
  });

  it('un nodo guardado en una variable no bloquea (sigue siendo accesible)', () => {
    let s = crearSesion({ lista: [3, 5], doble: false, locales: ['aux'] });
    s = tocar(s, { variable: 'aux' }, { nodo: 'n1' });
    s = tocar(s, HEAD, { nodo: 'n2' });
    expect(bloqueo(s)).toBeNull();
  });

  it('nivel 3: perder el nodo 3 al mover list->head bloquea el tablero', () => {
    const nivel = nivelPorNumero(3);
    let s = crearSesion(nivel.inicial);
    s = tocar(s, { nodo: 'n2', campo: 'prev' }, { nulo: true }); // el 5 deja de apuntar al 3
    expect(bloqueo(s)).toBeNull();
    s = tocar(s, HEAD, { nodo: 'n2' }); // nadie llega al 3
    expect(bloqueo(s).nodos).toEqual(['n1']);
    expect(lineas(s)).toEqual(['list->current->prev = NULL;', 'list->head = list->current;']);
    expect(estaBloqueada(deshacer(s))).toBe(false);
  });

  it('varios nodos perdidos a la vez se nombran en el mensaje', () => {
    let s = crearSesion({ lista: [3, 5, 7], doble: false });
    s = tocar(s, HEAD, { nodo: 'n3' }); // list->head = list->tail; se pierden 3 y 5
    const b = bloqueo(s);
    expect(b.nodos).toEqual(['n1', 'n2']);
    expect(b.mensaje).toContain('Los nodos 3 y 5 quedaron inaccesibles');
  });
});

// ---------------------------------------------------------------------------
// MVP-17: «Crear nodo» del laboratorio (Práctica libre)
// ---------------------------------------------------------------------------

describe('crearNodoLibre (botón «Crear nodo»)', () => {
  const LAB = { locales: ['aux'], lista: [3, 5, 7], doble: true };

  it('la primera vez declara nuevo con malloc y el nodo parte con ? en todos sus campos', () => {
    const r = crearNodoLibre(crearEstado(LAB));
    expect(r.ok).toBe(true);
    expect(r.linea).toBe('Node * nuevo = (Node *) malloc(sizeof(Node));');
    const nodo = r.estado.nodos[r.estado.punteros.nuevo];
    expect(nodo).toMatchObject({ data: '?', next: '?', prev: '?', liberado: false });
    expect(Object.keys(r.estado.punteros)).toEqual(['list->head', 'list->tail', 'list->current', 'aux', 'nuevo']);
  });

  it('si nuevo sostiene un nodo que solo él alcanza, declara nuevo2', () => {
    const e = crearNodoLibre(crearEstado(LAB)).estado;
    const r = crearNodoLibre(e);
    expect(r.linea).toBe('Node * nuevo2 = (Node *) malloc(sizeof(Node));');
    expect(nodosPerdidos(r.estado)).toEqual([]);
  });

  it('reutiliza nuevo (sin declararlo otra vez) si vale NULL o si su nodo ya está en la lista', () => {
    let e = crearNodoLibre(crearEstado(LAB)).estado;
    // nuevo->next = list->head; list->head = nuevo: el nodo queda en la lista.
    e = reasignar(e, { nodo: e.punteros.nuevo, campo: 'next' }, { nodo: 'n1' }).estado;
    e = reasignar(e, HEAD, { nodo: e.punteros.nuevo }).estado;
    expect(variableLibre(e, 'nuevo')).toBe(true);
    const r = crearNodoLibre(e);
    expect(r.linea).toBe('nuevo = (Node *) malloc(sizeof(Node));');
    expect(nodosPerdidos(r.estado)).toEqual([]);

    let conNull = crearNodoLibre(crearEstado({ ...LAB, locales: ['aux', 'nuevo'] })).estado;
    expect(crearNodoLibre(conNull).linea).toBe('Node * nuevo2 = (Node *) malloc(sizeof(Node));');
    conNull = reasignar(crearEstado({ ...LAB, locales: ['aux', 'nuevo'] }), { variable: 'nuevo' }, { nulo: true }).estado;
    expect(crearNodoLibre(conNull).linea).toBe('nuevo = (Node *) malloc(sizeof(Node));');
  });

  it('llega hasta nuevo5 y después explica cómo liberar una variable, sin cambiar nada', () => {
    let e = crearEstado(LAB);
    const creadas = [];
    for (let i = 0; i < MAX_VARIABLES_NUEVO; i++) {
      const r = crearNodoLibre(e);
      creadas.push(r.linea.split(' = ')[0]);
      e = r.estado;
    }
    expect(creadas).toEqual(['Node * nuevo', 'Node * nuevo2', 'Node * nuevo3', 'Node * nuevo4', 'Node * nuevo5']);
    const r = crearNodoLibre(e);
    expect(r.ok).toBe(false);
    expect(r.error.tipo).toBe(SIN_CAMBIO);
    expect(r.estado).toBe(e);
  });

  it('Deshacer quita el nodo y la declaración de la variable', () => {
    let s = crearSesion(LAB);
    s = registrar(s, crearNodoLibre(estadoActual(s)));
    expect(lineas(s)).toEqual(['Node * nuevo = (Node *) malloc(sizeof(Node));']);
    s = deshacer(s);
    expect('nuevo' in estadoActual(s).punteros).toBe(false);
    expect(Object.keys(estadoActual(s).nodos)).toHaveLength(3);
  });

  it('con «Crear nodo» se reconoce un pushFront del Lab 2 (MVP-11 sigue funcionando)', () => {
    let s = crearSesion(LAB);
    const paso = (r) => {
      expect(r.ok).toBe(true);
      s = registrar(s, r);
    };
    paso(crearNodoLibre(estadoActual(s)));
    const id = estadoActual(s).punteros.nuevo;
    paso(cambiarDato(estadoActual(s), id, 1));
    paso(reasignar(estadoActual(s), { nodo: id, campo: 'prev' }, { nulo: true }));
    paso(reasignar(estadoActual(s), { nodo: id, campo: 'next' }, { nodo: 'n1' }));
    paso(reasignar(estadoActual(s), { nodo: 'n1', campo: 'prev' }, { nodo: id }));
    paso(reasignar(estadoActual(s), HEAD, { nodo: id }));
    expect(datos(estadoActual(s))).toEqual([1, 3, 5, 7]);
    expect(detectarEnPasos(s.pasos)?.id).toBe('pushFront');
    expect(lineas(s)).toEqual([
      'Node * nuevo = (Node *) malloc(sizeof(Node));',
      'nuevo->data = 1;',
      'nuevo->prev = NULL;',
      'nuevo->next = list->head;',
      'list->head->prev = nuevo;',
      'list->head = nuevo;',
    ]);
  });

  it('el bloqueo de MVP-12 se mantiene: perder el nodo creado bloquea el tablero', () => {
    let s = crearSesion(LAB);
    s = registrar(s, crearNodoLibre(estadoActual(s)));
    s = registrar(s, reasignar(estadoActual(s), { variable: 'nuevo' }, { nulo: true }));
    expect(estaBloqueada(s)).toBe(true);
    expect(registrar(s, crearNodoLibre(estadoActual(s)))).toBe(s);
  });
});

describe('MVP-18: cortar una flecha (= NULL)', () => {
  const cortar = (sesion, fuente) => registrar(sesion, reasignar(estadoActual(sesion), fuente, { nulo: true }));

  it('se puede cortar cualquier flecha: head, tail, current, next y prev', () => {
    const e = crearEstado({ lista: [3, 5, 7], doble: true, locales: ['aux'] });
    const conCurrent = { ...e, punteros: { ...e.punteros, 'list->current': e.punteros['list->head'] } };
    expect(reasignar(conCurrent, { variable: 'list->head' }, { nulo: true }).linea).toBe('list->head = NULL;');
    expect(reasignar(conCurrent, { variable: 'list->tail' }, { nulo: true }).linea).toBe('list->tail = NULL;');
    expect(reasignar(conCurrent, { variable: 'list->current' }, { nulo: true }).linea).toBe('list->current = NULL;');
    expect(reasignar(e, { nodo: 'n1', campo: 'next' }, { nulo: true }).linea).toBe('list->head->next = NULL;');
    expect(reasignar(e, { nodo: 'n3', campo: 'prev' }, { nulo: true }).linea).toBe('list->tail->prev = NULL;');
  });

  it('el corte se deshace, y si deja un nodo inaccesible bloquea el tablero (MVP-12)', () => {
    let s = crearSesion({ lista: [3, 5, 7], doble: true });
    s = cortar(s, { variable: 'list->tail' });
    expect(bloqueo(s)).toBeFalsy();
    expect(lineas(s).at(-1)).toBe('list->tail = NULL;');
    s = cortar(s, { nodo: 'n1', campo: 'next' });
    expect(bloqueo(s).nodos).toEqual(['n2', 'n3']);
    s = deshacer(s);
    expect(bloqueo(s)).toBeFalsy();
    expect(lineas(s)).toEqual(['list->tail = NULL;']);
  });
});
