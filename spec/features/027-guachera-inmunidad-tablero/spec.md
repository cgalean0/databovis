# Feature 027 — Inmunidad por ternero y tablero del veterinario de Guachera

| Campo | Valor |
|---|---|
| Estado | `en revisión` |
| Depende de | 002 (Brix del calostro en preparto), 024 (guachera del veterinario) |
| Bloquea | — |
| Requisitos | Pedido del 2026-12-22 (ver `odd/tasks/guachera-inmunidad-tablero.md`, L1-L2) |
| Rama | `feature/new-meditions-for-guachera-calf` |

## Contexto

El partero ya registra el Brix del calostro al nacer, pero nadie verificaba si el ternero absorbió la inmunidad. La transferencia de inmunidad pasiva se mide por refractometría con el Brix sérico entre las 24 y 48 h de vida. El veterinario de Guachera tampoco tenía una vista con el estado completo de su guachera.

## Alcance

Incluye:

- Evento "Inmunidad (refractometría)" en "Agregar evento" de cada ternero y una tarjeta de inmunidad en el detalle (escritorio, tablet y celular).
- La tarjeta muestra el Brix del calostro de preparto (bueno ≥ 22 %), el Brix sérico, su nivel y la edad al medir; avisa "Medir ahora" entre las 24 y 48 h, "Sin medición" pasadas las 48 h y "Fuera de ventana" si se midió fuera de 24-48 h.
- Botón "Tablero de la guachera" en la pantalla general del veterinario. El tablero muestra muertes del mes y del año, desleches exitosos y su porcentaje de éxito, falla de inmunidad, la distribución por nivel, las muertes por mes del año, las causas de muerte más comunes y las enfermedades más repetidas. Período: último mes o último año.

No incluye:

- Volver a cargar el Brix del calostro en Guachera (se reusa el de preparto).
- Un diagnóstico estructurado en los tratamientos: las enfermedades salen del motivo libre agrupado por síntoma.

## Decisiones

| Decisión | Elección del usuario |
|---|---|
| Escala | Brix sérico % en 4 niveles: Excelente ≥ 9.4, Buena 8.9–9.3, Regular 8.1–8.8, Mala < 8.1 (consenso de EE. UU. de 2020). |
| Calostro | Se reusa el Brix de preparto. |
| Éxito | Desleche exitoso = el ternero salió vivo de Guachera (egreso o ingreso a Recría). |
| Enfermedades | Motivo libre agrupado por síntoma: "diarrea" y "diarrea leve" cuentan como Diarrea. La prevención y las vacunas no cuentan. |
| Supuestos | Un registro por ternero (registrar de nuevo lo reemplaza). Solo el veterinario de Guachera lo carga, con el ternero en Guachera. El registro queda aunque el ternero egrese. Medir fuera de 24-48 h se acepta con aviso. |

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | El veterinario registra y corrige el Brix sérico; el nivel y la edad al medir se ven en el detalle. | `GuacheraImmunityIntegrationTest`, `immunity.test.ts`, E2E |
| AC-02 | Brix fuera de 0-20, sin fecha, futura o anterior al nacimiento → 400 con mensaje. Peón → 403. Ternero fuera de Guachera → 400. | `GuacheraImmunityIntegrationTest` |
| AC-03 | El tablero se abre desde la pantalla general y muestra todos los indicadores del alcance. | E2E |
| AC-04 | Las enfermedades se agrupan por síntoma y la prevención no cuenta. | `dashboard.test.ts` |
| AC-05 | Desleche exitoso cuenta al ternero que salió vivo aunque muera después en Recría. | `dashboard.test.ts` |

## Contrato de API

- `GET /api/v1/guachera/immunity` → `[{ calfId, serumBrix, measuredAt, recordedBy, recordedAt }]`.
- `PUT /api/v1/guachera/immunity/{calfId}` con `{ serumBrix, measuredAt, performedBy }` → el registro. Errores: 400 (`El Brix sérico debe estar entre 0 y 20.`, `El Brix sérico admite un decimal como máximo.`, `La fecha y hora de la medición son obligatorias.`, `El ternero no está en Guachera.`, `La medición no puede ser posterior a ahora.`, `La medición no puede ser anterior al nacimiento.`), 403 si no es el veterinario de Guachera.
- `GET /api/v1/calves` suma `colostrumBrix` a cada ternero.

## Modelo de datos

`V16__guachera_immunity.sql`: tabla `guachera_immunity_record` (`calf_id` PK, `serum_brix NUMERIC(3,1)` 0-20, `measured_at`, `recorded_by`, `recorded_at`).
