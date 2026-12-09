// Capa de interfaz: dibuja la pantalla según la ruta actual.
// Las pantallas de los minijuegos son provisorias: llegan en MVP-04/06 (listas) y MVP-07 (pilas y colas).
import { parsearRuta, hrefDe, RUTAS } from '../core/rutas.js';
import { CATEGORIAS, estaDisponible, minijuegoPorRuta } from '../core/catalogo.js';

function tarjetaMinijuego(minijuego) {
  if (estaDisponible(minijuego)) {
    return `
      <li>
        <a class="tarjeta" href="${hrefDe(minijuego.ruta)}">
          <span class="tarjeta-titulo">${minijuego.titulo}</span>
          <span class="tarjeta-texto">${minijuego.descripcion}</span>
          <span class="tarjeta-accion" aria-hidden="true">Jugar →</span>
        </a>
      </li>`;
  }
  return `
    <li>
      <div class="tarjeta tarjeta-bloqueada" aria-disabled="true">
        <span class="tarjeta-titulo">${minijuego.titulo}</span>
        <span class="tarjeta-texto">${minijuego.descripcion}</span>
        <span class="etiqueta-pronto">Próximamente</span>
      </div>
    </li>`;
}

function seccionCategoria(categoria) {
  return `
    <section class="categoria" aria-labelledby="cat-${categoria.id}">
      <h2 id="cat-${categoria.id}" class="categoria-titulo">${categoria.titulo}</h2>
      <p class="categoria-texto">${categoria.descripcion}</p>
      <ul class="tarjetas">
        ${categoria.minijuegos.map(tarjetaMinijuego).join('')}
      </ul>
    </section>`;
}

function pantallaInicio() {
  return `
    <header class="cabecera">
      <h1 class="logo">Data<span>Arcade</span></h1>
      <p class="lema">Aprende Estructura de Datos jugando.</p>
    </header>
    ${CATEGORIAS.map(seccionCategoria).join('')}
  `;
}

function pantallaMinijuego(minijuego) {
  return `
    <a class="volver" href="${hrefDe(RUTAS.inicio)}">← Volver al menú</a>
    <h1>${minijuego.titulo}</h1>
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

/** Monta la aplicación en el contenedor y escucha los cambios de ruta. */
export function iniciarApp(contenedor) {
  function dibujar() {
    const ruta = parsearRuta(window.location.hash);
    let html;
    let titulo = 'DataArcade';
    if (ruta === RUTAS.inicio) {
      html = pantallaInicio();
    } else if (ruta && minijuegoPorRuta(ruta)) {
      const minijuego = minijuegoPorRuta(ruta);
      html = pantallaMinijuego(minijuego);
      titulo = `${minijuego.titulo} · DataArcade`;
    } else {
      html = pantallaNoEncontrada();
      titulo = 'Página no encontrada · DataArcade';
    }
    contenedor.innerHTML = `<main class="pantalla">${html}</main>`;
    document.title = titulo;
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', dibujar);
  dibujar();
}
