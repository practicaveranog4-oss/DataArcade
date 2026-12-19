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
// Con estructuras auxiliares (MVP-15):
//   Stack * aux1 = createStack();
//   push(aux1, pop(pila));                                   // mueve 4
//   for (int i = 0; i < 2; i++) push(aux1, pop(pila));       // mueve 3, 2
//   while (!isEmpty(pila)) enqueue(aux2, pop(pila));         // mueve 1
//
// Lógica pura (sin DOM): recibe el historial de una partida (las entradas que guarda
// nivelesPilasColas.js: { operacion, valor, argumento }) y devuelve una línea por acción.
import { TDA } from './pilasColas.js';
import { codigoMovimiento, declaracion } from './estructurasAuxiliares.js';
import { tipoDeValor, literal } from './variables.js';

const VARIABLE_POR_TIPO = { int: 'x', char: 'c', 'char *': 's' };

/** Tipo C y nombre de la variable según el valor: números → int, un carácter → char, texto → char *. */
export function tipoC(valor) {
  const tipo = tipoDeValor(valor);
  return { tipo, variable: VARIABLE_POR_TIPO[tipo] };
}

/** Literal C de un valor: 3, '(' o "Ana" (con \ y comillas escapadas). */
export const literalC = literal;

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
 * @param {Array} [datos.inicial] contenido con que parte la estructura (se escribe con push/enqueue)
 * @param {Array<{operacion: string, valor?: any, argumento?: any}>} datos.historial también
 *   'crearAuxiliar' ({ nombre, tda }) y 'mover' ({ origen, destino, tdaOrigen, tdaDestino, cantidad, modo, valores })
 * @returns {Array<{codigo: string, comentario: string|null}>} la primera línea es la declaración
 */
export function codigoCPilasColas({ tda, capacidad = null, historial = [], inicial = [] }) {
  const nombre = tda === TDA.PILA ? 'pila' : 'cola';
  const declaradas = new Set(); // variables ya declaradas: la segunda vez se reutilizan (x = pop(pila);)
  const lineas = [declaracionC(tda, capacidad)];
  // Contenido con que parte el nivel (nivel 4, MVP-16): se escribe como inserciones iniciales.
  inicial.forEach((v, i) => {
    lineas.push({
      codigo: `${tda === TDA.PILA ? 'push' : 'enqueue'}(${nombre}, ${literalC(v)});`,
      comentario: i === inicial.length - 1 ? 'estado inicial del nivel' : null,
    });
  });

  for (const entrada of historial) {
    const { operacion, valor, argumento } = entrada;
    switch (operacion) {
      case 'push':
      case 'enqueue':
        lineas.push({ codigo: `${operacion}(${nombre}, ${literalC(argumento)});`, comentario: null });
        break;
      case 'pop':
      case 'dequeue': {
        // Práctica libre (MVP-19): el estudiante eligió dónde guardarlo (o no guardarlo).
        if ('guardarEn' in entrada) {
          const destino = entrada.guardarEn;
          lineas.push(
            destino
              ? { codigo: destino.codigo, comentario: `${destino.nombre} vale ${literalC(valor)}` }
              : { codigo: `${operacion}(${nombre});`, comentario: `devuelve ${literalC(valor)}, sin guardarlo` },
          );
          break;
        }
        // Niveles: la variable se declara sola la primera vez (x, c o s según el tipo).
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
      case 'crearAuxiliar':
        lineas.push({ codigo: `${declaracion(entrada.tda, entrada.nombre)};`, comentario: null });
        break;
      case 'mover':
        lineas.push({ codigo: `${codigoMovimiento(entrada)};`, comentario: `mueve ${entrada.valores.map(literalC).join(', ')}` });
        break;
      // «Mover» con variables (MVP-19): int x = pop(aux1); y push(aux2, x);
      case 'sacarAVariable':
        lineas.push({ codigo: entrada.guardarEn.codigo, comentario: `${entrada.guardarEn.nombre} vale ${literalC(valor)}` });
        break;
      case 'insertarVariable':
        lineas.push({ codigo: `${entrada.llamada};`, comentario: `${entrada.nombre} vale ${literalC(valor)}` });
        break;
      case 'declarar':
      case 'printf':
        lineas.push({ codigo: entrada.codigo, comentario: null });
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
