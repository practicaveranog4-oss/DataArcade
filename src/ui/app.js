// Capa de interfaz: dibuja la pantalla según la ruta actual.
// Las pantallas son provisorias; el menú real llega en MVP-02
// y los minijuegos en MVP-04/06 (listas) y MVP-07 (pilas y colas).
import { parsearRuta, hrefDe, RUTAS } from '../core/rutas.js';

function pantallaInicio() {
  return `
    <header class="cabecera">
      <h1 class="logo">Data<span>Arcade</span></h1>
      <p class="lema">Aprende Estructura de Datos jugando.</p>
    </header>
    <nav class="tarjetas" aria-label="Minijuegos">
      <a class="tarjeta" href="${hrefDe(RUTAS.listas)}">
        <span class="tarjeta-categoria">Estructuras</span>
        <span class="tarjeta-titulo">Listas enlazadas</span>
      </a>
      <a class="tarjeta" href="${hrefDe(RUTAS.pilasColas)}">
        <span class="tarjeta-categoria">TDAs</span>
        <span class="tarjeta-titulo">Pilas y colas</span>
      </a>
    </nav>
    <p class="nota">Versión base en construcción.</p>
  `;
}

function pantallaMinijuego(titulo) {
  return `
    <a class="volver" href="${hrefDe(RUTAS.inicio)}">← Volver al menú</a>
    <h1>${titulo}</h1>
    <p>Este minijuego está en construcción.</p>
  `;
}

function pantallaNoEncontrada() {
  return `
    <a class="volver" href="${hrefDe(RUTAS.inicio)}">← Volver al menú</a>
    <h1>Página no encontrada</h1>
    <p>La dirección no corresponde a ningún minijuego.</p>
  `;
}

const PANTALLAS = {
  [RUTAS.inicio]: { titulo: 'DataArcade', html: pantallaInicio },
  [RUTAS.listas]: { titulo: 'Listas enlazadas', html: () => pantallaMinijuego('Listas enlazadas') },
  [RUTAS.pilasColas]: { titulo: 'Pilas y colas', html: () => pantallaMinijuego('Pilas y colas') },
};

/** Monta la aplicación en el contenedor y escucha los cambios de ruta. */
export function iniciarApp(contenedor) {
  function dibujar() {
    const ruta = parsearRuta(window.location.hash);
    const pantalla = PANTALLAS[ruta] ?? { titulo: 'No encontrada', html: pantallaNoEncontrada };
    contenedor.innerHTML = `<main class="pantalla">${pantalla.html()}</main>`;
    document.title = ruta === RUTAS.inicio ? 'DataArcade' : `${pantalla.titulo} · DataArcade`;
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', dibujar);
  dibujar();
}
