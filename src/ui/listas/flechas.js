// Dibuja las flechas de punteros (SVG) sobre el tablero, a partir de la posición real de
// cada caja en pantalla. Se vuelve a llamar cada vez que cambia el estado o el tamaño.

const NS = 'http://www.w3.org/2000/svg';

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

/** Camino de una variable (etiqueta arriba) hacia la parte superior del nodo. */
function caminoVariable(s, t) {
  const curva = Math.max(30, (t.y - s.y) / 2);
  return `M${s.x},${s.y} C${s.x},${s.y + curva} ${t.x},${t.y - curva} ${t.x},${t.y}`;
}

function linea(svg, d, clase) {
  const path = document.createElementNS(NS, 'path');
  path.setAttribute('d', d);
  path.setAttribute('class', `flecha ${clase}`);
  path.setAttribute('marker-end', `url(#punta-${clase.includes('variable') ? 'variable' : 'next'})`);
  svg.appendChild(path);
}

function definiciones() {
  const marcas = ['next', 'variable']
    .map(
      (tipo) => `<marker id="punta-${tipo}" class="punta-${tipo}" viewBox="0 0 10 10" refX="9" refY="5"
        markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker>`,
    )
    .join('');
  return `<defs>${marcas}</defs>`;
}

/**
 * @param {HTMLElement} contenido contenedor con position: relative que incluye nodos y variables
 * @param {SVGSVGElement} svg capa de flechas dentro de `contenido`
 * @param {object} estado estado del modelo de memoria
 * @param {object} seleccion fuente seleccionada ({ variable } o { nodo }) o null
 */
export function dibujarFlechas(contenido, svg, estado, seleccion) {
  svg.setAttribute('width', contenido.scrollWidth);
  svg.setAttribute('height', contenido.scrollHeight);
  svg.innerHTML = definiciones();

  const cajas = new Map();
  for (const el of contenido.querySelectorAll('.nodo[data-nodo]')) cajas.set(el.dataset.nodo, el);

  // Punteros next de cada nodo
  for (const [id, caja] of cajas) {
    const destino = estado.nodos[id].next;
    if (destino === null || !cajas.has(destino)) continue;
    const celda = caja.querySelector('.celda-next');
    const a = posicion(celda, contenido);
    const b = posicion(cajas.get(destino), contenido);
    const s = { x: a.x + a.w / 2, y: a.y + a.h / 2 };
    const t = { x: b.x, y: b.y + b.h / 2 };
    const bajo = Math.max(a.y + a.h, b.y + b.h) + 30;
    const clases = ['next'];
    if (estado.nodos[id].liberado || estado.nodos[destino].liberado) clases.push('tenue');
    if (caja.classList.contains('perdido')) clases.push('perdida');
    if (seleccion?.nodo === id) clases.push('seleccionada');
    linea(svg, caminoNext(s, t, bajo), clases.join(' '));
  }

  // Variables puntero (head, aux, nuevo...)
  for (const chip of contenido.querySelectorAll('.variable[data-variable]')) {
    const destino = estado.punteros[chip.dataset.variable];
    if (destino === null || !cajas.has(destino)) continue;
    const a = posicion(chip, contenido);
    const b = posicion(cajas.get(destino), contenido);
    const s = { x: a.x + a.w / 2, y: a.y + a.h };
    const t = { x: b.x + Math.min(b.w / 2, 30), y: b.y };
    const clases = ['variable'];
    if (chip.dataset.variable === 'head') clases.push('head');
    if (estado.nodos[destino].liberado) clases.push('tenue');
    if (seleccion?.variable === chip.dataset.variable) clases.push('seleccionada');
    linea(svg, caminoVariable(s, t), clases.join(' '));
  }
}
