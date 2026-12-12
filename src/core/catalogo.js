// Catálogo de minijuegos agrupados en las dos categorías del curso.
// Se define como datos para que agregar un minijuego nuevo sea solo sumar una entrada.
// `ruta` es null cuando el minijuego todavía no está disponible ("Próximamente").
import { RUTAS } from './rutas.js';

export const CATEGORIAS = [
  {
    id: 'estructuras',
    titulo: 'Estructuras',
    descripcion: 'Cómo se guardan los datos en memoria: nodos, punteros y enlaces.',
    minijuegos: [
      { id: 'listas', titulo: 'Listas enlazadas', descripcion: 'Conecta nodos moviendo punteros, como en C. Práctica libre y 3 niveles.', ruta: RUTAS.listas },
      { id: 'hash', titulo: 'Tablas hash', descripcion: 'Funciones hash y colisiones.', ruta: null },
      { id: 'abb', titulo: 'Árboles binarios de búsqueda', descripcion: 'Insertar y buscar en un ABB.', ruta: null },
      { id: 'avl', titulo: 'Árboles AVL', descripcion: 'Rotaciones para mantener el equilibrio.', ruta: null },
      { id: 'grafos', titulo: 'Grafos', descripcion: 'Vértices, aristas y recorridos.', ruta: null },
    ],
  },
  {
    id: 'tdas',
    titulo: 'TDAs',
    descripcion: 'Tipos de datos abstractos: se usan solo a través de sus operaciones.',
    minijuegos: [
      { id: 'pilas-colas', titulo: 'Pilas y colas', descripcion: 'Resuelve problemas con push, pop, enqueue y dequeue.', ruta: RUTAS.pilasColas },
      { id: 'mapas', titulo: 'Mapas', descripcion: 'Pares clave-valor.', ruta: null },
    ],
  },
];

/** Indica si un minijuego ya se puede jugar. */
export function estaDisponible(minijuego) {
  return typeof minijuego.ruta === 'string';
}

/** Busca un minijuego por su ruta (o undefined si no hay ninguno). */
export function minijuegoPorRuta(ruta) {
  for (const categoria of CATEGORIAS) {
    const encontrado = categoria.minijuegos.find((m) => m.ruta === ruta);
    if (encontrado) return encontrado;
  }
  return undefined;
}
