# DataArcade

Juego educativo interactivo para la asignatura Estructura de Datos.

**Jugar en línea:** https://practicaveranog4-oss.github.io/DataArcade/

Complementa a [IDE C](https://practicaveranog4-oss.github.io/ide-c-mejorado/): en DataArcade se
entiende la estructura moviendo punteros; en IDE C se programa en C. Las convenciones que comparten
(nombres del Lab 2, reglas de `malloc` y `free`) están en [DECISIONES.md](DECISIONES.md).

## Cómo ejecutarlo en tu computador

Requisitos: [Node.js](https://nodejs.org/) 20.19 o superior (recomendado 22).

```bash
npm install        # instala dependencias (solo la primera vez)
npm run dev        # servidor de desarrollo: abre http://localhost:5173/DataArcade/
npm test           # pruebas unitarias (Vitest)
npm run build      # genera el sitio final en dist/
npm run preview    # sirve dist/ para revisarlo como quedará publicado
```

Para probarlo en tu celular en la misma red Wi-Fi: `npm run dev -- --host` y abre la
dirección "Network" que muestra la terminal.

## Estructura del proyecto

```
src/
  core/   lógica del juego, sin depender de la interfaz (se prueba con Vitest)
  ui/     interfaz: pantallas, estilos e interacción
  main.js punto de entrada
.github/workflows/deploy.yml   publica en GitHub Pages en cada push a main
```

Las rutas usan hash (`#/listas`, `#/pilas-colas`) para que recargar la página en GitHub
Pages no dé error 404.

## Privacidad

El sitio no usa analítica, cookies ni formularios: no recopila ningún dato.
