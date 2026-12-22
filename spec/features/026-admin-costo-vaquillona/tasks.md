# Tasks — Feature 026: costo por animal y de vaquillona

> Actualizar a medida que se completan. Una tarea sin evidencia no está hecha.

## 0. Decisiones

- [ ] T01. Preguntar al cliente P-01: peso o edad de salida de Recría a servicio.
- [ ] T02. Responder P-02, P-03, P-04 y P-05. P-03 resuelta el 21/12/2026: tabla estándar; deuda DT-01.
- [ ] T03. 025 en `especificada` como mínimo (rubros confirmados).
- [ ] T04. Aprobar spec y plan con el otro desarrollador. Pasar el estado a `especificada`.

## 1. Dominio

- [ ] T05. Escribir las pruebas antes del código (deben fallar): timeline, consumo diario, costo por animal, promedio de vaquillona, simulador.
- [x] T06. Implementar `timeline.ts` y el consumo diario. El consumo quedó en `milk.ts` (leche por semana) y `feeding.ts` (dieta de cada momento en Recría, AC-04). Evidencia: 11 pruebas en `costoAnimal/domain` (`timeline`, `milk`, `feeding`).
- [x] T07. Implementar `animalCost.ts` usando `resolvePrice`, `valueDoses` y `toTodayPesos` de 025. Evidencia: 5 pruebas (AC-02, AC-05, AC-07, fechas inconsistentes) y la ternera de la guía de costos (§6), que da $223.481,01 nominal y $223.602,87 ajustado.
- [ ] T08. Implementar `heiferAverage.ts` y `simulator.ts`.
  - Hecho cuando: AC-02 a AC-07 pasan en pruebas.

## 2. Datos

- [x] T09. ~~`listCalfEvents`~~ No hace falta: `GET /api/v1/calves/{id}` ya devuelve los eventos (`RECRIA_ADMITTED`, `RECRIA_EXITED`) y el cargador los lee de ahí.
- [x] T10. ~~Exportar las constantes de Guachera~~ No hace falta: la tabla sale de `utils/consumption.ts` y el grupo de 12 machos queda en `milk.ts`, con referencia a `LOOSE_GROUP_SIZE`. El barril de Guachera exporta vistas de React y no se puede importar desde las pruebas de Node.
- [x] T11. Cargador en lotes con manejo de fallo parcial (`data/costRecords.ts`). Las llamadas a la API se inyectan (`CostSources`) y Recría exporta por su `index.ts` las lecturas de corrales, cambios de dieta, movimientos y pesajes. El peso de cada dosis es el último conocido antes de darla (ingreso a Guachera o pesaje de Recría); si no hay, se usa el de referencia por edad (025, D-11). Evidencia: 3 pruebas.
- [ ] T12. (Si P-05 se acepta) PR del servidor con el destino del egreso de Recría.

## 3. Frontend

- [ ] T13. `useAnimalCosts` y `AnimalCostsView` (tarjeta de vaquillona y tabla por animal). La tabla por animal se hizo (#45) y después se reemplazó por la distribución de costos (T16c, D-09). Falta la tarjeta de vaquillona, que espera P-02 y P-05.
- [ ] T14. `CostSimulatorView`.
- [x] T15. Pestaña "Por animal" dentro de la sección Costos de Administración. Para que las tres pestañas entren en un teléfono, "Costo de producción" pasa a llamarse "Producción".
- [x] T16. La tarjeta de la 008 calcula con el costo por animal y los precios de 025 (D-12, AC-13). Evidencia: 5 pruebas de `productionSummary` y una del gasto por etapa y rubro. Con los datos de docker (38 terneros en Recría), el último mes da $20.211.875,68, igual que el gasto del período de Por animal salvo los segundos entre una carga y otra. `productionCosts.ts` y sus pruebas se borran.
- [x] T16e. Histogramas en rosa y azul por sexo y costo por semana de vida (D-11, AC-12). Evidencia: 6 pruebas de `weeklyCost` y una del histograma por sexo. Con los datos de docker, en la semana 4 el 80 % de las hembras cuesta entre $28,8 mil y $32,8 mil y el de los machos, entre $18,8 mil y $20,1 mil.
- [x] T16d. Costo por etapa (D-10, AC-11) y nombre en los ejes de los histogramas. Evidencia: 4 pruebas de `stageSummary`.
- [x] T16c. Reemplazar la tabla por animal por los extremos por sexo y los histogramas de costo total y por día de vida (D-09, AC-01).
- [x] T16b. Gasto del período por sexo (D-08, AC-10): el costo guarda el gasto de cada día y la pestaña Por animal muestra el total y el promedio de hembras y machos del período. Evidencia: 3 pruebas de `periodSummary` y una del gasto diario. Con los datos de docker, el último mes da $11.928.148,31 en 152 hembras y $9.267.705,63 en 155 machos, sin desborde a 375 y 1280 px.

## 4. Verificación

- [ ] T17. Pruebas de Node (incluida la de límites) y `pnpm build` en verde. Parcial, 22/12/2026 sobre `dev` con #53: 418/418 pruebas (46 de `costoAnimal`), la de límites pasa y `vite build` compila. Se vuelve a correr cuando entren la tarjeta de vaquillona y el simulador.
- [ ] T18. Recorrido con datos de demo a 360 px, tablet y escritorio, con capturas en el PR.

## 5. Cierre

- [ ] T19. Actualizar el roadmap y cerrar la 008.
