// Varias pilas y colas en Práctica libre (MVP-15 #25). Además de la estructura principal (`pila`
// o `cola`), el estudiante puede agregar hasta 3 auxiliares (`aux1`, `aux2`, `aux3`), cada una
// pila o cola, y mover elementos entre ellas usando solo la interfaz del TDA:
//
//   1 elemento                      push(aux1, pop(pila));
//   k elementos desde arriba        for (int i = 0; i < k; i++) push(aux1, pop(pila));
//   todos, hasta vaciarla           while (!isEmpty(pila)) push(aux1, pop(pila));
//
// (con enqueue / dequeue según el tipo de cada estructura). «Arriba» es el tope en una pila y el
// frente en una cola: el elemento que sale primero. Reglas en DECISIONES.md, sección 4.
//
// Lógica pura (sin DOM). Trabaja sobre una partida con `estructura` (la principal) y
// `auxiliares: [{ nombre, estructura }]`; cada función devuelve { partida, mensaje }, como
// aplicar() en nivelesPilasColas.js. Lo usará también el nivel 4 (MVP-16).
import { TDA, crear, push, pop, enqueue, dequeue, isEmpty } from './pilasColas.js';

/** Máximo de estructuras auxiliares además de la principal. */
export const MAXIMO_AUXILIARES = 3;

const INSERTAR = { [TDA.PILA]: 'push', [TDA.COLA]: 'enqueue' };
const SACAR = { [TDA.PILA]: 'pop', [TDA.COLA]: 'dequeue' };
const FUNCIONES = { push, pop, enqueue, dequeue };

const fmt = (v) => (typeof v === 'string' ? v : String(v));

/** Nombre de la estructura principal en el código C (`pila` o `cola`). */
export const nombrePrincipal = (partida) => partida.estructura.tipo;

/** Todas las estructuras de la partida, la principal primero: [{ nombre, estructura }]. */
export function estructurasDe(partida) {
  return [{ nombre: nombrePrincipal(partida), estructura: partida.estructura }, ...(partida.auxiliares ?? [])];
}

export function estructuraPorNombre(partida, nombre) {
  return estructurasDe(partida).find((e) => e.nombre === nombre)?.estructura ?? null;
}

/** Devuelve la partida con la estructura `nombre` reemplazada. */
function conEstructura(partida, nombre, estructura) {
  if (nombre === nombrePrincipal(partida)) return { ...partida, estructura };
  return { ...partida, auxiliares: partida.auxiliares.map((a) => (a.nombre === nombre ? { ...a, estructura } : a)) };
}

/** Nombres auxN ya usados: los presentes y los declarados en el código (historial). */
function nombresUsados(partida) {
  const usados = new Set((partida.auxiliares ?? []).map((a) => a.nombre));
  for (const h of partida.historial) if (h.operacion === 'crearAuxiliar') usados.add(h.nombre);
  return usados;
}

const sinCambio = (partida, tipo, ...textos) => ({ partida: { ...partida, ultimo: null }, mensaje: { tipo, textos } });

/** Declaración C de una estructura: `Stack * aux1 = createStack();` (sin el punto y coma). */
export const declaracion = (tda, nombre) =>
  tda === TDA.PILA ? `Stack * ${nombre} = createStack()` : `Queue * ${nombre} = createQueue()`;

/**
 * Agrega una pila o cola auxiliar vacía con el primer nombre libre (`aux1`, `aux2`…).
 * Un nombre que ya aparece en el código no se reutiliza (sería declarar dos veces la variable).
 */
export function agregarAuxiliar(partida, tda) {
  const auxiliares = partida.auxiliares ?? [];
  if (auxiliares.length >= MAXIMO_AUXILIARES) {
    return sinCambio(partida, 'error', `Puedes tener hasta ${MAXIMO_AUXILIARES} estructuras auxiliares. Quita una vacía para agregar otra.`);
  }
  const usados = nombresUsados(partida);
  let n = 1;
  while (usados.has(`aux${n}`)) n++;
  const nombre = `aux${n}`;
  const llamada = declaracion(tda, nombre);
  return {
    partida: {
      ...partida,
      auxiliares: [...auxiliares, { nombre, estructura: crear(tda) }],
      historial: [...partida.historial, { operacion: 'crearAuxiliar', nombre, tda, llamada }],
      ultimo: null,
    },
    mensaje: { tipo: 'ok', textos: [`\`${llamada};\` Nueva ${tda} auxiliar, vacía.`] },
  };
}

/**
 * Quita una auxiliar, solo si está vacía. Si nunca se usó, también se borra su declaración del
 * código (y el nombre queda libre); si se usó, la declaración queda, porque el código la nombra.
 */
export function quitarAuxiliar(partida, nombre) {
  const aux = (partida.auxiliares ?? []).find((a) => a.nombre === nombre);
  if (!aux) return sinCambio(partida, 'error', `No hay una estructura llamada \`${nombre}\`.`);
  if (!isEmpty(aux.estructura)) {
    return sinCambio(partida, 'error', `\`${nombre}\` todavía tiene elementos: vacíala antes de quitarla.`);
  }
  const seUso = partida.historial.some((h) => h.operacion === 'mover' && (h.origen === nombre || h.destino === nombre));
  const historial = seUso
    ? partida.historial
    : partida.historial.filter((h) => !(h.operacion === 'crearAuxiliar' && h.nombre === nombre));
  return {
    partida: { ...partida, auxiliares: partida.auxiliares.filter((a) => a.nombre !== nombre), historial, ultimo: null },
    mensaje: { tipo: 'ok', textos: [`Se quitó \`${nombre}\`.`] },
  };
}

/**
 * Código C de un movimiento (sin el punto y coma final).
 * @param {object} m { origen, destino, tdaOrigen, tdaDestino, cantidad, modo: 'uno'|'for'|'while' }
 */
export function codigoMovimiento({ origen, destino, tdaOrigen, tdaDestino, cantidad, modo }) {
  const paso = `${INSERTAR[tdaDestino]}(${destino}, ${SACAR[tdaOrigen]}(${origen}))`;
  if (modo === 'while') return `while (!isEmpty(${origen})) ${paso}`;
  if (modo === 'for') return `for (int i = 0; i < ${cantidad}; i++) ${paso}`;
  return paso;
}

/**
 * Mueve `cantidad` elementos desde arriba de `origen` a `destino`, de a uno (sacar y luego
 * insertar), como lo haría el código C. Si se mueven todos, el código es un while; si son
 * varios pero no todos, un for; si es uno, una sola línea.
 * @param {object} partida
 * @param {{origen: string, destino: string, cantidad?: number}} movimiento
 */
export function mover(partida, { origen, destino, cantidad = 1 }) {
  const desde = estructuraPorNombre(partida, origen);
  const hacia = estructuraPorNombre(partida, destino);
  if (!desde || !hacia) return sinCambio(partida, 'error', 'Elige una estructura de origen y una de destino.');
  if (origen === destino) return sinCambio(partida, 'error', 'El origen y el destino deben ser estructuras distintas.');
  if (!Number.isInteger(cantidad) || cantidad < 1) throw new Error(`Cantidad inválida: ${cantidad}`);

  const sacar = SACAR[desde.tipo];
  const insertar = INSERTAR[hacia.tipo];
  if (isEmpty(desde)) {
    // El error de siempre (pilasColas.js), con el nombre de la estructura del código.
    const nombre = desde.tipo === TDA.PILA ? 'la pila' : 'la cola';
    return sinCambio(
      partida,
      'error',
      `No se puede hacer ${sacar}: ${nombre} \`${origen}\` está vacía. Revisa antes con isEmpty(${origen}).`,
    );
  }
  if (cantidad > desde.elementos.length) {
    return sinCambio(partida, 'error', `\`${origen}\` tiene solo ${desde.elementos.length} elementos: no se pueden mover ${cantidad}.`);
  }

  let estructuraOrigen = desde;
  let estructuraDestino = hacia;
  const valores = [];
  for (let i = 0; i < cantidad; i++) {
    const r = FUNCIONES[sacar](estructuraOrigen);
    const s = FUNCIONES[insertar](estructuraDestino, r.valor);
    if (!s.ok) {
      const mensaje = s.error.mensaje.replace(/^(La pila|La cola)/, `$1 \`${destino}\``);
      return sinCambio(partida, 'error', i ? `${mensaje} Se alcanzaron a mover ${i} de ${cantidad}: no se aplicó nada.` : mensaje);
    }
    estructuraOrigen = r.estructura;
    estructuraDestino = s.estructura;
    valores.push(r.valor);
  }

  // Un solo elemento es una línea, aunque vacíe la estructura; varios hasta vaciarla, un while.
  const modoFinal = cantidad === 1 ? 'uno' : cantidad === desde.elementos.length ? 'while' : 'for';
  const datos = { origen, destino, tdaOrigen: desde.tipo, tdaDestino: hacia.tipo, cantidad, modo: modoFinal };
  const llamada = codigoMovimiento(datos);
  let p = conEstructura(partida, origen, estructuraOrigen);
  p = conEstructura(p, destino, estructuraDestino);
  p = {
    ...p,
    historial: [...partida.historial, { operacion: 'mover', ...datos, valores, llamada }],
    ultimo: { operacion: 'mover', origen, destino, cantidad, valores },
  };
  const que = cantidad === 1 ? `\`${fmt(valores[0])}\`` : `${cantidad} elementos (${valores.map(fmt).join(', ')})`;
  const textos = [`\`${llamada};\` Pasó ${que} de \`${origen}\` a \`${destino}\`.`];
  if (modoFinal === 'for') textos.push(`Repetir ${cantidad} veces la misma operación se escribe con un \`for\`.`);
  if (modoFinal === 'while') textos.push(`Mover hasta vaciar \`${origen}\` se escribe con un \`while\` que pregunta \`isEmpty(${origen})\`.`);
  return { partida: p, mensaje: { tipo: 'ok', textos } };
}
