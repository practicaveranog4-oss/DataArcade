// Vista del minijuego Pilas y colas (MVP-07). El estudiante usa la pila o la cola solo con sus
// operaciones (push, pop, top, isEmpty / enqueue, dequeue, front, isEmpty), sin ver la
// implementación. La pila se dibuja vertical (tope arriba) y la cola horizontal (frente a la
// izquierda); los elementos se animan al entrar y al salir.
// #/pilas-colas abre la Práctica libre (selector Pila / Cola, sin objetivo) y
// #/pilas-colas?nivel=N, cada nivel. Desde el 18-12-2026 enlaza al Lab 1 de IDE C (pilas y colas):
// botón permanente «IDE C - Lab 1» y, al superar un nivel que coincide con una función del lab
// (nivel 3: parentesisBalanceados), «Programa NOMBRE en IDE C» (DECISIONES.md, secciones 4 y 6).
// Bajo «Llamadas», el panel «Ver código C» (MVP-14, cerrado por defecto) muestra el código C
// equivalente, generado en src/core/codigoCPilasColas.js.
// En Práctica libre se pueden agregar pilas y colas auxiliares (MVP-15) y mover elementos entre ellas
// arrastrándolos (MVP-30, componentes/arrastre.js): el de arriba, `push(aux1, pop(pila));`; uno de más
// abajo, desde arriba hasta él (for o while). Sin arrastrar: se toca el origen, luego el destino
// (MVP-29, seleccionMover.js) y aparece «Mover», que pasa un elemento. El nivel 4 «Invertir una pila»
// (MVP-16) usa las mismas auxiliares, con top, isEmpty y Comprobar.
// Variables (MVP-19 y MVP-30, solo Práctica libre): se dibujan junto a las pilas y colas. Tocar el tope
// o el frente ofrece «Asignar a» (`int x = top(pila);`, sin sacarlo); arrastrarlo a una variable lo
// saca (`int x = pop(pila);`), y arrastrar una variable a una estructura la inserta (`push(aux2, x);`).
// Con eso se reconoce copia_pila del Lab 1 (detectarPilasColas.js) y se felicita con el botón a IDE C.
import { OPERACIONES_TDA, TDA } from '../../core/pilasColas.js';
import {
  NIVELES_PILAS_COLAS,
  LARGO_MAXIMO_VALOR,
  aplicar,
  crearPartida,
  crearPartidaLibre,
  normalizarValor,
  esApertura,
  expresionActual,
  respuestaCorrecta,
  nivelPilasColasPorNumero,
  siguienteNivelPilasColas,
} from '../../core/nivelesPilasColas.js';
import { codigoCPilasColas } from '../../core/codigoCPilasColas.js';
import {
  MAXIMO_AUXILIARES,
  agregarAuxiliar,
  quitarAuxiliar,
  mover,
  asignarDesdeArriba,
  llamadaMirar,
  estructurasDe,
  estructuraPorNombre,
  codigoMovimiento,
} from '../../core/estructurasAuxiliares.js';
import {
  SIN_SELECCION,
  ajustarSeleccion,
  tocarEstructura,
  tocarVariable,
  trasMover,
} from '../../core/seleccionMover.js';
import { crearMemoria, nombrePantalla } from '../../core/memoriaPantallas.js';
import { htmlMensaje, esc } from '../componentes/mensaje.js';
import { enlaceLab, enlaceOperacion, operacionNivelPilasColas, LABS } from '../../core/ideC.js';
import { NUEVA, asignar } from '../../core/variables.js';
import { detectarEnPartidas } from '../../core/detectarPilasColas.js';
import { htmlVariablesPilas, htmlSalida, htmlAsignarA } from '../componentes/variables.js';
import { escucharArrastre } from '../componentes/arrastre.js';
import { hrefDe, RUTAS } from '../../core/rutas.js';
import './pilasColas.css';

/** Escapa un texto y convierte `código` en <code>código</code>. */
const conCodigo = (texto) => esc(texto).replace(/`([^`]+)`/g, '<code>$1</code>');

const fmt = (v) => (typeof v === 'string' ? v : String(v));

/** Texto de cada botón de operación (con el argumento implícito). */
const ETIQUETAS = {
  push: 'push',
  pop: 'pop',
  top: 'top',
  enqueue: 'enqueue',
  dequeue: 'dequeue',
  front: 'front',
  isEmpty: 'isEmpty',
  comprobar: 'Comprobar',
};

/**
 * Estado del panel «Ver código C» (MVP-14): cerrado por defecto y se recuerda mientras se juega
 * (al cambiar de nivel o de estructura sigue como lo dejó el estudiante).
 */
let codigoCAbierto = false;

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function htmlNav(nivel) {
  const libre = !nivel;
  return `
    <nav class="nav-niveles" aria-label="Niveles">
      <ul>
        <li><a class="pestaña-nivel" href="${hrefDe(RUTAS.pilasColas)}"${libre ? ' aria-current="page"' : ''}>Práctica libre</a></li>
        ${NIVELES_PILAS_COLAS.map(
          (n) =>
            `<li><a class="pestaña-nivel" href="${hrefDe(RUTAS.pilasColas, { nivel: n.numero })}"${
              n.numero === nivel?.numero ? ' aria-current="page"' : ''
            }>Nivel ${n.numero} · ${n.tda === TDA.PILA ? 'Pila' : 'Cola'}</a></li>`,
        ).join('')}
      </ul>
    </nav>`;
}

function htmlEnunciado(nivel) {
  // Nivel 4: de arriba hacia abajo, como se lee la pila dibujada.
  const desdeArriba = (xs) => `<code>${esc([...xs].reverse().map(fmt).join(', '))}</code>`;
  const objetivo =
    nivel.tipo === 'parentesis'
      ? `Expresiones: ${nivel.expresiones.map((e) => `<code>${esc(e)}</code>`).join(' y ')}`
      : nivel.tipo === 'invertirPila'
        ? `de arriba hacia abajo, la pila pasa de ${desdeArriba(nivel.inicial)} a ${desdeArriba(nivel.objetivo)}, con las auxiliares vacías`
        : `${esc(nivel.etiquetaSalida)}: <code>${esc(nivel.objetivo.map(fmt).join(', '))}</code>`;
  const capacidad = nivel.capacidad ? ` · Capacidad: <b>${nivel.capacidad}</b>` : '';
  return `
    <section class="enunciado" aria-labelledby="titulo-nivel">
      <h2 id="titulo-nivel">Nivel ${nivel.numero}: ${esc(nivel.titulo)} <span class="etiqueta-op">${nivel.tda}</span></h2>
      <p>${conCodigo(nivel.enunciado)}</p>
      <p class="objetivo-linea"><b>Objetivo</b> · ${objetivo}${capacidad}</p>
    </section>`;
}

/** Introducción y selector Pila / Cola de la Práctica libre. */
function htmlIntroLibre() {
  return `
    <p class="listas-intro">Práctica libre: prueba las operaciones sin objetivo. Usa la estructura solo a través de su interfaz.</p>
    <div class="selector-tipo" role="group" aria-label="Estructura">
      <button type="button" class="boton boton-tipo" data-tda="pila">Pila</button>
      <button type="button" class="boton boton-tipo" data-tda="cola">Cola</button>
    </div>`;
}

/** Campo para el valor de push / enqueue en Práctica libre. */
function htmlCampoValor(tda) {
  const op = tda === TDA.PILA ? 'push' : 'enqueue';
  return `
    <div class="pc-valor">
      <label for="valor-libre">Valor para <code>${op}</code></label>
      <input id="valor-libre" type="text" maxlength="${LARGO_MAXIMO_VALOR}" autocomplete="off" placeholder="Vacío: se genera uno">
    </div>`;
}

/**
 * Monta el minijuego en `raiz` y devuelve una función para desmontarlo.
 * @param {object} opciones
 * @param {string} [opciones.titulo]
 * @param {string|number} [opciones.numeroNivel] número del nivel (sin nivel válido: Práctica libre)
 */
export function montarPilasColas(raiz, { titulo = 'Pilas y colas', numeroNivel, memoria = crearMemoria() } = {}) {
  const nivel = nivelPilasColasPorNumero(numeroNivel) ?? null;
  const pantalla = nombrePantalla('pilas-colas', nivel?.numero ?? null);
  // Estructura elegida en Práctica libre: la última usada en la visita (MVP-26).
  let tdaLibre = (!nivel && memoria.ultimaVariante(pantalla)) || TDA.PILA;
  let historial; // partidas anteriores, para Deshacer
  let mensaje = null;
  const partida = () => historial[historial.length - 1];
  const nuevaPartida = () => (nivel ? crearPartida(nivel) : crearPartidaLibre(tdaLibre));
  const tdaActual = () => (nivel ? nivel.tda : tdaLibre);
  // Práctica libre y nivel 4 usan estructuras auxiliares y mueven elementos (MVP-15, MVP-16).
  const conAuxiliares = !nivel || nivel.tipo === 'invertirPila';
  historial = [nuevaPartida()];
  // Origen y destino elegidos con toques (MVP-29).
  let seleccion = SIN_SELECCION;
  // Estructura cuyo tope o frente se tocó: muestra «Asignar a» (MVP-30).
  let asignarDe = null;

  /** Guarda cómo quedó la pantalla (MVP-26); en Práctica libre, Pila y Cola por separado. */
  function guardarPantalla() {
    const valorEscrito = raiz.querySelector('#valor-libre')?.value ?? '';
    memoria.guardar(pantalla, { historial, mensaje, seleccion, valorEscrito }, tdaActual());
  }
  /** Vuelve a lo guardado; si no hay nada, devuelve false. Va después de dibujarControles(). */
  function recuperarPantalla() {
    const foto = memoria.leer(pantalla, tdaActual());
    if (!foto) return false;
    ({ historial, mensaje, seleccion } = foto);
    asignarDe = null;
    // Sin `ultimo`, el elemento que entró o salió al final no se anima otra vez.
    historial = [...historial.slice(0, -1), { ...partida(), ultimo: null }];
    const entrada = raiz.querySelector('#valor-libre');
    if (entrada) entrada.value = foto.valorEscrito;
    return true;
  }

  raiz.innerHTML = `
    <a class="volver" href="${hrefDe(RUTAS.inicio)}">← Volver al menú</a>
    <div class="pc-cabecera">
      <h1 tabindex="-1">${esc(titulo)}</h1>
      ${htmlNav(nivel)}
      ${nivel ? htmlEnunciado(nivel) : htmlIntroLibre()}
    </div>
    <div class="pc-juego">
      <div class="pc-principal">
        <div class="escenario"></div>
        <!-- El mensaje va entre el escenario y los botones: queda a la vista al tocar (MVP-08). -->
        <div class="mensaje" role="status"></div>
        ${conAuxiliares ? '<div class="pc-auxiliares"></div>' : ''}
        <div class="pc-controles"></div>
        ${nivel ? '' : '<div class="pc-salida"></div>'}
        ${
          nivel?.tipo === 'parentesis'
            ? `<div class="pc-veredicto" role="group" aria-label="¿Está balanceada?">
                <span>¿La expresión está balanceada?</span>
                <button type="button" class="boton boton-op" data-op="balanceada">Sí, balanceada</button>
                <button type="button" class="boton boton-op" data-op="noBalanceada">No está balanceada</button>
              </div>`
            : ''
        }
      </div>
      <aside class="panel-codigo" aria-labelledby="titulo-llamadas">
        <h2 id="titulo-llamadas">Llamadas</h2>
        <ol class="lineas-codigo"></ol>
        <div class="panel-codigo-botones">
          <button type="button" class="boton" data-control="deshacer">Deshacer</button>
          <button type="button" class="boton boton-sutil" data-control="reiniciar">Reiniciar</button>
        </div>
        <div class="codigo-c">
          <button type="button" class="boton boton-sutil boton-codigo-c" data-control="codigo-c" aria-controls="codigo-c-pc" aria-expanded="false">
            <span class="flecha-codigo-c" aria-hidden="true">▸</span> Ver código C
          </button>
          <div id="codigo-c-pc" class="codigo-c-cuerpo" hidden>
            <p class="codigo-c-nota">Lo mismo que hiciste, escrito en C: la estructura se usa solo a través de sus funciones.</p>
            <pre class="codigo-c-pre" tabindex="0" aria-label="Código C"><code></code></pre>
          </div>
        </div>
        <div class="acceso-ide-c">
          <p>Si quieres practicar código, pruébalo en IDE C</p>
          <a class="boton boton-ide-c" href="${esc(enlaceLab(LABS.pilas))}" target="_blank" rel="noopener noreferrer">IDE C - Lab 1 <span aria-hidden="true">↗</span><span class="solo-lector"> (se abre en otra pestaña)</span></a>
        </div>
      </aside>
    </div>`;

  const $ = (s) => raiz.querySelector(s);

  /** Nivel 4: los elementos se mueven con «Mover»; quedan top, isEmpty y Comprobar. */
  const operacionesVisibles = (tda) =>
    nivel?.tipo === 'invertirPila' ? ['top', 'isEmpty', 'comprobar'] : OPERACIONES_TDA[tda];

  /** Botones de operación (y el campo de valor en Práctica libre) según la estructura actual. */
  function dibujarControles() {
    const tda = tdaActual();
    $('.pc-controles').innerHTML = `
      ${nivel ? '' : htmlCampoValor(tda)}
      <div class="pc-botones${nivel?.tipo === 'invertirPila' ? ' pc-botones-3' : ''}" role="toolbar" aria-label="Operaciones de la ${tda}">
        ${operacionesVisibles(tda).map((op) => `<button type="button" class="boton boton-op${op === 'comprobar' ? ' boton-comprobar' : ''}" data-op="${op}">${ETIQUETAS[op]}</button>`).join('')}
      </div>`;
    for (const boton of raiz.querySelectorAll('[data-tda]')) {
      boton.setAttribute('aria-pressed', String(boton.dataset.tda === tda));
    }
  }

  // -------------------------------------------------------------------------
  // Dibujo
  // -------------------------------------------------------------------------

  const chip = (valor, clase = '') => `<span class="chip ${clase}">${esc(fmt(valor))}</span>`;

  /**
   * Pila (tope arriba) o cola (frente a la izquierda), con huecos si tiene capacidad.
   * Con `nombre` (Práctica libre y nivel 4) se dibuja como tarjeta con su nombre del código C. Si hay
   * hacia dónde mover, sus elementos se arrastran (MVP-30) y se puede tocar para elegirla como origen
   * o destino (MVP-29); con el teclado, con el botón de su nombre. En Práctica libre, el tope o el
   * frente es un botón que ofrece «Asignar a».
   */
  function htmlEstructura(p, nombre = null) {
    const estructura = nombre ? estructuraPorNombre(p, nombre) : p.estructura;
    const { ultimo } = p;
    const esPrincipal = !nombre || !p.auxiliares?.some((a) => a.nombre === nombre);
    const { elementos, capacidad, tipo } = estructura;
    const movido = ultimo?.operacion === 'mover' && ultimo.destino === nombre ? ultimo.cantidad : 0;
    // Al insertar una variable, el último cambio dice en qué estructura entró.
    const entro = ultimo && ['push', 'enqueue'].includes(ultimo.operacion) && (ultimo.destino ? ultimo.destino === nombre : esPrincipal);
    const salio = esPrincipal && ultimo && ['pop', 'dequeue'].includes(ultimo.operacion);
    // En Práctica libre siempre hay hacia dónde mover (las variables); en el nivel 4, con auxiliares.
    const interactiva = Boolean(nombre && (!nivel || p.auxiliares?.length));
    const papel = !interactiva ? null : seleccion.origen === nombre ? 'origen' : seleccion.destino === nombre ? 'destino' : null;
    const accionEstructura =
      papel === 'origen'
        ? 'es el origen, quitar la selección'
        : papel === 'destino'
          ? 'es el destino, quitarlo'
          : `elegir ${nombre} como ${seleccion.origen ? 'destino' : 'origen'}`;
    const celdas = elementos.map((v, i) => {
      const nuevo = (entro && i === elementos.length - 1) || (movido && i >= elementos.length - movido) ? ' entra' : '';
      const marca =
        tipo === TDA.PILA ? (i === elementos.length - 1 ? ' es-tope' : '') : i === 0 ? ' es-frente' : '';
      // Posición desde arriba: en la pila, el tope es el 1; en la cola, el frente es el 1.
      const desdeArriba = tipo === TDA.PILA ? elementos.length - i : i + 1;
      if (!interactiva) return chip(v, `elemento${nuevo}${marca}`);
      const elegido = desdeArriba === 1 && (papel === 'origen' || asignarDe === nombre) ? ' elegido' : '';
      const datos = `class="chip elemento${nuevo}${marca}${elegido}" data-arrastrar="${esc(nombre)}" data-cantidad="${desdeArriba}"`;
      if (nivel || desdeArriba > 1) return `<span ${datos}>${esc(fmt(v))}</span>`;
      const accion = seleccion.origen && seleccion.origen !== nombre ? accionEstructura : `asignar ${llamadaMirar(tipo, nombre)} a una variable`;
      return `<button type="button" ${datos} data-tope="${esc(nombre)}" aria-expanded="${asignarDe === nombre}" aria-label="${esc(`${fmt(v)}: ${accion}`)}">${esc(fmt(v))}</button>`;
    });
    const huecos = capacidad ? Array.from({ length: capacidad - elementos.length }, () => '<span class="chip hueco" aria-hidden="true"></span>') : [];
    const fantasma = salio ? chip(ultimo.valor, 'elemento sale') : '';
    const vacia = !elementos.length ? `<span class="vacia">${tipo === TDA.PILA ? 'pila' : 'cola'} vacía</span>` : '';
    const descripcion = elementos.length
      ? tipo === TDA.PILA
        ? `Pila con ${elementos.length} elementos; tope: ${fmt(elementos[elementos.length - 1])}.`
        : `Cola con ${elementos.length} elementos; frente: ${fmt(elementos[0])}.`
      : `La ${tipo} está vacía.`;
    // Pila: se dibuja de abajo hacia arriba (column-reverse), así el fantasma queda sobre el tope.
    // Cola: el fantasma sale por la izquierda, antes del frente.
    const contenido = tipo === TDA.PILA ? [...celdas, fantasma, ...huecos] : [fantasma, ...celdas, ...huecos];
    const ayuda = tipo === TDA.PILA ? '<small>(tope arriba)</small>' : '<small>(frente ← → final)</small>';
    const titulo = nombre
      ? `${
          interactiva
            ? `<button type="button" class="boton-estructura" data-seleccionar="${esc(nombre)}" aria-pressed="${Boolean(papel)}" aria-label="${esc(`${nombre}: ${accionEstructura}`)}"><code class="nombre-estructura">${esc(nombre)}</code></button>`
            : `<code class="nombre-estructura">${esc(nombre)}</code>`
        } ${esPrincipal ? ayuda : `<span class="tipo-auxiliar">${tipo}</span> ${ayuda}`}`
      : tipo === TDA.PILA ? 'Pila <small>(tope arriba)</small>' : 'Cola <small>(frente ← → final)</small>';
    const quitar =
      nombre && !esPrincipal && !elementos.length // solo se puede quitar si está vacía
        ? `<button type="button" class="boton boton-sutil boton-quitar" data-quitar="${esc(nombre)}" aria-label="Quitar ${esc(nombre)}">Quitar</button>`
        : '';
    return `
      <figure class="estructura estructura-${tipo}${nombre ? ' tarjeta-estructura' : ''}${papel ? ` es-${papel}` : ''}"${interactiva && !p.terminado ? ` data-estructura="${esc(nombre)}" data-recibe="${esc(nombre)}"` : ''}>
        ${papel ? `<span class="papel-estructura" aria-hidden="true">${papel === 'origen' ? 'Origen' : 'Destino'}</span>` : ''}
        <figcaption>${titulo}${quitar}</figcaption>
        <div class="contenedor-${tipo}"${interactiva ? ` role="group" aria-label="${esc(`${nombre}. ${descripcion}`)}"` : ` role="img" aria-label="${esc(descripcion)}"`}>
          ${contenido.join('')}${vacia}
        </div>
      </figure>`;
  }

  /** Botones para agregar auxiliares (Práctica libre y nivel 4). */
  function htmlAuxiliares(p) {
    const lleno = (p.auxiliares?.length ?? 0) >= MAXIMO_AUXILIARES;
    return `
      <div class="pc-agregar" role="group" aria-label="Estructuras auxiliares">
        <span>Auxiliares <small>(${p.auxiliares?.length ?? 0} de ${MAXIMO_AUXILIARES})</small></span>
        <button type="button" class="boton boton-sutil" data-agregar="pila"${lleno ? ' disabled' : ''}>+ Pila auxiliar</button>
        <button type="button" class="boton boton-sutil" data-agregar="cola"${lleno ? ' disabled' : ''}>+ Cola auxiliar</button>
      </div>`;
  }

  /** Quita de la selección lo que ya no existe (por ejemplo, tras Deshacer). */
  function ajustar() {
    if (!conAuxiliares) return;
    const p = partida();
    const variables = nivel ? [] : [...p.variables.lista.map((v) => v.nombre), NUEVA];
    seleccion = ajustarSeleccion(seleccion, [...estructurasDe(p).map((e) => e.nombre), ...variables]);
    if (asignarDe && !estructuraPorNombre(p, asignarDe)?.elementos.length) asignarDe = null;
  }

  /** Código que escribirá un movimiento: `push(aux1, pop(pila))`, `int x = pop(aux1)` o `push(aux2, x)`. */
  function vistaMovimiento(p, { origen, destino, cantidad = 1 }) {
    const desde = estructuraPorNombre(p, origen);
    const hacia = estructuraPorNombre(p, destino);
    if (desde && hacia) {
      const modo = cantidad === 1 ? 'uno' : cantidad === desde.elementos.length ? 'while' : 'for';
      return codigoMovimiento({ origen, destino, tdaOrigen: desde.tipo, tdaDestino: hacia.tipo, cantidad, modo });
    }
    if (hacia) return `${hacia.tipo === TDA.PILA ? 'push' : 'enqueue'}(${destino}, ${origen})`;
    const llamada = `${desde.tipo === TDA.PILA ? 'pop' : 'dequeue'}(${origen})`;
    const arriba = desde.tipo === TDA.PILA ? desde.elementos.at(-1) : desde.elementos[0];
    const r = arriba === undefined ? null : asignar(p.variables, destino, arriba, llamada);
    return r?.ok ? r.linea.slice(0, -1) : `${destino === NUEVA ? 'nueva' : destino} = ${llamada}`;
  }

  /**
   * Bajo las estructuras: «Asignar a» si se tocó un tope o un frente, «Mover» si hay origen y destino
   * y, si no, una línea que dice qué se puede hacer.
   */
  function htmlAcciones(p) {
    if (p.terminado) return '';
    const { origen, destino } = seleccion;
    const partes = [];
    if (origen && destino) {
      partes.push(`<button type="button" class="boton boton-op boton-mover" data-control="mover">Mover <code>${esc(vistaMovimiento(p, seleccion))};</code></button>`);
    } else if (asignarDe) {
      const { tipo } = estructuraPorNombre(p, asignarDe);
      partes.push(htmlAsignarA(p.variables, `Asignar <code>${esc(llamadaMirar(tipo, asignarDe))}</code> a`, 'asignar-tope'));
    }
    if (!partes.length || (asignarDe && !destino)) {
      const hayElementos = estructurasDe(p).some((e) => e.estructura.elementos.length);
      const ayuda = asignarDe
        ? 'O toca un destino para moverlo.'
        : origen
        ? `Origen: <code>${esc(origen)}</code>. Toca el destino${nivel ? '' : ' (una estructura o una variable)'} para mover un elemento.`
        : nivel && !p.auxiliares.length
          ? 'Agrega una estructura auxiliar para mover elementos.'
          : !hayElementos
            ? ''
            : nivel
              ? '<b>Arrastra</b> un elemento a otra estructura. Si no es el de arriba, se mueven todos hasta él.'
              : '<b>Arrastra</b> un elemento a otra estructura o a una variable. <b>Toca</b> el de arriba para asignarlo sin sacarlo.';
      if (ayuda) partes.push(`<p class="pc-ayuda">${ayuda}</p>`);
    }
    return partes.length ? `<div class="pc-acciones">${partes.join('')}</div>` : '';
  }

  function htmlFila(etiqueta, valores, clase, vacioTexto, animarUltimo = false) {
    return `
      <div class="fila-chips ${clase}">
        <span class="fila-titulo">${esc(etiqueta)}</span>
        <div class="chips">${
          valores.length
            ? valores.map((v, i) => chip(v, animarUltimo && i === valores.length - 1 ? 'entra' : '')).join('')
            : `<span class="vacia">${esc(vacioTexto)}</span>`
        }</div>
      </div>`;
  }

  function htmlExpresion(p) {
    const expresion = expresionActual(p) ?? nivel.expresiones[nivel.expresiones.length - 1];
    const simbolos = [...expresion]
      .map((s, i) => {
        const estado = p.terminado || i < p.indice ? 'procesado' : i === p.indice ? 'actual' : 'pendiente';
        const tipoSimbolo = esApertura(s) ? 'apertura' : 'cierre';
        const fallo = p.desajustes?.some((d) => d.indice === i) && expresionActual(p) === expresion;
        const titulo = fallo ? ' title="Este cierre no hizo match con el tope"' : '';
        return `<span class="chip simbolo ${estado} ${tipoSimbolo}${fallo ? ' desajuste' : ''}"${titulo}${estado === 'actual' ? ' aria-current="step"' : ''}>${esc(s)}</span>`;
      })
      .join('');
    const sinMatch = !p.terminado && p.desajustes?.length > 0;
    const actual =
      (p.terminado ? 'Terminado' : p.indice < expresion.length ? `Símbolo actual: ${expresion[p.indice]}` : 'Todos los símbolos procesados') +
      (sinMatch ? '. No hizo match: decide si está balanceada' : '');
    return `
      <div class="fila-chips fila-expresion">
        <span class="fila-titulo">Expresión ${Math.min(p.ronda + 1, nivel.expresiones.length)} de ${nivel.expresiones.length}</span>
        <div class="chips" aria-label="${esc(`Expresión ${expresion}. ${actual}`)}">${simbolos}</div>
      </div>`;
  }

  function dibujarEscenario() {
    ajustar();
    const p = partida();
    let html;
    if (conAuxiliares) {
      const unica = p.auxiliares.length ? '' : ' pc-estructura-unica';
      html =
        // Las variables van arriba, cerca del tope: en el celular se llega sin desplazar la página.
        (nivel ? '' : htmlVariablesPilas(p.variables, seleccion)) +
        `<div class="pc-estructuras${unica}">${estructurasDe(p).map((e) => htmlEstructura(p, e.nombre)).join('')}</div>` +
        htmlAcciones(p);
    } else if (nivel.tipo === 'parentesis') {
      html = htmlExpresion(p) + htmlEstructura(p);
    } else {
      const salio = p.ultimo && ['pop', 'dequeue'].includes(p.ultimo.operacion);
      html =
        htmlFila(nivel.etiquetaEntrada, p.entrada, 'fila-entrada', 'ya entraron todos') +
        htmlEstructura(p) +
        htmlFila(nivel.etiquetaSalida, p.salida, 'fila-salida', 'aún no sale nada', salio);
    }
    const escenario = $('.escenario');
    escenario.className = `escenario escenario-${tdaActual()} escenario-${nivel ? nivel.tipo : 'libre'}`;
    escenario.innerHTML = html;
    if (conAuxiliares) {
      $('.pc-auxiliares').innerHTML = htmlAuxiliares(p);
    }
    escenario.classList.toggle('sin-animacion', quieto());
    // El fantasma del elemento que salió se quita al terminar su animación.
    for (const fantasma of escenario.querySelectorAll('.sale')) {
      if (quieto()) fantasma.remove();
      else fantasma.addEventListener('animationend', () => fantasma.remove(), { once: true });
    }
  }

  function dibujarMensaje() {
    const caja = $('.mensaje');
    if (!mensaje) {
      caja.className = 'mensaje';
      caja.innerHTML = '';
      return;
    }
    caja.className = `mensaje mensaje-${mensaje.tipo}`;
    caja.innerHTML = htmlMensaje({
      tipo: mensaje.tipo,
      titulo: mensaje.titulo ? conCodigo(mensaje.titulo) : undefined,
      textos: mensaje.textos.map(conCodigo),
      acciones: mensaje.acciones ?? [],
    });
  }

  function dibujarLlamadas() {
    const { historial: llamadas } = partida();
    const lista = $('.lineas-codigo');
    lista.innerHTML = llamadas.length
      ? llamadas
          .map(
            (l, i) =>
              `<li${i === llamadas.length - 1 ? ' class="ultima"' : ''}><code>${esc(l.llamada)}${l.valor === undefined ? ';' : ''}</code>${
                l.valor === undefined ? '' : ` <span class="devuelve">→ ${esc(fmt(l.valor))}</span>`
              }</li>`,
          )
          .join('')
      : '<li class="sin-lineas">Aún no hay llamadas. Cada operación aparece aquí.</li>';
    lista.scrollTop = lista.scrollHeight;
  }

  /** Panel «Ver código C»: se regenera desde el historial, así Deshacer y Reiniciar lo mantienen al día. */
  function dibujarCodigoC() {
    const boton = $('[data-control="codigo-c"]');
    boton.setAttribute('aria-expanded', String(codigoCAbierto));
    boton.querySelector('.flecha-codigo-c').textContent = codigoCAbierto ? '▾' : '▸';
    $('#codigo-c-pc').hidden = !codigoCAbierto;
    if (!codigoCAbierto) return;
    const p = partida();
    const lineas = codigoCPilasColas({
      tda: p.estructura.tipo,
      capacidad: p.estructura.capacidad,
      historial: p.historial,
      inicial: nivel?.inicial ?? [],
    });
    const pre = $('.codigo-c-pre');
    pre.querySelector('code').innerHTML = lineas
      .map(
        ({ codigo, comentario }, i) =>
          `<span class="linea-c${i > 0 && i === lineas.length - 1 ? ' ultima' : ''}">${esc(codigo)}${
            comentario ? `<span class="comentario-c">  // ${esc(comentario)}</span>` : ''
          }</span>`,
      )
      .join('\n');
    pre.scrollTop = pre.scrollHeight;
  }

  /** «Salida» de printf (Práctica libre), cuando hay variables que imprimir. */
  function dibujarSalida() {
    if (nivel) return;
    const { variables } = partida();
    $('.pc-salida').innerHTML = variables.lista.length ? `<div class="panel-variables">${htmlSalida(variables)}</div>` : '';
  }

  function dibujarBotones() {
    const p = partida();
    for (const boton of raiz.querySelectorAll('[data-op]')) boton.disabled = p.terminado;
    // Nivel terminado: tampoco se agregan, quitan ni mueven estructuras.
    if (p.terminado) {
      for (const boton of raiz.querySelectorAll('.pc-auxiliares button, .escenario button')) boton.disabled = true;
    }
    // Paréntesis: el veredicto se habilita cuando un cierre no hace match con top, o al procesar
    // el último símbolo si todos hicieron match (profesor, 17-12-2026).
    if (nivel?.tipo === 'parentesis' && !p.terminado && respuestaCorrecta(p) === null) {
      for (const boton of raiz.querySelectorAll('.pc-veredicto [data-op]')) boton.disabled = true;
    }
    $('[data-control="deshacer"]').disabled = historial.length < 2;
    $('[data-control="reiniciar"]').disabled = historial.length < 2;
  }

  /**
   * Al redibujar se reemplazan los botones: se recuerda cuál tenía el foco para devolvérselo y poder
   * seguir con el teclado. Se reconoce por sus atributos data-*.
   */
  function recordarFoco() {
    const activo = document.activeElement;
    if (!raiz.contains(activo) || activo.tagName !== 'BUTTON') return null;
    const datos = [...activo.attributes].filter((a) => a.name.startsWith('data-'));
    return datos.length ? { activo, selector: `button${datos.map((a) => `[${a.name}="${CSS.escape(a.value)}"]`).join('')}` } : null;
  }
  function recuperarFoco(foco) {
    if (!foco || (foco.activo.isConnected && !foco.activo.disabled)) return;
    // Si el botón ya no está o quedó deshabilitado, se sigue desde la primera estructura.
    const siguiente = $(`${foco.selector}:not(:disabled)`) ?? $('[data-seleccionar]:not(:disabled)') ?? $('[data-agregar]:not(:disabled)');
    siguiente?.focus({ preventScroll: true });
  }

  function dibujar() {
    const foco = recordarFoco();
    dibujarEscenario();
    dibujarSalida();
    dibujarMensaje();
    dibujarLlamadas();
    dibujarCodigoC();
    dibujarBotones();
    recuperarFoco(foco);
  }

  // -------------------------------------------------------------------------
  // Acciones
  // -------------------------------------------------------------------------

  function accionesAlTerminar() {
    const siguiente = siguienteNivelPilasColas(nivel);
    const op = operacionNivelPilasColas(nivel.numero);
    return [
      ...(op ? [{ texto: `Programa ${op.funcion} en IDE C`, href: enlaceOperacion(op), externo: true }] : []),
      siguiente
        ? { texto: `Siguiente: nivel ${siguiente.numero}`, href: hrefDe(RUTAS.pilasColas, { nivel: siguiente.numero }) }
        : { texto: 'Volver al menú', href: hrefDe(RUTAS.inicio) },
    ];
  }

  /** Mensaje al superar un nivel: si coincide con una función del Lab 1, dice dónde se programa. */
  function mensajeAlTerminar(m) {
    const op = operacionNivelPilasColas(nivel.numero);
    const textos = op ? [...m.textos, `En IDE C se programa en el paso ${op.paso} del ${op.lab.titulo}: \`${op.firma}\`.`] : m.textos;
    return { ...m, textos, acciones: accionesAlTerminar() };
  }

  /** Valor para push / enqueue en Práctica libre: el escrito, o uno generado del 1 al 99. */
  function valorLibre() {
    const entrada = $('#valor-libre');
    if (!entrada) return undefined;
    const escrito = entrada.value.trim();
    if (!escrito) return Math.floor(Math.random() * 99) + 1;
    return normalizarValor(escrito);
  }

  function operar(op, argumento) {
    const antes = partida();
    const insertar = op === 'push' || op === 'enqueue';
    const valor = !nivel && insertar ? valorLibre() : argumento;
    const r = aplicar(antes, op, valor);
    asignarDe = null;
    if (!nivel && insertar && r.partida.historial !== antes.historial) $('#valor-libre').value = '';
    const cambio =
      r.partida.historial !== antes.historial ||
      r.partida.ronda !== antes.ronda ||
      r.partida.indice !== antes.indice ||
      r.partida.desajustes !== antes.desajustes ||
      r.partida.terminado !== antes.terminado;
    // Si la operación no cambió nada (un error), se reemplaza el último estado solo para quitar la animación.
    historial = cambio ? [...historial, r.partida] : [...historial.slice(0, -1), r.partida];
    mensaje = r.mensaje;
    if (r.partida.terminado && r.partida.logrado) mensaje = mensajeAlTerminar(mensaje);
    if (cambio) felicitarSiCorresponde();
    dibujar();
    if (r.partida.terminado) $('.mensaje').scrollIntoView({ block: 'nearest', behavior: quieto() ? 'auto' : 'smooth' });
  }

  /**
   * Práctica libre: si la última acción completó una función del Lab 1 hecha a mano (copia_pila),
   * felicita y ofrece programarla en IDE C, como en Listas enlazadas.
   */
  function felicitarSiCorresponde() {
    if (nivel) return;
    const op = detectarEnPartidas(historial);
    if (!op) return;
    mensaje = {
      tipo: 'exito',
      titulo: `¡Felicidades, acabas de implementar un \`${op.funcion}\`!`,
      textos: [
        `\`${op.copia}\` quedó con los mismos elementos que \`pila\`, en el mismo orden, y \`pila\` quedó como estaba. No escribiste valores nuevos: son los mismos punteros, como pide el Lab 1.`,
        `En IDE C se programa en el paso ${op.paso} del ${op.lab.titulo} (${op.lab.tema}): \`${op.firma}\`, con \`pila\` como \`P1\` y \`${op.copia}\` como \`P2\`.`,
      ],
      acciones: [{ texto: 'Prográmalo en IDE C', href: enlaceOperacion(op), externo: true }],
    };
  }

  /** Cambia la selección y redibuja sin repetir la animación del último cambio. */
  function elegir(nueva, asignar = null) {
    seleccion = nueva;
    asignarDe = asignar;
    historial[historial.length - 1] = { ...partida(), ultimo: null };
    return dibujar();
  }

  /**
   * Aplica un cambio de las auxiliares ({ partida, mensaje }). Si no cambió nada (un error), solo
   * muestra el mensaje; si cambió, se guarda para Deshacer.
   */
  function aplicarCambio(r, alCambiar) {
    mensaje = r.mensaje;
    asignarDe = null;
    const cambio = r.partida.historial !== partida().historial || r.partida.auxiliares !== partida().auxiliares;
    if (cambio && r.mensaje.tipo !== 'error') {
      historial = [...historial, r.partida];
      alCambiar?.(r.partida);
      felicitarSiCorresponde();
    } else {
      historial = [...historial.slice(0, -1), { ...partida(), ultimo: null }];
    }
    return dibujar();
  }

  /**
   * Se tocó el tope o el frente de `nombre` (Práctica libre). Si ya hay otro origen, es el destino; si
   * no, su estructura queda como origen y aparece «Asignar a». Tocarlo de nuevo lo cierra.
   */
  function tocarTope(nombre) {
    const otroOrigen = seleccion.origen && seleccion.origen !== nombre;
    if (otroOrigen) return elegir(tocarEstructura(seleccion, nombre));
    if (asignarDe === nombre) return elegir(SIN_SELECCION);
    return elegir({ origen: nombre, destino: null }, nombre);
  }

  /** Mueve lo arrastrado (MVP-30) y limpia lo elegido con toques. */
  function moverArrastrado(movimiento) {
    seleccion = SIN_SELECCION;
    return aplicarCambio(mover(partida(), movimiento));
  }

  function alTocar(evento) {
    const boton = evento.target.closest('button');
    // Cualquier parte de la estructura la elige, también vacía (MVP-29); sus botones hacen lo suyo.
    const figura = !boton && evento.target.closest('[data-estructura]');
    if (figura) return elegir(tocarEstructura(seleccion, figura.dataset.estructura));
    if (!boton || boton.disabled || !raiz.contains(boton)) return;
    if (boton.dataset.op) return operar(boton.dataset.op);
    if (boton.dataset.accion === 'asignar-tope') {
      const r = asignarDesdeArriba(partida(), { origen: asignarDe, destino: boton.dataset.destino });
      return aplicarCambio(r, () => (seleccion = SIN_SELECCION));
    }
    if (boton.dataset.accion === 'var-printf') return operar('printf', boton.dataset.var);
    if (boton.dataset.agregar) return aplicarCambio(agregarAuxiliar(partida(), boton.dataset.agregar));
    if (boton.dataset.quitar) return aplicarCambio(quitarAuxiliar(partida(), boton.dataset.quitar));
    if (boton.dataset.seleccionar) return elegir(tocarEstructura(seleccion, boton.dataset.seleccionar));
    if (boton.dataset.tope) return tocarTope(boton.dataset.tope);
    if (boton.dataset.variable) {
      const estructuras = estructurasDe(partida()).map((e) => e.nombre);
      // «+ variable» sin una estructura de origen declara una sin valor: int x;
      if (boton.dataset.variable === NUEVA && !estructuras.includes(seleccion.origen)) return operar('declarar');
      return elegir(tocarVariable(seleccion, boton.dataset.variable, estructuras));
    }
    if (boton.dataset.control === 'mover') {
      const r = mover(partida(), seleccion);
      return aplicarCambio(r, (p) => {
        const quedan = estructuraPorNombre(p, seleccion.origen)?.elementos.length ?? null;
        // Tras guardar en una variable nueva, esa queda elegida (para repetir el paso).
        const ultima = p.historial.at(-1);
        const destino = ultima?.operacion === 'sacarAVariable' ? ultima.guardarEn.nombre : seleccion.destino;
        seleccion = trasMover(seleccion, quedan, destino);
      });
    }
    if (boton.dataset.control === 'codigo-c') {
      codigoCAbierto = !codigoCAbierto;
      return dibujarCodigoC();
    }
    if (boton.dataset.tda) {
      if (boton.dataset.tda === tdaLibre) return undefined;
      guardarPantalla();
      tdaLibre = boton.dataset.tda;
      dibujarControles();
      if (!recuperarPantalla()) {
        historial = [nuevaPartida()];
        seleccion = SIN_SELECCION;
        asignarDe = null;
        mensaje = null;
      }
      mensaje ??= {
        tipo: 'info',
        textos: [
          tdaLibre === TDA.PILA
            ? 'Pila: el último que entra con `push` es el primero que sale con `pop` (LIFO).'
            : 'Cola: el primero que entra con `enqueue` es el primero que sale con `dequeue` (FIFO).',
        ],
      };
      return dibujar();
    }
    if (boton.dataset.control === 'deshacer' && historial.length > 1) {
      historial = historial.slice(0, -1);
      historial[historial.length - 1] = { ...partida(), ultimo: null };
      mensaje = { tipo: 'ok', textos: ['Se deshizo la última operación.'] };
      return dibujar();
    }
    if (boton.dataset.control === 'reiniciar') {
      historial = [nuevaPartida()];
      seleccion = SIN_SELECCION;
      asignarDe = null;
      mensaje = { tipo: 'ok', textos: [nivel ? 'El nivel volvió a su estado inicial.' : `La ${tdaLibre} quedó vacía otra vez.`] };
      return dibujar();
    }
  }

  /** Enter en el campo de valor equivale a push / enqueue. */
  function alTeclado(evento) {
    if (evento.key === 'Enter' && evento.target.id === 'valor-libre') {
      evento.preventDefault();
      operar(tdaLibre === TDA.PILA ? 'push' : 'enqueue');
    }
  }

  // Arrastrar elementos y variables (MVP-30). Lo arrastrado se dibuja junto al puntero, con cuántos se
  // mueven, y se marca dónde se puede soltar. Soltar en otra parte no cambia nada.
  let arrastre = null; // { origen, cantidad, sombra, sobre }

  /** Elemento donde se puede soltar en ese punto, o null. De variable a variable no se puede. */
  function destinoEn({ x, y }) {
    const el = document.elementFromPoint(x, y)?.closest('[data-recibe]');
    if (!el || !raiz.contains(el) || el.dataset.recibe === arrastre.origen) return null;
    const p = partida();
    return estructuraPorNombre(p, arrastre.origen) || estructuraPorNombre(p, el.dataset.recibe) ? el : null;
  }

  function moverSombra({ x, y }) {
    arrastre.sombra.style.transform = `translate(${x}px, ${y}px) translate(-50%, calc(-100% - 14px))`;
    const sobre = destinoEn({ x, y });
    if (sobre === arrastre.sobre) return;
    arrastre.sobre?.classList.remove('sobre');
    sobre?.classList.add('sobre');
    arrastre.sobre = sobre;
  }

  function tomarElemento(el, punto) {
    const origen = el.dataset.arrastrar;
    const cantidad = Number(el.dataset.cantidad ?? 1);
    // Desde arriba hasta el elemento tomado, en el orden en que salen.
    const chips = el.dataset.cantidad
      ? [...raiz.querySelectorAll('.escenario [data-cantidad]')]
          .filter((c) => c.dataset.arrastrar === origen && Number(c.dataset.cantidad) <= cantidad)
          .sort((a, b) => a.dataset.cantidad - b.dataset.cantidad)
      : [el];
    const valores = el.dataset.cantidad ? chips.map((c) => c.textContent) : [origen];
    const visibles = valores.length > 4 ? [...valores.slice(0, 3), '…'] : valores;
    const sombra = document.createElement('div');
    sombra.className = 'sombra-arrastre';
    sombra.setAttribute('aria-hidden', 'true');
    sombra.innerHTML = `${visibles.map((v) => chip(v)).join('')}${cantidad > 1 ? `<b class="cuantos">Mueve ${cantidad}</b>` : ''}`;
    document.body.append(sombra);
    for (const c of chips) c.classList.add('arrastrado');
    $('.escenario').classList.add('arrastrando');
    arrastre = { origen, cantidad, sombra, sobre: null, chips };
    moverSombra(punto);
  }

  function limpiarArrastre() {
    if (!arrastre) return;
    arrastre.sombra.remove();
    arrastre.sobre?.classList.remove('sobre');
    for (const c of arrastre.chips) c.classList.remove('arrastrado');
    $('.escenario').classList.remove('arrastrando');
    arrastre = null;
  }

  function soltarElemento(el, punto, cancelado) {
    const { origen, cantidad } = arrastre;
    const destino = cancelado ? null : destinoEn(punto)?.dataset.recibe;
    limpiarArrastre();
    if (!destino) return;
    if (cantidad > 1 && !estructuraPorNombre(partida(), destino)) {
      mensaje = { tipo: 'info', textos: ['En una variable cabe un solo elemento: arrastra solo el de arriba.'] };
      return dibujar();
    }
    moverArrastrado({ origen, destino, cantidad });
  }

  const quitarArrastre = conAuxiliares
    ? escucharArrastre($('.escenario'), {
        selector: '[data-arrastrar]',
        puede: () => !partida().terminado,
        alTomar: tomarElemento,
        alMover: (el, dx, dy, punto) => moverSombra(punto),
        alSoltar: soltarElemento,
        desplazarPagina: true,
      })
    : () => {};

  raiz.addEventListener('click', alTocar);
  raiz.addEventListener('keydown', alTeclado);
  dibujarControles();
  recuperarPantalla();
  dibujar();
  if (document.activeElement === document.body && window.location.hash.includes('nivel=')) {
    raiz.querySelector('h1').focus({ preventScroll: true });
  }

  return function desmontar() {
    guardarPantalla();
    quitarArrastre();
    limpiarArrastre();
    raiz.removeEventListener('click', alTocar);
    raiz.removeEventListener('keydown', alTeclado);
  };
}
