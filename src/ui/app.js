// Capa de interfaz: dibuja la pantalla según la ruta actual.
import { parsearRuta, parsearParametros, hrefDe, RUTAS } from '../core/rutas.js';
import { nivelPorNumero } from '../core/nivelesListas.js';
import { CATEGORIAS, estaDisponible, minijuegoPorRuta } from '../core/catalogo.js';
import { crearMemoria } from '../core/memoriaPantallas.js';
import { montarListas } from './listas/vistaListas.js';
import { montarPilasColas } from './pilasColas/vistaPilasColas.js';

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

function pantallaEnConstruccion(minijuego) {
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

/**
 * Minijuegos con pantalla propia: reciben el contenedor, el minijuego y los parámetros del hash
 * (p. ej. #/listas?nivel=2 → { nivel: '2' }) y devuelven una función para desmontarse, que guarda
 * en `memoria` cómo quedó la pantalla (MVP-26).
 */
const MONTAJES = {
  [RUTAS.listas]: (main, minijuego, parametros, memoria) =>
    montarListas(main, { titulo: minijuego.titulo, nivel: nivelPorNumero(parametros.nivel) ?? null, memoria }),
  [RUTAS.pilasColas]: (main, minijuego, parametros, memoria) =>
    montarPilasColas(main, { titulo: minijuego.titulo, numeroNivel: parametros.nivel, memoria }),
};

/** Monta la aplicación en el contenedor y escucha los cambios de ruta. */
export function iniciarApp(contenedor) {
  let desmontar = null;
  const memoria = crearMemoria();

  // Safari en iPhone solo respeta `touch-action: manipulation` (sin zoom al tocar dos veces)
  // dentro de elementos con un manejador de clic. Las pantallas de juego ya tienen uno; el menú
  // solo tiene enlaces, y ahí el doble toque hacía zoom (prueba de MVP-08 en iPhone, 11-12-2026).
  // Este manejador vacío en el contenedor de toda la app cubre todas las pantallas.
  contenedor.addEventListener('click', () => {});

  function dibujar() {
    desmontar?.();
    desmontar = null;

    const ruta = parsearRuta(window.location.hash);
    const minijuego = ruta && ruta !== RUTAS.inicio ? minijuegoPorRuta(ruta) : undefined;
    contenedor.innerHTML = '<main class="pantalla"></main>';
    const main = contenedor.firstElementChild;

    if (ruta === RUTAS.inicio) {
      main.innerHTML = pantallaInicio();
      document.title = 'DataArcade';
    } else if (minijuego && MONTAJES[ruta]) {
      main.classList.add('pantalla-ancha');
      desmontar = MONTAJES[ruta](main, minijuego, parsearParametros(window.location.hash), memoria);
      document.title = `${minijuego.titulo} · DataArcade`;
    } else if (minijuego) {
      main.innerHTML = pantallaEnConstruccion(minijuego);
      document.title = `${minijuego.titulo} · DataArcade`;
    } else {
      main.innerHTML = pantallaNoEncontrada();
      document.title = 'Página no encontrada · DataArcade';
    }
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', dibujar);
  dibujar();
}
