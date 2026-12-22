# Feature 002 — Pre-parto: alta de ternero

| Campo | Valor |
|---|---|
| Estado | `propuesta` |
| Depende de | 001 |
| Bloquea | 003, 004 |
| Requisitos | RF-01; RNF-01, RNF-02 (parcial, vía 001) |
| Rama sugerida | `feature/002-preparto-alta` |

## Contexto

El formulario de Pre-parto existe (`client/src/modules/preparto/components/PrePartoForm.tsx`) pero guarda en memoria local con el modelo prototipo (`Ternero`, `usePrePartoState`). La feature 001 ya expone el contrato real en backend/H2 demo (`POST/GET /api/v1/calves`). Esta feature conecta el alta al backend y hace que la lista lea de esa fuente.

## Alcance

Incluye:

- Conectar el guardado a `POST /api/v1/calves`.
- Reemplazar la fuente local de la lista de Pre-parto por `GET /api/v1/calves?status=EN_PREPARTO` (lectura al backend/H2 demo) para que el alta creada se vea.
- Reconciliar form ↔ `CalfRequest` (001):
  - `senasaId` obligatorio (formato RF-01), identidad canónica.
  - `caravana` física opcional.
  - `motherCow` SENASA completo (mismo formato).
  - `birthDateTime` = fecha + hora, formato `YYYY-MM-DDTHH:mm:00` (sin offset).
  - `birthType` selector simple `A0`–`A9`.
  - `sex` `M`/`H`.
  - `weightKg` opcional (1 decimal); no hardcodear 0.
  - Calostro: `colostrumGiven`; si sí, `colostrumTime` + `colostrumBrix` (0.0–40.0) obligatorios, y `colostrumDonorCow` (número SENASA de la madre donante, 10 dígitos) opcional.
  - Tratamientos activados: `drug` (`NIKETAMIDA|DEXA|METACAM|BISOLVON|ATB`), `dose`, `appliedAt`; solo se envían los completos.
  - Evaluación clínica: `generalState`, `mucousColor`, `suctionReflex`, `stands`, `breathingDifficulty`, `weakness`, `malformations`, `dystocicBirth`.
  - `createdBy` = email de la sesión mock.
- Extender el listado de backend para incluir `caravana`, `sex`, `weightKg` en `CalfSummary` (toca DTO/mapper de 001; sin cambiar lógica de negocio).
- Ajuste mínimo de integración dev (proxy Vite o CORS) documentado en `plan.md`.
- Loading/éxito/error; ante `400/409` mostrar `message` del `ApiError`; no crear registro fantasma.
- UI usable en móvil (RNF-01).

No incluye:

- Baja (003), ingreso a Guachera (004), egreso (005).
- Edición por API (no existe `PUT/PATCH`).
- Auth real, offline/idempotencia, persistencia, inventario/farmacia.
- Lógica de negocio nueva en backend (el alta/listado ya existen).

## Decisiones

- **D-001 Identidad:** `senasaId` obligatorio + `caravana` opcional. El RFID del prototipo deja de ser identidad del alta (alinea D-005 de 001).
- **D-002 Calostro:** Brix numérico (no "Buena/Regular/Mala").
- **D-003 Tratamientos:** tratamiento activado exige dosis y hora.
- **D-004 Campos sin soporte backend:** `seParaNormal/dificultadesPararse` no están en `CalfRequest` (no se envían). `peso` pasa a opcional real.
- **D-005 Fuente de verdad:** lista desde GET backend; en error de guardado no se inserta local.
- **D-006 Tipo de parto:** selector `A0`–`A9` (válido para `BirthType`); se elimina `F`.

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | Alta válida → `POST /api/v1/calves` responde 201 y el ternero aparece en la lista leída por `GET /api/v1/calves?status=EN_PREPARTO`. | Manual + test integración |
| AC-02 | `senasaId` inválido/vacío bloquea envío o muestra error claro. | Test de form |
| AC-03 | `colostrumGiven=true` exige hora + Brix; `false` no. | Test de form |
| AC-04 | Tratamiento activado exige dosis + hora; no activados no se envían. | Test de form/mapeo |
| AC-05 | `409` duplicado muestra `message` de API y no agrega registro falso. | Manual/mock |
| AC-06 | Request incluye `createdBy` (email sesión) y `birthDateTime` `YYYY-MM-DDTHH:mm:00`. | Test de mapeo |
| AC-07 | Operable en viewport móvil. | Revisión manual |
| AC-08 | `pnpm build` y tests frontend pasan. | Comando local |

## Contrato de API

Usa 001 (no redefine lógica): `POST /api/v1/calves` (201/400/409), `GET /api/v1/calves?status=EN_PREPARTO`. Error `ApiError { message, status, timestamp, path }`.
Cambio de contrato de lectura: `CalfSummary` suma `caravana`, `sex`, `weightKg`.

## Modelo de datos

No aplica. Sin migraciones; runtime demo H2 `create-drop` (001).

## Restricciones no funcionales

- Auditoría (RNF-02): evento `CREATED` lo genera 001.
- Idempotencia/offline (RNF-03): fuera de alcance; no reintentar POST sin clave.
- Responsive (RNF-01): verificar en móvil.

## Preguntas abiertas

1. Ninguna por ahora.

## Referencias

- `spec/constitution/mission.md`, `roadmap.md`
- `spec/features/001-modelo-de-ternero-y-transiciones/spec.md` (D-005/D-007/D-009)
- `client/src/modules/preparto/components/PrePartoForm.tsx`, `hooks/usePrePartoState.ts`
- `server/src/main/java/com/databovis/gbovi/animals/internal/dtos/CalfRequest.java`, `CalfSummary.java`
