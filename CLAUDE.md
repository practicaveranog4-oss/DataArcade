# Instrucciones para Claude en DataArcade

## Referencias del proyecto

- `DECISIONES.md` es la base común con IDE C (nombres del Lab 2, reglas de memoria, integración). Si una decisión cambia, se actualiza ahí primero, con fecha y motivo.
- El repositorio de IDE C (`practicaveranog4-oss/ide-c-mejorado`) es de un compañero: **solo lectura**. Nunca modificarlo ni hacer push a él.
- Escribir en español (código, mensajes de la interfaz, commits y tarjetas).

## Flujo de trabajo (desde el 10-12-2026)

- Sin ramas ni pull requests: se trabaja en local sobre `main`.
- Para que el usuario pruebe, publicar una página privada de prueba con la versión compilada y avisarle. No hacer commit hasta su visto bueno.
- Con el visto bueno: commit y push directo a `main`, con `Closes #N` en el mensaje y el registro de la prueba manual aprobada. Después, comentar los casos probados en la tarjeta y borrar la página de prueba.
- Antes de entregar: `npm test` y `npm run build` sin errores, y revisión en 360 px y en escritorio.

## Bitácora

Cada entrada lleva fecha, integrante y estas cuatro partes:

- **Hice:** qué se hizo, por tarjeta (`MVP-XX (#N)`).
- **Resultado:** qué salió, con números (tarjetas cerradas, pruebas que pasan, casos de prueba manual aprobados).
- **Sigue:** próximos pasos. Todo lo que haya que preguntar o coordinar con alguien va aquí con el formato `Preguntar a [nombre]: ...` (por ejemplo, `Preguntar al profesor: ...`, `Preguntar al compañero de IDE C: ...`).
- **Trabado en:** solo bloqueos reales que impiden avanzar ese día. Si no hay, escribir exactamente «Ningún bloqueo activo».

No listar en la bitácora las aclaraciones de comportamiento esperado del diseño (por ejemplo, qué operación no se felicita o qué no se puede hacer con los toques): son reglas del diseño y viven en `DECISIONES.md` y en los casos de prueba.

## Resumen del tablero

- Los resúmenes se hacen los lunes (planificación) y los jueves o viernes (cierre semanal, según si el viernes es feriado).
- Las líneas propuestas para «Decisiones importantes» (máximo 8) se guardan en el proyecto de Claude, en `claude/pendiente-resumen-decisiones-importantes.md`, y se entregan en el cierre.
