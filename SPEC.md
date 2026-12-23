# Especificación de DataArcade

Qué hace la app y qué debe cumplir. Las reglas finas (nombres del Lab 2, memoria, integración
con IDE C) están en [DECISIONES.md](DECISIONES.md); cómo está construida, en
[ARQUITECTURA.md](ARQUITECTURA.md); el avance por tarjeta, en [PROGRESO.md](PROGRESO.md).

Última actualización: 17-12-2026.

## Problema y usuarios

Cuesta entender qué pasa en memoria cuando se programan listas, pilas y colas en C, y tampoco se
distingue un TDA (qué hace) de la estructura que lo implementa (cómo lo hace).

DataArcade es para estudiantes de Estructura de Datos. Antes de programar, manipulan la memoria
y usan cada TDA con sus operaciones, ven el código C equivalente y, cuando resuelven una operación
que coincide con un laboratorio, saltan a programarla en
[IDE C](https://practicaveranog4-oss.github.io/ide-c-mejorado/). DataArcade también puede tener
ejercicios propios: IDE C es un complemento, no un límite (`DECISIONES.md`, sección 6).

## Requisitos funcionales

| Id | Requisito | Estado (14-12-2026) | Tarjetas |
|---|---|---|---|
| RF-01 | Menú principal con las categorías **Estructuras** y **TDAs**; lo que aún no existe se muestra como «Próximamente» | Hecho | MVP-02 |
| RF-02 | Minijuego **Listas enlazadas**: simulación de memoria de C con la convención del Lab 2 (`Node`, `List` con `head`, `tail`, `current`), `malloc` con basura `?`, `free`, lista simple o doble, código C de cada acción, Deshacer y Reiniciar | Hecho; esta semana se agrega el bloqueo de nodos inaccesibles | MVP-03, MVP-04, MVP-10, MVP-12 |
| RF-03 | **Niveles con objetivo** definidos como datos, validados con Comprobar | Hecho en Listas (3) y Pilas y colas (3); esta semana, nivel 4 de Pilas | MVP-06, MVP-07, MVP-16 |
| RF-04 | Minijuego **Pilas y colas**: usar cada TDA solo por su interfaz (Pila: `push`, `pop`, `top`, `isEmpty`; Cola: `enqueue`, `dequeue`, `front`, `isEmpty`) | Hecho. En paréntesis balanceados, `top` va antes de cada `pop` y evalúa el match: sin match no hay `pop` y se decide de inmediato. Desde el 23-12-2026, `pop` no exige `top` en Práctica libre ni en el nivel 1, y las estructuras se eligen tocándolas | MVP-07, MVP-13, MVP-29 |
| RF-05 | **Retroalimentación inmediata**, sin cuestionarios: errores pedagógicos que no aplican la acción, avisos y felicitación al reconocer una operación | Hecho | MVP-05, MVP-11 |
| RF-06 | Funciona en **computador y celular** (vertical y horizontal, táctil y mouse) | Hecho: 15 de 15 casos en Android, iPhone y computador | MVP-04, MVP-08 |
| RF-07 | **Publicación** automática en GitHub Pages en cada push a `main` | Hecho | MVP-01 |
| RF-08 | **Conexión con IDE C**: al resolver una operación que coincide con un lab, botón que abre esa función (`?ej=<lab>&funcion=<nombre>`) | Hecho para el Lab 2; Lab 3 con Tabla hash | MVP-09, MVP-11, MVP-22 |
| RF-09 | **Modo laboratorio** (Práctica libre) que genera código C: código desplegable y varias estructuras con ciclos en Pilas y colas; crear nodo, conectar con clic y cortar enlaces en Listas | Hecho en Pilas y colas (MVP-14, MVP-15). En Listas, «Crear nodo», conectar con clic y lienzo con nodos que se arrastran (MVP-17); cortar enlaces (MVP-18) y conectar tocando un nodo y luego otro (MVP-28) | MVP-14, MVP-15, MVP-17, MVP-18 |
| RF-10 | **Elementos transversales** a todos los TDAs: variables para guardar datos con `printf` y `return`, y funciones desbloqueables | Planificado | MVP-19, MVP-20 |
| RF-11 | Minijuego **Tabla hash** con el modelo del Lab 3 (sondeo lineal, `~` para pares inválidos, `enlarge`) | Planificado | MVP-21, MVP-22 |

Las mejoras opcionales están en las tarjetas EXTRA-01 a EXTRA-08 (#9 a #16) y van después de los
requisitos anteriores.

## Requisitos no funcionales

- **Idioma:** todo en español (interfaz, código, commits y tarjetas).
- **Celular primero:** nada tocable mide menos de 44 × 44 px; sin scroll horizontal de la página
  (solo el tablero de Listas se desliza de lado); escribir un valor no hace zoom; tocar dos veces
  no hace zoom, pellizcar sí.
- **Revisión antes de entregar:** `npm test` y `npm run build` sin errores, y revisión en 360 px y
  en escritorio.
- **Privacidad:** sin analítica, cookies ni formularios; no se recopila ningún dato.
- **Sin servidor:** sitio estático; el progreso no se guarda entre visitas (eso es EXTRA-03).
- **Lógica probada:** toda la lógica vive en `src/core` y tiene pruebas unitarias (Vitest).
- **Coherencia con el curso:** nombres del Lab 2 y del profesor; base conceptual, Reema Thareja,
  *Data Structures Using C* (`DECISIONES.md`, secciones 1, 4 y 8).

## Fuera del alcance

- Compilar o ejecutar C real: eso lo hace IDE C. DataArcade simula la memoria con reglas propias.
- Cuentas de usuario, puntajes compartidos o un servidor.
- Modificar IDE C: su repositorio es de un compañero y es de solo lectura.
