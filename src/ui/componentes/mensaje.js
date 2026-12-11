// Componente común de retroalimentación para todos los minijuegos (MVP-05): éxito,
// felicitación por una operación del TDA, avisos, información y errores.
// Es una función pura que devuelve HTML, para usarla dentro de cualquier pantalla.
// Los estilos están en ui/estilos.css (.mensaje-*), compartidos por todos los minijuegos.

/** Escapa texto para insertarlo en HTML. */
export const esc = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Ícono de texto de cada tipo: el tipo no se distingue solo por el color. */
const ICONOS = { ok: '✓', exito: '★', info: 'i', aviso: '!', error: '✗' };

/**
 * @param {object} mensaje
 * @param {'ok'|'exito'|'info'|'aviso'|'error'} mensaje.tipo
 * @param {string} [mensaje.titulo] HTML ya escapado
 * @param {string[]} [mensaje.textos] párrafos, HTML ya escapado
 * @param {string[]} [mensaje.lista] puntos (p. ej. los problemas al Comprobar), HTML ya escapado
 * @param {{texto: string, href: string, externo?: boolean}[]} [mensaje.acciones] enlaces con forma de botón
 */
export function htmlMensaje({ tipo, titulo, textos = [], lista = [], acciones = [] }) {
  const icono = `<span class="mensaje-icono" aria-hidden="true">${ICONOS[tipo] ?? ''}</span>`;
  const partes = [];
  if (titulo) partes.push(`<p class="mensaje-titulo">${icono}<span>${titulo}</span></p>`);
  textos.forEach((texto, i) => {
    partes.push(!titulo && i === 0 ? `<p class="mensaje-titulo-suave">${icono}<span>${texto}</span></p>` : `<p>${texto}</p>`);
  });
  if (lista.length) partes.push(`<ul class="mensaje-lista">${lista.map((item) => `<li>${item}</li>`).join('')}</ul>`);
  if (acciones.length) {
    const enlaces = acciones.map(({ texto, href, externo }) =>
      externo
        ? `<a class="boton boton-accion" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(texto)} <span aria-hidden="true">↗</span><span class="solo-lector"> (se abre en otra pestaña)</span></a>`
        : `<a class="boton boton-accion" href="${esc(href)}">${esc(texto)}</a>`,
    );
    partes.push(`<div class="mensaje-acciones">${enlaces.join('')}</div>`);
  }
  return partes.join('');
}
