// Variables para guardar valores, printf y return (MVP-19 #29). Transversal: lo usan Listas
// enlazadas y Pilas y colas, y está pensado para Tabla hash (MVP-21 y MVP-22).
//
//   int x = pop(pila);          // guardar el valor que devuelve una función (variable nueva)
//   x = dequeue(cola);          // o en una variable que ya existe
//   int y;                      // declarar sin asignar: vale basura (?)
//   int x = aux->data;          // guardar el data de un nodo
//   printf("%d\n", x);          // muestra el valor en la zona «Salida»
//   return x;                   // solo en los niveles: un solo return, termina el ejercicio
//
// Reglas (DECISIONES.md, sección 6, «Variables auxiliares»):
// - El tipo sigue al dato del nivel: int (%d), char (%c) o char * (%s). Los nombres siguen la
//   costumbre de C: x, y, z… para int; c, d, e… para char; s, t, u… para char *.
// - Una variable declarada sin valor tiene basura (?): imprimirla o retornarla es error
//   pedagógico, como seguir un puntero ? (sección 2).
// - Solo se guarda un valor del mismo tipo que la variable.
//
// Lógica pura (sin DOM). El estado de las variables es un objeto plano (se puede clonar con
// structuredClone y guardar en el historial para Deshacer); cada función devuelve un estado nuevo.

/** Destino especial al asignar: crear una variable nueva. */
export const NUEVA = '+nueva';

/** Máximo de variables en pantalla, entre todos los tipos. */
export const MAXIMO_VARIABLES = 5;

const NOMBRES = {
  int: ['x', 'y', 'z', 'w', 'v'],
  char: ['c', 'd', 'e', 'f', 'g'],
  'char *': ['s', 't', 'u', 'r', 'q'],
};

const FORMATOS = { int: '%d', char: '%c', 'char *': '%s' };

/** Estado inicial: sin variables, sin salida y sin return. */
export function crearVariables() {
  return { lista: [], salida: [], retorno: null };
}

/** Tipo C de un valor: números → int, un carácter → char, texto → char *. */
export function tipoDeValor(valor) {
  if (typeof valor === 'number') return 'int';
  if (typeof valor === 'string' && [...valor].length === 1) return 'char';
  return 'char *';
}

/** Literal C de un valor: 3, '(' o "Ana" (con \ y comillas escapadas). */
export function literal(valor) {
  if (typeof valor === 'number') return String(valor);
  const texto = String(valor);
  if ([...texto].length === 1) return `'${texto === "'" || texto === '\\' ? `\\${texto}` : texto}'`;
  return `"${texto.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

/** Declaración C de un tipo con su nombre: `int x`, `char c`, `char * s`. */
export const declaracionDe = (tipo, nombre) => `${tipo} ${nombre}`;

/** Especificador de printf del tipo: %d, %c o %s. */
export const formatoDe = (tipo) => FORMATOS[tipo];

export const buscarVariable = (vars, nombre) => vars.lista.find((v) => v.nombre === nombre) ?? null;

/** Texto de una variable para mostrar: `x = 5`, `c = '('`, `y = ?`. */
export function textoVariable(variable) {
  return `${variable.nombre} = ${variable.asignada ? literal(variable.valor) : '?'}`;
}

/** Primer nombre libre para el tipo (x, y, z… / c, d… / s, t…), o null si no queda. */
export function nombreLibre(vars, tipo) {
  const usados = new Set(vars.lista.map((v) => v.nombre));
  return NOMBRES[tipo].find((n) => !usados.has(n)) ?? null;
}

const fallo = (mensaje) => ({ ok: false, error: { mensaje } });

function nuevaVariable(vars, tipo) {
  if (vars.lista.length >= MAXIMO_VARIABLES) {
    return fallo(`Ya hay ${MAXIMO_VARIABLES} variables: reutiliza una de las que tienes.`);
  }
  const nombre = nombreLibre(vars, tipo);
  if (!nombre) return fallo(`No quedan nombres para otra variable ${tipo}: reutiliza una de las que tienes.`);
  return { ok: true, nombre };
}

/** Declara una variable sin valor (`int y;`): queda con basura (?). */
export function declarar(vars, tipo = 'int') {
  const r = nuevaVariable(vars, tipo);
  if (!r.ok) return r;
  const variable = { nombre: r.nombre, tipo, asignada: false, valor: null };
  return {
    ok: true,
    vars: { ...vars, lista: [...vars.lista, variable] },
    nombre: r.nombre,
    linea: `${declaracionDe(tipo, r.nombre)};`,
  };
}

/**
 * Guarda un valor en una variable: `destino` es el nombre de una que existe o NUEVA.
 * `expresion` es lo que se escribe a la derecha en C (`pop(pila)`, `aux->data`).
 * Devuelve { ok, vars, nombre, declarada, linea } o { ok: false, error }.
 */
export function asignar(vars, destino, valor, expresion) {
  const tipo = tipoDeValor(valor);
  if (destino === NUEVA) {
    const r = nuevaVariable(vars, tipo);
    if (!r.ok) return r;
    const variable = { nombre: r.nombre, tipo, asignada: true, valor };
    return {
      ok: true,
      vars: { ...vars, lista: [...vars.lista, variable] },
      nombre: r.nombre,
      declarada: true,
      linea: `${declaracionDe(tipo, r.nombre)} = ${expresion};`,
    };
  }
  const actual = buscarVariable(vars, destino);
  if (!actual) return fallo(`No existe la variable ${destino}.`);
  if (actual.tipo !== tipo) {
    return fallo(
      `\`${actual.nombre}\` es \`${actual.tipo}\` y \`${expresion}\` devuelve \`${literal(valor)}\` (\`${tipo}\`): guárdalo en una variable \`${tipo}\` o en una nueva.`,
    );
  }
  return {
    ok: true,
    vars: { ...vars, lista: vars.lista.map((v) => (v.nombre === destino ? { ...v, asignada: true, valor } : v)) },
    nombre: destino,
    declarada: false,
    linea: `${destino} = ${expresion};`,
  };
}

/** Lectura de una variable para printf o return: error si no existe o tiene basura. */
function leer(vars, nombre, uso) {
  const variable = buscarVariable(vars, nombre);
  if (!variable) return fallo(`No existe la variable ${nombre}.`);
  if (!variable.asignada) {
    return fallo(
      `\`${nombre}\` no tiene valor: se declaró pero nunca se le asignó nada, así que tiene basura (?). ${uso} basura en C da un resultado impredecible. Primero guarda un valor en \`${nombre}\`.`,
    );
  }
  return { ok: true, variable };
}

/** `printf("%d\n", x);`: agrega el valor a la salida. */
export function imprimir(vars, nombre) {
  const r = leer(vars, nombre, 'Imprimir');
  if (!r.ok) return r;
  const { variable } = r;
  const texto = String(variable.valor);
  return {
    ok: true,
    vars: { ...vars, salida: [...vars.salida, texto] },
    texto,
    linea: `printf("${formatoDe(variable.tipo)}\\n", ${nombre});`,
  };
}

/** `return x;`: solo uno por ejercicio (termina la función). */
export function retornar(vars, nombre) {
  if (vars.retorno) return fallo(`La función ya terminó con \`return ${vars.retorno.nombre};\`: solo hay un return.`);
  const r = leer(vars, nombre, 'Retornar');
  if (!r.ok) return r;
  const { variable } = r;
  return {
    ok: true,
    vars: { ...vars, retorno: { nombre, tipo: variable.tipo, valor: variable.valor } },
    valor: variable.valor,
    linea: `return ${nombre};`,
  };
}
