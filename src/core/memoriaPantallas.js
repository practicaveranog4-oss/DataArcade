// Memoria de pantallas (MVP-26): guarda cómo quedó cada pantalla de juego para recuperarla al volver.
//
// Dura la visita: vive en memoria y se pierde al recargar. Guardar entre visitas los niveles
// completados es EXTRA-03 (#11), no esto (DECISIONES.md, sección 6).
//
// Cada pantalla ('listas/libre', 'pilas-colas/nivel-2'…) puede tener variantes, que se guardan por
// separado: lista doble / simple y Pila / Cola en Práctica libre. Al volver se abre la última usada.
// La foto es lo que cada vista necesite; como el estado de juego es inmutable, no hace falta copiarlo.

const UNICA = 'unica';

/** Nombre de la pantalla de un minijuego: su Práctica libre o uno de sus niveles. */
export const nombrePantalla = (minijuego, numeroNivel = null) =>
  `${minijuego}/${numeroNivel === null ? 'libre' : `nivel-${numeroNivel}`}`;

export function crearMemoria() {
  const pantallas = new Map(); // nombre → { ultima, fotos: Map(variante → foto) }

  return {
    guardar(pantalla, foto, variante = UNICA) {
      const guardada = pantallas.get(pantalla) ?? { fotos: new Map() };
      guardada.ultima = variante;
      guardada.fotos.set(variante, foto);
      pantallas.set(pantalla, guardada);
    },
    /** La foto guardada, o null si esa pantalla (o variante) no se ha usado en la visita. */
    leer(pantalla, variante = UNICA) {
      return pantallas.get(pantalla)?.fotos.get(variante) ?? null;
    },
    /** Última variante usada en la pantalla, o null. */
    ultimaVariante(pantalla) {
      return pantallas.get(pantalla)?.ultima ?? null;
    },
  };
}
