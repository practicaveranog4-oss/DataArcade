// Dibuja las flechas de punteros (SVG) sobre el tablero, a partir de la posición real de
// cada caja en pantalla. Se vuelve a llamar cada vez que cambia el estado o el tamaño.
// Los punteros NULL o con basura (?) no tienen flecha: la celda muestra NULL o ?.
// MVP-18: cada flecha lleva debajo un trazo invisible y ancho (área táctil de 44 px) que la
// selecciona al tocarla, para cortarla (= NULL). Las cajas de nodos y variables quedan encima,
// así que sus celdas siguen recibiendo los toques.
import { esNodo, campoList } from '../../core/listaEnlazada.js';

const NS = 'http://www.w3.org/2000/svg';
// Separación vertical entre la flecha next (arriba) y la prev (abajo) cuando hay lista doble.
const DESFASE = 9;

function posicion(elemento, contenido) {
  const r = elemento.getBoundingClientRect();
  const c = contenido.getBoundingClientRect();
  return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
}

// Desde esta diferencia de altura los nodos están en filas distintas (un nodo mide 56 px de alto).
const OTRA_FILA = 64;

/**
 * Curva entre filas distintas (MVP-27): sale hacia el lado del puntero (1: derecha, next; -1:
 * izquierda, prev) y entra al destino por el lado opuesto, sin quedar oculta detrás de los nodos.
 */
function caminoEntreFilas(s, t, lado) {
  const giro = Math.min(150, Math.max(80, Math.abs(t.x - s.x) / 2));
  const borde = s.x + lado * s.alBorde;
  return `M${s.x},${s.y} L${borde},${s.y} C${borde + lado * giro},${s.y} ${t.x - lado * giro},${t.y} ${t.x},${t.y}`;
}

/** Camino de un puntero next: recto si el destino está a la derecha; si no, un lazo por debajo. */
function caminoNext(s, t, bajo) {
  const dx = t.x - s.x;
  if (Math.abs(t.y - s.y) > OTRA_FILA) return caminoEntreFilas(s, t, 1);
  if (dx > 24 && Math.abs(t.y - s.y) < 4) return `M${s.x},${s.y} L${t.x},${t.y}`;
  if (dx > 24) return `M${s.x},${s.y} C${s.x + dx / 2},${s.y} ${t.x - dx / 2},${t.y} ${t.x},${t.y}`;
  return `M${s.x},${s.y} C${s.x + 60},${bajo} ${t.x - 60},${bajo} ${t.x},${t.y}`;
}

/** Camino de un puntero prev: recto si el destino está a la izquierda; si no, un lazo por debajo. */
function caminoPrev(s, t, bajo) {
  const dx = s.x - t.x;
  if (Math.abs(t.y - s.y) > OTRA_FILA) return caminoEntreFilas(s, t, -1);
  if (dx > 24 && Math.abs(t.y - s.y) < 4) return `M${s.x},${s.y} L${t.x},${t.y}`;
  if (dx > 24) return `M${s.x},${s.y} C${s.x - dx / 2},${s.y} ${t.x + dx / 2},${t.y} ${t.x},${t.y}`;
  return `M${s.x},${s.y} C${s.x - 60},${bajo} ${t.x + 60},${bajo} ${t.x},${t.y}`;
}

/** Camino de una variable (etiqueta arriba) hacia la parte superior del nodo. */
function caminoVariable(s, t) {
  const curva = Math.max(30, (t.y - s.y) / 2);
  return `M${s.x},${s.y} C${s.x},${s.y + curva} ${t.x},${t.y - curva} ${t.x},${t.y}`;
}

const TIPOS = ['next', 'prev', 'variable'];
// Alto del área táctil de una flecha (MVP-18): 44 px, el mínimo cómodo para el dedo.
export const ALTO_TOQUE = 44;

/**
 * Dibuja una flecha. Si `fuente` viene ({ nodo, campo } o { variable }), antes dibuja su área
 * táctil invisible; `corrimiento` la desplaza en vertical para que next y prev, que en la lista
 * doble van muy juntas, no se tapen: cada una tiene su franja de 44 px, arriba o abajo.
 * Devuelve el trazo visible.
 */
function linea(svg, d, clase, fuente = null, corrimiento = 0) {
  if (fuente) {
    const golpe = document.createElementNS(NS, 'path');
    golpe.setAttribute('d', d);
    golpe.setAttribute('class', 'golpe-flecha');
    golpe.setAttribute('stroke-width', String(ALTO_TOQUE));
    if (corrimiento) golpe.setAttribute('transform', `translate(0 ${corrimiento})`);
    golpe.dataset.accion = 'flecha';
    if (fuente.variable) golpe.dataset.variable = fuente.variable;
    else {
      golpe.dataset.nodo = fuente.nodo;
      golpe.dataset.campo = fuente.campo;
    }
    svg.appendChild(golpe);
  }
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', d);
  path.setAttribute('class', `flecha ${clase}`);
  path.setAttribute('marker-end', `url(#punta-${TIPOS.find((t) => clase.split(' ').includes(t))})`);
  svg.appendChild(path);
  return path;
}

/** Punto medio de un trazo, para poner junto a él el botón «Cortar (= NULL)». */
function puntoMedio(path) {
  try {
    const p = path.getPointAtLength(path.getTotalLength() / 2);
    return { x: p.x, y: p.y };
  } catch {
    return null; // sin layout (pruebas) o trazo vacío
  }
}

function definiciones() {
  const marcas = TIPOS.map(
    (tipo) => `<marker id="punta-${tipo}" class="punta-${tipo}" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker>`,
  ).join('');
  return `<defs>${marcas}</defs>`;
}

/**
 * @param {HTMLElement} contenido contenedor con position: relative que incluye nodos y variables
 * @param {SVGSVGElement} svg capa de flechas dentro de `contenido`
 * @param {object} estado estado del modelo de memoria
 * @param {object} seleccion fuente seleccionada ({ variable } o { nodo, campo }) o null
 * @param {object} [opciones]
 * @param {boolean} [opciones.cortables] dibuja las áreas táctiles para cortar flechas (MVP-18)
 * @returns {{ corte: {x: number, y: number} | null }} punto medio de la flecha seleccionada
 */
export function dibujarFlechas(contenido, svg, estado, seleccion, { cortables = true } = {}) {
  let corte = null;
  svg.setAttribute('width', contenido.scrollWidth);
  svg.setAttribute('height', contenido.scrollHeight);
  svg.innerHTML = definiciones();

  const cajas = new Map();
  for (const el of contenido.querySelectorAll('.nodo[data-nodo]')) cajas.set(el.dataset.nodo, el);
  const desfase = estado.doble ? DESFASE : 0;

  // Punteros next y prev de cada nodo
  for (const [id, caja] of cajas) {
    for (const campo of estado.doble ? ['next', 'prev'] : ['next']) {
      const destino = estado.nodos[id][campo];
      if (!esNodo(destino) || !cajas.has(destino)) continue;
      const a = posicion(caja.querySelector(`.celda-${campo}`), contenido);
      const b = posicion(cajas.get(destino), contenido);
      const bajo = Math.max(a.y + a.h, b.y + b.h) + (campo === 'next' ? 30 : 44);
      const clases = [campo];
      if (estado.nodos[id].liberado || estado.nodos[destino].liberado) clases.push('tenue');
      if (caja.classList.contains('perdido')) clases.push('perdida');
      const seleccionada = seleccion?.nodo === id && (seleccion.campo ?? 'next') === campo;
      if (seleccionada) clases.push('seleccionada');
      // Un nodo liberado o perdido no tiene nombre en C: sus flechas no se pueden cortar.
      const fuente = cortables && !estado.nodos[id].liberado && !caja.classList.contains('perdido') ? { nodo: id, campo } : null;
      // En la lista doble, la franja de next va hacia arriba y la de prev hacia abajo.
      const corrimiento = estado.doble ? (campo === 'next' ? -1 : 1) * (ALTO_TOQUE / 2 - desfase) : 0;
      let trazo;
      if (campo === 'next') {
        const s = { x: a.x + a.w / 2, y: a.y + a.h / 2 - desfase, alBorde: a.w / 2 };
        const t = { x: b.x, y: b.y + b.h / 2 - desfase };
        trazo = linea(svg, caminoNext(s, t, bajo), clases.join(' '), fuente, corrimiento);
      } else {
        const s = { x: a.x + a.w / 2, y: a.y + a.h / 2 + desfase, alBorde: a.w / 2 };
        const t = { x: b.x + b.w, y: b.y + b.h / 2 + desfase };
        trazo = linea(svg, caminoPrev(s, t, bajo), clases.join(' '), fuente, corrimiento);
      }
      if (seleccionada) corte = puntoMedio(trazo);
    }
  }

  // Campos de list (head, tail, current) y variables locales (nuevo, aux...)
  for (const chip of contenido.querySelectorAll('.variable[data-variable]')) {
    const lugar = chip.dataset.variable;
    const destino = estado.punteros[lugar];
    if (!esNodo(destino) || !cajas.has(destino)) continue;
    const a = posicion(chip, contenido);
    const b = posicion(cajas.get(destino), contenido);
    const s = { x: a.x + a.w / 2, y: a.y + a.h };
    const t = { x: b.x + Math.min(b.w / 2, 30), y: b.y };
    const clases = ['variable'];
    if (lugar === campoList('head')) clases.push('head');
    if (lugar === campoList('tail')) clases.push('tail');
    if (lugar === campoList('current')) clases.push('current');
    if (estado.nodos[destino].liberado) clases.push('tenue');
    const seleccionada = seleccion?.variable === lugar;
    if (seleccionada) clases.push('seleccionada');
    const trazo = linea(svg, caminoVariable(s, t), clases.join(' '), cortables ? { variable: lugar } : null);
    if (seleccionada) corte = puntoMedio(trazo);
  }
  return { corte };
}
