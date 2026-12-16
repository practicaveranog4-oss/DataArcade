// Código C equivalente a lo que hace el estudiante en Pilas y colas (MVP-14 #24).
// Se muestra en el panel «Ver código C», cerrado por defecto. Tipos y creación confirmados por el
// profesor el 15-12-2026 (DECISIONES.md, sección 4):
//
//   Stack * pila = createStack();        Queue * cola = createQueue();
//   push(pila, 3);                       enqueue(cola, 7);
//   int x = pop(pila);                   int x = dequeue(cola);
//   top(pila);      // devuelve 3        front(cola);    // devuelve 7
//   isEmpty(pila);  // devuelve 0 (falso)
//
// Lógica pura (sin DOM): recibe el historial de una partida (las entradas que guarda
// nivelesPilasColas.js: { operacion, valor, argumento }) y devuelve una línea por acción.
import { TDA } from './pilasColas.js';

/** Tipo C y nombre de la variable según el valor: números → int, un carácter → char, texto → char *. */
export function tipoC(valor) {
  if (typeof valor === 'number') return { tipo: 'int', variable: 'x' };
  if (typeof valor === 'string' && [...valor].length === 1) return { tipo: 'char', variable: 'c' };
  return { tipo: 'char *', variable: 's' };
}

/** Literal C de un valor: 3, '(' o "Ana" (con \ y comillas escapadas). */
export function literalC(valor) {
  if (typeof valor === 'number') return String(valor);
  const texto = String(valor);
  if ([...texto].length === 1) return `'${texto === "'" || texto === '\\' ? `\\${texto}` : texto}'`;
  return `"${texto.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

/** Declaración y creación de la estructura. */
export function declaracionC(tda, capacidad = null) {
  const codigo = tda === TDA.PILA ? 'Stack * pila = createStack();' : 'Queue * cola = createQueue();';
  return { codigo, comentario: capacidad ? `capacidad: ${capacidad}` : null };
}

/**
 * Genera el código C de una partida.
 * @param {object} datos
 * @param {'pila'|'cola'} datos.tda
 * @param {number|null} [datos.capacidad]
 * @param {Array<{operacion: string, valor?: any, argumento?: any}>} datos.historial
 * @returns {Array<{codigo: string, comentario: string|null}>} la primera línea es la declaración
 */
export function codigoCPilasColas({ tda, capacidad = null, historial = [] }) {
  const nombre = tda === TDA.PILA ? 'pila' : 'cola';
  const declaradas = new Set(); // variables ya declaradas: la segunda vez se reutilizan (x = pop(pila);)
  const lineas = [declaracionC(tda, capacidad)];

  for (const { operacion, valor, argumento } of historial) {
    switch (operacion) {
      case 'push':
      case 'enqueue':
        lineas.push({ codigo: `${operacion}(${nombre}, ${literalC(argumento)});`, comentario: null });
        break;
      case 'pop':
      case 'dequeue': {
        const { tipo, variable } = tipoC(valor);
        const asignacion = declaradas.has(variable) ? variable : `${tipo} ${variable}`;
        declaradas.add(variable);
        lineas.push({ codigo: `${asignacion} = ${operacion}(${nombre});`, comentario: `${variable} vale ${literalC(valor)}` });
        break;
      }
      case 'top':
      case 'front':
        lineas.push({ codigo: `${operacion}(${nombre});`, comentario: `devuelve ${literalC(valor)}` });
        break;
      case 'isEmpty':
        // En C no hay true ni false: isEmpty devuelve 1 (verdadero) o 0 (falso).
        lineas.push({ codigo: `isEmpty(${nombre});`, comentario: valor ? 'devuelve 1 (verdadero)' : 'devuelve 0 (falso)' });
        break;
      default:
        throw new Error(`Operación sin código C: ${operacion}`);
    }
  }
  return lineas;
}

/** Texto plano del código (para copiar): una línea por acción, con su comentario. */
export const textoCodigoC = (lineas) =>
  lineas.map(({ codigo, comentario }) => (comentario ? `${codigo}  // ${comentario}` : codigo)).join('\n');
