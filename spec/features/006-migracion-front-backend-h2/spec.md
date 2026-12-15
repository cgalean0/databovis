# Feature 006 — Migración frontend a backend (H2, sin persistencia)

| Campo | Valor |
|---|---|
| Estado | `propuesta` |
| Depende de | 005 (flujo Preparto+Guachera completo) |
| Bloquea | 007 |
| Requisitos | RF-01, RF-03, RF-04, RF-05, RF-11 (flujo completo); RNF-01 |
| Rama sugerida | `feature/006-migracion-front-backend-h2` |

## Contexto

El frontend hoy funciona como prototipo con estado en memoria (`SEED` en `client/src/data/seed.ts` y hooks locales) y mezcla datos locales con datos traídos del backend (por ejemplo, Guachera suma terneros de la API sobre la semilla local). El backend de animales ya corre en el perfil demo con H2 en memoria (`ddl-auto=create-drop`, sin Flyway/Postgres), pero el front no lo usa como única fuente de verdad.

Esta feature elimina la mezcla: el frontend deja de precargar datos de dominio y pasa a leer/escribir todo a través de la API. No agrega persistencia real (eso es 010).

## Alcance

Incluye:

- Frontend sin datos precargados de dominio: eliminar el uso de `SEED` como fuente de verdad para terneros/operación (nacimientos, preparto, guachera, egresos, muertes).
- Toda lectura de terneros desde la API (`GET /api/v1/calves` y/o `GET /api/v1/calves?status=...`).
- Toda mutación de terneros desde la API existente (alta 002, baja 003, admisión/alta en guachera 004, egreso 005). No se inventan transiciones en el front.
- Estado de UI derivado de respuestas de la API (o de un refetch), no de arrays locales mutados como fuente primaria.
- El perfil demo del backend sigue siendo H2 en memoria, sin Flyway ni PostgreSQL; datos de demo sembrados por el backend (mecanismo ya existente del perfil demo) en lugar de semilla del front.
- Ajustar el dashboard/admin para que los indicadores que hoy usan `serverTerneros`/`SEED` se calculen sobre datos provenientes de la API (o muestren estado vacío real cuando no haya datos). No se agregan métricas nuevas (eso es 007).
- Manejo de estados de carga/vacío/error cuando no hay datos o la API falla.
- Verificación manual del recorrido completo (alta → baja → ingreso guachera → egreso → transición inválida).

No incluye:

- Persistencia real / PostgreSQL / Flyway (010).
- Login real / roles backend (fuera de alcance); se mantiene el login mock.
- Nuevos endpoints de negocio salvo los estrictamente necesarios para quitar la mezcla (se justifican en `plan.md`).
- Migración de módulos fuera del dominio de terneros (stock, farmacia, etc.) si no tienen backend; se dejan como prototipo aislado o se ocultan del flujo demo, según decisión del plan.
- Métricas nuevas de admin (007) ni costo (008).
- Offline/idempotencia (RNF-03).

## Decisiones propuestas

- **D-001 Fuente única:** el backend (H2 demo) es la única fuente de verdad de terneros. El front no mantiene copias “maestras” en memoria.
- **D-002 Semilla:** los datos de demo viven en el backend (perfil demo), no en `client/src/data/seed.ts`. `SEED` se elimina o queda fuera de uso para el dominio.
- **D-003 Refetch sobre mutación:** tras cada mutación exitosa, la UI refresca desde la API (patrón ya usado en 002/003) en vez de reconciliar manualmente estado local.
- **D-004 Módulos sin backend:** stock/farmacia/leche (hoy locales) no se inventan en backend en esta feature; se marcan como “fuera de migración” y no bloquean el recorrido de terneros. Se documenta en `plan.md`.
- **D-005 Sin persistencia:** se mantiene H2 `create-drop` en perfil demo; reiniciar el backend reinicia los datos. Es esperado.

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | Al iniciar el front con backend demo levantado, las listas de Preparto y Guachera muestran datos que provienen de la API (no de `SEED` local). | Manual (network + UI) |
| AC-02 | Crear, dar de baja, admitir en guachera y egresar un ternero actualiza la UI leyendo del backend; no se inserta/muta estado maestro local como fuente primaria. | Manual |
| AC-03 | `client/src/data/seed.ts` no se usa como fuente de terneros del flujo (eliminado o desconectado); no quedan rutas que mezclen `SEED` con respuestas de API para terneros. | Revisión de código (`rg SEED client/src`) |
| AC-04 | Con backend caído, la UI muestra error/estado vacío (no muestra datos mock como si fueran reales). | Manual |
| AC-05 | El recorrido completo funciona contra H2 demo: alta → baja → ingreso guachera → egreso → transición inválida (409). | Manual (recorrido) |
| AC-06 | `pnpm build` pasa. `./mvnw test` pasa. | Comando local |
| AC-07 | Las vistas usadas en el recorrido son usables en viewport móvil. | Manual (RNF-01) |

## Contrato de API

Sin cambios de contrato planificados. Usa los endpoints existentes de 001-005. Cualquier endpoint nuevo requerido para eliminar mezcla se documenta en `plan.md` y respeta el formato `ApiError`/`CalfResponse`.

## Modelo de datos

No aplica. Sin migraciones Flyway, sin PostgreSQL. H2 en memoria con `create-drop` (perfil demo).

## Restricciones no funcionales

- Auditoría (RNF-02): se preserva la auditoría ya provista por 001.
- Idempotencia/offline (RNF-03): fuera de alcance.
- Responsive (RNF-01): recorrido usable en móvil.

## Preguntas abiertas

1. ¿Los módulos stock/farmacia/leche quedan visibles con datos locales aislados o se ocultan hasta tener backend? (no bloquea el recorrido de terneros).
2. ¿El dashboard admin general (KPIs hardcodeados actuales) se deja como placeholder vacío o se conecta a conteos reales mínimos (`GET /calves`)? Definir en plan, sin entrar en 007.

## Referencias

- `spec/constitution/roadmap.md` (006).
- `spec/features/002-preparto-alta/spec.md`, `003-preparto-baja/spec.md` (patrón de refetch).
- `client/src/data/seed.ts`, `client/src/app/App.tsx`.
