# 021 · Corrales y dietas de Recría

[Índice](README.md) · [PR #22](https://github.com/cgalean0/databovis/pull/22) · `feature/021-recria-corrales-dietas` · `541d791` frente a `dev` en `d957b06`

**Integrada en `dev`** en `faf2c06`. Queda pendiente corregir el conteo por baja general y repetir la prueba de ambas rutas.

La entrega incorpora 12 corrales, asignaciones y traslados de animales, dietas, raciones diarias y lecturas de comederos del 1 al 5. También limita los pedidos de Farmacia a las áreas a cargo del veterinario.

## Defecto reproducido

- [x] **021-01 · Alta — Una muerte registrada por la ruta general no descuenta al animal del corral (R-04 / AC-07).**
  > Corregido en `02bb17a4`: la ruta general también cierra la estadía; prueba de ambas rutas en RecriaPensIntegrationTest.

El sistema acepta la baja, pero deja abierta la estadía en Recría. El corral sigue contando al animal y, si tiene una dieta asignada, incluye su ración. La ruta específica de Recría sí cierra la estadía.

### Cómo comprobarlo

1. Ingresar tres terneros al corral 3 y registrar el egreso de uno. Quedan dos.
2. Registrar la muerte de otro por `POST /api/v1/calves/{id}/death`. La respuesta es 200.
3. Consultar `GET /api/v1/recria/pens`. **Esperado: 1 animal. Observado: 2.** Con una dieta de 4 kg por animal, el cálculo daría 8 kg/día en lugar de 4.

Se repitió la [prueba de integración AC-07](https://github.com/cgalean0/databovis/blob/541d791/server/src/test/java/com/databovis/gbovi/recria/RecriaPensIntegrationTest.java#L164-L178) en una copia temporal con H2. Al sustituir únicamente `/api/v1/recria/calves/{id}/death` por la ruta general, falló la línea 178: `JSON path "$[2].animals" expected:<1> but was:<2>`.

**Criterio de cierre:** toda baja aceptada debe dejar al animal fuera del conteo y de la ración. Cubrir ambas rutas en las pruebas. Referencias: [baja general](https://github.com/cgalean0/databovis/blob/541d791/server/src/main/java/com/databovis/gbovi/animals/internal/controller/CalfController.java#L130-L132), [cierre de estadía](https://github.com/cgalean0/databovis/blob/541d791/server/src/main/java/com/databovis/gbovi/recria/internal/RecriaService.java#L137-L143), [conteo](https://github.com/cgalean0/databovis/blob/541d791/server/src/main/java/com/databovis/gbovi/recria/internal/RecriaStayRepository.java#L17-L21) y [ración](https://github.com/cgalean0/databovis/blob/541d791/server/src/main/java/com/databovis/gbovi/recria/internal/PenService.java#L184-L188).

## Verificación pendiente

- [ ] **021-02 · Riesgo sin reproducir — Ediciones simultáneas.** La [bitácora de la feature](https://github.com/cgalean0/databovis/blob/541d791/odd/tasks/recria-corrales-dietas.md#L31) advierte que dos veterinarios podrían sobrescribir un movimiento o ajuste de dieta. Probar dos cambios simultáneos y contrastar el estado final con el historial.

## Pruebas de la rama sin modificar

- Backend: 119 pruebas aprobadas con H2, incluidas 17 de corrales. La comprobación adicional de la ruta general se ejecutó aparte. No se ejecutó la migración V7 sobre PostgreSQL.
- Cliente: pasaron los 13 archivos de la selección de la feature y 18 de 19 del conjunto completo. Persiste [MOV-01](019-farmacia-central.md), anterior a esta entrega. Vite compiló con advertencia de tamaño.
- Sin pruebas en navegador. `git diff --check` señaló una línea en blanco adicional al final de `docs/arquitectura-por-areas.md:687`.
