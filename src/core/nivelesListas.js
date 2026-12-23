// Niveles con objetivo del minijuego Listas enlazadas (MVP-06).
// Se definen como datos: para agregar un nivel basta sumar un objeto a NIVELES_LISTAS.
//
// Cada nivel:
//   id, numero, titulo   identificación (el número se usa en la URL: #/listas?nivel=2)
//   operacion            operación del Lab 2 que equivale al nivel (ver ideC.js, OPERACIONES)
//   enunciado            qué debe hacer el estudiante (HTML simple: <code> permitido)
//   pista                ayuda opcional que se muestra al pedirla
//   inicial              estado inicial (lo que recibe crearEstado: lista, current, locales, doble)
//   objetivo             lo que revisa Comprobar (lo que recibe compararConObjetivo: lista, current)
//
// Los tres niveles usan lista doble, como el Lab 2 (DECISIONES.md, sección 3).
import { compararConObjetivo } from './listaEnlazada.js';
import { variablesDe } from './accionesLista.js';
import { OPERACIONES } from './ideC.js';

export const NIVELES_LISTAS = [
  {
    id: 'push-front',
    numero: 1,
    titulo: 'Insertar al inicio',
    operacion: 'pushFront',
    enunciado:
      'Inserta un nodo nuevo con <code>data = 3</code> al <b>comienzo</b> de la lista. <code>list->current</code> no se mueve.',
    pista:
      'Crea el nodo con <code>nuevo = malloc</code>, dale su <code>data</code>, enlaza su <code>next</code> al primer nodo y su <code>prev</code> a <code>NULL</code>. Después actualiza el <code>prev</code> del antiguo primero y <code>list->head</code>.',
    inicial: { lista: [5, 7], current: null, locales: ['nuevo'], doble: true },
    objetivo: { lista: [3, 5, 7], current: null },
  },
  {
    id: 'push-current',
    numero: 2,
    titulo: 'Insertar después de current',
    operacion: 'pushCurrent',
    enunciado:
      'Inserta un nodo con <code>data = 7</code> <b>a continuación de</b> <code>list->current</code> (el nodo 5). <code>list->current</code> debe seguir en el 5.',
    pista:
      'Antes de cambiar <code>list->current->next</code>, enlaza el nodo nuevo: su <code>next</code> al 9 y su <code>prev</code> al 5. Si cambias primero <code>list->current->next</code>, pierdes el camino al 9.',
    inicial: { lista: [3, 5, 9], current: 1, locales: ['nuevo'], doble: true },
    objetivo: { lista: [3, 5, 7, 9], current: 1 },
  },
  {
    id: 'pop-current',
    numero: 3,
    titulo: 'Eliminar current',
    operacion: 'popCurrent',
    enunciado:
      'Elimina el nodo <code>list->current</code> (el 5) <b>sin fugas de memoria</b>: libéralo con <code>free</code> y deja <code>list->current</code> en el nodo siguiente.',
    pista:
      'Guarda el nodo en <code>aux</code> antes de perderlo. Puentea al 3 y al 7 (el <code>next</code> del 3 y el <code>prev</code> del 7), mueve <code>list->current</code> al 7 y al final haz <code>free(aux)</code>.',
    inicial: { lista: [3, 5, 7, 9], current: 1, locales: ['aux'], doble: true },
    objetivo: { lista: [3, 7, 9], current: 1 },
  },
  {
    // Ejercicio propio de DataArcade (MVP-19, 18-12-2026): usa variables y return. No es una
    // función del Lab 2, así que no tiene botón hacia IDE C (DECISIONES.md, sección 6).
    id: 'buscar-mayor',
    numero: 4,
    titulo: 'Buscar el mayor',
    operacion: null,
    etiqueta: 'return',
    enunciado:
      'Busca el dato <b>mayor</b> de la lista, guárdalo en una variable <code>int</code> y termina con <code>return</code>. La lista no debe cambiar.',
    pista:
      'Recorre la lista moviendo <code>list->current</code> desde <code>list->head</code>. Toca el nodo que buscas, abre su <b>data</b> y elige una variable en <b>Asignar a</b>: se escribe <code>int x = list->current->data;</code>. Después toca <b>return</b> junto a la variable.',
    inicial: { lista: [4, 9, 2, 7], current: null, locales: ['aux'], doble: true },
    objetivo: { lista: [4, 9, 2, 7], retorno: 9 },
  },
];

/** Busca un nivel por su número (1, 2, 3...) o undefined. Acepta texto ('2') de la URL. */
export function nivelPorNumero(numero) {
  const n = Number(numero);
  return NIVELES_LISTAS.find((nivel) => nivel.numero === n);
}

/** Nivel siguiente, o undefined si es el último. */
export function siguienteNivel(nivel) {
  return NIVELES_LISTAS.find((n) => n.numero === nivel.numero + 1);
}

/** Operación del Lab 2 del nivel (con su paso y función de IDE C), o null si es un ejercicio propio. */
export function operacionDelNivel(nivel) {
  if (!nivel.operacion) return null;
  return { id: nivel.operacion, ...OPERACIONES[nivel.operacion], doble: nivel.inicial.doble };
}

/** ¿El nivel termina con return (MVP-19)? */
export const pideRetorno = (nivel) => nivel?.objetivo.retorno !== undefined;

/** Texto del objetivo, p. ej. "3 → 5 → 7 → NULL". */
export function textoObjetivo(nivel) {
  const { lista } = nivel.objetivo;
  return lista.length ? `${lista.join(' → ')} → NULL` : 'NULL';
}

/** Texto de a dónde debe quedar list->current en el objetivo (null si el nivel no lo pide). */
export function textoCurrentObjetivo(nivel) {
  const { lista, current } = nivel.objetivo;
  if (current === undefined) return null;
  return current === null ? 'NULL' : `el nodo ${lista[current]}`;
}

/** Revisa si el estado cumple el objetivo del nivel (lista, current, tail, prev, sin fugas). */
export function comprobarNivel(nivel, estado) {
  const resultado = compararConObjetivo(estado, { lista: nivel.objetivo.lista, current: nivel.objetivo.current });
  if (!pideRetorno(nivel)) return resultado;
  // Nivel con return: además de dejar la lista igual, debe retornar el valor pedido.
  const retorno = variablesDe(estado).retorno;
  const problemas = [...resultado.problemas];
  if (!retorno) {
    problemas.unshift({ tipo: 'SIN_RETORNO', mensaje: 'Falta terminar con return: guarda el dato en una variable int y retórnalo.' });
  } else if (retorno.valor !== nivel.objetivo.retorno) {
    problemas.unshift({
      tipo: 'RETORNO_DISTINTO',
      mensaje: `Retornaste ${retorno.valor}, pero el dato mayor de la lista es ${nivel.objetivo.retorno}. Usa Deshacer para corregirlo.`,
    });
  }
  return { cumple: problemas.length === 0, problemas };
}
