// Variables (MVP-19), compartidas por Listas enlazadas y Pilas y colas, y pensadas para Tabla hash.
// En Listas se dibujan en el tablero (MVP-28) y en Pilas y colas, en un panel (hasta MVP-30): muestra cada variable con su valor (`int x = 9`, `int y = ?`), botones printf y,
// en los niveles que lo piden, return; un botón para declarar otra variable int y la zona
// «Salida» con lo impreso. Los botones llevan data-accion="var-…" y data-var con el nombre;
// cada vista decide qué hacer al tocarlos.
import { NUEVA, declaracionDe, literal } from '../../core/variables.js';
import { esc } from './mensaje.js';

/** `int x = 9`, `char c = '('`, `char * s = "Ana"` o `int y = ?`. */
export function textoDeclaracion(variable) {
  return `${declaracionDe(variable.tipo, variable.nombre)} = ${variable.asignada ? literal(variable.valor) : '?'}`;
}

/** Una variable con su valor y sus botones: printf y, si `conRetorno`, return (solo niveles). */
function htmlVariable(v, { conRetorno = false, etiqueta = 'li' } = {}) {
  const boton = (accion, clase = '') =>
    `<button type="button" class="boton boton-sutil boton-var${clase}" data-accion="var-${accion}" data-var="${esc(v.nombre)}"
            data-foco="${accion}-${esc(v.nombre)}" aria-label="${accion === 'printf' ? 'printf de' : 'return'} ${esc(v.nombre)}">${accion}</button>`;
  return `
        <${etiqueta} class="var-item${v.asignada ? '' : ' var-basura'}">
          <code class="var-valor">${esc(textoDeclaracion(v))}</code>
          ${boton('printf')}${conRetorno ? boton('return', ' boton-retorno') : ''}
        </${etiqueta}>`;
}

const BOTON_DECLARAR =
  '<button type="button" class="boton boton-sutil boton-declarar" data-accion="var-declarar" data-foco="declarar" aria-label="Declarar otra variable int sin valor">+ int</button>';

/** Zona «Salida» con lo impreso por printf y, si ya se hizo, lo que retornó la función. */
export function htmlSalida(vars) {
  const salida = vars.salida.length
    ? `<pre class="salida-texto" tabindex="0" aria-label="Salida">${vars.salida.map(esc).join('\n')}</pre>`
    : '<p class="salida-vacia">Lo que imprimas con <code>printf</code> aparece aquí.</p>';
  const retorno = vars.retorno
    ? `<p class="var-retorno"><code>return ${esc(vars.retorno.nombre)};</code> → la función retorna <code>${esc(literal(vars.retorno.valor))}</code></p>`
    : '';
  return `
      ${retorno}
      <div class="salida">
        <h3>Salida</h3>
        ${salida}
      </div>`;
}

/** Fila de variables para dibujarlas dentro del tablero (Listas, MVP-28), sin panel aparte. */
export function htmlVariablesTablero(vars, { conRetorno = false } = {}) {
  return `
      <div class="fila-variables-int" role="group" aria-label="Variables">
        <span class="tipo-c">Variables</span>
        ${vars.lista.map((v) => htmlVariable(v, { conRetorno, etiqueta: 'div' })).join('')}
        ${BOTON_DECLARAR}
      </div>`;
}

/**
 * Panel de variables con su salida (Pilas y colas).
 * @param {object} vars estado de variables.js
 * @param {object} [opciones]
 * @param {boolean} [opciones.conRetorno] muestra return junto a cada variable (solo niveles)
 */
export function htmlVariables(vars, { conRetorno = false } = {}) {
  const items = vars.lista.length
    ? vars.lista.map((v) => htmlVariable(v, { conRetorno })).join('')
    : '<li class="var-vacio">Aún no hay variables.</li>';
  return `
    <section class="panel-variables" aria-labelledby="titulo-variables">
      <div class="variables-cabecera">
        <h2 id="titulo-variables">Variables</h2>
        ${BOTON_DECLARAR}
      </div>
      <ul class="var-lista">${items}</ul>${htmlSalida(vars)}
    </section>`;
}

/**
 * Botones «Guardar en: x · y · + nueva · no guardar» (data-accion="var-destino", data-destino).
 * @param {object} vars
 * @param {string|null} elegido nombre de variable, NUEVA o null (no guardar)
 * @param {string} etiqueta texto antes de los botones, con HTML (p. ej. «Guardar <code>pop</code> en»)
 * @param {object} [opciones]
 * @param {boolean} [opciones.conNoGuardar]
 * @param {string} [opciones.accion] data-accion de los botones
 * @param {string} [opciones.verbo] cómo se lee cada botón: «Guardar en x» o «Asignar a x»
 */
export function htmlGuardarEn(vars, elegido, etiqueta, { conNoGuardar = true, accion = 'var-destino', verbo = 'Guardar en' } = {}) {
  const boton = (destino, texto, etiquetaLector) =>
    `<button type="button" class="boton boton-sutil boton-destino" data-accion="${accion}" data-destino="${esc(destino)}"
      aria-pressed="${String(destino === (elegido ?? ''))}"${etiquetaLector ? ` aria-label="${esc(etiquetaLector)}"` : ''}>${texto}</button>`;
  return `
    <div class="guardar-en" role="group" aria-label="${esc(etiqueta.replace(/<[^>]+>/g, ''))}">
      <span class="guardar-en-titulo">${etiqueta}</span>
      ${vars.lista.map((v) => boton(v.nombre, `<code>${esc(v.nombre)}</code>`, `${verbo} ${v.nombre}`)).join('')}
      ${boton(NUEVA, '+ nueva', `${verbo} una variable nueva`)}
      ${conNoGuardar ? boton('', 'no guardar') : ''}
    </div>`;
}
