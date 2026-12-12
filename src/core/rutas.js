// Rutas del juego basadas en hash (#/...).
// Usamos hash porque GitHub Pages no sabe redirigir rutas internas:
// al recargar /DataArcade/listas daría 404, pero /DataArcade/#/listas siempre funciona.
// Este módulo es lógica pura (sin DOM) para poder probarlo con Vitest.

export const RUTAS = {
  inicio: '/',
  listas: '/listas',
  pilasColas: '/pilas-colas',
};

const RUTAS_VALIDAS = new Set(Object.values(RUTAS));

/**
 * Convierte el hash de la URL en una ruta normalizada.
 * Ejemplos: '' → '/', '#/listas/' → '/listas', '#/nada' → null (ruta desconocida).
 * @param {string} hash valor de window.location.hash
 * @returns {string|null} la ruta conocida o null si no existe
 */
export function parsearRuta(hash) {
  let ruta = (hash ?? '').replace(/^#/, '').split('?')[0].trim();
  if (!ruta.startsWith('/')) ruta = '/' + ruta;
  if (ruta.length > 1) ruta = ruta.replace(/\/+$/, '');
  ruta = ruta.toLowerCase();
  return RUTAS_VALIDAS.has(ruta) ? ruta : null;
}

/**
 * Parámetros después de '?' en el hash, p. ej. '#/listas?nivel=2' → { nivel: '2' }.
 * @param {string} hash valor de window.location.hash
 * @returns {Record<string, string>}
 */
export function parsearParametros(hash) {
  const consulta = (hash ?? '').split('?')[1] ?? '';
  return Object.fromEntries(new URLSearchParams(consulta));
}

/**
 * Construye el href de un enlace interno, p. ej. hrefDe('/listas') → '#/listas' y
 * hrefDe('/listas', { nivel: 2 }) → '#/listas?nivel=2'.
 */
export function hrefDe(ruta, parametros) {
  const consulta = parametros ? new URLSearchParams(parametros).toString() : '';
  return '#' + ruta + (consulta ? `?${consulta}` : '');
}
