// Niveles del minijuego Pilas y colas (MVP-07) y la lógica de una partida.
// Los niveles son datos: para agregar uno basta sumar un objeto a NIVELES_PILAS_COLAS.
//
// Hay dos tipos de nivel:
//   'traspaso'   los elementos de `entrada` pasan por la pila o la cola hacia `salida`.
//                push/enqueue toma el siguiente de la entrada; pop/dequeue lo deja en la salida.
//                Se gana cuando la salida es igual a `objetivo`.
//   'parentesis' se procesa una expresión símbolo a símbolo: los de apertura se apilan con push;
//                cada cierre se compara con top y se saca con pop. Al final el estudiante decide
//                si la expresión está balanceada.
// Además, la Práctica libre (crearPartidaLibre) usa la pila o la cola sin objetivo:
// push/enqueue reciben el valor que escribe el estudiante (o uno generado por la vista).
//
// Lógica pura (sin DOM): aplicar(partida, operacion) devuelve { partida, mensaje }.
// mensaje: { tipo: 'ok'|'info'|'aviso'|'error'|'exito', textos: string[] }; los textos marcan
// el código entre `comillas invertidas`.
import {
  TDA,
  crear,
  push,
  pop,
  top,
  enqueue,
  dequeue,
  front,
  consultarVacia,
  isEmpty,
} from './pilasColas.js';

export const NIVELES_PILAS_COLAS = [
  {
    numero: 1,
    tipo: 'traspaso',
    tda: TDA.PILA,
    titulo: 'Invertir una secuencia',
    enunciado: 'Usa la pila para que la secuencia salga al revés.',
    entrada: [1, 2, 3, 4],
    objetivo: [4, 3, 2, 1],
    capacidad: null,
    etiquetaEntrada: 'Entrada',
    etiquetaSalida: 'Salida',
  },
  {
    numero: 2,
    tipo: 'traspaso',
    tda: TDA.COLA,
    titulo: 'Atender clientes',
    enunciado:
      'Los clientes llegan a la caja. Hazlos entrar a la fila con `enqueue` y atiéndelos con `dequeue`. En la fila caben solo 3 personas.',
    entrada: ['Ana', 'Beto', 'Caro', 'Dani', 'Eli'],
    objetivo: ['Ana', 'Beto', 'Caro', 'Dani', 'Eli'],
    capacidad: 3,
    etiquetaEntrada: 'Van llegando',
    etiquetaSalida: 'Atendidos',
  },
  {
    numero: 3,
    tipo: 'parentesis',
    tda: TDA.PILA,
    titulo: 'Paréntesis balanceados',
    enunciado:
      'Procesa la expresión símbolo a símbolo: cada apertura `(`, `[`, `{` va a la pila con `push`; cada cierre se compara con `top` y se saca con `pop`. Decide si está balanceada al terminar, o apenas un cierre no coincida con el tope.',
    expresiones: ['({[]})', '([)]'],
  },
];

const PAREJAS = { ')': '(', ']': '[', '}': '{' };
export const esApertura = (s) => Object.values(PAREJAS).includes(s);
export const esCierre = (s) => s in PAREJAS;

export function nivelPilasColasPorNumero(numero) {
  const n = Number(numero);
  return NIVELES_PILAS_COLAS.find((nivel) => nivel.numero === n);
}

export function siguienteNivelPilasColas(nivel) {
  return NIVELES_PILAS_COLAS.find((n) => n.numero === nivel.numero + 1);
}

/** Largo máximo de un valor escrito en Práctica libre (para que quepa en la ficha). */
export const LARGO_MAXIMO_VALOR = 6;

/** Crea una partida de Práctica libre con una pila o una cola vacía, sin objetivo. */
export function crearPartidaLibre(tda) {
  return { nivel: { tipo: 'libre', tda }, estructura: crear(tda), historial: [], terminado: false, ultimo: null };
}

/**
 * Normaliza un valor escrito por el estudiante: sin espacios a los lados; los enteros se
 * guardan como número. Devuelve null si está vacío o es demasiado largo.
 */
export function normalizarValor(texto) {
  const limpio = String(texto ?? '').trim();
  if (!limpio || limpio.length > LARGO_MAXIMO_VALOR) return null;
  return /^-?\d+$/.test(limpio) ? Number(limpio) : limpio;
}

/** Crea la partida inicial de un nivel. */
export function crearPartida(nivel) {
  const base = { nivel, historial: [], terminado: false, ultimo: null };
  if (nivel.tipo === 'parentesis') {
    return { ...base, estructura: crear(nivel.tda), ronda: 0, indice: 0, conflicto: null };
  }
  return {
    ...base,
    estructura: crear(nivel.tda, { capacidad: nivel.capacidad }),
    entrada: [...nivel.entrada],
    salida: [],
  };
}

/** Expresión de la ronda actual (nivel de paréntesis). */
export const expresionActual = (partida) => partida.nivel.expresiones[partida.ronda];
/** Símbolo que toca procesar, o undefined si ya se procesaron todos. */
export const simboloActual = (partida) => expresionActual(partida)?.[partida.indice];

const fmt = (v) => (typeof v === 'string' ? v : String(v));
const lista = (xs) => xs.map(fmt).join(', ');

/** Une una operación exitosa del TDA a la partida (historial, estructura, último cambio). */
function registrar(partida, resultado, operacion, cambios = {}) {
  return {
    ...partida,
    ...cambios,
    estructura: resultado.estructura,
    historial: [...partida.historial, { llamada: resultado.llamada, valor: resultado.valor }],
    ultimo: { operacion, valor: resultado.valor },
  };
}

const sinCambio = (partida, tipo, ...textos) => ({ partida: { ...partida, ultimo: null }, mensaje: { tipo, textos } });

function consultar(partida, operacion) {
  const funciones = { top, front, isEmpty: consultarVacia };
  const r = funciones[operacion](partida.estructura);
  if (!r.ok) return sinCambio(partida, 'error', r.error.mensaje);
  const p = registrar(partida, r, operacion);
  p.ultimo = null; // consultar no mueve elementos
  const nombre = partida.estructura.tipo === TDA.PILA ? 'la pila' : 'la cola';
  const texto =
    operacion === 'isEmpty'
      ? `\`isEmpty(${partida.estructura.tipo})\` devuelve \`${r.valor}\`: ${nombre} ${r.valor ? 'está vacía' : 'tiene elementos'}.`
      : `\`${r.llamada}\` devuelve \`${fmt(r.valor)}\` sin sacarlo de ${nombre}.`;
  return { partida: p, mensaje: { tipo: 'info', textos: [texto] } };
}

// ---------------------------------------------------------------------------
// Nivel de traspaso (invertir, atender clientes)
// ---------------------------------------------------------------------------

function resultadoTraspaso(partida) {
  const { nivel, salida } = partida;
  const logrado = salida.every((v, i) => v === nivel.objetivo[i]);
  if (logrado) {
    const explicacion =
      nivel.tda === TDA.PILA
        ? 'La pila devuelve primero lo último que entró (LIFO): por eso invierte la secuencia.'
        : 'La cola atiende en el mismo orden de llegada (FIFO): nadie se salta la fila.';
    return { ...partida, terminado: true, logrado: true, explicacion };
  }
  return { ...partida, terminado: true, logrado: false };
}

function aplicarTraspaso(partida, operacion) {
  const { nivel } = partida;
  const insertar = { push, enqueue }[operacion];
  const sacar = { pop, dequeue }[operacion];

  if (insertar) {
    if (!partida.entrada.length) return sinCambio(partida, 'info', 'Ya no quedan elementos por entrar.');
    const valor = partida.entrada[0];
    const r = insertar(partida.estructura, valor);
    if (!r.ok) return sinCambio(partida, 'error', r.error.mensaje);
    return { partida: registrar(partida, r, operacion, { entrada: partida.entrada.slice(1) }), mensaje: { tipo: 'ok', textos: [`\`${r.llamada};\``] } };
  }

  if (sacar) {
    const r = sacar(partida.estructura);
    if (!r.ok) return sinCambio(partida, 'error', r.error.mensaje);
    const salida = [...partida.salida, r.valor];
    let p = registrar(partida, r, operacion, { salida });
    const posicion = salida.length - 1;
    const textos = [`\`${r.llamada}\` devuelve \`${fmt(r.valor)}\`.`];
    let tipo = 'ok';
    if (r.valor !== nivel.objetivo[posicion]) {
      tipo = 'aviso';
      textos.push(
        `En la posición ${posicion + 1} de ${nivel.etiquetaSalida.toLowerCase()} debía ir ${fmt(nivel.objetivo[posicion])}. Usa Deshacer o Reiniciar para intentarlo de nuevo.`,
      );
    }
    if (salida.length === nivel.objetivo.length) {
      p = resultadoTraspaso(p);
      if (p.logrado) {
        return { partida: p, mensaje: { tipo: 'exito', titulo: `¡Nivel ${nivel.numero} superado!`, textos: [`${nivel.etiquetaSalida}: ${lista(salida)}.`, p.explicacion] } };
      }
      return {
        partida: p,
        mensaje: { tipo: 'error', textos: [`${nivel.etiquetaSalida}: ${lista(salida)}, pero el objetivo era ${lista(nivel.objetivo)}.`, 'Usa Deshacer o Reiniciar para intentarlo de nuevo.'] },
      };
    }
    return { partida: p, mensaje: { tipo, textos } };
  }
  return consultar(partida, operacion);
}

// ---------------------------------------------------------------------------
// Nivel de paréntesis balanceados
// ---------------------------------------------------------------------------

function aplicarParentesis(partida, operacion) {
  const simbolo = simboloActual(partida);

  if (operacion === 'push') {
    if (simbolo === undefined) return sinCambio(partida, 'info', 'Ya procesaste todos los símbolos: decide si la expresión está balanceada.');
    if (partida.conflicto) return sinCambio(partida, 'info', 'Ya encontraste un problema en la expresión: decide si está balanceada.');
    if (esCierre(simbolo)) {
      return sinCambio(partida, 'error', `\`${simbolo}\` es un cierre: los cierres no se apilan. Compáralo con \`top(pila)\` y sácalo con \`pop(pila)\`.`);
    }
    const r = push(partida.estructura, simbolo);
    return {
      partida: registrar(partida, r, operacion, { indice: partida.indice + 1 }),
      mensaje: { tipo: 'ok', textos: [`\`${r.llamada};\` La apertura queda esperando su cierre.`] },
    };
  }

  if (operacion === 'pop') {
    if (partida.conflicto) return sinCambio(partida, 'info', 'Ya encontraste un problema en la expresión: decide si está balanceada.');
    if (simbolo !== undefined && esApertura(simbolo)) {
      return sinCambio(partida, 'error', `\`${simbolo}\` es una apertura: va a la pila con \`push(pila, "${simbolo}")\`.`);
    }
    const r = pop(partida.estructura);
    if (!r.ok) {
      const extra = simbolo !== undefined ? ' Si llega un cierre y la pila está vacía, ese cierre no tiene pareja.' : '';
      return sinCambio(partida, 'error', r.error.mensaje + extra);
    }
    if (simbolo === undefined) {
      return { partida: registrar(partida, r, operacion), mensaje: { tipo: 'ok', textos: [`\`${r.llamada}\` devuelve \`${r.valor}\`.`] } };
    }
    if (PAREJAS[simbolo] === r.valor) {
      return {
        partida: registrar(partida, r, operacion, { indice: partida.indice + 1 }),
        mensaje: { tipo: 'ok', textos: [`\`${r.llamada}\` devuelve \`${r.valor}\`: coincide con \`${simbolo}\`. Siguiente símbolo.`] },
      };
    }
    const conflicto = `\`${simbolo}\` no cierra a \`${r.valor}\` (el tope de la pila).`;
    return {
      partida: registrar(partida, r, operacion, { conflicto }),
      mensaje: { tipo: 'aviso', textos: [`\`${r.llamada}\` devuelve \`${r.valor}\`, pero ${conflicto}`, '¿Qué significa eso para la expresión? Decide si está balanceada.'] },
    };
  }

  if (operacion === 'balanceada' || operacion === 'noBalanceada') return decidir(partida, operacion === 'balanceada');
  return consultar(partida, operacion);
}

/** Respuesta correcta para la ronda actual, según lo procesado (o null si aún no se puede decidir). */
export function respuestaCorrecta(partida) {
  if (motivoNoBalanceada(partida)) return false;
  if (simboloActual(partida) !== undefined) return null;
  return isEmpty(partida.estructura);
}

/**
 * Si ya se sabe que la expresión no está balanceada, explica por qué; si no, null.
 * Como en el algoritmo, se corta apenas se detecta el error (no hay que leer el resto):
 * - un pop ya mostró un tope que no coincide (partida.conflicto);
 * - el símbolo actual es un cierre y la pila está vacía (no tiene apertura);
 * - el símbolo actual es un cierre que no coincide con top (p. ej. `)` con `[` en el tope).
 */
export function motivoNoBalanceada(partida) {
  if (partida.conflicto) return partida.conflicto;
  const simbolo = simboloActual(partida);
  if (simbolo === undefined || !esCierre(simbolo)) return null;
  const { elementos } = partida.estructura;
  if (!elementos.length) return `\`${simbolo}\` es un cierre y la pila está vacía: no tiene apertura.`;
  const tope = elementos[elementos.length - 1];
  return PAREJAS[simbolo] === tope ? null : `\`${simbolo}\` no cierra a \`${tope}\` (el tope de la pila).`;
}

function decidir(partida, diceBalanceada) {
  const correcta = respuestaCorrecta(partida);
  if (correcta === null) {
    return sinCambio(partida, 'info', `Todavía quedan símbolos por procesar (el siguiente es \`${simboloActual(partida)}\`).`);
  }
  const motivo = motivoNoBalanceada(partida);
  if (diceBalanceada !== correcta) {
    const porque = motivo
      ? `No: ${motivo} Un cierre debe coincidir con la última apertura.`
      : correcta
        ? 'Sí lo está: procesaste todo y la pila quedó vacía, así que cada apertura tuvo su cierre.'
        : `No: procesaste todo, pero en la pila quedan aperturas sin cierre. Compruébalo con \`isEmpty(pila)\`.`;
    return sinCambio(partida, 'error', porque);
  }
  const expresion = expresionActual(partida);
  const conclusion = correcta
    ? `\`${expresion}\` está balanceada: la pila quedó vacía y cada cierre coincidió con su apertura.`
    : `\`${expresion}\` no está balanceada. ${motivo ?? 'Quedaron aperturas sin cierre.'}`;
  const siguiente = partida.ronda + 1;
  if (siguiente < partida.nivel.expresiones.length) {
    const p = { ...partida, ronda: siguiente, indice: 0, conflicto: null, estructura: crear(TDA.PILA), historial: [], ultimo: null };
    return { partida: p, mensaje: { tipo: 'ok', textos: [`¡Correcto! ${conclusion}`, `Ahora la expresión ${siguiente + 1} de ${partida.nivel.expresiones.length}: \`${expresionActual(p)}\`.`] } };
  }
  return {
    partida: { ...partida, terminado: true, logrado: true, ultimo: null },
    mensaje: { tipo: 'exito', titulo: `¡Nivel ${partida.nivel.numero} superado!`, textos: [conclusion, 'La pila recuerda las aperturas pendientes: la última que abrió es la primera que debe cerrar.'] },
  };
}

// ---------------------------------------------------------------------------
// Práctica libre
// ---------------------------------------------------------------------------

function aplicarLibre(partida, operacion, valor) {
  const insertar = { push, enqueue }[operacion];
  const sacar = { pop, dequeue }[operacion];
  if (insertar) {
    if (valor === null || valor === undefined) {
      return sinCambio(partida, 'error', `Escribe un valor de hasta ${LARGO_MAXIMO_VALOR} caracteres (o deja el campo vacío para generar uno).`);
    }
    const r = insertar(partida.estructura, valor);
    if (!r.ok) return sinCambio(partida, 'error', r.error.mensaje);
    return { partida: registrar(partida, r, operacion), mensaje: { tipo: 'ok', textos: [`\`${r.llamada};\``] } };
  }
  if (sacar) {
    const r = sacar(partida.estructura);
    if (!r.ok) return sinCambio(partida, 'error', r.error.mensaje);
    return { partida: registrar(partida, r, operacion), mensaje: { tipo: 'ok', textos: [`\`${r.llamada}\` devuelve \`${fmt(r.valor)}\`.`] } };
  }
  return consultar(partida, operacion);
}

/**
 * Aplica una operación ('push', 'pop', 'top', 'enqueue', 'dequeue', 'front', 'isEmpty',
 * y en paréntesis 'balanceada' / 'noBalanceada') y devuelve { partida, mensaje }.
 * `valor` solo se usa en Práctica libre, para push y enqueue.
 */
export function aplicar(partida, operacion, valor) {
  if (partida.terminado) return sinCambio(partida, 'info', 'El nivel ya terminó: usa Reiniciar para jugarlo otra vez.');
  if (partida.nivel.tipo === 'libre') return aplicarLibre(partida, operacion, valor);
  return partida.nivel.tipo === 'parentesis' ? aplicarParentesis(partida, operacion) : aplicarTraspaso(partida, operacion);
}
