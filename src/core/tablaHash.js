// Modelo de la tabla hash (MVP-21) con los nombres del Lab 3 de IDE C (ver DECISIONES.md, sección 5):
//
//   struct Pair    { char * key; int value; };       // en el Lab 3 value es void *; en el juego, int
//   struct HashMap { Pair ** buckets; long size; long capacity; long current; };
//
// Direccionamiento abierto con sondeo lineal circular. Una casilla de `buckets` vale:
//   null                  casilla vacía (NULL)
//   { key, value }        par válido
//   { key: null, value }  par inválido: se eliminó con eraseMap (se dibuja `~`)
//
// Todas las funciones son puras: reciben un mapa y devuelven otro, sin modificar el anterior.
//
// Resultado de cada operación:
//   { ok: true,  mapa, llamada, ... }     // llamada: cómo se escribe en C, p. ej. `searchMap(map, "gato")`
//   { ok: false, mapa, error, llamada }   // argumento inválido; el mapa queda igual
// No encontrar una clave, o insertar una repetida, no es un error: en C la función también termina bien.
//
// Para mostrar el sondeo paso a paso (MVP-22), las operaciones entregan `recorrido`: las casillas
// revisadas en orden, [{ casilla, estado }], con el `estado` de ESTADOS.

export const ESTADOS = {
  VACIA: 'vacia', // NULL
  INVALIDA: 'invalida', // par con key == NULL
  OTRA_CLAVE: 'otraClave', // par válido con una clave distinta
  ENCONTRADA: 'encontrada', // la clave buscada
};

export const ERRORES_HASH = {
  CLAVE_INVALIDA: 'CLAVE_INVALIDA',
  VALOR_INVALIDO: 'VALOR_INVALIDO',
};

/** Con más de esta carga, insertMap llama a enlarge. */
export const CARGA_MAXIMA = 0.7;

export const esValido = (par) => par !== null && par.key !== null;
export const esInvalido = (par) => par !== null && par.key === null;

/** Misma condición del Lab 3: size > 0.7 * capacity. */
export const superaCarga = ({ size, capacity }) => size > CARGA_MAXIMA * capacity;

/**
 * La función hash del Lab 3: hash += hash * 32 + tolower(c) con unsigned long long (64 bits, da la
 * vuelta al desbordarse). Solo vale para claves ASCII (ver esClave).
 */
export function hash(key, capacity) {
  let h = 0n;
  for (const letra of key.toLowerCase()) {
    h = BigInt.asUintN(64, h + h * 32n + BigInt(letra.charCodeAt(0)));
  }
  return Number(h % BigInt(capacity));
}

// ---------------------------------------------------------------------------
// Creación
// ---------------------------------------------------------------------------

function exigirCapacidad(capacity) {
  if (!Number.isInteger(capacity) || capacity < 1) throw new Error(`Capacidad inválida: ${capacity}`);
}

export function createMap(capacity) {
  exigirCapacidad(capacity);
  return { buckets: Array(capacity).fill(null), size: 0, capacity, current: -1 };
}

/**
 * Arma un mapa casilla por casilla, para el estado inicial de un nivel (como tablaCon en el Lab 3).
 * @param {Array<null|{key: string|null, value: number}>} casillas key null: par inválido
 * @param {number} [current]
 */
export function crearMapaCon(casillas, current = -1) {
  exigirCapacidad(casillas.length);
  if (!Number.isInteger(current) || current < -1 || current >= casillas.length) throw new Error(`current fuera de la tabla: ${current}`);
  const buckets = casillas.map((par) => (par ? { key: par.key, value: par.value } : null));
  return { buckets, size: buckets.filter(esValido).length, capacity: buckets.length, current };
}

// ---------------------------------------------------------------------------
// Apoyo
// ---------------------------------------------------------------------------

/**
 * Claves permitidas: ASCII imprimible. Con tildes o ñ, tolower recibe un `char` negativo y su
 * resultado depende de la biblioteca de C: la misma clave podría caer en otra casilla en IDE C.
 */
export const esClave = (key) => typeof key === 'string' && /^[ -~]+$/.test(key);

const texto = (key) => `"${String(key).replace(/["\\]/g, '\\$&')}"`;
const siguiente = (casilla, capacity) => (casilla + 1) % capacity;

function estadoCasilla(par, key) {
  if (par === null) return ESTADOS.VACIA;
  if (par.key === null) return ESTADOS.INVALIDA;
  return par.key === key ? ESTADOS.ENCONTRADA : ESTADOS.OTRA_CLAVE;
}

function errorClave(mapa, key, llamada) {
  if (esClave(key)) return null;
  const mensaje =
    typeof key === 'string' && key !== ''
      ? 'Usa una clave sin tildes ni ñ: en C, la función hash puede dar otra casilla con esos caracteres.'
      : 'La clave debe ser un texto con al menos un carácter.';
  return { ok: false, mapa, llamada, error: { tipo: ERRORES_HASH.CLAVE_INVALIDA, mensaje } };
}

function errorValor(mapa, value, llamada) {
  if (Number.isInteger(value) && value >= -2147483648 && value <= 2147483647) return null;
  return { ok: false, mapa, llamada, error: { tipo: ERRORES_HASH.VALOR_INVALIDO, mensaje: 'El valor debe ser un número entero (int).' } };
}

/**
 * Avanza desde hash(key) hasta la clave o una casilla NULL. Un par inválido no detiene la búsqueda.
 * Si no queda ninguna casilla NULL, termina al dar una vuelta completa (`vueltaCompleta`).
 */
function buscar({ buckets, capacity }, key) {
  const recorrido = [];
  let casilla = hash(key, capacity);
  while (recorrido.length < capacity) {
    const estado = estadoCasilla(buckets[casilla], key);
    recorrido.push({ casilla, estado });
    if (estado === ESTADOS.ENCONTRADA) return { casilla, recorrido, vueltaCompleta: false };
    if (estado === ESTADOS.VACIA) return { casilla: null, recorrido, vueltaCompleta: false };
    casilla = siguiente(casilla, capacity);
  }
  return { casilla: null, recorrido, vueltaCompleta: true };
}

/** Pone el par en la primera casilla disponible (NULL o par inválido) desde hash(key). No llama a enlarge. */
function ubicar(mapa, par) {
  const { capacity } = mapa;
  const recorrido = [];
  let casilla = hash(par.key, capacity);
  while (recorrido.length < capacity) {
    recorrido.push({ casilla, estado: estadoCasilla(mapa.buckets[casilla], par.key) });
    if (!esValido(mapa.buckets[casilla])) {
      const buckets = [...mapa.buckets];
      buckets[casilla] = par;
      return { mapa: { ...mapa, buckets, size: mapa.size + 1, current: casilla }, casilla, recorrido };
    }
    casilla = siguiente(casilla, capacity);
  }
  return null; // todas las casillas tienen un par válido
}

// ---------------------------------------------------------------------------
// Operaciones del Lab 3
// ---------------------------------------------------------------------------

/**
 * Inserta (key, value) y deja current en su casilla. Una clave repetida no cambia nada.
 * Resultado: { insertado, casilla, busqueda, recorrido, ampliacion }
 *   busqueda:   casillas revisadas para saber si la clave ya estaba
 *   recorrido:  casillas revisadas para ubicar el par (vacío si estaba repetida)
 *   casilla:    dónde quedó el par al insertarlo (o dónde está la clave repetida)
 *   ampliacion: null, o { antes, reubicados } si llamó a enlarge; `antes` es la tabla con el par recién puesto
 */
export function insertMap(mapa, key, value) {
  const llamada = `insertMap(map, ${texto(key)}, ${value})`;
  const error = errorClave(mapa, key, llamada) ?? errorValor(mapa, value, llamada);
  if (error) return error;

  const { casilla: repetida, recorrido: busqueda } = buscar(mapa, key);
  if (repetida !== null) {
    return { ok: true, mapa, llamada, insertado: false, casilla: repetida, busqueda, recorrido: [], ampliacion: null };
  }

  const puesto = ubicar(mapa, { key, value });
  // Imposible jugando (enlarge deja siempre lugar): solo con un estado inicial ya lleno.
  if (!puesto) throw new Error('La tabla está llena de pares válidos');
  const base = { ok: true, llamada, insertado: true, casilla: puesto.casilla, busqueda, recorrido: puesto.recorrido };
  if (!superaCarga(puesto.mapa)) return { ...base, mapa: puesto.mapa, ampliacion: null };

  const { mapa: ampliado, reubicados } = enlarge(puesto.mapa);
  return { ...base, mapa: ampliado, ampliacion: { antes: puesto.mapa, reubicados } };
}

/** Busca una clave: { par, casilla, recorrido, vueltaCompleta }. Si no está, par es null y current no cambia. */
export function searchMap(mapa, key) {
  const llamada = `searchMap(map, ${texto(key)})`;
  const error = errorClave(mapa, key, llamada);
  if (error) return error;
  const r = buscar(mapa, key);
  if (r.casilla === null) return { ok: true, mapa, llamada, par: null, ...r };
  return { ok: true, mapa: { ...mapa, current: r.casilla }, llamada, par: mapa.buckets[r.casilla], ...r };
}

/** Invalida el par (key = NULL) sin vaciar la casilla: { eliminado, casilla, recorrido }. */
export function eraseMap(mapa, key) {
  const llamada = `eraseMap(map, ${texto(key)})`;
  const error = errorClave(mapa, key, llamada);
  if (error) return error;
  const r = buscar(mapa, key);
  if (r.casilla === null) return { ok: true, mapa, llamada, eliminado: false, ...r };
  const buckets = [...mapa.buckets];
  buckets[r.casilla] = { ...buckets[r.casilla], key: null };
  return { ok: true, mapa: { ...mapa, buckets, size: mapa.size - 1, current: r.casilla }, llamada, eliminado: true, ...r };
}

/** Primer par válido desde la casilla `desde`: { par, casilla, recorrido }. */
function avanzar(mapa, desde, llamada) {
  const recorrido = [];
  for (let casilla = desde; casilla < mapa.capacity; casilla++) {
    const par = mapa.buckets[casilla];
    if (esValido(par)) {
      recorrido.push({ casilla, estado: ESTADOS.ENCONTRADA });
      return { ok: true, mapa: { ...mapa, current: casilla }, llamada, par, casilla, recorrido };
    }
    recorrido.push({ casilla, estado: par === null ? ESTADOS.VACIA : ESTADOS.INVALIDA });
  }
  return { ok: true, mapa, llamada, par: null, casilla: null, recorrido };
}

export const firstMap = (mapa) => avanzar(mapa, 0, 'firstMap(map)');

/** Siguiente par válido después de current. No es circular: al final del arreglo retorna NULL. */
export const nextMap = (mapa) => avanzar(mapa, mapa.current + 1, 'nextMap(map)');

/**
 * Duplica capacity y reinserta los pares válidos en el orden del arreglo antiguo.
 * reubicados: [{ key, desde, casilla, recorrido }], un paso por par.
 */
export function enlarge(mapa) {
  let nuevo = { ...createMap(mapa.capacity * 2), current: mapa.current };
  const reubicados = [];
  mapa.buckets.forEach((par, desde) => {
    if (!esValido(par)) return;
    const r = ubicar(nuevo, par);
    nuevo = r.mapa;
    reubicados.push({ key: par.key, desde, casilla: r.casilla, recorrido: r.recorrido });
  });
  return { ok: true, mapa: nuevo, llamada: 'enlarge(map)', reubicados };
}
