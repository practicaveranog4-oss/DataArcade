// Variables (MVP-19), compartidas por Listas enlazadas y Pilas y colas, y pensadas para Tabla hash.
// Se dibujan en el tablero (Listas, MVP-28) o junto a las pilas y colas (MVP-30): cada variable con
// su valor (`int x = 9`, `int y = ?`), un botón printf y, en los niveles que lo piden, return. La zona
// «Salida» muestra lo impreso. Los botones llevan data-accion="var-…" y data-var con el nombre;
// cada vista decide qué hacer al tocarlos.
import { NUEVA, declaracionDe, literal } from '../../core/variables.js';
import { esc } from './mensaje.js';

/** `int x = 9`, `char c = '('`, `char * s = "Ana"` o `int y = ?`. */
export function textoDeclaracion(variable) {
  return `${declaracionDe(variable.tipo, variable.nombre)} = ${variable.asignada ? literal(variable.valor) : '?'}`;
}

/** Una variable con su valor y sus botones: printf y, si `conRetorno`, return (solo niveles). */
function htmlVariable(v, conRetorno) {
  const boton = (accion, clase = '') =>
    `<button type="button" class="boton boton-sutil boton-var${clase}" data-accion="var-${accion}" data-var="${esc(v.nombre)}"
            data-foco="${accion}-${esc(v.nombre)}" aria-label="${accion === 'printf' ? 'printf de' : 'return'} ${esc(v.nombre)}">${accion}</button>`;
  return `
        <div class="var-item${v.asignada ? '' : ' var-basura'}">
          <code class="var-valor">${esc(textoDeclaracion(v))}</code>
          ${boton('printf')}${conRetorno ? boton('return', ' boton-retorno') : ''}
        </div>`;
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
        ${vars.lista.map((v) => htmlVariable(v, conRetorno)).join('')}
        ${BOTON_DECLARAR}
      </div>`;
}

/**
 * Fila de variables junto a las pilas y colas (MVP-30). Cada una se puede tocar (origen o destino) y
 * arrastrar a una estructura, y recibe un elemento. «+ variable» recibe un elemento en una nueva.
 * @param {object} vars
 * @param {{origen: string|null, destino: string|null}} seleccion
 */
export function htmlVariablesPilas(vars, seleccion) {
  const papelDe = (n) => (seleccion.origen === n ? 'origen' : seleccion.destino === n ? 'destino' : null);
  const etiquetaPapel = (papel) =>
    papel ? `<span class="papel-estructura" aria-hidden="true">${papel === 'origen' ? 'Origen' : 'Destino'}</span>` : '';
  const items = vars.lista.map((v) => {
    const papel = papelDe(v.nombre);
    return `
        <div class="var-item var-pilas${v.asignada ? '' : ' var-basura'}${papel ? ` es-${papel}` : ''}" data-recibe="${esc(v.nombre)}" data-arrastrar="${esc(v.nombre)}">
          ${etiquetaPapel(papel)}
          <button type="button" class="boton-variable" data-variable="${esc(v.nombre)}" aria-pressed="${Boolean(papel)}" aria-label="${esc(`Variable ${textoDeclaracion(v)}${papel ? `, es el ${papel}` : ''}`)}"><code class="var-valor">${esc(textoDeclaracion(v))}</code></button>
          <button type="button" class="boton boton-sutil boton-var" data-accion="var-printf" data-var="${esc(v.nombre)}" aria-label="printf de ${esc(v.nombre)}">printf</button>
        </div>`;
  });
  const papelNueva = papelDe(NUEVA);
  return `
      <div class="variables-pilas" role="group" aria-label="Variables">
        <span class="tipo-c">Variables</span>
        ${items.join('')}
        <button type="button" class="boton boton-sutil var-nueva${papelNueva ? ` es-${papelNueva}` : ''}" data-variable="${esc(NUEVA)}" data-recibe="${esc(NUEVA)}" aria-pressed="${Boolean(papelNueva)}">${etiquetaPapel(papelNueva)}+ variable</button>
      </div>`;
}

/**
 * Botones «Asignar a: x · y · + nueva» (data-destino con el nombre de la variable o NUEVA).
 * @param {object} vars
 * @param {string} etiqueta texto antes de los botones, con HTML
 * @param {string} accion data-accion de los botones
 */
export function htmlAsignarA(vars, etiqueta, accion) {
  const boton = (destino, texto, etiquetaLector) =>
    `<button type="button" class="boton boton-sutil boton-destino" data-accion="${accion}" data-destino="${esc(destino)}" aria-label="${esc(etiquetaLector)}">${texto}</button>`;
  return `
    <div class="guardar-en" role="group" aria-label="${esc(etiqueta.replace(/<[^>]+>/g, ''))}">
      <span class="guardar-en-titulo">${etiqueta}</span>
      ${vars.lista.map((v) => boton(v.nombre, `<code>${esc(v.nombre)}</code>`, `Asignar a ${v.nombre}`)).join('')}
      ${boton(NUEVA, '+ nueva', 'Asignar a una variable nueva')}
    </div>`;
}
