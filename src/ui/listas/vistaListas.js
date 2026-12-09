// Vista del minijuego Listas enlazadas: nodos [dato | next], flechas, punteros,
// panel de código C con Deshacer y área de memoria perdida o liberada.
//
// Interacción "toque-toque":
//   1. Toca un puntero: una variable (head, aux, nuevo) o el campo next de un nodo.
//   2. Toca su destino: un nodo, NULL o malloc (nodo nuevo).
// Además: tocar el dato de un nodo permite cambiarlo, y el modo free libera un nodo.
import {
  crearSesion,
  estadoActual,
  lineas,
  registrar,
  deshacer,
  reiniciar,
  puedeDeshacer,
  reasignar,
  cambiarDato,
  liberarObjetivo,
  clasificarNodos,
  nombrar,
  SIN_CAMBIO,
} from '../../core/accionesLista.js';
import { hrefDe, RUTAS } from '../../core/rutas.js';
import { dibujarFlechas } from './flechas.js';
import './listas.css';

const CONFIGURACION_LIBRE = { variables: ['head', 'aux', 'nuevo'], lista: [3, 5, 7] };

const esc = (texto) =>
  String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const textoDato = (nodo) => (nodo.dato === null ? '?' : String(nodo.dato));

/**
 * Monta el minijuego en `raiz`. Devuelve una función para desmontarlo (al cambiar de pantalla).
 */
export function montarListas(raiz, { titulo = 'Listas enlazadas', configuracion = CONFIGURACION_LIBRE } = {}) {
  let sesion = crearSesion(configuracion);
  // modo: null | { tipo: 'puntero', fuente } | { tipo: 'free' } | { tipo: 'dato', nodo }
  let modo = null;
  let mensaje = null; // { tipo: 'ok' | 'aviso' | 'error', textos: [] }

  raiz.innerHTML = `
    <a class="volver" href="${hrefDe(RUTAS.inicio)}">← Volver al menú</a>
    <div class="listas-cabecera">
      <h1>${esc(titulo)}</h1>
      <p class="listas-intro">Práctica libre: reasigna punteros tocando primero el puntero y luego su destino. Cada acción escribe su línea de C.</p>
    </div>
    <div class="listas-juego">
      <div class="listas-principal">
        <p class="ayuda" id="ayuda" aria-live="polite"></p>
        <div class="barra" role="toolbar" aria-label="Acciones">
          <button type="button" class="boton" data-accion="null" data-foco="null">NULL</button>
          <button type="button" class="boton" data-accion="malloc" data-foco="malloc">malloc</button>
          <button type="button" class="boton boton-free" data-accion="free" data-foco="free" aria-pressed="false">free</button>
          <button type="button" class="boton boton-sutil" data-accion="cancelar" data-foco="cancelar">Cancelar</button>
        </div>
        <div class="panel-dato" hidden></div>
        <div class="mensaje" role="status"></div>
        <div class="tablero" tabindex="-1">
          <div class="tablero-contenido">
            <svg class="capa-flechas" aria-hidden="true"></svg>
            <div class="tablero-filas"></div>
          </div>
        </div>
        <p class="aviso-desliza" aria-hidden="true">Desliza para ver toda la lista →</p>
      </div>
      <aside class="panel-codigo" aria-labelledby="titulo-codigo">
        <h2 id="titulo-codigo">Código C</h2>
        <ol class="lineas-codigo"></ol>
        <div class="panel-codigo-botones">
          <button type="button" class="boton" data-accion="deshacer" data-foco="deshacer">Deshacer</button>
          <button type="button" class="boton boton-sutil" data-accion="reiniciar" data-foco="reiniciar">Reiniciar</button>
        </div>
      </aside>
    </div>`;

  const $ = (selector) => raiz.querySelector(selector);
  const contenido = $('.tablero-contenido');
  const svg = $('.capa-flechas');

  // -------------------------------------------------------------------------
  // Dibujo
  // -------------------------------------------------------------------------

  function htmlNodo(estado, id, extra = '') {
    const nodo = estado.nodos[id];
    const seleccionado = modo?.tipo === 'puntero' && modo.fuente.nodo === id;
    const datoTexto = textoDato(nodo);
    const nextTexto = nodo.next === null ? 'NULL' : '';
    const destinoNext = nodo.next === null ? 'NULL' : `el nodo ${textoDato(estado.nodos[nodo.next])}`;
    const clases = ['nodo', extra, seleccionado ? 'seleccionado' : ''].filter(Boolean).join(' ');
    const etiqueta =
      extra === 'perdido'
        ? '<span class="nodo-etiqueta">perdido</span>'
        : extra === 'liberado'
          ? '<span class="nodo-etiqueta">liberado</span>'
          : '';
    return `
      <div class="${clases}" data-nodo="${id}">
        <button type="button" class="celda celda-dato" data-accion="nodo" data-nodo="${id}" data-foco="dato-${id}"
          aria-label="Nodo con dato ${esc(datoTexto)}${extra ? ` (${extra})` : ''}">${esc(datoTexto)}</button>
        <button type="button" class="celda celda-next${nodo.next === null ? ' es-null' : ''}" data-accion="next" data-nodo="${id}"
          data-foco="next-${id}" aria-label="Puntero next del nodo ${esc(datoTexto)}, apunta a ${esc(destinoNext)}">
          ${nextTexto ? `<span>${nextTexto}</span>` : '<span class="punto" aria-hidden="true"></span>'}
        </button>
        ${etiqueta}
      </div>`;
  }

  function htmlCarril(titulo, clase, contenidoHtml) {
    return `
      <div class="carril ${clase}">
        <span class="carril-titulo">${titulo}</span>
        <div class="carril-nodos">${contenidoHtml}</div>
      </div>`;
  }

  function dibujarTablero(estado) {
    const grupos = clasificarNodos(estado);
    const variables = Object.keys(estado.punteros)
      .map((nombre) => {
        const valor = estado.punteros[nombre];
        const seleccionada = modo?.tipo === 'puntero' && modo.fuente.variable === nombre;
        const destino = valor === null ? 'NULL' : `el nodo ${textoDato(estado.nodos[valor])}`;
        return `<button type="button" class="variable${nombre === 'head' ? ' variable-head' : ''}${seleccionada ? ' seleccionado' : ''}"
            data-variable="${esc(nombre)}" data-accion="variable" data-foco="var-${esc(nombre)}"
            aria-label="Variable ${esc(nombre)}, apunta a ${esc(destino)}">
            <span class="variable-nombre">${esc(nombre)}</span>${valor === null ? '<span class="variable-null">= NULL</span>' : ''}
          </button>`;
      })
      .join('');

    const lista = grupos.lista.length
      ? grupos.lista.map((id) => htmlNodo(estado, id)).join('')
      : '<span class="carril-vacio">head = NULL: la lista está vacía</span>';
    let filas = `<div class="fila-variables">${variables}</div>`;
    filas += htmlCarril('Lista (desde head)', 'carril-lista', lista);
    if (grupos.fuera.length) {
      filas += htmlCarril('Fuera de la lista', 'carril-fuera', grupos.fuera.map((id) => htmlNodo(estado, id)).join(''));
    }
    if (grupos.perdidos.length || grupos.liberados.length) {
      const memoria =
        grupos.perdidos.map((id) => htmlNodo(estado, id, 'perdido')).join('') +
        grupos.liberados.map((id) => htmlNodo(estado, id, 'liberado')).join('');
      filas += htmlCarril('Memoria perdida o liberada', 'carril-memoria', memoria);
    }
    $('.tablero-filas').innerHTML = filas;
  }

  function expresionSeleccion(estado) {
    if (modo?.tipo !== 'puntero') return '';
    if (modo.fuente.variable) return modo.fuente.variable;
    const dueño = nombrar(estado, modo.fuente.nodo);
    return dueño ? `${dueño}->next` : 'el next de un nodo perdido';
  }

  function dibujarAyuda(estado) {
    let texto;
    if (modo?.tipo === 'puntero') {
      texto = `Ahora toca a dónde debe apuntar <code>${esc(expresionSeleccion(estado))}</code>: un nodo, <b>NULL</b> o <b>malloc</b> (nodo nuevo).`;
    } else if (modo?.tipo === 'free') {
      texto = 'Modo <b>free</b>: toca la variable o el nodo que quieres liberar.';
    } else if (modo?.tipo === 'dato') {
      texto = 'Escribe el nuevo dato del nodo.';
    } else {
      texto = 'Toca un <b>puntero</b> (una variable o el campo next de un nodo) para reasignarlo, o el <b>dato</b> de un nodo para cambiarlo.';
    }
    $('#ayuda').innerHTML = texto;
    const conFuente = modo?.tipo === 'puntero';
    $('[data-accion="null"]').disabled = !conFuente;
    $('[data-accion="malloc"]').disabled = !conFuente;
    $('[data-accion="free"]').setAttribute('aria-pressed', String(modo?.tipo === 'free'));
    $('[data-accion="cancelar"]').hidden = !modo;
    raiz.querySelector('.listas-juego').dataset.modo = modo?.tipo ?? '';
  }

  function dibujarPanelDato(estado) {
    const panel = $('.panel-dato');
    if (modo?.tipo !== 'dato') {
      panel.hidden = true;
      panel.innerHTML = '';
      return;
    }
    const nodo = estado.nodos[modo.nodo];
    const nombre = nombrar(estado, modo.nodo) ?? '?';
    panel.hidden = false;
    panel.innerHTML = `
      <form class="form-dato">
        <label for="entrada-dato"><code>${esc(nombre)}->dato =</code></label>
        <input id="entrada-dato" type="number" inputmode="numeric" step="1" required
          value="${nodo.dato ?? ''}" data-foco="entrada-dato">
        <button type="submit" class="boton">Aceptar</button>
        <button type="button" class="boton boton-sutil" data-accion="cancelar">Cancelar</button>
      </form>`;
  }

  function dibujarMensaje() {
    const caja = $('.mensaje');
    if (!mensaje) {
      caja.className = 'mensaje';
      caja.innerHTML = '';
      return;
    }
    caja.className = `mensaje mensaje-${mensaje.tipo}`;
    caja.innerHTML = mensaje.textos.map((t) => `<p>${t}</p>`).join('');
  }

  function dibujarCodigo() {
    const todas = lineas(sesion);
    const lista = $('.lineas-codigo');
    lista.innerHTML = todas.length
      ? todas.map((l, i) => `<li${i === todas.length - 1 ? ' class="ultima"' : ''}><code>${esc(l)}</code></li>`).join('')
      : '<li class="sin-lineas">Aún no hay acciones. Cada acción agrega aquí su línea de C.</li>';
    lista.scrollTop = lista.scrollHeight;
    $('[data-accion="deshacer"]').disabled = !puedeDeshacer(sesion);
    $('[data-accion="reiniciar"]').disabled = !puedeDeshacer(sesion);
  }

  function dibujar() {
    const enfocado = document.activeElement?.closest?.('[data-foco]')?.dataset.foco;
    const estado = estadoActual(sesion);
    dibujarTablero(estado);
    dibujarAyuda(estado);
    dibujarPanelDato(estado);
    dibujarMensaje();
    dibujarCodigo();
    redibujarFlechas();
    if (modo?.tipo === 'dato') {
      const entrada = $('#entrada-dato');
      entrada.focus();
      entrada.select();
    } else if (enfocado) {
      raiz.querySelector(`[data-foco="${CSS.escape(enfocado)}"]`)?.focus({ preventScroll: true });
    }
  }

  function redibujarFlechas() {
    const seleccion = modo?.tipo === 'puntero' ? modo.fuente : null;
    dibujarFlechas(contenido, svg, estadoActual(sesion), seleccion);
    const tablero = $('.tablero');
    tablero.classList.toggle('desborda', tablero.scrollWidth > tablero.clientWidth + 1);
  }

  // -------------------------------------------------------------------------
  // Acciones
  // -------------------------------------------------------------------------

  function aplicar(resultado) {
    modo = null;
    if (resultado.ok) {
      sesion = registrar(sesion, resultado);
      mensaje = resultado.avisos.length
        ? { tipo: 'aviso', textos: [`<code>${esc(resultado.linea)}</code>`, ...resultado.avisos.map((a) => esc(a.mensaje))] }
        : { tipo: 'ok', textos: [`<code>${esc(resultado.linea)}</code>`] };
    } else if (resultado.error.tipo === SIN_CAMBIO) {
      mensaje = { tipo: 'info', textos: [esc(resultado.error.mensaje)] };
    } else {
      mensaje = { tipo: 'error', textos: [esc(resultado.error.mensaje)] };
    }
    dibujar();
  }

  function seleccionarFuente(fuente) {
    const misma =
      modo?.tipo === 'puntero' &&
      ((fuente.variable && modo.fuente.variable === fuente.variable) || (fuente.nodo && modo.fuente.nodo === fuente.nodo));
    modo = misma ? null : { tipo: 'puntero', fuente };
    mensaje = null;
    dibujar();
  }

  function alTocar(evento) {
    const boton = evento.target.closest('[data-accion]');
    if (!boton || boton.disabled || !raiz.contains(boton)) return;
    const estado = estadoActual(sesion);
    const accion = boton.dataset.accion;

    switch (accion) {
      case 'variable':
        if (modo?.tipo === 'free') return aplicar(liberarObjetivo(estado, { variable: boton.dataset.variable }));
        return seleccionarFuente({ variable: boton.dataset.variable });
      case 'next':
        if (modo?.tipo === 'free') return aplicar(liberarObjetivo(estado, { nodo: boton.dataset.nodo }));
        return seleccionarFuente({ nodo: boton.dataset.nodo, campo: 'next' });
      case 'nodo':
        if (modo?.tipo === 'puntero') return aplicar(reasignar(estado, modo.fuente, { nodo: boton.dataset.nodo }));
        if (modo?.tipo === 'free') return aplicar(liberarObjetivo(estado, { nodo: boton.dataset.nodo }));
        modo = { tipo: 'dato', nodo: boton.dataset.nodo };
        mensaje = null;
        return dibujar();
      case 'null':
        return modo?.tipo === 'puntero' && aplicar(reasignar(estado, modo.fuente, { nulo: true }));
      case 'malloc':
        return modo?.tipo === 'puntero' && aplicar(reasignar(estado, modo.fuente, { malloc: true }));
      case 'free':
        modo = modo?.tipo === 'free' ? null : { tipo: 'free' };
        mensaje = null;
        return dibujar();
      case 'cancelar':
        modo = null;
        return dibujar();
      case 'deshacer':
        sesion = deshacer(sesion);
        modo = null;
        mensaje = { tipo: 'ok', textos: ['Se deshizo la última acción.'] };
        return dibujar();
      case 'reiniciar':
        sesion = reiniciar(sesion);
        modo = null;
        mensaje = { tipo: 'ok', textos: ['La lista volvió a su estado inicial.'] };
        return dibujar();
      default:
    }
  }

  function alEnviar(evento) {
    if (!evento.target.matches('.form-dato')) return;
    evento.preventDefault();
    const valor = Number($('#entrada-dato').value);
    aplicar(cambiarDato(estadoActual(sesion), modo.nodo, valor));
  }

  function alTeclado(evento) {
    if (evento.key === 'Escape' && modo) {
      modo = null;
      dibujar();
    }
  }

  raiz.addEventListener('click', alTocar);
  raiz.addEventListener('submit', alEnviar);
  document.addEventListener('keydown', alTeclado);
  const observador = new ResizeObserver(() => redibujarFlechas());
  observador.observe(contenido);
  dibujar();

  return function desmontar() {
    raiz.removeEventListener('click', alTocar);
    raiz.removeEventListener('submit', alEnviar);
    document.removeEventListener('keydown', alTeclado);
    observador.disconnect();
  };
}
