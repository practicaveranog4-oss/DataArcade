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
// En Práctica libre se pueden agregar pilas y colas auxiliares (MVP-15) y mover elementos entre
// ellas: se toca la de origen, luego la de destino y se usa «Mover» (MVP-29, seleccionMover.js).
// Tocar un elemento del origen elige cuántos: desde arriba hasta él. El nivel 4
// «Invertir una pila» (MVP-16) usa las mismas auxiliares, con top, isEmpty y Comprobar.
// Variables (MVP-19, solo Práctica libre): el selector «Guardar en» elige dónde queda lo que
// devuelven pop y dequeue (una variable, una nueva o no guardarlo); cada variable se puede
// imprimir con printf en la zona «Salida». top y front siguen mostrando su valor como comentario.
// En «Mover», las variables también son origen o destino (de a un elemento): `int x = pop(aux1);`
// y `push(aux2, x);`. Con eso se reconoce copia_pila del Lab 1 (detectarPilasColas.js) y se
// felicita con el botón directo a IDE C.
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
  estructurasDe,
  estructuraPorNombre,
  codigoMovimiento,
} from '../../core/estructurasAuxiliares.js';
import {
  SIN_SELECCION,
  ajustarSeleccion,
  tocarElemento,
  tocarEstructura,
  tocarVariableDestino,
  tocarVariableOrigen,
  trasMover,
} from '../../core/seleccionMover.js';
import { crearMemoria, nombrePantalla } from '../../core/memoriaPantallas.js';
import { htmlMensaje, esc } from '../componentes/mensaje.js';
import { enlaceLab, enlaceOperacion, operacionNivelPilasColas, LABS } from '../../core/ideC.js';
import { NUEVA, buscarVariable, asignar } from '../../core/variables.js';
import { detectarEnPartidas } from '../../core/detectarPilasColas.js';
import { htmlVariables, htmlGuardarEn } from '../componentes/variables.js';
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
  // Práctica libre y nivel 4 usan estructuras auxiliares y el panel «Mover» (MVP-15, MVP-16).
  const conAuxiliares = !nivel || nivel.tipo === 'invertirPila';
  historial = [nuevaPartida()];
  // Dónde guardar lo que devuelven pop y dequeue (MVP-19): nombre de variable, NUEVA o '' (no guardar).
  // Por defecto la última variable usada, para que siga siendo un solo toque.
  let guardarEn = NUEVA;
  // Movimiento elegido (MVP-15, MVP-29): origen, destino y cuántos desde arriba.
  let seleccion = SIN_SELECCION;

  /** Guarda cómo quedó la pantalla (MVP-26); en Práctica libre, Pila y Cola por separado. */
  function guardarPantalla() {
    const valorEscrito = raiz.querySelector('#valor-libre')?.value ?? '';
    memoria.guardar(pantalla, { historial, mensaje, guardarEn, seleccion, valorEscrito }, tdaActual());
  }
  /** Vuelve a lo guardado; si no hay nada, devuelve false. Va después de dibujarControles(). */
  function recuperarPantalla() {
    const foto = memoria.leer(pantalla, tdaActual());
    if (!foto) return false;
    ({ historial, mensaje, guardarEn, seleccion } = foto);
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
        ${nivel ? '' : '<div class="pc-variables"></div>'}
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
   * Con `nombre` (Práctica libre con auxiliares, MVP-15) se dibuja como tarjeta con su nombre
   * del código C y se puede tocar para elegirla como origen o destino (MVP-29). Con el teclado se
   * elige con el botón de su nombre; sus elementos eligen cuántos mover desde arriba.
   */
  function htmlEstructura(p, nombre = null) {
    const estructura = nombre ? estructuraPorNombre(p, nombre) : p.estructura;
    const { ultimo } = p;
    const esPrincipal = !nombre || !p.auxiliares?.some((a) => a.nombre === nombre);
    const { elementos, capacidad, tipo } = estructura;
    const movido = ultimo?.operacion === 'mover' && ultimo.destino === nombre ? ultimo.cantidad : 0;
    const entro = esPrincipal && ultimo && ['push', 'enqueue'].includes(ultimo.operacion);
    const salio = esPrincipal && ultimo && ['pop', 'dequeue'].includes(ultimo.operacion);
    // Cuántos elementos desde arriba se moverán (si esta estructura es el origen elegido).
    const marcados = nombre && seleccion.origen === nombre ? Math.min(seleccion.cantidad, elementos.length) : 0;
    const interactiva = Boolean(nombre && p.auxiliares?.length);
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
      const elegido = desdeArriba <= marcados ? ' elegido' : '';
      if (!interactiva) return chip(v, `elemento${nuevo}${marca}${elegido}`);
      const cuantos = desdeArriba === 1 ? 'solo este elemento' : `${desdeArriba} elementos, desde arriba hasta este`;
      const accion = seleccion.origen && seleccion.origen !== nombre ? accionEstructura : `mover ${cuantos}`;
      return `<button type="button" class="chip elemento${nuevo}${marca}${elegido}" data-elegir="${esc(nombre)}" data-cantidad="${desdeArriba}" aria-label="${esc(`${fmt(v)}: ${accion}`)}">${esc(fmt(v))}</button>`;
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
      nombre && !esPrincipal
        ? `<button type="button" class="boton boton-sutil boton-quitar" data-quitar="${esc(nombre)}"${
            elementos.length ? ' disabled' : ''
          } aria-label="Quitar ${esc(nombre)}"${elementos.length ? ' title="Solo se puede quitar si está vacía"' : ''}>Quitar</button>`
        : '';
    return `
      <figure class="estructura estructura-${tipo}${nombre ? ' tarjeta-estructura' : ''}${papel ? ` es-${papel}` : ''}"${interactiva && !p.terminado ? ` data-estructura="${esc(nombre)}"` : ''}>
        ${papel ? `<span class="papel-estructura" aria-hidden="true">${papel === 'origen' ? 'Origen' : 'Destino'}</span>` : ''}
        <figcaption>${titulo}${quitar}</figcaption>
        <div class="contenedor-${tipo}"${interactiva ? ` role="group" aria-label="${esc(`${nombre}. ${descripcion}`)}"` : ` role="img" aria-label="${esc(descripcion)}"`}>
          ${contenido.join('')}${vacia}
        </div>
      </figure>`;
  }

  /** Botones para agregar auxiliares (Práctica libre). */
  function htmlAuxiliares(p) {
    const lleno = (p.auxiliares?.length ?? 0) >= MAXIMO_AUXILIARES;
    return `
      <div class="pc-agregar" role="group" aria-label="Estructuras auxiliares">
        <span>Auxiliares <small>(${p.auxiliares?.length ?? 0} de ${MAXIMO_AUXILIARES})</small></span>
        <button type="button" class="boton boton-sutil" data-agregar="pila"${lleno ? ' disabled' : ''}>+ Pila auxiliar</button>
        <button type="button" class="boton boton-sutil" data-agregar="cola"${lleno ? ' disabled' : ''}>+ Cola auxiliar</button>
      </div>`;
  }

  /** Variables que pueden ser origen o destino de «Mover» (Práctica libre, MVP-19). */
  const variablesMover = (p) => (nivel ? [] : (p.variables?.lista ?? []).map((v) => v.nombre));

  /** Quita de la selección lo que ya no existe y la limita a los elementos que hay. */
  function ajustar() {
    if (!conAuxiliares) return;
    const p = partida();
    seleccion = ajustarSeleccion(seleccion, {
      estructuras: estructurasDe(p).map((e) => ({ nombre: e.nombre, total: e.estructura.elementos.length })),
      variables: nivel ? [] : [...variablesMover(p), NUEVA],
    });
  }

  /** Código que escribirá «Mover» con una variable: `int x = pop(aux1)` o `push(aux2, x)`. */
  function vistaConVariable(p) {
    const origen = estructuraPorNombre(p, seleccion.origen);
    if (!origen) {
      const destino = estructuraPorNombre(p, seleccion.destino);
      return `${destino.tipo === TDA.PILA ? 'push' : 'enqueue'}(${seleccion.destino}, ${seleccion.origen})`;
    }
    const llamada = `${origen.tipo === TDA.PILA ? 'pop' : 'dequeue'}(${seleccion.origen})`;
    const arriba = origen.tipo === TDA.PILA ? origen.elementos.at(-1) : origen.elementos[0];
    if (arriba === undefined) return `${seleccion.destino === NUEVA ? 'nueva' : seleccion.destino} = ${llamada}`;
    const r = asignar(p.variables, seleccion.destino, arriba, llamada);
    return r.ok ? r.linea.slice(0, -1) : `${seleccion.destino} = ${llamada}`;
  }

  /**
   * Panel «Mover»: qué falta tocar, cuántos desde arriba, el código que se generará y, en Práctica
   * libre, los botones de las variables. Las estructuras se eligen tocándolas (MVP-29).
   */
  function htmlMover(p) {
    if (!p.auxiliares?.length) return '';
    const variables = variablesMover(p);
    const { origen: desde, destino: hacia, cantidad } = seleccion;
    const origen = desde && estructuraPorNombre(p, desde);
    const destino = hacia && estructuraPorNombre(p, hacia);
    const listo = Boolean(desde && hacia);
    const nombre = (n) => (n === NUEVA ? 'una variable nueva' : `<code>${esc(n)}</code>`);
    const indicacion = !desde
      ? 'Toca la pila o cola de <b>origen</b>.'
      : !hacia
        ? `Origen: ${nombre(desde)}. Ahora toca la pila o cola de <b>destino</b>.`
        : `De ${nombre(desde)} a ${nombre(hacia)}.`;
    // De variable a variable no se puede: «Hacia» solo se habilita con una estructura de origen.
    const boton = (campo, n, texto, deshabilitado = false) =>
      `<button type="button" class="boton boton-tipo boton-mover-var" data-${campo}="${esc(n)}" aria-pressed="${seleccion[campo] === n}"${
        deshabilitado ? ' disabled' : ''
      }>${texto}</button>`;
    const botones = (campo, deshabilitado) => variables.map((n) => boton(campo, n, `<code>${esc(n)}</code>`, deshabilitado)).join('');
    const filaDesde = variables.length
      ? `<div class="mover-fila" role="group" aria-label="Desde una variable"><span>Desde variable</span>${botones('origen')}</div>`
      : '';
    const filaHacia = nivel
      ? ''
      : `<div class="mover-fila" role="group" aria-label="Hacia una variable"><span>Hacia variable</span>${botones('destino', !origen)}${boton('destino', NUEVA, '+ variable', !origen)}</div>`;
    const total = origen?.elementos.length ?? 1;
    const conCantidad = origen && (!hacia || destino); // con variables se mueve de a un elemento
    const modo = cantidad === 1 ? 'uno' : cantidad === total ? 'while' : 'for';
    const vista = !listo
      ? ''
      : origen && destino
        ? codigoMovimiento({ origen: desde, destino: hacia, tdaOrigen: origen.tipo, tdaDestino: destino.tipo, cantidad, modo })
        : vistaConVariable(p);
    return `
      <section class="pc-mover" aria-labelledby="titulo-mover">
        <h2 id="titulo-mover">Mover elementos</h2>
        <p class="mover-indicacion">${indicacion}</p>
        ${filaDesde}${filaHacia}
        <div class="mover-fila" role="group" aria-label="Cuántos desde arriba"${conCantidad ? '' : ' hidden'}>
          <span>Cuántos</span>
          <button type="button" class="boton" data-cantidad-paso="-1" aria-label="Uno menos"${cantidad <= 1 ? ' disabled' : ''}>−</button>
          <output class="mover-cantidad" aria-live="polite">${total ? cantidad : 0} de ${total}</output>
          <button type="button" class="boton" data-cantidad-paso="1" aria-label="Uno más"${cantidad >= total ? ' disabled' : ''}>+</button>
          <button type="button" class="boton boton-sutil" data-cantidad-todos${total < 2 || cantidad === total ? ' disabled' : ''}>Todos</button>
        </div>
        ${listo ? `<p class="mover-vista">Se escribe: <code>${esc(vista)};</code></p>` : ''}
        <button type="button" class="boton boton-op boton-mover" data-control="mover"${listo ? '' : ' disabled'}>Mover</button>
      </section>`;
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
    if (nivel?.tipo === 'invertirPila') {
      html = `<div class="pc-estructuras">${estructurasDe(p).map((e) => htmlEstructura(p, e.nombre)).join('')}</div>`;
    } else if (!nivel) {
      html = p.auxiliares?.length
        ? `<div class="pc-estructuras">${estructurasDe(p).map((e) => htmlEstructura(p, e.nombre)).join('')}</div>`
        : htmlEstructura(p);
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
      $('.pc-auxiliares').innerHTML = htmlAuxiliares(p) + htmlMover(p);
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

  /** Selector «Guardar en» y panel de variables con su salida (Práctica libre). */
  function dibujarVariables() {
    if (nivel) return;
    const p = partida();
    // Si la variable elegida ya no existe (Deshacer), se vuelve a «+ nueva».
    if (guardarEn && guardarEn !== NUEVA && !buscarVariable(p.variables, guardarEn)) guardarEn = NUEVA;
    const sacar = p.estructura.tipo === TDA.PILA ? 'pop' : 'dequeue';
    $('.pc-variables').innerHTML =
      htmlGuardarEn(p.variables, guardarEn, `Guardar lo que devuelve <code>${sacar}</code> en`) +
      htmlVariables(p.variables, { conRetorno: false });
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
    dibujarVariables();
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
    const sacar = op === 'pop' || op === 'dequeue';
    const valor = !nivel && insertar ? valorLibre() : argumento;
    const opciones = !nivel && sacar ? { guardarEn: guardarEn || null } : {};
    const r = aplicar(antes, op, valor, opciones);
    // Tras guardar en una variable nueva, esa queda elegida para el próximo pop o dequeue.
    const ultima = r.partida.historial.at(-1);
    if (!nivel && sacar && r.partida.historial !== antes.historial && ultima?.guardarEn) guardarEn = ultima.guardarEn.nombre;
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
  function elegir(nueva) {
    seleccion = nueva;
    historial[historial.length - 1] = { ...partida(), ultimo: null };
    return dibujar();
  }

  /**
   * Aplica un cambio de las auxiliares ({ partida, mensaje }). Si no cambió nada (un error), solo
   * muestra el mensaje; si cambió, se guarda para Deshacer.
   */
  function aplicarCambio(r, alCambiar) {
    mensaje = r.mensaje;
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

  function alTocar(evento) {
    const boton = evento.target.closest('button');
    // Cualquier parte de la estructura la elige, también vacía (MVP-29); sus botones hacen lo suyo.
    const figura = !boton && evento.target.closest('[data-estructura]');
    if (figura) return elegir(tocarEstructura(seleccion, figura.dataset.estructura));
    if (!boton || boton.disabled || !raiz.contains(boton)) return;
    if (boton.dataset.op) return operar(boton.dataset.op);
    // Variables (MVP-19): elegir destino, declarar int o imprimir.
    if (boton.dataset.accion === 'var-destino') {
      guardarEn = boton.dataset.destino;
      return dibujarVariables();
    }
    if (boton.dataset.accion === 'var-declarar') return operar('declarar');
    if (boton.dataset.accion === 'var-printf') return operar('printf', boton.dataset.var);
    if (boton.dataset.agregar) return aplicarCambio(agregarAuxiliar(partida(), boton.dataset.agregar));
    if (boton.dataset.quitar) return aplicarCambio(quitarAuxiliar(partida(), boton.dataset.quitar));
    if (boton.dataset.seleccionar) return elegir(tocarEstructura(seleccion, boton.dataset.seleccionar));
    // Un elemento elige cuántos mover, desde arriba hasta él, o marca su estructura como destino.
    if (boton.dataset.elegir) return elegir(tocarElemento(seleccion, boton.dataset.elegir, Number(boton.dataset.cantidad)));
    // Botones de las variables en «Mover» (hasta MVP-30).
    if (boton.dataset.origen) {
      return elegir(tocarVariableOrigen(seleccion, boton.dataset.origen, estructurasDe(partida()).map((e) => e.nombre)));
    }
    if (boton.dataset.destino) return elegir(tocarVariableDestino(seleccion, boton.dataset.destino));
    if (boton.dataset.cantidadPaso) return elegir({ ...seleccion, cantidad: seleccion.cantidad + Number(boton.dataset.cantidadPaso) });
    if (boton.hasAttribute('data-cantidad-todos')) {
      return elegir({ ...seleccion, cantidad: estructuraPorNombre(partida(), seleccion.origen).elementos.length });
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
        guardarEn = NUEVA;
        seleccion = SIN_SELECCION;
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
    raiz.removeEventListener('click', alTocar);
    raiz.removeEventListener('keydown', alTeclado);
  };
}
