// Conexión con IDE C (https://practicaveranog4-oss.github.io/ide-c-mejorado/): la app
// complementaria donde el estudiante programa en C lo que manipuló en DataArcade.
// Todo lo que depende de IDE C vive aquí, en un solo lugar (ver DECISIONES.md, sección 5).
//
// IDE C abre un lab con ?ej=<id> y, desde el 11-12-2026, una función del Lab 2 con
// ?ej=lab2-lista&funcion=<nombre>. Si el nombre no existe, IDE C abre el lab normal.
// Desde el 18-12-2026, Pilas y colas enlaza al Lab 1 (?ej=lab1-tda), que trae stack.h y queue.h.

export const URL_IDE_C = 'https://practicaveranog4-oss.github.io/ide-c-mejorado/';

export const LABS = {
  pilas: { id: 'lab1-tda', titulo: 'Lab 1', tema: 'uso de listas y pilas' },
  lista: { id: 'lab2-lista', titulo: 'Lab 2', tema: 'lista enlazada' },
  hash: { id: 'lab3-hash', titulo: 'Lab 3', tema: 'tabla hash' },
  arbol: { id: 'lab4-arbol', titulo: 'Lab 4', tema: 'árbol binario de búsqueda' },
};

/**
 * Operaciones del Lab 2 que DataArcade reconoce.
 * paso: el paso del Lab 2 donde se programa (pushBack, popFront y popBack no son pasos:
 * los da el curso y usan pushCurrent o popCurrent, así que se enlazan a esos pasos).
 */
export const OPERACIONES = {
  pushFront: {
    lab: LABS.lista,
    paso: 6,
    funcion: 'pushFront',
    firma: 'void pushFront(List * list, void * data)',
    descripcion: 'insertaste un nodo al comienzo de la lista',
  },
  pushCurrent: {
    lab: LABS.lista,
    paso: 7,
    funcion: 'pushCurrent',
    firma: 'void pushCurrent(List * list, void * data)',
    descripcion: 'insertaste un nodo a continuación de list->current',
  },
  pushBack: {
    lab: LABS.lista,
    paso: 7,
    funcion: 'pushCurrent',
    firma: 'void pushBack(List * list, void * data)',
    descripcion: 'insertaste un nodo al final de la lista',
    nota: 'En el Lab 2, pushBack usa tu pushCurrent (deja current en tail y lo llama).',
  },
  popCurrent: {
    lab: LABS.lista,
    paso: 8,
    funcion: 'popCurrent',
    firma: 'void * popCurrent(List * list)',
    descripcion: 'eliminaste el nodo list->current, lo liberaste y current pasó al siguiente',
  },
  popFront: {
    lab: LABS.lista,
    paso: 8,
    funcion: 'popCurrent',
    firma: 'void * popFront(List * list)',
    descripcion: 'eliminaste el primer nodo de la lista y lo liberaste',
    nota: 'En el Lab 2, popFront usa tu popCurrent.',
  },
  popBack: {
    lab: LABS.lista,
    paso: 8,
    funcion: 'popCurrent',
    firma: 'void * popBack(List * list)',
    descripcion: 'eliminaste el último nodo de la lista y lo liberaste',
    nota: 'En el Lab 2, popBack usa tu popCurrent.',
  },
};

/** Funciones del Lab 2 que IDE C sabe abrir directamente con &funcion=. */
export const FUNCIONES_LAB2 = [
  'createList',
  'firstList',
  'nextList',
  'lastList',
  'prevList',
  'pushFront',
  'pushCurrent',
  'popCurrent',
];

/** URL que abre un lab de IDE C, p. ej. enlaceLab(LABS.lista) → ...?ej=lab2-lista */
export function enlaceLab(lab) {
  return `${URL_IDE_C}?ej=${encodeURIComponent(lab.id)}`;
}

/**
 * URL que abre una función del Lab 2, p. ej. enlaceFuncion('pushFront') →
 * ...?ej=lab2-lista&funcion=pushFront. Si IDE C no tiene esa función, abre solo el lab.
 */
export function enlaceFuncion(funcion) {
  const base = enlaceLab(LABS.lista);
  return FUNCIONES_LAB2.includes(funcion) ? `${base}&funcion=${encodeURIComponent(funcion)}` : base;
}

/** URL del paso de IDE C donde se programa una operación de OPERACIONES (pushBack → pushCurrent...). */
export function enlaceOperacion(op) {
  if (op.lab && op.lab !== LABS.lista) return `${enlaceLab(op.lab)}&funcion=${encodeURIComponent(op.funcion)}`;
  return enlaceFuncion(op.funcion);
}

/**
 * Niveles de Pilas y colas que coinciden con una función del Lab 1 de IDE C («Uso de listas y
 * pilas», revisado el 18-12-2026, solo lectura). Solo se enlaza cuando el ejercicio es el mismo
 * (DECISIONES.md, sección 6): el nivel 3 es parentesisBalanceados. Los niveles 1 (invertir una
 * secuencia), 2 (atender clientes) y 4 (invertir una pila) no tienen una función igual en el Lab 1,
 * así que solo tienen el botón permanente «IDE C - Lab 1».
 * En el Lab 1 la pila se crea con create_stack() y la cola con create_queue(); DataArcade mantiene
 * los nombres aprobados por el profesor (createStack, createQueue, isEmpty): ver sección 7.
 */
export const OPERACIONES_NIVELES_PILAS_COLAS = {
  3: {
    lab: LABS.pilas,
    paso: 5,
    funcion: 'parentesisBalanceados',
    firma: 'int parentesisBalanceados(char * cadena)',
  },
};

/**
 * Funciones del Lab 1 que se reconocen en la Práctica libre de Pilas y colas (DECISIONES.md,
 * sección 4). copia_pila se agregó el 18-12-2026, después de MVP-19: con variables y el push de
 * una variable se puede poner el mismo elemento en dos pilas, como pide el Lab 1.
 */
export const OPERACIONES_LAB1_LIBRE = {
  copia_pila: {
    id: 'copia_pila',
    lab: LABS.pilas,
    paso: 4,
    funcion: 'copia_pila',
    firma: 'void copia_pila(Stack * P1, Stack * P2)',
  },
};

/** Operación del Lab 1 que coincide con un nivel de Pilas y colas, o null si no hay. */
export function operacionNivelPilasColas(numero) {
  return OPERACIONES_NIVELES_PILAS_COLAS[numero] ?? null;
}
