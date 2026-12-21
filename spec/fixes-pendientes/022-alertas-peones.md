# 022 · Alertas para peones

[Índice](README.md) · [PR #23](https://github.com/cgalean0/databovis/pull/23) · `feature/022-alertas-peones` · `bdafb7d` frente a `dev` en `faf2c06`

**Integrada en `dev`** en `60f68f9`. La pérdida de la nota de cierre y los problemas de navegación siguen pendientes de corrección.

El personal de Guachera y Recría puede informar síntomas de un ternero. El panel veterinario consulta las alertas del área cada 15 segundos. El veterinario puede ver la ficha y cerrar la alerta con una nota que después consulta el peón.

## Defecto reproducido

- [x] **022-01 · Alta — Una alerta cerrada puede volver a «Vista» y perder la nota de cierre (R-05).**
  > Corregido en `7acfa404`: vista y cierre son UPDATE condicionales; AlertCloseRaceIntegrationTest cubre la carrera y dos cierres seguidos.

En una copia temporal del servidor se usaron dos solicitudes MockMvc en transacciones independientes con H2. Una pausa de prueba después de la lectura permitió controlar el orden sin cambiar las reglas de actualización:

1. Crear una alerta de Guachera. Iniciar `POST /api/v1/alerts/{id}/seen` y pausar después de leer la alerta abierta.
2. Completar `POST /api/v1/alerts/{id}/close` con la nota `resolved`. La base registra `CERRADA` y la nota.
3. Reanudar la primera solicitud. **Ambas responden 200**, pero la fila termina en `VISTA` con `closing_note = null`.

La operación iniciada antes del cierre guarda una versión anterior de la alerta. El índice único de alertas abiertas no impide que dos solicitudes actualicen una misma fila. [Lectura y actualización](https://github.com/cgalean0/databovis/blob/bdafb7d/server/src/main/java/com/databovis/gbovi/alerts/internal/AlertService.java#L103-L129) · [Cambios de estado](https://github.com/cgalean0/databovis/blob/bdafb7d/server/src/main/java/com/databovis/gbovi/alerts/internal/CalfAlert.java#L105-L117).

**Criterio de cierre:** una vez confirmado el cierre, ninguna solicitud pendiente puede cambiar el estado, la nota, el autor ni la fecha del cierre. Probar también dos cierres simultáneos con notas diferentes.

## Navegación desde la alerta

Hallazgos de revisión de código. Queda pendiente repetir los recorridos en navegador.

- [ ] **022-02 · Media — «Ir al animal» no abre la ficha en Guachera de escritorio (R-06).** En una pantalla de al menos 1280 px, abrir una alerta de un ternero activo y pulsar «Ir al animal». La lista recibe el ID en `detailId`, usado en móvil y tablet, pero la fila de escritorio se abre con `expandedId`, que empieza vacío. Verificar que la ficha del ID correcto quede visible y expandida. [Estado inicial](https://github.com/cgalean0/databovis/blob/bdafb7d/client/src/modules/guachera/components/HistorialClinico.tsx#L125-L126) · [Fila de escritorio](https://github.com/cgalean0/databovis/blob/bdafb7d/client/src/modules/guachera/components/HistorialClinico.tsx#L835-L845).

- [ ] **022-03 · Media — Llega una alerta nueva, pero el panel no encuentra al ternero (R-04 y R-06).** Dejar abierto el panel veterinario, ingresar un ternero desde otra sesión y crearle una alerta como peón. Esperar la actualización y pulsar «Ir al animal». La bandeja se actualiza, pero la lista de animales puede ser anterior al ingreso. Verificar que se abra la ficha sin recargar la página en Guachera y Recría. [Guachera](https://github.com/cgalean0/databovis/blob/bdafb7d/client/src/modules/guachera/views/GuacheraVetPanel.tsx#L168-L172) · [Recría](https://github.com/cgalean0/databovis/blob/bdafb7d/client/src/modules/recria/views/RecriaVetPanel.tsx#L124-L128) · [Búsqueda por ID](https://github.com/cgalean0/databovis/blob/bdafb7d/client/src/modules/recria/components/AnimalsSection.tsx#L33-L36).

## Verificación

- Rama sin modificar: 141 pruebas de servidor aprobadas con H2, incluidas 19 de alertas. La prueba de concurrencia adicional falló por separado y no forma parte de la rama.
- Cliente: 15 de 15 archivos de módulos aprobados; 20 de 21 en total. Persiste [MOV-01](019-farmacia-central.md). Vite compiló con advertencia de tamaño.
- No se ejecutaron la migración V8 en PostgreSQL ni pruebas en navegador.
