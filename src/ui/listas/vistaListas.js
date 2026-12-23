// Vista del minijuego Listas enlazadas, con la convención del Lab 2 (ver DECISIONES.md):
// caja `List * list` con head, tail y current; nodos [prev | data | next] (lista doble) o
// [data | next] (lista simple); variables locales `Node *`; flechas; panel de código C con
// Deshacer y área de memoria perdida o liberada. Un puntero o dato sin inicializar se ve como `?`.
//
// Retroalimentación (MVP-05): los errores graves se avisan al momento y la acción no se aplica;
// Comprobar revisa la memoria; el elemento con problema se resalta en el tablero.
// Operaciones del TDA (MVP-11): al completar a mano un pushFront, pushCurrent, popCurrent...
// se felicita al estudiante y se ofrece programarlo en IDE C (solo en Práctica libre: en los
// niveles se valida con Comprobar).
// Niveles con objetivo (MVP-06): #/listas?nivel=N carga un nivel de nivelesListas.js, con
// enunciado, objetivo visible y Comprobar contra el objetivo; #/listas es la práctica libre.
//
// Interacción "toque-toque":
//   1. Toca un nodo: queda como origen con su next (MVP-28, conexionLista.js). En la lista doble se
//      cambia a prev con los botones que aparecen bajo el nodo o tocando su celda. También se puede
//      tocar directamente una celda next o prev, un campo de list o una variable local.
//   2. Toca su destino: cualquier parte de otro nodo, NULL o malloc (nodo nuevo).
// Además: el botón «data» bajo el nodo elegido abre su panel, y el modo free libera un nodo.
//
// Cortar flechas (MVP-18, Práctica libre y niveles): tocar una flecha selecciona su puntero (como
// tocar su celda) y muestra junto a ella «Cortar (= NULL)»; en escritorio, doble clic en la flecha
// corta de una vez. Se puede cortar cualquier flecha: next, prev, head, tail, current y variables
// locales. Si el corte deja un nodo inaccesible, se bloquea el tablero (MVP-12).
//
// Variables int (MVP-19, Práctica libre y nivel 4): en el panel del data, además de cambiarlo, se
// puede asignar a una variable (`int x = aux->data;`). Las variables se dibujan en el tablero
// (MVP-28) y se imprimen con printf en la «Salida» y, en el nivel 4, termina con return: después de return solo quedan
// Deshacer y Reiniciar, y el nivel se comprueba solo.
//
// Modo laboratorio (MVP-17, solo Práctica libre): botón «Crear nodo» (malloc en nuevo, nuevo2…) y
// tablero como lienzo: cada nodo se queda donde está aunque cambien los punteros. Desde MVP-27 los
// niveles usan el mismo lienzo y el nodo se mueve manteniéndolo presionado en cualquier punto, o con
// las flechas del teclado desde una de sus celdas. La posición es solo visual: no cambia ningún
// puntero, no escribe código y no pasa por Deshacer.
import {
  crearSesion,
  estadoActual,
  lineas,
  registrar,
  deshacer,
  reiniciar,
  puedeDeshacer,
  bloqueo,
  reasignar,
  cambiarDato,
  liberarObjetivo,
  clasificarNodos,
  nombrar,
  crearNodoLibre,
  SIN_CAMBIO,
  variablesDe,
  guardarDato,
  declararInt,
  imprimirInt,
  retornarInt,
  retornoDe,
} from '../../core/accionesLista.js';
import { NUEVA } from '../../core/variables.js';
import { htmlVariablesTablero, htmlSalida, htmlGuardarEn } from '../componentes/variables.js';
import { ubicarBoton } from '../../core/ubicarBoton.js';
import { tocarNodo } from '../../core/conexionLista.js';
import { crearMemoria, nombrePantalla } from '../../core/memoriaPantallas.js';
import { ubicarNodos, limitarPosicion, tamañoLienzo } from '../../core/posicionesLista.js';
import {
  BASURA,
  CAMPOS_LIST,
  LUGARES_LIST,
  PROBLEMAS,
  campoList,
  compararConObjetivo,
  recorrerLista,
  ubicarExpresion,
} from '../../core/listaEnlazada.js';
import { detectarEnPasos } from '../../core/operacionesTDA.js';
import { enlaceOperacion, enlaceLab, LABS } from '../../core/ideC.js';
import { escucharArrastre } from '../componentes/arrastre.js';
import { htmlMensaje, esc } from '../componentes/mensaje.js';
import { hrefDe, RUTAS } from '../../core/rutas.js';
import {
  NIVELES_LISTAS,
  comprobarNivel,
  operacionDelNivel,
  siguienteNivel,
  textoCurrentObjetivo,
  textoObjetivo,
  pideRetorno,
} from '../../core/nivelesListas.js';
import { dibujarFlechas } from './flechas.js';
import './listas.css';

// En el laboratorio, nuevo, nuevo2… los declara «Crear nodo»; aux está desde el inicio.
const CONFIGURACION_LIBRE = { locales: ['aux'], lista: [3, 5, 7], doble: true };
// Doble clic en una flecha dentro de este tiempo: corta de una vez (MVP-18, escritorio).
const DOBLE_CLIC_MS = 450;
// Paso de un nodo con las flechas del teclado (con Mayús, el triple).
const PASO_TECLADO = 20;

const textoDato = (nodo) => (nodo.data === null || nodo.data === BASURA ? '?' : String(nodo.data));

/** Texto corto de a dónde apunta un puntero, para lectores de pantalla. */
function destinoLegible(estado, valor) {
  if (valor === null) return 'NULL';
  if (valor === BASURA) return 'basura, sin inicializar';
  return `el nodo ${textoDato(estado.nodos[valor])}`;
}

/** Contenido visible de una celda o etiqueta puntero: NULL, ? o un punto (la flecha sale de ahí). */
function contenidoPuntero(valor) {
  if (valor === null) return '<span>NULL</span>';
  if (valor === BASURA) return '<span class="marca-basura">?</span>';
  return '<span class="punto" aria-hidden="true"></span>';
}

const clasePuntero = (valor) => (valor === null ? ' es-null' : valor === BASURA ? ' es-basura' : '');

const SIN_RESALTAR = { nodos: [], variables: [], celdas: [] };

/** Une resaltados: { nodos: [id], variables: ['aux'], celdas: ['n2:next'] }. */
function resaltar(...partes) {
  const r = { nodos: [], variables: [], celdas: [] };
  for (const p of partes) {
    if (!p) continue;
    if (p.variable) r.variables.push(p.variable);
    else if (p.nodo && p.campo) r.celdas.push(`${p.nodo}:${p.campo}`);
    else if (p.nodo) r.nodos.push(p.nodo);
  }
  return r;
}

/** Elemento a resaltar por cada problema de Comprobar. */
function ubicarProblema(problema) {
  const nodo = problema.nodos?.[0];
  switch (problema.tipo) {
    case PROBLEMAS.TAIL_INCORRECTO:
      return { variable: campoList('tail') };
    case PROBLEMAS.CURRENT_INCORRECTO:
      return { variable: campoList('current') };
    case PROBLEMAS.PREV_INCORRECTO:
      return { nodo, campo: 'prev' };
    case PROBLEMAS.LISTA_CON_BASURA:
    case PROBLEMAS.LISTA_CIRCULAR:
      return nodo ? { nodo, campo: 'next' } : null;
    default:
      return nodo ? { nodo } : null;
  }
}

const capitalizar = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

/** Mensaje de felicitación por una operación del Lab 2, con el botón hacia IDE C. */
function mensajeFelicitacion(op) {
  const textos = [
    `${esc(capitalizar(op.descripcion))}, sin fugas de memoria y con <code>head</code>, <code>tail</code> y <code>current</code> como los deja el Lab 2.`,
    `En IDE C se programa en el <b>paso ${op.paso} del ${esc(op.lab.titulo)}</b> (${esc(op.lab.tema)}): <code>${esc(op.firma)}</code>.`,
  ];
  if (op.nota) textos.push(esc(op.nota));
  if (!op.doble) textos.push('Ojo: en el Lab 2 la lista es doble, así que en C también tendrás que enlazar <code>prev</code>.');
  return {
    tipo: 'exito',
    titulo: `¡Felicidades, acabas de implementar un <code>${esc(op.id)}</code>!`,
    textos,
    acciones: [{ texto: 'Prográmalo en IDE C', href: enlaceOperacion(op), externo: true }],
  };
}

/** Pestañas: práctica libre y un enlace por nivel (#/listas?nivel=N). */
function htmlNavNiveles(nivel) {
  const pestaña = (href, texto, actual) =>
    `<li><a class="pestaña-nivel" href="${href}"${actual ? ' aria-current="page"' : ''} data-foco="nav-${esc(texto)}">${texto}</a></li>`;
  return `
    <nav class="nav-niveles" aria-label="Niveles">
      <ul>
        ${pestaña(hrefDe(RUTAS.listas), 'Práctica libre', !nivel)}
        ${NIVELES_LISTAS.map((n) => pestaña(hrefDe(RUTAS.listas, { nivel: n.numero }), `Nivel ${n.numero}`, nivel?.numero === n.numero)).join('')}
      </ul>
    </nav>`;
}

/** Enunciado, objetivo visible y pista de un nivel. */
function htmlEnunciado(nivel) {
  const op = operacionDelNivel(nivel);
  const current = textoCurrentObjetivo(nivel);
  const conRetorno = pideRetorno(nivel);
  return `
    <section class="enunciado" aria-labelledby="titulo-nivel">
      <h2 id="titulo-nivel">Nivel ${nivel.numero}: ${esc(nivel.titulo)} <span class="etiqueta-op">${esc(op?.id ?? nivel.etiqueta)}</span></h2>
      <p>${nivel.enunciado}</p>
      <dl class="objetivo">
        <div><dt>${conRetorno ? 'La lista queda' : 'Objetivo'}</dt><dd><code>${esc(textoObjetivo(nivel))}</code></dd></div>
        ${current === null ? '' : `<div><dt><code>list->current</code></dt><dd>${esc(current)}</dd></div>`}
        ${conRetorno ? '<div><dt>Retorna</dt><dd>el dato mayor, con <code>return</code></dd></div>' : ''}
      </dl>
      <p class="objetivo-nota">${
        conRetorno
          ? 'Al hacer <b>return</b> la función termina y se comprueba sola: también se revisa que la lista no cambie y que no queden fugas.'
          : 'Al terminar, presiona <b>Comprobar</b>: también se revisan <code>list->tail</code>, los <code>prev</code> y que no queden fugas.'
      }</p>
      ${nivel.pista ? `<details class="pista"><summary>Ver pista</summary><p>${nivel.pista}</p></details>` : ''}
    </section>`;
}

/**
 * Monta el minijuego en `raiz`. Devuelve una función para desmontarlo (al cambiar de pantalla).
 * @param {object} opciones
 * @param {string} [opciones.titulo]
 * @param {object} [opciones.nivel] nivel de nivelesListas.js (sin nivel: práctica libre)
 * @param {object} [opciones.configuracion] estado inicial (ver crearEstado)
 * @param {object} [opciones.memoria] dónde queda guardada la pantalla al salir (MVP-26)
 * @param {boolean} [opciones.selectorTipo] muestra el selector lista doble / simple (práctica libre)
 */
export function montarListas(
  raiz,
  {
    titulo = 'Listas enlazadas',
    nivel = null,
    configuracion = nivel ? nivel.inicial : CONFIGURACION_LIBRE,
    selectorTipo = !nivel,
    memoria = crearMemoria(),
  } = {},
) {
  const laboratorio = !nivel;
  // Variables (MVP-19): en Práctica libre y en los niveles que terminan con return.
  const conVariables = laboratorio || pideRetorno(nivel);
  // Lo guardado de esta pantalla (MVP-26); lista doble y simple se guardan por separado.
  const pantalla = nombrePantalla('listas', nivel?.numero ?? null);
  const variante = () => (configuracion.doble ? 'doble' : 'simple');
  const ultima = memoria.ultimaVariante(pantalla);
  if (ultima) configuracion = { ...configuracion, doble: ultima === 'doble' };
  let sesion = crearSesion(configuracion);
  // Posición visual de cada nodo en el lienzo: { n1: { x, y } } (ver posicionesLista.js).
  let posiciones = {};
  // modo: null | { tipo: 'puntero', fuente } | { tipo: 'free' } | { tipo: 'dato', nodo }
  let modo = null;
  let mensaje = null; // ver htmlMensaje: { tipo, titulo?, textos, lista?, acciones? }
  let resaltado = SIN_RESALTAR; // elementos con problema que se marcan en el tablero
  let ultimoClicFlecha = null; // { fuente, t }: para el doble clic en una flecha (MVP-18)

  /** Guarda cómo quedó la pantalla. Un puntero a medio elegir (modo) no se guarda. */
  function guardarPantalla() {
    memoria.guardar(pantalla, { sesion, posiciones, mensaje, resaltado }, variante());
  }
  /** Vuelve a lo guardado de la variante actual; si no hay nada, devuelve false. */
  function recuperarPantalla() {
    const foto = memoria.leer(pantalla, variante());
    if (foto) ({ sesion, posiciones, mensaje, resaltado } = foto);
    return Boolean(foto);
  }
  recuperarPantalla();

  raiz.innerHTML = `
    <a class="volver" href="${hrefDe(RUTAS.inicio)}">← Volver al menú</a>
    <div class="listas-cabecera">
      <h1 tabindex="-1">${esc(titulo)}</h1>
      ${htmlNavNiveles(nivel)}
      ${
        nivel
          ? htmlEnunciado(nivel)
          : '<p class="listas-intro">Laboratorio: crea nodos con <b>Crear nodo</b> y conéctalos tocando primero uno y luego el otro. Cada acción escribe su línea de C. Mantén presionado un nodo y muévelo para ordenar el diagrama: eso no cambia ningún puntero. Los punteros sin inicializar tienen basura (<code>?</code>): asígnalos antes de usarlos.</p>'
      }
      ${
        selectorTipo
          ? `<div class="selector-tipo" role="group" aria-label="Tipo de lista">
              <button type="button" class="boton boton-tipo" data-accion="tipo" data-doble="true" data-foco="tipo-doble">Lista doble</button>
              <button type="button" class="boton boton-tipo" data-accion="tipo" data-doble="false" data-foco="tipo-simple">Lista simple</button>
            </div>`
          : ''
      }
    </div>
    <div class="listas-juego">
      <div class="listas-principal">
        <div class="zona-superior">
        <p class="ayuda" id="ayuda" aria-live="polite"></p>
        <div class="barra" role="toolbar" aria-label="Acciones">
          ${laboratorio ? '<button type="button" class="boton boton-crear" data-accion="crear-nodo" data-foco="crear-nodo">Crear nodo</button>' : ''}
          <button type="button" class="boton" data-accion="null" data-foco="null">NULL</button>
          <button type="button" class="boton" data-accion="malloc" data-foco="malloc">malloc</button>
          <button type="button" class="boton boton-free" data-accion="free" data-foco="free" aria-pressed="false">free</button>
          <button type="button" class="boton boton-sutil" data-accion="cancelar" data-foco="cancelar">Cancelar</button>
        </div>
        <div class="panel-dato" hidden></div>
        <div class="mensaje" role="status"></div>
        </div>
        <div class="tablero" tabindex="-1">
          <div class="tablero-contenido">
            <svg class="capa-flechas" aria-hidden="true"></svg>
            <div class="tablero-filas"></div>
            <button type="button" class="boton boton-cortar" data-accion="cortar" data-foco="cortar" hidden>Cortar (= NULL)</button>
          </div>
        </div>
        <p id="ayuda-mover" class="solo-lector">Para mover el nodo en el dibujo, usa las flechas del teclado desde una de sus celdas. No cambia ningún puntero.</p>
        <p class="aviso-desliza" aria-hidden="true">Desliza para ver toda la lista →</p>
        ${conVariables ? '<div class="panel-variables salida-lista"></div>' : ''}
      </div>
      <aside class="panel-codigo" aria-labelledby="titulo-codigo">
        <h2 id="titulo-codigo">Código C</h2>
        <ol class="lineas-codigo"></ol>
        <div class="panel-codigo-botones">
          <button type="button" class="boton boton-comprobar" data-accion="comprobar" data-foco="comprobar">Comprobar</button>
          <button type="button" class="boton" data-accion="deshacer" data-foco="deshacer">Deshacer</button>
          <button type="button" class="boton boton-sutil" data-accion="reiniciar" data-foco="reiniciar">Reiniciar</button>
        </div>
        <div class="acceso-ide-c">
          <p>Si quieres practicar código, pruébalo en IDE C</p>
          <a class="boton boton-ide-c" href="${esc(enlaceLab(LABS.lista))}" target="_blank" rel="noopener noreferrer">IDE C - Lab 2 <span aria-hidden="true">↗</span><span class="solo-lector"> (se abre en otra pestaña)</span></a>
        </div>
      </aside>
    </div>`;

  const $ = (selector) => raiz.querySelector(selector);
  const contenido = $('.tablero-contenido');
  const svg = $('.capa-flechas');

  // -------------------------------------------------------------------------
  // Dibujo
  // -------------------------------------------------------------------------

  const fuenteSeleccionada = () => (modo?.tipo === 'puntero' ? modo.fuente : null);

  function esSeleccion(fuente) {
    const s = fuenteSeleccionada();
    if (!s) return false;
    if (fuente.variable) return s.variable === fuente.variable;
    return s.nodo === fuente.nodo && (s.campo ?? 'next') === (fuente.campo ?? 'next');
  }

  function htmlCeldaPuntero(estado, id, campo) {
    const nodo = estado.nodos[id];
    const valor = nodo[campo];
    const seleccionada = esSeleccion({ nodo: id, campo }) ? ' seleccionada' : '';
    const problema = resaltado.celdas.includes(`${id}:${campo}`) ? ' con-problema' : '';
    return `<button type="button" class="celda celda-${campo}${clasePuntero(valor)}${seleccionada}${problema}" data-accion="${campo}" data-nodo="${id}"
        data-foco="${campo}-${id}" aria-label="Puntero ${campo} del nodo ${esc(textoDato(nodo))}, ${valor === BASURA ? 'tiene' : 'apunta a'} ${esc(destinoLegible(estado, valor))}">
        ${contenidoPuntero(valor)}
      </button>`;
  }

  function htmlNodo(estado, id, extra = '') {
    const nodo = estado.nodos[id];
    const datoTexto = textoDato(nodo);
    const problema = resaltado.nodos.includes(id) ? 'con-problema' : '';
    const fuente = fuenteSeleccionada();
    const esOrigen = fuente?.nodo === id;
    const accion = esOrigen ? '. Es el origen: quitar la selección' : fuente ? '. Conectar aquí' : '';
    const clases = ['nodo', estado.doble ? 'doble' : 'simple', extra, problema, esOrigen && 'origen'].filter(Boolean).join(' ');
    const etiqueta = extra ? `<span class="nodo-etiqueta">${extra}</span>` : '';
    const basuraDato = nodo.data === BASURA ? ' es-basura' : '';
    const { x, y } = posiciones[id];
    return `
      <div class="${clases}" data-nodo="${id}" role="group" aria-label="Nodo ${esc(datoTexto)}" aria-describedby="ayuda-mover" style="left:${x}px;top:${y}px">
        ${estado.doble ? htmlCeldaPuntero(estado, id, 'prev') : ''}
        <button type="button" class="celda celda-dato${basuraDato}" data-accion="nodo" data-nodo="${id}" data-foco="dato-${id}"
          aria-label="Nodo con data ${nodo.data === BASURA ? 'basura, sin inicializar' : esc(datoTexto)}${extra ? ` (${extra})` : ''}${accion}">${
            nodo.data === BASURA ? '<span class="marca-basura">?</span>' : esc(datoTexto)
          }</button>
        ${htmlCeldaPuntero(estado, id, 'next')}
        ${etiqueta}${esOrigen ? htmlOpcionesNodo(estado, fuente.campo) : ''}
      </div>`;
  }

  /** Botones bajo el nodo elegido como origen (MVP-28): qué puntero conectar y abrir su data. */
  function htmlOpcionesNodo(estado, elegido) {
    const punteros = (estado.doble ? ['prev', 'next'] : []).map(
      (campo) =>
        `<button type="button" class="boton boton-opcion" data-accion="elegir-campo" data-campo="${campo}" data-foco="opcion-${campo}"
          aria-pressed="${campo === elegido}" aria-label="Conectar ${campo}">${campo}</button>`,
    );
    return `<div class="opciones-nodo" role="group" aria-label="Opciones del nodo">${punteros.join('')}
        <button type="button" class="boton boton-opcion" data-accion="abrir-dato" data-foco="opcion-data" aria-label="Abrir el data del nodo">data…</button>
      </div>`;
  }

  /** Botón de un puntero con nombre: un campo de list o una variable local. */
  function htmlPuntero(estado, lugar, etiquetaVisible, clasesExtra) {
    const valor = estado.punteros[lugar];
    const seleccionada = esSeleccion({ variable: lugar }) ? ' seleccionado' : '';
    const problema = resaltado.variables.includes(lugar) ? ' con-problema' : '';
    const valorVisible =
      valor === null ? '<span class="variable-valor">= NULL</span>' : valor === BASURA ? '<span class="variable-valor marca-basura">= ?</span>' : '';
    return `<button type="button" class="variable ${clasesExtra}${clasePuntero(valor)}${seleccionada}${problema}"
        data-variable="${esc(lugar)}" data-accion="variable" data-foco="var-${esc(lugar)}"
        aria-label="${esc(lugar)}, ${valor === BASURA ? 'tiene' : 'apunta a'} ${esc(destinoLegible(estado, valor))}">
        <span class="variable-nombre">${esc(etiquetaVisible)}</span>${valorVisible}
      </button>`;
  }

  function dibujarTablero(estado) {
    const grupos = clasificarNodos(estado);
    const camposList = CAMPOS_LIST.map((campo) =>
      htmlPuntero(estado, campoList(campo), campo, `campo-list campo-${campo}`),
    ).join('');
    const locales = Object.keys(estado.punteros)
      .filter((lugar) => !LUGARES_LIST.includes(lugar))
      .map((lugar) => htmlPuntero(estado, lugar, lugar, 'variable-local'))
      .join('');

    // Las variables int van arriba: así las flechas, que bajan desde los punteros, no las cruzan.
    const enteras = conVariables ? htmlVariablesTablero(variablesDe(estado), { conRetorno: !laboratorio }) : '';
    const filas = `${enteras}
      <div class="fila-variables">
        <div class="caja-list" role="group" aria-label="List * list">
          <span class="caja-list-nombre"><span class="tipo-c">List *</span> list</span>
          <div class="caja-list-campos">${camposList}</div>
        </div>
        ${locales ? `<div class="locales" role="group" aria-label="Variables locales Node *"><span class="tipo-c">Node *</span>${locales}</div>` : ''}
      </div>`;
    $('.tablero-filas').innerHTML = filas + htmlLienzo(estado, grupos);
  }

  /** Texto de la lista desde list->head, porque en el lienzo los nodos no están en fila. */
  function textoRecorrido(estado) {
    const r = recorrerLista(estado);
    const datos = r.datos.map((d) => (Number.isInteger(d) ? d : '?'));
    if (!datos.length && !r.basura) return 'vacía (list->head = NULL)';
    let fin = 'NULL';
    if (r.circular) fin = '… (vuelve a un nodo: es un ciclo)';
    else if (r.basura) fin = '? (basura)';
    else if (r.liberado) fin = '(nodo liberado)';
    return [...datos, fin].join(' → ');
  }

  /** Lienzo: cada nodo en su posición; se mueve manteniéndolo presionado. */
  function htmlLienzo(estado, grupos) {
    posiciones = ubicarNodos(estado, posiciones);
    const { ancho, alto } = tamañoLienzo(posiciones, estado.doble);
    const etiqueta = (id) => (grupos.perdidos.includes(id) ? 'perdido' : grupos.liberados.includes(id) ? 'liberado' : '');
    const nodos = Object.keys(estado.nodos).map((id) => htmlNodo(estado, id, etiqueta(id))).join('');
    return `
      <p class="recorrido"><span class="carril-titulo">Lista desde list->head</span> <code>${esc(textoRecorrido(estado))}</code></p>
      <div class="lienzo" style="width:${ancho}px;height:${alto}px">${nodos}</div>`;
  }

  /** ¿El puntero seleccionado apunta a un nodo (tiene flecha que cortar)? */
  function tieneFlecha(estado) {
    const fuente = fuenteSeleccionada();
    if (!fuente) return false;
    const valor = fuente.variable ? estado.punteros[fuente.variable] : estado.nodos[fuente.nodo][fuente.campo ?? 'next'];
    return valor !== null && valor !== BASURA;
  }

  function expresionSeleccion(estado) {
    const fuente = fuenteSeleccionada();
    if (!fuente) return '';
    if (fuente.variable) return fuente.variable;
    const campo = fuente.campo ?? 'next';
    const dueño = nombrar(estado, fuente.nodo);
    return dueño ? `${dueño}->${campo}` : `el ${campo} de un nodo perdido`;
  }

  function dibujarAyuda(estado) {
    let texto;
    if (modo?.tipo === 'puntero') {
      const enNodo = Boolean(modo.fuente.nodo);
      const otro = modo.fuente.campo === 'prev' ? 'next' : 'prev';
      const opciones = estado.doble ? ` Bajo el nodo puedes cambiar a <b>${otro}</b> o abrir su <b>data</b>.` : ' El botón <b>data</b>, bajo el nodo, permite cambiar su valor.';
      texto = `Ahora toca a dónde debe apuntar <code>${esc(expresionSeleccion(estado))}</code>: ${enNodo ? 'otro' : 'un'} nodo, <b>NULL</b> o <b>malloc</b> (nodo nuevo).${enNodo ? opciones : ''}${
        tieneFlecha(estado) ? ' Para dejarlo en <code>NULL</code> también sirve <b>Cortar (= NULL)</b>, junto a la flecha.' : ''
      }`;
    } else if (modo?.tipo === 'free') {
      texto = 'Modo <b>free</b>: toca la variable o el nodo que quieres liberar.';
    } else if (modo?.tipo === 'dato') {
      texto = conVariables
        ? 'Escribe el nuevo valor de <code>data</code>, o asígnalo a una variable con <b>Asignar a</b>.'
        : 'Escribe el nuevo valor de <code>data</code>.';
    } else {
      const campos = estado.doble ? '<code>next</code> (o elige <code>prev</code>)' : '<code>next</code>';
      texto = `Toca un <b>nodo</b> y luego otro para conectarlos con ${campos}. También puedes partir de un campo de <code>list</code> o de una variable. Toca una <b>flecha</b> para cortarla (= <code>NULL</code>). <b>Mantén presionado</b> un nodo para moverlo.`;
    }
    $('#ayuda').innerHTML = texto;
    const conFuente = modo?.tipo === 'puntero';
    $('[data-accion="null"]').disabled = !conFuente;
    $('[data-accion="malloc"]').disabled = !conFuente;
    $('[data-accion="free"]').setAttribute('aria-pressed', String(modo?.tipo === 'free'));
    $('[data-accion="cancelar"]').hidden = !modo;
    raiz.querySelector('.listas-juego').dataset.modo = modo?.tipo ?? '';
    for (const boton of raiz.querySelectorAll('.boton-tipo')) {
      boton.setAttribute('aria-pressed', String(boton.dataset.doble === String(estado.doble)));
    }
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
    const valor = Number.isInteger(nodo.data) ? nodo.data : '';
    panel.hidden = false;
    panel.innerHTML = `
      <form class="form-dato">
        <label for="entrada-dato"><code>${esc(nombre)}->data =</code></label>
        <input id="entrada-dato" type="number" inputmode="numeric" step="1" required
          value="${valor}" data-foco="entrada-dato">
        <button type="submit" class="boton">Aceptar</button>
        <button type="button" class="boton boton-sutil" data-accion="cancelar">Cancelar</button>
      </form>
      ${
        conVariables
          ? htmlGuardarEn(variablesDe(estado), null, 'Asignar a', { conNoGuardar: false, accion: 'guardar-dato', verbo: 'Asignar a' })
          : ''
      }`;
  }

  /** «Salida» de printf y lo que retornó la función; las variables están en el tablero. */
  function dibujarSalida(estado) {
    if (conVariables) $('.salida-lista').innerHTML = htmlSalida(variablesDe(estado));
  }

  function dibujarMensaje() {
    const caja = $('.mensaje');
    if (!mensaje) {
      caja.className = 'mensaje';
      caja.innerHTML = '';
      return;
    }
    caja.className = `mensaje mensaje-${mensaje.tipo}`;
    caja.innerHTML = htmlMensaje(mensaje);
  }

  function dibujarCodigo() {
    const todas = lineas(sesion);
    const lista = $('.lineas-codigo');
    lista.innerHTML = todas.length
      ? todas.map((l, i) => `<li${i === todas.length - 1 ? ' class="ultima"' : ''}><code>${esc(l)}</code></li>`).join('')
      : '<li class="sin-lineas">Aún no hay acciones. Cada acción agrega aquí su línea de C.</li>';
    lista.scrollTop = lista.scrollHeight;
    $('[data-accion="deshacer"]').disabled = !puedeDeshacer(sesion);
    dibujarReiniciar();
  }

  /** Reiniciar también vuelve los nodos a su lugar, aunque no haya acciones que deshacer. */
  function dibujarReiniciar() {
    const iniciales = ubicarNodos(estadoActual(sesion));
    const movidos = Object.entries(posiciones).some(([id, { x, y }]) => x !== iniciales[id]?.x || y !== iniciales[id]?.y);
    $('[data-accion="reiniciar"]').disabled = !puedeDeshacer(sesion) && !movidos;
  }

  /**
   * Vuelve a habilitar los botones que deshabilitó un bloqueo anterior. Se llama al comienzo de
   * dibujar(), antes de que cada parte aplique sus propias reglas (null y malloc sin puntero
   * seleccionado, Deshacer sin historial…). Sin esto, los botones fijos (Crear nodo, free,
   * Cancelar, Comprobar, el selector de tipo y «Cortar (= NULL)») quedaban deshabilitados después
   * de Deshacer o Reiniciar, porque no se vuelven a crear al redibujar.
   */
  function quitarBloqueoDeBotones() {
    for (const boton of raiz.querySelectorAll('button[data-por-bloqueo]')) {
      boton.disabled = false;
      delete boton.dataset.porBloqueo;
    }
  }

  /**
   * Bloqueo por fuga de memoria (MVP-12): con un nodo inaccesible, todas las acciones quedan
   * deshabilitadas salvo Deshacer (en Práctica libre y en los niveles). Cada botón que deshabilita
   * queda marcado (data-por-bloqueo) para devolverlo a su estado al desbloquear.
   */
  function dibujarBloqueo() {
    const bloqueado = Boolean(bloqueo(sesion));
    const retorno = retornoDe(sesion);
    raiz.querySelector('.listas-juego').classList.toggle('bloqueado', bloqueado);
    raiz.querySelector('.listas-juego').classList.toggle('terminado', Boolean(retorno) && !bloqueado);
    if (!bloqueado && retorno) {
      // Después de return la función terminó (MVP-19): quedan Deshacer y Reiniciar.
      for (const boton of raiz.querySelectorAll('button[data-accion]')) {
        if (['deshacer', 'reiniciar'].includes(boton.dataset.accion) || boton.disabled) continue;
        boton.disabled = true;
        boton.dataset.porBloqueo = '';
      }
      $('#ayuda').innerHTML = `La función terminó con <code>return ${esc(retorno.nombre)};</code>: usa <b>Deshacer</b> para seguir o <b>Reiniciar</b>.`;
      return;
    }
    if (!bloqueado) return;
    for (const boton of raiz.querySelectorAll('button[data-accion]')) {
      if (boton.dataset.accion === 'deshacer' || boton.disabled) continue;
      boton.disabled = true;
      boton.dataset.porBloqueo = '';
    }
    $('#ayuda').innerHTML = 'Tablero bloqueado por una fuga de memoria: solo puedes usar <b>Deshacer</b>.';
  }

  function dibujar() {
    const enfocado = document.activeElement?.closest?.('[data-foco]')?.dataset.foco;
    const estado = estadoActual(sesion);
    // Mientras se elige el destino, lo que está sobre el tablero no se achica: así el tablero no se
    // corre entre el primer toque y el segundo (MVP-28).
    const zona = $('.zona-superior');
    zona.style.minHeight = modo?.tipo === 'puntero' ? `${zona.offsetHeight}px` : '';
    quitarBloqueoDeBotones();
    dibujarTablero(estado);
    dibujarAyuda(estado);
    dibujarPanelDato(estado);
    dibujarSalida(estado);
    dibujarMensaje();
    dibujarCodigo();
    dibujarBloqueo();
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
    const bloqueado = Boolean(bloqueo(sesion) || retornoDe(sesion));
    const { corte } = dibujarFlechas(contenido, svg, estadoActual(sesion), fuenteSeleccionada(), { cortables: !bloqueado });
    ubicarOpciones();
    ubicarBotonCortar(bloqueado ? null : corte);
    const tablero = $('.tablero');
    tablero.classList.toggle('desborda', tablero.scrollWidth > tablero.clientWidth + 1);
  }

  /** Rectángulo de un elemento en coordenadas del contenido del tablero. */
  function cajaEnTablero(el) {
    const r = el.getBoundingClientRect();
    const c = contenido.getBoundingClientRect();
    return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
  }

  /** Lugar libre más cercano a `preferido` ({ x, y }) para un botón flotante (MVP-28). */
  function lugarLibre(el, preferido, extra = []) {
    const tablero = $('.tablero');
    const obstaculos = [...contenido.querySelectorAll('.nodo, .recorrido > *, button.variable, .caja-list, .var-item, .boton-declarar'), ...extra];
    const todo = { x: 4, y: 4, w: contenido.scrollWidth - 8, h: contenido.scrollHeight - 8 };
    const visible = { ...todo, x: tablero.scrollLeft + 4, w: Math.min(todo.w, tablero.clientWidth - 8) };
    return ubicarBoton({ ...preferido, w: el.offsetWidth, h: el.offsetHeight }, obstaculos.map(cajaEnTablero), [visible, todo]);
  }

  /** Botones del nodo elegido: justo debajo de él, sin tapar otros nodos (MVP-28). */
  function ubicarOpciones() {
    const opciones = $('.opciones-nodo');
    if (!opciones) return;
    const nodo = cajaEnTablero(opciones.closest('.nodo'));
    const p = lugarLibre(opciones, { x: nodo.x, y: nodo.y + nodo.h + 8 });
    opciones.style.left = `${p.x - nodo.x}px`;
    opciones.style.top = `${p.y - nodo.y}px`;
  }

  /**
   * Muestra «Cortar (= NULL)» junto al punto medio de la flecha seleccionada (MVP-18), en el lugar
   * libre más cercano: no tapa nodos, variables, la lista escrita ni los botones del nodo (MVP-28).
   */
  function ubicarBotonCortar(punto) {
    const boton = $('.boton-cortar');
    if (!punto) {
      boton.hidden = true;
      return;
    }
    boton.disabled = false; // solo se muestra sin bloqueo: siempre activo
    const expresion = expresionSeleccion(estadoActual(sesion));
    boton.setAttribute('aria-label', `Cortar: ${expresion} = NULL`);
    boton.hidden = false;
    const preferido = { x: punto.x - boton.offsetWidth / 2, y: punto.y - boton.offsetHeight - 26 };
    const p = lugarLibre(boton, preferido, contenido.querySelectorAll('.opciones-nodo'));
    boton.style.left = `${p.x}px`;
    boton.style.top = `${p.y}px`;
  }

  /** Fuente ({ nodo, campo } o { variable }) del área táctil de una flecha. */
  const fuenteDeFlecha = (golpe) =>
    golpe.dataset.variable ? { variable: golpe.dataset.variable } : { nodo: golpe.dataset.nodo, campo: golpe.dataset.campo };

  /** Corta el puntero: lo deja en NULL, con su línea de C y Deshacer. */
  function cortar(fuente) {
    if (!fuente || bloqueo(sesion) || retornoDe(sesion)) return;
    aplicar(reasignar(estadoActual(sesion), fuente, { nulo: true }));
  }

  // -------------------------------------------------------------------------
  // Acciones
  // -------------------------------------------------------------------------

  function aplicar(resultado) {
    modo = null;
    resaltado = SIN_RESALTAR;
    if (resultado.ok) {
      sesion = registrar(sesion, resultado);
      const linea = `<code>${esc(resultado.linea)}</code>`;
      const fuga = bloqueo(sesion);
      // En los niveles no hay felicitación automática: el estudiante valida con Comprobar.
      const operacion = nivel || fuga ? null : detectarEnPasos(sesion.pasos);
      if (fuga) {
        mensaje = { tipo: 'error', titulo: 'Tablero bloqueado: fuga de memoria', textos: [linea, esc(fuga.mensaje)] };
        resaltado = resaltar(...fuga.nodos.map((nodo) => ({ nodo })));
      } else if (operacion) {
        mensaje = mensajeFelicitacion(operacion);
      } else if (resultado.avisos.length) {
        mensaje = { tipo: 'aviso', textos: [linea, ...resultado.avisos.map((a) => esc(a.mensaje))] };
        resaltado = resaltar(...resultado.avisos.flatMap((a) => (a.nodos ?? []).map((nodo) => ({ nodo }))));
      } else {
        mensaje = { tipo: 'ok', textos: [linea] };
      }
    } else if (resultado.error.tipo === SIN_CAMBIO) {
      mensaje = { tipo: 'info', textos: [esc(resultado.error.mensaje)] };
    } else {
      const { error } = resultado;
      const estado = estadoActual(sesion);
      mensaje = { tipo: 'error', titulo: 'No se aplicó la acción', textos: [esc(error.mensaje)] };
      resaltado = resaltar(error.expresion ? ubicarExpresion(estado, error.expresion) : null, error.nodo ? { nodo: error.nodo } : null);
    }
    dibujar();
  }

  /** Mensaje al superar un nivel: qué operación se implementó y botones a IDE C y al siguiente. */
  function mensajeNivelSuperado() {
    const op = operacionDelNivel(nivel);
    const siguiente = siguienteNivel(nivel);
    const acciones = op ? [{ texto: `Programa ${op.funcion} en IDE C`, href: enlaceOperacion(op), externo: true }] : [];
    acciones.push(
      siguiente
        ? { texto: `Siguiente: nivel ${siguiente.numero}`, href: hrefDe(RUTAS.listas, { nivel: siguiente.numero }) }
        : { texto: 'Volver al menú', href: hrefDe(RUTAS.inicio) },
    );
    if (!op) {
      // Ejercicio propio con return (MVP-19): sin botón hacia IDE C.
      const retorno = retornoDe(sesion);
      return {
        tipo: 'exito',
        titulo: `¡Nivel ${nivel.numero} superado!`,
        textos: [
          `<code>return ${esc(retorno.nombre)};</code> retorna <code>${esc(String(retorno.valor))}</code>, el dato mayor, y la lista quedó igual: <code>${esc(textoObjetivo(nivel))}</code>.`,
          'Guardar un dato en una variable y retornarlo es como terminan las funciones que buscan algo en una estructura.',
          ...(siguiente ? [] : [`Completaste los ${NIVELES_LISTAS.length} niveles de listas enlazadas.`]),
        ],
        acciones,
      };
    }
    return {
      tipo: 'exito',
      titulo: `¡Nivel ${nivel.numero} superado!`,
      textos: [
        `La lista quedó <code>${esc(textoObjetivo(nivel))}</code>, sin fugas y con <code>tail</code>, los <code>prev</code> y <code>current</code> bien. Acabas de hacer a mano un <code>${esc(op.id)}</code>.`,
        `En IDE C se programa en el <b>paso ${op.paso} del ${esc(op.lab.titulo)}</b>: <code>${esc(op.firma)}</code>.`,
        ...(siguiente ? [] : [`Completaste los ${NIVELES_LISTAS.length} niveles de listas enlazadas.`]),
      ],
      acciones,
    };
  }

  /** Revisa la memoria y, en un nivel, el objetivo. */
  function comprobar() {
    modo = null;
    const estado = estadoActual(sesion);
    const { cumple, problemas } = nivel ? comprobarNivel(nivel, estado) : compararConObjetivo(estado);
    if (cumple && nivel) {
      mensaje = mensajeNivelSuperado();
      resaltado = SIN_RESALTAR;
    } else if (cumple) {
      const { datos } = recorrerLista(estado);
      const lista = datos.length ? `${datos.join(' → ')} → NULL` : 'vacía';
      const prev = estado.doble ? ', los <code>prev</code> están bien' : '';
      mensaje = {
        tipo: 'ok',
        titulo: 'Todo en orden',
        textos: [
          `La lista es <code>${esc(lista)}</code>: <code>list->tail</code> apunta al último nodo${prev}, ningún <code>data</code> tiene basura y no hay fugas de memoria.`,
        ],
      };
      resaltado = SIN_RESALTAR;
    } else {
      mensaje = {
        tipo: 'error',
        titulo: problemas.length === 1 ? 'Hay 1 problema' : `Hay ${problemas.length} problemas`,
        lista: problemas.map((p) => esc(p.mensaje)),
      };
      resaltado = resaltar(...problemas.map(ubicarProblema));
    }
    dibujar();
    // En el celular el botón queda bajo el tablero y el mensaje arriba: llevar la vista al mensaje.
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    $('.mensaje').scrollIntoView({ block: 'nearest', behavior: quieto ? 'auto' : 'smooth' });
  }

  function seleccionarFuente(fuente) {
    modo = esSeleccion(fuente) ? null : { tipo: 'puntero', fuente };
    resaltado = SIN_RESALTAR;
    mensaje = null;
    dibujar();
  }

  /** Un toque en un nodo (MVP-28): lo elige como origen, cambia su puntero, lo suelta o conecta. */
  function tocarEnNodo(estado, id, campo) {
    const fuente = fuenteSeleccionada();
    const r = tocarNodo(fuente, id, campo);
    if (r.destino) return aplicar(reasignar(estado, fuente, r.destino));
    modo = r.fuente && { tipo: 'puntero', fuente: r.fuente };
    resaltado = SIN_RESALTAR;
    mensaje = null;
    return dibujar();
  }

  function cambiarTipo(doble) {
    if (estadoActual(sesion).doble === doble) return;
    guardarPantalla();
    configuracion = { ...configuracion, doble };
    modo = null;
    if (!recuperarPantalla()) {
      sesion = crearSesion(configuracion);
      posiciones = {};
      resaltado = SIN_RESALTAR;
      mensaje = null;
    }
    mensaje ??= {
      tipo: 'info',
      textos: [doble ? 'Lista doble: cada nodo es [prev | data | next].' : 'Lista simple: cada nodo es [data | next], sin prev.'],
    };
    dibujar();
  }

  function alTocar(evento) {
    // Doble clic en una flecha (escritorio, MVP-18): el segundo clic corta la flecha que tomó el
    // primero. Se reconoce por evento.detail (el navegador cuenta los clics en el mismo lugar) y no
    // por el elemento, porque el primer clic redibuja y el tablero puede moverse (se va el mensaje
    // anterior). Tampoco sirve el evento dblclick, que el navegador pierde por el redibujo.
    const anterior = ultimoClicFlecha;
    ultimoClicFlecha = null;
    if (evento.detail >= 2 && anterior && performance.now() - anterior.t < DOBLE_CLIC_MS) return cortar(anterior.fuente);
    const boton = evento.target.closest('[data-accion]');
    if (!boton || boton.disabled || !raiz.contains(boton)) return;
    const estado = estadoActual(sesion);
    const accion = boton.dataset.accion;

    switch (accion) {
      case 'variable':
        if (modo?.tipo === 'free') return aplicar(liberarObjetivo(estado, { variable: boton.dataset.variable }));
        return seleccionarFuente({ variable: boton.dataset.variable });
      case 'next':
      case 'prev':
        if (modo?.tipo === 'free') return aplicar(liberarObjetivo(estado, { nodo: boton.dataset.nodo }));
        return tocarEnNodo(estado, boton.dataset.nodo, accion);
      case 'nodo':
        if (modo?.tipo === 'free') return aplicar(liberarObjetivo(estado, { nodo: boton.dataset.nodo }));
        return tocarEnNodo(estado, boton.dataset.nodo, null);
      // Botones bajo el nodo elegido (MVP-28)
      case 'elegir-campo':
        if (!fuenteSeleccionada()?.nodo) return;
        modo = { tipo: 'puntero', fuente: { nodo: modo.fuente.nodo, campo: boton.dataset.campo } };
        return dibujar();
      case 'abrir-dato':
        if (!fuenteSeleccionada()?.nodo) return;
        modo = { tipo: 'dato', nodo: modo.fuente.nodo };
        return dibujar();
      case 'flecha': {
        // Tocar una flecha selecciona su puntero y muestra «Cortar (= NULL)» (el doble clic se
        // resuelve al comienzo de alTocar).
        if (bloqueo(sesion) || retornoDe(sesion) || modo?.tipo === 'free') return;
        const fuente = fuenteDeFlecha(boton);
        ultimoClicFlecha = evento.pointerType === 'touch' ? null : { fuente, t: performance.now() };
        modo = { tipo: 'puntero', fuente };
        resaltado = SIN_RESALTAR;
        mensaje = null;
        return dibujar();
      }
      case 'cortar':
        return modo?.tipo === 'puntero' && cortar(modo.fuente);
      // Variables (MVP-19)
      case 'guardar-dato':
        return modo?.tipo === 'dato' && aplicar(guardarDato(estado, modo.nodo, boton.dataset.destino || NUEVA));
      case 'var-declarar':
        return aplicar(declararInt(estado));
      case 'var-printf':
        return aplicar(imprimirInt(estado, boton.dataset.var));
      case 'var-return': {
        const r = retornarInt(estado, boton.dataset.var);
        aplicar(r);
        // return termina la función: el nivel se comprueba solo.
        if (r.ok && nivel) comprobar();
        return;
      }
      case 'crear-nodo': {
        const r = crearNodoLibre(estado);
        aplicar(r);
        if (r.ok) mostrarNodo(r.nodo);
        return;
      }
      case 'null':
        return modo?.tipo === 'puntero' && aplicar(reasignar(estado, modo.fuente, { nulo: true }));
      case 'malloc':
        if (modo?.tipo !== 'puntero') return;
        aplicar(reasignar(estado, modo.fuente, { malloc: true }));
        return mostrarNodo(Object.keys(estadoActual(sesion).nodos).at(-1));
      case 'free':
        modo = modo?.tipo === 'free' ? null : { tipo: 'free' };
        mensaje = null;
        return dibujar();
      case 'tipo':
        return cambiarTipo(boton.dataset.doble === 'true');
      case 'comprobar':
        return comprobar();
      case 'cancelar':
        modo = null;
        return dibujar();
      case 'deshacer': {
        const fuga = bloqueo(sesion);
        sesion = deshacer(sesion);
        modo = null;
        resaltado = SIN_RESALTAR;
        const recuperados = fuga?.nodos.map((id) => estado.nodos[id].data ?? '?');
        mensaje = {
          tipo: 'ok',
          textos: [
            fuga
              ? `Se deshizo la última acción: ${recuperados.length === 1 ? `el nodo ${recuperados[0]} vuelve a ser accesible` : `los nodos ${recuperados.join(', ')} vuelven a ser accesibles`} y el tablero se desbloqueó.`
              : 'Se deshizo la última acción.',
          ],
        };
        return dibujar();
      }
      case 'reiniciar':
        sesion = reiniciar(sesion);
        posiciones = {};
        modo = null;
        resaltado = SIN_RESALTAR;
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

  /** Lleva a la vista un nodo recién creado (en el celular puede quedar fuera de la pantalla). */
  function mostrarNodo(id) {
    const quieto = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    raiz.querySelector(`.nodo[data-nodo="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: quieto ? 'auto' : 'smooth' });
  }

  /** Cambia la posición visual de un nodo y ajusta el lienzo y las flechas, sin redibujar todo. */
  function moverNodo(id, posicion) {
    posiciones = { ...posiciones, [id]: limitarPosicion(posicion) };
    const caja = raiz.querySelector(`.nodo[data-nodo="${CSS.escape(id)}"]`);
    if (caja) {
      caja.style.left = `${posiciones[id].x}px`;
      caja.style.top = `${posiciones[id].y}px`;
    }
    const lienzo = $('.lienzo');
    if (lienzo) {
      const { ancho, alto } = tamañoLienzo(posiciones, estadoActual(sesion).doble);
      lienzo.style.width = `${ancho}px`;
      lienzo.style.height = `${alto}px`;
    }
    if (!bloqueo(sesion)) dibujarReiniciar();
    redibujarFlechas();
  }

  // Mover un nodo manteniéndolo presionado (MVP-27). Con el tablero bloqueado o tras return, no.
  let origen = null; // posición del nodo al tomarlo
  let cuadroPendiente = 0;
  const quitarArrastre = escucharArrastre($('.tablero'), {
    selector: '.nodo',
    puede: () => !bloqueo(sesion) && !retornoDe(sesion),
    alTomar(caja) {
      origen = { ...posiciones[caja.dataset.nodo] };
      caja.classList.add('arrastrando');
    },
    alMover(caja, dx, dy) {
      const destino = { x: origen.x + dx, y: origen.y + dy };
      cancelAnimationFrame(cuadroPendiente);
      cuadroPendiente = requestAnimationFrame(() => moverNodo(caja.dataset.nodo, destino));
    },
    alSoltar: (caja) => caja.classList.remove('arrastrando'),
  });

  function alTeclado(evento) {
    const caja = evento.target.closest?.('.celda')?.closest('.nodo');
    const flechas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (caja && flechas[evento.key] && raiz.contains(caja)) {
      evento.preventDefault();
      const [dx, dy] = flechas[evento.key];
      const paso = evento.shiftKey ? PASO_TECLADO * 3 : PASO_TECLADO;
      const actual = posiciones[caja.dataset.nodo];
      moverNodo(caja.dataset.nodo, { x: actual.x + dx * paso, y: actual.y + dy * paso });
      return;
    }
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
  // Al cambiar de nivel con las pestañas, el foco queda en el título de la pantalla nueva.
  if (document.activeElement === document.body && window.location.hash.includes('nivel=')) {
    raiz.querySelector('h1').focus({ preventScroll: true });
  }

  return function desmontar() {
    guardarPantalla();
    raiz.removeEventListener('click', alTocar);
    raiz.removeEventListener('submit', alEnviar);
    quitarArrastre();
    document.removeEventListener('keydown', alTeclado);
    cancelAnimationFrame(cuadroPendiente);
    observador.disconnect();
  };
}
