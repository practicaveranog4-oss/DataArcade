// Panel de variables (MVP-19), compartido por Listas enlazadas y Pilas y colas, y pensado para
// Tabla hash: muestra cada variable con su valor (`int x = 9`, `int y = ?`), botones printf y,
// en los niveles que lo piden, return; un botón para declarar otra variable int y la zona
// «Salida» con lo impreso. Los botones llevan data-accion="var-…" y data-var con el nombre;
// cada vista decide qué hacer al tocarlos.
import { NUEVA, declaracionDe, literal } from '../../core/variables.js';
import { esc } from './mensaje.js';

/** `int x = 9`, `char c = '('`, `char * s = "Ana"` o `int y = ?`. */
export function textoDeclaracion(variable) {
  return `${declaracionDe(variable.tipo, variable.nombre)} = ${variable.asignada ? literal(variable.valor) : '?'}`;
}

/**
 * @param {object} vars estado de variables.js
 * @param {object} [opciones]
 * @param {boolean} [opciones.conRetorno] muestra return junto a cada variable (solo niveles)
 * @param {boolean} [opciones.conDeclarar] muestra «+ int» para declarar una variable sin valor
 * @param {string} [opciones.ayuda] texto corto bajo el título
 */
export function htmlVariables(vars, { conRetorno = false, conDeclarar = true, ayuda = '' } = {}) {
  const items = vars.lista.length
    ? vars.lista
        .map(
          (v) => `
        <li class="var-item${v.asignada ? '' : ' var-basura'}">
          <code class="var-valor">${esc(textoDeclaracion(v))}</code>
          <button type="button" class="boton boton-sutil boton-var" data-accion="var-printf" data-var="${esc(v.nombre)}"
            aria-label="printf de ${esc(v.nombre)}">printf</button>
          ${
            conRetorno
              ? `<button type="button" class="boton boton-sutil boton-var boton-retorno" data-accion="var-return" data-var="${esc(v.nombre)}"
            aria-label="return ${esc(v.nombre)}">return</button>`
              : ''
          }
        </li>`,
        )
        .join('')
    : '<li class="var-vacio">Aún no hay variables.</li>';
  const salida = vars.salida.length
    ? `<pre class="salida-texto" tabindex="0" aria-label="Salida">${vars.salida.map(esc).join('\n')}</pre>`
    : '<p class="salida-vacia">Lo que imprimas con <code>printf</code> aparece aquí.</p>';
  const retorno = vars.retorno
    ? `<p class="var-retorno"><code>return ${esc(vars.retorno.nombre)};</code> → la función retorna <code>${esc(literal(vars.retorno.valor))}</code></p>`
    : '';
  return `
    <section class="panel-variables" aria-labelledby="titulo-variables">
      <div class="variables-cabecera">
        <h2 id="titulo-variables">Variables</h2>
        ${conDeclarar ? '<button type="button" class="boton boton-sutil boton-declarar" data-accion="var-declarar" aria-label="Declarar otra variable int sin valor">+ int</button>' : ''}
      </div>
      ${ayuda ? `<p class="variables-ayuda">${ayuda}</p>` : ''}
      <ul class="var-lista">${items}</ul>
      ${retorno}
      <div class="salida">
        <h3>Salida</h3>
        ${salida}
      </div>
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
 */
export function htmlGuardarEn(vars, elegido, etiqueta, { conNoGuardar = true, accion = 'var-destino' } = {}) {
  const boton = (destino, texto, etiquetaLector) =>
    `<button type="button" class="boton boton-sutil boton-destino" data-accion="${accion}" data-destino="${esc(destino)}"
      aria-pressed="${String(destino === (elegido ?? ''))}"${etiquetaLector ? ` aria-label="${esc(etiquetaLector)}"` : ''}>${texto}</button>`;
  return `
    <div class="guardar-en" role="group" aria-label="${esc(etiqueta.replace(/<[^>]+>/g, ''))}">
      <span class="guardar-en-titulo">${etiqueta}</span>
      ${vars.lista.map((v) => boton(v.nombre, `<code>${esc(v.nombre)}</code>`, `Guardar en ${v.nombre}`)).join('')}
      ${boton(NUEVA, '+ nueva', 'Guardar en una variable nueva')}
      ${conNoGuardar ? boton('', 'no guardar') : ''}
    </div>`;
}
