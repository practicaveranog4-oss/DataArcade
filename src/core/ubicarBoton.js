// Lugar de un botón flotante sobre el tablero de Listas (MVP-28): el más cercano al preferido que no
// tape nada. Lógica pura (sin DOM): todo son rectángulos { x, y, w, h } en las mismas coordenadas.

const PASO = 8;
const RADIO = 320;

// Corrimientos posibles, del más corto al más largo.
const CORRIMIENTOS = [];
for (let dx = -RADIO; dx <= RADIO; dx += PASO) {
  for (let dy = -RADIO; dy <= RADIO; dy += PASO) CORRIMIENTOS.push({ dx, dy, d: Math.hypot(dx, dy) });
}
CORRIMIENTOS.sort((a, b) => a.d - b.d);

const seTocan = (a, b, aire) =>
  a.x < b.x + b.w + aire && a.x + a.w + aire > b.x && a.y < b.y + b.h + aire && a.y + a.h + aire > b.y;

const limitar = (v, min, max) => Math.max(min, Math.min(v, Math.max(min, max)));

/**
 * @param {object} boton rectángulo en su lugar preferido
 * @param {object[]} obstaculos lo que no se puede tapar
 * @param {object[]} zonas dónde debe quedar, en orden de preferencia (lo visible, todo el tablero)
 * @param {number} [aire] separación mínima con cada obstáculo
 * @returns {{x: number, y: number}} si no hay ningún lugar libre, el preferido dentro de la última zona
 */
export function ubicarBoton(boton, obstaculos, zonas, aire = 4) {
  const { w, h } = boton;
  const dentro = (zona, x, y) => ({
    x: limitar(x, zona.x, zona.x + zona.w - w),
    y: limitar(y, zona.y, zona.y + zona.h - h),
  });
  for (const zona of zonas) {
    if (zona.w < w || zona.h < h) continue;
    const base = dentro(zona, boton.x, boton.y);
    for (const { dx, dy } of CORRIMIENTOS) {
      const p = { x: base.x + dx, y: base.y + dy };
      const q = dentro(zona, p.x, p.y);
      if (q.x !== p.x || q.y !== p.y) continue;
      if (!obstaculos.some((o) => seTocan({ ...p, w, h }, o, aire))) return p;
    }
  }
  return dentro(zonas.at(-1), boton.x, boton.y);
}
