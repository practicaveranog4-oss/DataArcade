# Estado de DataArcade al 24-12-2026

Grupo G4 · App ED/ADA. DataArcade es un juego web, para computador y celular, donde los estudiantes de
Estructura de Datos mueven punteros, nodos y elementos a mano y ven la línea de C de cada acción. Cuando
completan una función de los labs, la app los lleva a programarla en IDE C.

## Qué se ha hecho y qué resultó

| | Resultado |
|---|---|
| Tarjetas MVP | 27 de 31 cerradas (quedan MVP-20, 22, 25 y 31). Las 8 EXTRA siguen abiertas |
| Pruebas unitarias | 317, todas pasan |
| Prueba en dispositivos reales (11-12) | 15 de 15 casos en Android, iPhone y computador |
| Pruebas manuales por tarjeta (desde el 15-12) | 83 casos aprobados |

- **Listas enlazadas:** Práctica libre y 4 niveles. Simula la memoria de C: basura (`?`) tras `malloc`,
  fugas, nodos liberados y punteros `NULL`. Reconoce 6 operaciones y enlaza al Lab 2 de IDE C.
- **Pilas y colas:** Práctica libre y 4 niveles, con código C, hasta 3 estructuras auxiliares, ciclos y
  variables con `printf`. Enlaza al Lab 1.
- **Interacción directa** (feedback del profesor del 22-12): los nodos y elementos se arrastran o se
  tocan, y cada pantalla conserva su estado al cambiar de pestaña.
- **Tabla hash:** está listo el modelo del Lab 3, con sus 28 casos de prueba. Aún no tiene pantalla.

## Qué se probó y no funcionó

| Qué se probó | Qué pasó | Qué se hizo |
|---|---|---|
| Elegir con botones: panel «Mover» y selector «Guardar en» | Al profesor le pareció poco intuitivo guardar así y pidió menos botones | Se tocan o arrastran los elementos, y las variables están en el dibujo (MVP-28 a MVP-30) |
| Exigir `top` antes de cada `pop` | Se implementó el 17-12 y el profesor pidió quitarlo el 22-12 | Solo se exige en el nivel 3, donde `top` revisa si hay match |
| Paréntesis balanceados: recorrer toda la expresión aunque falle un cierre | Se reemplazó tras la sesión con el profesor del 17-12 | Se decide apenas un cierre no hace match |
| Avisar de una fuga de memoria y dejar seguir | El aviso no obligaba a corregirla en el momento | Desde el 14-12, el tablero se bloquea y solo permite Deshacer |
| Mover nodos con un asa (⠿) | El profesor pidió una forma más directa | Se mantiene presionado cualquier punto del nodo |
| Tocar dos veces en iPhone | Hacía zoom en el menú | Corregido y aprobado el 11-12 |
| Crear tarjetas con `gh issue create` y sumarlas al tablero desde Claude | GraphQL está bloqueado en esas sesiones | Las tarjetas se crean con la API REST; el tablero se revisa a mano |

**Pendiente de resolver o probar**

- En Listas, el tablero no se desplaza solo al arrastrar un nodo hacia el borde.
- Falta probar el ajuste «Reducir movimiento» en un celular.
- Aún no se han hecho pruebas con estudiantes (paso 5 del plan).

## Dónde está todo y cómo correrlo

- **App publicada:** https://practicaveranog4-oss.github.io/DataArcade/ (se actualiza con cada push a `main`).
- **Código:** https://github.com/practicaveranog4-oss/DataArcade. La lógica está en `src/core`, con sus
  pruebas, y la interfaz en `src/ui`.
- **Tablero:** https://github.com/users/practicaveranog4-oss/projects/3/views/2
- **Resultados de las pruebas manuales:** [README.md](README.md). **Avance por tarjeta:**
  [PROGRESO.md](PROGRESO.md). **Reglas acordadas y sus motivos:** [DECISIONES.md](DECISIONES.md).
- **Datos:** el proyecto no usa ni guarda datos de estudiantes.

Requiere Node.js 20.19 o superior:

```bash
git clone https://github.com/practicaveranog4-oss/DataArcade.git
cd DataArcade
npm install
npm run dev      # abre http://localhost:5173/DataArcade/
npm test         # pruebas unitarias
npm run build    # genera el sitio en dist/
```

## Plan para lo que queda de práctica

1. **Primero al volver en enero: MVP-22 (#32), vista y Práctica libre de Tabla hash.** Elegir la función hash y ver
   paso a paso cómo se inserta, busca y elimina, con y sin colisiones, y cómo crece la tabla.
2. **MVP-31 (#41), niveles de Tabla hash**, con enlace al Lab 3 de IDE C.
3. **MVP-25 (#35), niveles nuevos** a partir del libro *Data Structures Using C* de Reema Thareja.
4. **MVP-20 (#30), funciones desbloqueables:** una operación ya resuelta queda como botón reutilizable.
5. **Pruebas con estudiantes:** que usen la app sin ayuda, anotar qué no se entiende y corregirlo.
