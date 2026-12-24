// Arrastre manteniendo presionado: nodos de Listas (MVP-27) y elementos de Pilas y colas (MVP-30).
//
// Distingue un toque corto de un arrastre, para que ambos gestos convivan en el mismo elemento:
// - Mouse o lápiz: se arrastra al mover más de UMBRAL px con el botón presionado.
// - Dedo: hay que mantener presionado ESPERA_MS sin moverse. Si el dedo se mueve antes, el
//   navegador desplaza la página o el tablero como siempre.
// Después de un arrastre se descarta el clic que envía el navegador al soltar.

const UMBRAL = 5;
const TOLERANCIA_DEDO = 10;
const ESPERA_MS = 220;
// El clic posterior a soltar llega de inmediato; pasado este tiempo ya es otro gesto.
const CLIC_POSTERIOR_MS = 400;
// Con `desplazarPagina`: a esta distancia del borde de la ventana la página avanza sola.
const BORDE = 64;
const PASO_MAXIMO = 14;

/**
 * @param {HTMLElement} raiz contenedor que escucha los gestos
 * @param {object} opciones
 * @param {string} opciones.selector elementos que se pueden arrastrar
 * @param {(el: HTMLElement) => boolean} [opciones.puede] si es falso, el gesto se ignora
 * @param {(el: HTMLElement, punto: {x: number, y: number}) => void} opciones.alTomar el elemento quedó tomado
 * @param {(el: HTMLElement, dx: number, dy: number, punto: {x: number, y: number}) => void} opciones.alMover
 *   distancia desde donde se tomó y posición del puntero en la ventana
 * @param {(el: HTMLElement, punto: {x: number, y: number}, cancelado: boolean) => void} opciones.alSoltar
 *   `cancelado`: el gesto se interrumpió (otro dedo, una llamada, Escape), no lo soltó el estudiante
 * @param {boolean} [opciones.desplazarPagina] la página avanza sola al llevar el elemento al borde
 * @returns {() => void} quita los escuchas
 */
export function escucharArrastre(raiz, { selector, puede = () => true, alTomar, alMover, alSoltar, desplazarPagina = false }) {
  let gesto = null; // { el, id, dedo, x, y, punto, tomado, espera }
  let soltadoEn = -Infinity;
  let cuadroDesplazar = 0;

  const avisarMovimiento = () => alMover(gesto.el, gesto.punto.x - gesto.x, gesto.punto.y - gesto.y, gesto.punto);

  /** Mientras el puntero sigue cerca del borde superior o inferior, desplaza la página. */
  function desplazar() {
    if (!gesto?.tomado) return;
    const { y } = gesto.punto;
    const falta = y < BORDE ? y - BORDE : Math.max(0, y - (window.innerHeight - BORDE));
    if (falta) {
      const antes = window.scrollY;
      window.scrollBy(0, Math.max(-1, Math.min(1, falta / BORDE)) * PASO_MAXIMO);
      if (window.scrollY !== antes) avisarMovimiento(); // cambió lo que hay bajo el puntero
    }
    cuadroDesplazar = requestAnimationFrame(desplazar);
  }

  function tomar() {
    gesto.tomado = true;
    // Con la captura, el arrastre sigue aunque el puntero salga del elemento.
    gesto.el.setPointerCapture?.(gesto.id);
    alTomar(gesto.el, gesto.punto);
    if (desplazarPagina) cuadroDesplazar = requestAnimationFrame(desplazar);
  }

  function terminar(cancelado = true) {
    if (!gesto) return;
    clearTimeout(gesto.espera);
    cancelAnimationFrame(cuadroDesplazar);
    const { el, tomado, punto } = gesto;
    gesto = null;
    if (!tomado) return;
    soltadoEn = performance.now();
    alSoltar(el, punto, cancelado);
  }

  function alBajar(evento) {
    soltadoEn = -Infinity;
    if (gesto) return terminar(); // un segundo dedo termina el gesto
    const el = evento.target.closest?.(selector);
    if (!el || evento.button > 0 || !puede(el)) return;
    const dedo = evento.pointerType === 'touch';
    gesto = { el, id: evento.pointerId, dedo, x: evento.clientX, y: evento.clientY, punto: { x: evento.clientX, y: evento.clientY }, tomado: false, espera: 0 };
    if (dedo) gesto.espera = setTimeout(tomar, ESPERA_MS);
  }

  function alMoverPuntero(evento) {
    if (!gesto || evento.pointerId !== gesto.id) return;
    // El botón se soltó fuera del contenedor antes de tomar el elemento.
    if (!gesto.dedo && evento.buttons === 0) return terminar();
    gesto.punto = { x: evento.clientX, y: evento.clientY };
    const dx = evento.clientX - gesto.x;
    const dy = evento.clientY - gesto.y;
    if (!gesto.tomado) {
      const distancia = Math.hypot(dx, dy);
      if (gesto.dedo) {
        if (distancia > TOLERANCIA_DEDO) terminar(); // está desplazando la página
        return;
      }
      if (distancia <= UMBRAL) return;
      tomar();
    }
    avisarMovimiento();
  }

  const alSubir = (evento) => {
    if (gesto && evento.pointerId === gesto.id) terminar(evento.type !== 'pointerup');
  };
  const alEscape = (evento) => {
    if (evento.key === 'Escape' && gesto?.tomado) terminar();
  };
  // Con el elemento tomado, el dedo ya no desplaza la página. Debe ser un escucha no pasivo.
  const alMoverDedo = (evento) => {
    if (gesto?.tomado && evento.cancelable) evento.preventDefault();
  };
  // En Android, mantener presionado abre el menú contextual y corta el gesto.
  const alMenu = (evento) => {
    if (gesto?.dedo) evento.preventDefault();
  };
  // En la fase de captura: el clic no llega a la vista. Los del teclado (detail 0) siempre pasan.
  const alClic = (evento) => {
    if (evento.detail > 0 && performance.now() - soltadoEn < CLIC_POSTERIOR_MS) {
      evento.stopPropagation();
      evento.preventDefault();
    }
    soltadoEn = -Infinity;
  };

  const escuchas = [
    ['pointerdown', alBajar],
    ['pointermove', alMoverPuntero],
    ['pointerup', alSubir],
    ['pointercancel', alSubir],
    ['touchmove', alMoverDedo, { passive: false }],
    ['contextmenu', alMenu],
    ['click', alClic, true],
  ];
  for (const [tipo, fn, opciones] of escuchas) raiz.addEventListener(tipo, fn, opciones);
  document.addEventListener('keydown', alEscape);
  return () => {
    document.removeEventListener('keydown', alEscape);
    cancelAnimationFrame(cuadroDesplazar);
    clearTimeout(gesto?.espera);
    gesto = null;
    for (const [tipo, fn, opciones] of escuchas) raiz.removeEventListener(tipo, fn, opciones);
  };
}
