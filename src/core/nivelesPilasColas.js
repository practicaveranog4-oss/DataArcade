// Niveles del minijuego Pilas y colas (MVP-07) y la lógica de una partida.
// Los niveles son datos: para agregar uno basta sumar un objeto a NIVELES_PILAS_COLAS.
//
// Hay dos tipos de nivel:
//   'traspaso'   los elementos de `entrada` pasan por la pila o la cola hacia `salida`.
//                push/enqueue toma el siguiente de la entrada; pop/dequeue lo deja en la salida.
//                Se gana cuando la salida es igual a `objetivo`.
//   'parentesis' se procesa una expresión símbolo a símbolo: los de apertura se apilan con push;
//                ante un cierre, top evalúa el «match» con el tope. Si hace match, se habilita pop
//                para sacar el par y seguir; si no, no se permite pop y el estudiante decide en ese
//                momento si está balanceada (profesor, 17-12-2026; reemplaza el recorrido completo
//                de MVP-13). Si todos los cierres hacen match, decide al procesar el último símbolo.
//   'invertirPila' (MVP-16) la pila parte con `inicial` y debe quedar como `objetivo` en la misma
//                pila, usando pilas o colas auxiliares (estructurasAuxiliares.js) y el panel «Mover».
//                Comprobar revisa el contenido y que las auxiliares queden vacías. Se resuelve con
//                pilas (profesor, 15-12-2026): si se usó una cola, se explica la regla.
// Además, la Práctica libre (crearPartidaLibre) usa la pila o la cola sin objetivo:
// push/enqueue reciben el valor que escribe el estudiante (o uno generado por la vista).
//
// Regla general de las pilas (profesor, 17-12-2026): en Práctica libre y en los niveles 1 y 3, el
// botón pop solo funciona si antes se revisó el tope con top (topRevisado). Cada pop, push o
// movimiento que cambie la pila principal vuelve a exigir top. No aplica al nivel 4 (sin push/pop).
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
import { crearVariables, asignar, declarar, imprimir, NUEVA } from './variables.js';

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
      'Procesa la expresión símbolo a símbolo: cada apertura `(`, `[`, `{` va a la pila con `push`. Ante un cierre, revisa el tope con `top`: si hace match, sácalo con `pop` y sigue; si no hace match, decide en ese momento si la expresión está balanceada. Si todos los cierres hacen match, decide al procesar el último símbolo.',
    expresiones: ['({[]})', '([)]'],
  },
  {
    numero: 4,
    tipo: 'invertirPila',
    tda: TDA.PILA,
    titulo: 'Invertir una pila',
    enunciado:
      'La pila parte con `1, 2, 3, 4` (el 4 arriba). Déjala invertida en la misma pila, con el 1 arriba. Agrega las estructuras auxiliares que necesites y mueve elementos con el panel «Mover». Al terminar, las auxiliares deben quedar vacías. Cuando creas que está lista, usa Comprobar.',
    inicial: [1, 2, 3, 4],
    objetivo: [4, 3, 2, 1],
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

/**
 * Crea una partida de Práctica libre con una pila o una cola vacía, sin objetivo. `auxiliares`
 * guarda las pilas y colas auxiliares (MVP-15, estructurasAuxiliares.js).
 */
export function crearPartidaLibre(tda) {
  return {
    nivel: { tipo: 'libre', tda },
    estructura: crear(tda),
    auxiliares: [],
    // Variables para guardar lo que devuelven pop y dequeue, e imprimirlo (MVP-19, variables.js).
    variables: crearVariables(),
    historial: [],
    terminado: false,
    ultimo: null,
  };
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
    return { ...base, estructura: crear(nivel.tda), ronda: 0, indice: 0, desajustes: [] };
  }
  if (nivel.tipo === 'invertirPila') {
    return { ...base, estructura: crear(nivel.tda, { elementos: nivel.inicial }), auxiliares: [] };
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
    historial: [
      ...partida.historial,
      // operacion y argumento sirven para generar el código C (MVP-14, codigoCPilasColas.js).
      { operacion, llamada: resultado.llamada, valor: resultado.valor, argumento: resultado.argumento },
    ],
    ultimo: { operacion, valor: resultado.valor },
  };
}

const sinCambio = (partida, tipo, ...textos) => ({ partida: { ...partida, ultimo: null }, mensaje: { tipo, textos } });

/** Operaciones que no cambian la pila principal: no anulan un top ya revisado. */
const NO_CAMBIAN_PILA = ['top', 'front', 'isEmpty', 'crearAuxiliar', 'declarar', 'printf'];

/**
 * ¿Se revisó el tope de la pila principal con top después de su último cambio? Regla general de
 * las pilas (profesor, 17-12-2026): pop solo se permite si antes se hizo top. Se deduce del
 * historial, así Deshacer la mantiene al día. Para una cola siempre es true (no aplica).
 */
export function topRevisado(partida) {
  if (partida.estructura.tipo !== TDA.PILA) return true;
  const principal = partida.estructura.tipo;
  for (let i = partida.historial.length - 1; i >= 0; i--) {
    const h = partida.historial[i];
    if (h.operacion === 'top') return true;
    if (NO_CAMBIAN_PILA.includes(h.operacion)) continue;
    if (h.operacion === 'mover' && h.origen !== principal && h.destino !== principal) continue;
    return false;
  }
  return false;
}

/** Mensaje cuando se presiona pop sin haber revisado el tope. */
const TOP_PRIMERO = 'Antes de hacer `pop(pila)`, revisa el tope con `top(pila)`.';
const exigirTop = (partida, ...extra) => sinCambio(partida, 'error', TOP_PRIMERO, ...extra);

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
    if (operacion === 'pop' && !topRevisado(partida)) return exigirTop(partida);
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

/** Texto del desajuste: el cierre que no hizo match con el tope, o que llegó con la pila vacía. */
const textoDesajuste = ({ simbolo, tope }) =>
  tope === null ? `\`${simbolo}\` llegó con la pila vacía (no tiene apertura)` : `\`${simbolo}\` no hace match con el tope \`${tope}\``;

const DECIDE_AHORA = 'No se puede hacer `pop(pila)`. Decide ahora si la expresión está balanceada.';

/**
 * top en el nivel de paréntesis. Ante un cierre, evalúa el match con el tope: si coincide, pop
 * queda habilitado; si no (o si la pila está vacía), se anota el desajuste y se decide de inmediato.
 * Con una apertura o al final de la expresión es una consulta normal.
 */
function topParentesis(partida, simbolo) {
  if (simbolo === undefined || !esCierre(simbolo)) return consultar(partida, 'top');
  if (isEmpty(partida.estructura)) {
    const desajuste = { indice: partida.indice, simbolo, tope: null };
    return {
      partida: { ...partida, desajustes: [desajuste], ultimo: null },
      mensaje: { tipo: 'aviso', textos: [`La pila está vacía: \`top(pila)\` no tiene tope que revisar, así que ${textoDesajuste(desajuste)}.`, DECIDE_AHORA] },
    };
  }
  const r = top(partida.estructura);
  const p = { ...registrar(partida, r, 'top'), ultimo: null };
  if (PAREJAS[simbolo] === r.valor) {
    return {
      partida: p,
      mensaje: { tipo: 'ok', textos: [`\`top(pila)\` devuelve \`${r.valor}\`: hace match con \`${simbolo}\`. Sácalo con \`pop(pila)\` para continuar.`] },
    };
  }
  const desajuste = { indice: partida.indice, simbolo, tope: r.valor };
  return {
    partida: { ...p, desajustes: [desajuste] },
    mensaje: { tipo: 'aviso', textos: [`\`top(pila)\` devuelve \`${r.valor}\`: no hace match con \`${simbolo}\`.`, DECIDE_AHORA] },
  };
}

function aplicarParentesis(partida, operacion) {
  const simbolo = simboloActual(partida);

  if (operacion === 'balanceada' || operacion === 'noBalanceada') return decidir(partida, operacion === 'balanceada');

  // Un cierre no hizo match: ya no se sigue recorriendo, solo queda decidir.
  if (partida.desajustes.length) {
    return sinCambio(partida, 'info', `${textoDesajuste(partida.desajustes[0])}: decide ahora si la expresión está balanceada.`);
  }

  if (operacion === 'push') {
    if (simbolo === undefined) return sinCambio(partida, 'info', 'Ya procesaste todos los símbolos: decide si la expresión está balanceada.');
    if (esCierre(simbolo)) {
      return sinCambio(partida, 'error', `\`${simbolo}\` es un cierre: los cierres no se apilan. Revisa el tope con \`top(pila)\` para ver si hace match.`);
    }
    const r = push(partida.estructura, simbolo);
    return {
      partida: registrar(partida, r, operacion, { indice: partida.indice + 1 }),
      mensaje: { tipo: 'ok', textos: [`\`${r.llamada};\` La apertura queda esperando su cierre.`] },
    };
  }

  if (operacion === 'top') return topParentesis(partida, simbolo);

  if (operacion === 'pop') {
    if (simbolo !== undefined && esApertura(simbolo)) {
      return sinCambio(partida, 'error', `\`${simbolo}\` es una apertura: va a la pila con \`push(pila, "${simbolo}")\`.`);
    }
    if (!topRevisado(partida)) {
      return simbolo === undefined ? exigirTop(partida) : exigirTop(partida, `Así ves si hace match con \`${simbolo}\`.`);
    }
    const r = pop(partida.estructura);
    if (!r.ok) return sinCambio(partida, 'error', r.error.mensaje);
    if (simbolo === undefined) {
      return { partida: registrar(partida, r, operacion), mensaje: { tipo: 'ok', textos: [`\`${r.llamada}\` devuelve \`${r.valor}\`.`] } };
    }
    // topRevisado y sin desajuste: el tope hizo match con este cierre.
    const indice = partida.indice + 1;
    const ultimoSimbolo = indice === expresionActual(partida).length;
    const siguiente = ultimoSimbolo
      ? 'Era el último símbolo: decide si la expresión está balanceada.'
      : `Siguiente símbolo: \`${expresionActual(partida)[indice]}\`.`;
    return {
      partida: registrar(partida, r, operacion, { indice }),
      mensaje: { tipo: 'ok', textos: [`\`${r.llamada}\` devuelve \`${r.valor}\`: sale el par \`${r.valor}${simbolo}\`. ${siguiente}`] },
    };
  }

  return consultar(partida, operacion);
}

/**
 * Respuesta correcta para la ronda actual, o null si todavía no se puede decidir. Si un cierre no
 * hizo match, no está balanceada y se decide de inmediato (profesor, 17-12-2026). Si no, se decide
 * al procesar el último símbolo: está balanceada si la pila quedó vacía.
 */
export function respuestaCorrecta(partida) {
  if (partida.desajustes.length) return false;
  if (simboloActual(partida) !== undefined) return null;
  return isEmpty(partida.estructura);
}

/**
 * Explica por qué la expresión no está balanceada: el cierre que no hizo match, o las aperturas
 * que quedaron sin cierre. Devuelve null si aún no se puede decidir o si está balanceada.
 */
export function motivoNoBalanceada(partida) {
  if (respuestaCorrecta(partida) !== false) return null;
  if (partida.desajustes.length) return `Falló en el cierre: ${textoDesajuste(partida.desajustes[0])}.`;
  const pendientes = partida.estructura.elementos;
  return `En la pila ${pendientes.length === 1 ? 'quedó la apertura' : 'quedaron las aperturas'} ${pendientes.map((a) => `\`${a}\``).join(', ')} sin cierre.`;
}

function decidir(partida, diceBalanceada) {
  const correcta = respuestaCorrecta(partida);
  if (correcta === null) {
    return sinCambio(partida, 'info', `Todavía no puedes decidir: procesa el símbolo \`${simboloActual(partida)}\` (un cierre se revisa con \`top(pila)\`).`);
  }
  const motivo = motivoNoBalanceada(partida);
  if (diceBalanceada !== correcta) {
    const porque = correcta
      ? 'Sí lo está: procesaste todo, cada cierre hizo match y la pila quedó vacía, así que cada apertura tuvo su cierre.'
      : `No: ${motivo} Cada cierre debe hacer match con la última apertura y la pila debe quedar vacía.`;
    return sinCambio(partida, 'error', porque);
  }
  const expresion = expresionActual(partida);
  const conclusion = correcta
    ? `\`${expresion}\` está balanceada: la pila quedó vacía y cada cierre hizo match con su apertura.`
    : `\`${expresion}\` no está balanceada. ${motivo}`;
  const siguiente = partida.ronda + 1;
  if (siguiente < partida.nivel.expresiones.length) {
    const p = { ...partida, ronda: siguiente, indice: 0, desajustes: [], estructura: crear(TDA.PILA), historial: [], ultimo: null };
    return { partida: p, mensaje: { tipo: 'ok', textos: [`¡Correcto! ${conclusion}`, `Ahora la expresión ${siguiente + 1} de ${partida.nivel.expresiones.length}: \`${expresionActual(p)}\`.`] } };
  }
  return {
    partida: { ...partida, terminado: true, logrado: true, ultimo: null },
    mensaje: { tipo: 'exito', titulo: `¡Nivel ${partida.nivel.numero} superado!`, textos: [conclusion, 'La pila recuerda las aperturas pendientes: la última que abrió es la primera que debe cerrar.'] },
  };
}

// ---------------------------------------------------------------------------
// Nivel 4: invertir una pila (MVP-16)
// ---------------------------------------------------------------------------

/** ¿Se usó una cola auxiliar en algún movimiento? */
const usoCola = (partida) =>
  partida.historial.some((h) => h.operacion === 'mover' && (h.tdaOrigen === TDA.COLA || h.tdaDestino === TDA.COLA));

/**
 * Comprobar del nivel 4. Si se usó una cola, explica la regla del nivel sin juzgar el resultado
 * (una cola también puede dejar la pila invertida). Si no, revisa el contenido de la pila y que
 * las auxiliares queden vacías.
 */
export function comprobarInversion(partida) {
  const { nivel, estructura } = partida;
  if (usoCola(partida)) {
    return sinCambio(
      partida,
      'info',
      'Este nivel se resuelve con pilas auxiliares: lo que se practica es usar pilas para invertir.',
      'Usa Deshacer o Reiniciar y vuelve a intentarlo usando solo pilas como auxiliares.',
    );
  }
  const actual = estructura.elementos;
  const invertida = actual.length === nivel.objetivo.length && actual.every((v, i) => v === nivel.objetivo[i]);
  const conElementos = (partida.auxiliares ?? []).filter((a) => !isEmpty(a.estructura)).map((a) => `\`${a.nombre}\``);
  const desdeArriba = (xs) => lista([...xs].reverse());
  const unidas = conElementos.length > 1 ? `${conElementos.slice(0, -1).join(', ')} y ${conElementos.at(-1)}` : conElementos[0];
  const auxConElementos = conElementos.length
    ? [`Además, ${unidas} ${conElementos.length > 1 ? 'todavía tienen' : 'todavía tiene'} elementos: al terminar, las auxiliares deben quedar vacías.`]
    : [];
  // Los elementos no se pierden ni se duplican: si la pila quedó con los 4 en orden, las auxiliares
  // están vacías. Igual se revisan ambas cosas, como pide la tarjeta.
  if (!invertida || conElementos.length) {
    return sinCambio(
      partida,
      'error',
      `La pila todavía no está invertida: de arriba hacia abajo tiene ${actual.length ? desdeArriba(actual) : 'nada'}, y debe quedar ${desdeArriba(nivel.objetivo)}.`,
      ...auxConElementos,
      'Pista: mover todos los elementos de una pila a otra los deja al revés. ¿Cuántas veces hay que hacerlo para que vuelvan a la misma pila invertidos?',
    );
  }
  return {
    partida: { ...partida, terminado: true, logrado: true, ultimo: null },
    mensaje: {
      tipo: 'exito',
      titulo: `¡Nivel ${nivel.numero} superado!`,
      textos: [
        `La pila quedó con ${desdeArriba(actual)} de arriba hacia abajo y las auxiliares, vacías.`,
        'Cada traspaso completo de una pila a otra invierte el orden: con tres traspasos (pila → aux → aux → pila) los elementos vuelven invertidos a la misma pila.',
      ],
    },
  };
}

function aplicarInvertir(partida, operacion) {
  if (operacion === 'comprobar') return comprobarInversion(partida);
  if (['push', 'pop'].includes(operacion)) {
    return sinCambio(partida, 'info', 'En este nivel los elementos se mueven entre estructuras con el panel «Mover».');
  }
  return consultar(partida, operacion);
}

// ---------------------------------------------------------------------------
// Práctica libre
// ---------------------------------------------------------------------------

/**
 * Variables en Práctica libre (MVP-19): `declarar` agrega una variable int sin valor (`int y;`) y
 * `printf` imprime una variable en la zona «Salida». Van al historial para el código C y Deshacer.
 */
function aplicarVariable(partida, operacion, nombre) {
  const vars = partida.variables ?? crearVariables();
  const r = operacion === 'declarar' ? declarar(vars, 'int') : imprimir(vars, nombre);
  if (!r.ok) return sinCambio(partida, 'error', r.error.mensaje);
  const llamada = r.linea.slice(0, -1); // sin el punto y coma, como las demás llamadas
  const entrada = { operacion, llamada, nombre: r.nombre ?? nombre, codigo: r.linea };
  const p = { ...partida, variables: r.vars, historial: [...partida.historial, entrada], ultimo: null };
  const texto = operacion === 'declarar'
    ? `\`${r.linea}\` declara \`${r.nombre}\` sin valor: tiene basura (?) hasta que guardes algo en ella.`
    : `\`${r.linea}\` muestra \`${r.texto}\` en la salida.`;
  return { partida: p, mensaje: { tipo: 'ok', textos: [texto] } };
}

function aplicarLibre(partida, operacion, valor, { guardarEn = null } = {}) {
  if (operacion === 'declarar' || operacion === 'printf') return aplicarVariable(partida, operacion, valor);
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
    if (operacion === 'pop' && !topRevisado(partida)) return exigirTop(partida);
    const r = sacar(partida.estructura);
    if (!r.ok) return sinCambio(partida, 'error', r.error.mensaje);
    // Selector «Guardar en» (MVP-19): una variable que existe, NUEVA o null (no guardar).
    if (!guardarEn) {
      const p = registrar(partida, r, operacion);
      p.historial[p.historial.length - 1].guardarEn = null;
      return { partida: p, mensaje: { tipo: 'ok', textos: [`\`${r.llamada};\` saca \`${fmt(r.valor)}\` sin guardarlo.`] } };
    }
    const a = asignar(partida.variables ?? crearVariables(), guardarEn, r.valor, r.llamada);
    if (!a.ok) return sinCambio(partida, 'error', a.error.mensaje);
    const p = registrar(partida, r, operacion, { variables: a.vars });
    p.historial[p.historial.length - 1].guardarEn = { nombre: a.nombre, declarada: a.declarada, codigo: a.linea };
    return { partida: p, mensaje: { tipo: 'ok', textos: [`\`${a.linea}\` guarda \`${fmt(r.valor)}\` en \`${a.nombre}\`.`] } };
  }
  return consultar(partida, operacion);
}

/**
 * Aplica una operación ('push', 'pop', 'top', 'enqueue', 'dequeue', 'front', 'isEmpty',
 * en paréntesis 'balanceada' / 'noBalanceada' y en el nivel 4 'comprobar') y devuelve
 * { partida, mensaje }. Los movimientos entre estructuras van por estructurasAuxiliares.js.
 * `valor` solo se usa en Práctica libre: el valor de push y enqueue, o la variable de printf.
 * `opciones.guardarEn` (Práctica libre, MVP-19): dónde guardar lo que devuelven pop y dequeue
 * (nombre de una variable, NUEVA o null para no guardarlo).
 */
export function aplicar(partida, operacion, valor, opciones = {}) {
  if (partida.terminado) return sinCambio(partida, 'info', 'El nivel ya terminó: usa Reiniciar para jugarlo otra vez.');
  if (partida.nivel.tipo === 'libre') return aplicarLibre(partida, operacion, valor, opciones);
  if (partida.nivel.tipo === 'invertirPila') return aplicarInvertir(partida, operacion);
  return partida.nivel.tipo === 'parentesis' ? aplicarParentesis(partida, operacion) : aplicarTraspaso(partida, operacion);
}

export { NUEVA };
