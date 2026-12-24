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
// Con variables (MVP-19, 18-12-2026), mover() también acepta una variable como destino u origen,
// siempre de a un elemento. Así se puede poner el mismo elemento en dos pilas, como en copia_pila:
//
//   estructura → variable            int x = pop(aux1);   (o x = pop(aux1); si x ya existe)
//   variable → estructura            push(aux2, x);       (x conserva su valor)
//
// Asignar el tope o el frente a una variable sin sacarlo (MVP-30): int x = top(pila);
//
// Lógica pura (sin DOM). Trabaja sobre una partida con `estructura` (la principal) y
// `auxiliares: [{ nombre, estructura }]`; cada función devuelve { partida, mensaje }, como
// aplicar() en nivelesPilasColas.js. Lo usará también el nivel 4 (MVP-16).
import { TDA, crear, push, pop, top, enqueue, dequeue, front, isEmpty } from './pilasColas.js';
import { crearVariables, asignar, buscarVariable, NUEVA } from './variables.js';

/** Máximo de estructuras auxiliares además de la principal. */
export const MAXIMO_AUXILIARES = 3;

const INSERTAR = { [TDA.PILA]: 'push', [TDA.COLA]: 'enqueue' };
const SACAR = { [TDA.PILA]: 'pop', [TDA.COLA]: 'dequeue' };
const MIRAR = { [TDA.PILA]: 'top', [TDA.COLA]: 'front' };
const FUNCIONES = { push, pop, top, enqueue, dequeue, front };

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
  // También cuenta usarla con variables: int x = pop(aux1); o push(aux1, x);
  const seUso = partida.historial.some((h) => h.origen === nombre || h.destino === nombre);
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

/** ¿`nombre` es una variable de la partida o «+ nueva» (destino al mover, MVP-19)? */
export function esVariableDeMover(partida, nombre) {
  return nombre === NUEVA || Boolean(buscarVariable(partida.variables ?? crearVariables(), nombre));
}

/** Estructura → variable: `int x = pop(aux1);` (un elemento). */
function sacarAVariable(partida, origen, destino) {
  const desde = estructuraPorNombre(partida, origen);
  const sacar = SACAR[desde.tipo];
  if (isEmpty(desde)) {
    const nombre = desde.tipo === TDA.PILA ? 'la pila' : 'la cola';
    return sinCambio(partida, 'error', `No se puede hacer ${sacar}: ${nombre} \`${origen}\` está vacía. Revisa antes con isEmpty(${origen}).`);
  }
  const r = FUNCIONES[sacar](desde);
  const llamada = `${sacar}(${origen})`;
  const a = asignar(partida.variables ?? crearVariables(), destino, r.valor, llamada);
  if (!a.ok) return sinCambio(partida, 'error', a.error.mensaje);
  const p = {
    ...conEstructura(partida, origen, r.estructura),
    variables: a.vars,
    historial: [
      ...partida.historial,
      { operacion: 'sacarAVariable', origen, tdaOrigen: desde.tipo, valor: r.valor, llamada, guardarEn: { nombre: a.nombre, declarada: a.declarada, codigo: a.linea } },
    ],
    ultimo: null,
  };
  return { partida: p, mensaje: { tipo: 'ok', textos: [`\`${a.linea}\` saca \`${fmt(r.valor)}\` de \`${origen}\` y lo guarda en \`${a.nombre}\`.`] } };
}

/** Variable → estructura: `push(aux2, x);` (la variable conserva su valor). */
function insertarVariable(partida, nombre, destino) {
  const variable = buscarVariable(partida.variables ?? crearVariables(), nombre);
  const hacia = estructuraPorNombre(partida, destino);
  const insertar = INSERTAR[hacia.tipo];
  if (!variable.asignada) {
    return sinCambio(partida, 'error', `\`${nombre}\` no tiene valor (basura): primero guarda en ella un elemento.`);
  }
  const s = FUNCIONES[insertar](hacia, variable.valor);
  if (!s.ok) return sinCambio(partida, 'error', s.error.mensaje.replace(/^(La pila|La cola)/, `$1 \`${destino}\``));
  const llamada = `${insertar}(${destino}, ${nombre})`;
  const p = {
    ...conEstructura(partida, destino, s.estructura),
    historial: [...partida.historial, { operacion: 'insertarVariable', destino, tdaDestino: hacia.tipo, nombre, valor: variable.valor, llamada }],
    ultimo: { operacion: insertar, destino, valores: [variable.valor] },
  };
  return {
    partida: p,
    mensaje: { tipo: 'ok', textos: [`\`${llamada};\` pone \`${fmt(variable.valor)}\` en \`${destino}\`; \`${nombre}\` conserva su valor.`] },
  };
}

/** Llamada que mira el elemento de arriba sin sacarlo: `top(pila)` o `front(cola)`. */
export const llamadaMirar = (tda, nombre) => `${MIRAR[tda]}(${nombre})`;

/**
 * Asigna el tope o el frente de `origen` a una variable, sin sacarlo (MVP-30, Práctica libre):
 * `int x = top(pila);`. `destino` es una variable que existe o NUEVA.
 */
export function asignarDesdeArriba(partida, { origen, destino }) {
  const estructura = estructuraPorNombre(partida, origen);
  const llamada = llamadaMirar(estructura.tipo, origen);
  const r = FUNCIONES[MIRAR[estructura.tipo]](estructura);
  if (!r.ok) return sinCambio(partida, 'error', r.error.mensaje);
  const a = asignar(partida.variables ?? crearVariables(), destino, r.valor, llamada);
  if (!a.ok) return sinCambio(partida, 'error', a.error.mensaje);
  return {
    partida: {
      ...partida,
      variables: a.vars,
      historial: [
        ...partida.historial,
        { operacion: 'mirarAVariable', origen, valor: r.valor, llamada, guardarEn: { nombre: a.nombre, declarada: a.declarada, codigo: a.linea } },
      ],
      ultimo: null,
    },
    mensaje: { tipo: 'ok', textos: [`\`${a.linea}\` guarda \`${fmt(r.valor)}\` en \`${a.nombre}\` sin sacarlo de \`${origen}\`.`] },
  };
}

/**
 * Mueve `cantidad` elementos desde arriba de `origen` a `destino`, de a uno (sacar y luego
 * insertar), como lo haría el código C. Si se mueven todos, el código es un while; si son
 * varios pero no todos, un for; si es uno, una sola línea.
 * @param {object} partida
 * @param {{origen: string, destino: string, cantidad?: number}} movimiento
 */
export function mover(partida, { origen, destino, cantidad = 1 }) {
  // Con variables (MVP-19): de una estructura a una variable o de una variable a una estructura.
  const origenVariable = esVariableDeMover(partida, origen) && origen !== NUEVA;
  const destinoVariable = esVariableDeMover(partida, destino);
  if (origenVariable && destinoVariable) return sinCambio(partida, 'error', 'Para mover se necesita al menos una pila o cola: de una variable a una estructura, o al revés.');
  if (destinoVariable && estructuraPorNombre(partida, origen)) return sacarAVariable(partida, origen, destino);
  if (origenVariable && estructuraPorNombre(partida, destino)) return insertarVariable(partida, origen, destino);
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
