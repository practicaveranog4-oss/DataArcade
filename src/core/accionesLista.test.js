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
  ERROR_NO_NOMBRABLE,
  SIN_CAMBIO,
} from './accionesLista.js';
import { crearEstado, recorrerLista, ERRORES } from './listaEnlazada.js';

const datos = (estado) => recorrerLista(estado).datos;

describe('nombrar', () => {
  it('usa la expresión más corta y acepta punteros colgantes a nodos liberados', () => {
    let e = crearEstado({ lista: [3, 5] });
    expect(nombrar(e, 'n2')).toBe('head->next');
    e = reasignar(e, { variable: 'aux' }, { nodo: 'n1' }).estado;
    e = reasignar(e, { variable: 'head' }, { nodo: 'n2' }).estado;
    e = liberarObjetivo(e, { variable: 'aux' }).estado;
    expect(nombrar(e, 'n1')).toBe('aux');
  });
});

describe('reasignar (toque-toque)', () => {
  it('variable → nodo', () => {
    const r = reasignar(crearEstado({ lista: [3, 5] }), { variable: 'aux' }, { nodo: 'n2' });
    expect(r.linea).toBe('aux = head->next;');
  });

  it('next de un nodo → NULL', () => {
    const r = reasignar(crearEstado({ lista: [3, 5] }), { nodo: 'n1' }, { nulo: true });
    expect(r.linea).toBe('head->next = NULL;');
  });

  it('puntero → malloc', () => {
    const r = reasignar(crearEstado({ lista: [3] }), { variable: 'nuevo' }, { malloc: true });
    expect(r.linea).toBe('nuevo = (Nodo *) malloc(sizeof(Nodo));');
  });

  it('insertar al inicio solo con toques', () => {
    let e = crearEstado({ lista: [5, 7] });
    const pasos = [];
    let r = reasignar(e, { variable: 'nuevo' }, { malloc: true });
    pasos.push(r.linea);
    const idNuevo = r.nodo;
    r = cambiarDato(r.estado, idNuevo, 3);
    pasos.push(r.linea);
    r = reasignar(r.estado, { nodo: idNuevo }, { nodo: 'n1' });
    pasos.push(r.linea);
    r = reasignar(r.estado, { variable: 'head' }, { nodo: idNuevo });
    pasos.push(r.linea);
    expect(pasos).toEqual([
      'nuevo = (Nodo *) malloc(sizeof(Nodo));',
      'nuevo->dato = 3;',
      'nuevo->next = head;',
      'head = nuevo;',
    ]);
    expect(datos(r.estado)).toEqual([3, 5, 7]);
  });

  it('no permite tocar el next de un nodo perdido ni apuntar a él', () => {
    const e = reasignar(crearEstado({ lista: [3, 5] }), { variable: 'head' }, { nodo: 'n2' }).estado;
    expect(reasignar(e, { nodo: 'n1' }, { nulo: true }).error.tipo).toBe(ERROR_NO_NOMBRABLE);
    expect(reasignar(e, { variable: 'aux' }, { nodo: 'n1' }).error.tipo).toBe(ERROR_NO_NOMBRABLE);
  });

  it('propaga los errores del modelo (uso de nodo liberado)', () => {
    let e = reasignar(crearEstado({ lista: [3, 5] }), { variable: 'aux' }, { nodo: 'n1' }).estado;
    e = reasignar(e, { variable: 'head' }, { nodo: 'n2' }).estado;
    e = liberarObjetivo(e, { nodo: 'n1' }).estado;
    expect(reasignar(e, { nodo: 'n1' }, { nulo: true }).error.tipo).toBe(ERRORES.USO_LIBERADO);
  });
});

describe('asignaciones que no cambian nada', () => {
  it('avisa si el puntero ya vale NULL y no genera línea', () => {
    const r = reasignar(crearEstado({ lista: [3] }), { variable: 'nuevo' }, { nulo: true });
    expect(r.ok).toBe(false);
    expect(r.error.tipo).toBe(SIN_CAMBIO);
    expect(r.error.mensaje).toBe('nuevo ya apunta a NULL: esa asignación no cambia nada, así que no se agregó al código.');
  });

  it('avisa si el puntero ya apunta a ese nodo (variable o next)', () => {
    const e = crearEstado({ lista: [3, 5] });
    expect(reasignar(e, { variable: 'head' }, { nodo: 'n1' }).error.mensaje).toBe(
      'head ya apunta al nodo 3: esa asignación no cambia nada, así que no se agregó al código.',
    );
    expect(reasignar(e, { nodo: 'n1' }, { nodo: 'n2' }).error.tipo).toBe(SIN_CAMBIO);
    expect(reasignar(e, { nodo: 'n2' }, { nulo: true }).error.mensaje).toContain('head->next->next ya apunta a NULL');
  });

  it('avisa si el dato ya tiene ese valor', () => {
    const r = cambiarDato(crearEstado({ lista: [3] }), 'n1', 3);
    expect(r.error).toMatchObject({ tipo: SIN_CAMBIO, mensaje: 'head->dato ya vale 3: no se agregó nada al código.' });
  });

  it('malloc nunca es una asignación sin cambio', () => {
    expect(reasignar(crearEstado(), { variable: 'nuevo' }, { malloc: true }).ok).toBe(true);
  });
});

describe('cambiarDato y liberarObjetivo', () => {
  it('cambia el dato del nodo tocado', () => {
    const r = cambiarDato(crearEstado({ lista: [3, 5] }), 'n2', 8);
    expect(r.linea).toBe('head->next->dato = 8;');
  });

  it('libera tocando un nodo o una variable; doble free se detecta', () => {
    let e = reasignar(crearEstado({ lista: [3, 5] }), { variable: 'aux' }, { nodo: 'n1' }).estado;
    e = reasignar(e, { variable: 'head' }, { nodo: 'n2' }).estado;
    const r = liberarObjetivo(e, { nodo: 'n1' });
    expect(r.linea).toBe('free(aux);');
    expect(liberarObjetivo(r.estado, { variable: 'aux' }).error.tipo).toBe(ERRORES.DOBLE_FREE);
  });

  it('no se puede liberar un nodo perdido', () => {
    const e = reasignar(crearEstado({ lista: [3, 5] }), { variable: 'head' }, { nodo: 'n2' }).estado;
    expect(liberarObjetivo(e, { nodo: 'n1' }).error.tipo).toBe(ERROR_NO_NOMBRABLE);
  });
});

describe('clasificarNodos', () => {
  it('separa lista, fuera de la lista, perdidos y liberados', () => {
    let e = crearEstado({ lista: [3, 5, 7] });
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
    expect(lineas(s)).toEqual(['aux = head->next;', 'head->next = NULL;']);
    s = deshacer(s);
    expect(lineas(s)).toEqual(['aux = head->next;']);
    expect(datos(estadoActual(s))).toEqual([3, 5]);
    s = reiniciar(s);
    expect(lineas(s)).toEqual([]);
  });

  it('una acción con error no se registra', () => {
    const s = crearSesion({ lista: [3] });
    const r = reasignar(estadoActual(s), { variable: 'aux' }, { nulo: true });
    expect(r.ok).toBe(false);
    expect(registrar(s, r)).toBe(s);
  });

  it('deshacer sin pasos no cambia nada', () => {
    const s = crearSesion({ lista: [3] });
    expect(deshacer(s)).toBe(s);
  });
});
