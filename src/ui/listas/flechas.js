// Dibuja las flechas de punteros (SVG) sobre el tablero, a partir de la posición real de
// cada caja en pantalla. Se vuelve a llamar cada vez que cambia el estado o el tamaño.
// Los punteros NULL o con basura (?) no tienen flecha: la celda muestra NULL o ?.
import { esNodo, campoList } from '../../core/listaEnlazada.js';

const NS = 'http://www.w3.org/2000/svg';
// Separación vertical entre la flecha next (arriba) y la prev (abajo) cuando hay lista doble.
const DESFASE = 9;

function posicion(elemento, contenido) {
  const r = elemento.getBoundingClientRect();
  const c = contenido.getBoundingClientRect();
  return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
}

/** Camino de un puntero next: recto si el destino está a la derecha; si no, un lazo por debajo. */
function caminoNext(s, t, bajo) {
  const dx = t.x - s.x;
  if (dx > 24 && Math.abs(t.y - s.y) < 4) return `M${s.x},${s.y} L${t.x},${t.y}`;
  if (dx > 24) return `M${s.x},${s.y} C${s.x + dx / 2},${s.y} ${t.x - dx / 2},${t.y} ${t.x},${t.y}`;
  return `M${s.x},${s.y} C${s.x + 60},${bajo} ${t.x - 60},${bajo} ${t.x},${t.y}`;
}

/** Camino de un puntero prev: recto si el destino está a la izquierda; si no, un lazo por debajo. */
function caminoPrev(s, t, bajo) {
  const dx = s.x - t.x;
  if (dx > 24 && Math.abs(t.y - s.y) < 4) return `M${s.x},${s.y} L${t.x},${t.y}`;
  if (dx > 24) return `M${s.x},${s.y} C${s.x - dx / 2},${s.y} ${t.x + dx / 2},${t.y} ${t.x},${t.y}`;
  return `M${s.x},${s.y} C${s.x - 60},${bajo} ${t.x + 60},${bajo} ${t.x},${t.y}`;
}

/** Camino de una variable (etiqueta arriba) hacia la parte superior del nodo. */
function caminoVariable(s, t) {
  const curva = Math.max(30, (t.y - s.y) / 2);
  return `M${s.x},${s.y} C${s.x},${s.y + curva} ${t.x},${t.y - curva} ${t.x},${t.y}`;
}

/** Caja de un nodo destino sin su asa de arrastre (laboratorio, MVP-17): las flechas llegan a las celdas. */
function cajaDestino(caja, contenido) {
  const b = posicion(caja, contenido);
  const asa = caja.querySelector(':scope > .asa');
  if (!asa) return b;
  const a = posicion(asa, contenido);
  const corte = a.x + a.w + 4 - b.x;
  return { ...b, x: b.x + corte, w: b.w - corte };
}

const TIPOS = ['next', 'prev', 'variable'];

function linea(svg, d, clase) {
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', d);
  path.setAttribute('class', `flecha ${clase}`);
  path.setAttribute('marker-end', `url(#punta-${TIPOS.find((t) => clase.split(' ').includes(t))})`);
  svg.appendChild(path);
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
 */
export function dibujarFlechas(contenido, svg, estado, seleccion) {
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
      const b = cajaDestino(cajas.get(destino), contenido);
      const bajo = Math.max(a.y + a.h, b.y + b.h) + (campo === 'next' ? 30 : 44);
      const clases = [campo];
      if (estado.nodos[id].liberado || estado.nodos[destino].liberado) clases.push('tenue');
      if (caja.classList.contains('perdido')) clases.push('perdida');
      if (seleccion?.nodo === id && (seleccion.campo ?? 'next') === campo) clases.push('seleccionada');
      if (campo === 'next') {
        const s = { x: a.x + a.w / 2, y: a.y + a.h / 2 - desfase };
        const t = { x: b.x, y: b.y + b.h / 2 - desfase };
        linea(svg, caminoNext(s, t, bajo), clases.join(' '));
      } else {
        const s = { x: a.x + a.w / 2, y: a.y + a.h / 2 + desfase };
        const t = { x: b.x + b.w, y: b.y + b.h / 2 + desfase };
        linea(svg, caminoPrev(s, t, bajo), clases.join(' '));
      }
    }
  }

  // Campos de list (head, tail, current) y variables locales (nuevo, aux...)
  for (const chip of contenido.querySelectorAll('.variable[data-variable]')) {
    const lugar = chip.dataset.variable;
    const destino = estado.punteros[lugar];
    if (!esNodo(destino) || !cajas.has(destino)) continue;
    const a = posicion(chip, contenido);
    const b = cajaDestino(cajas.get(destino), contenido);
    const s = { x: a.x + a.w / 2, y: a.y + a.h };
    const t = { x: b.x + Math.min(b.w / 2, 30), y: b.y };
    const clases = ['variable'];
    if (lugar === campoList('head')) clases.push('head');
    if (lugar === campoList('tail')) clases.push('tail');
    if (lugar === campoList('current')) clases.push('current');
    if (estado.nodos[destino].liberado) clases.push('tenue');
    if (seleccion?.variable === lugar) clases.push('seleccionada');
    linea(svg, caminoVariable(s, t), clases.join(' '));
  }
}
