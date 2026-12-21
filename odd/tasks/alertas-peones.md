# Alertas de ternero enfermo desde los peones (feature 022)
Objective: field staff of Guachera and Recría raise sick-calf alerts that notify the vet in charge in-app. Branch: `feature/022-alertas-peones` (from `feature/021-recria-corrales-dietas`). Delivery: ask-on-risk.
Runners: server `cd server && ./mvnw -o test`; client `cd client && node --test src/modules/*/domain/*.test.ts src/modules/*/adapters/*.test.ts src/modules/boundaries.test.ts` + `pnpm build`. Formal spec: `spec/features/022-alertas-peones/spec.md`.

## Specs
- S1 "El peon de recría puede crear una alerta de ternero enfermo para que al veterinario se le notifique." Content "Animal + síntomas (Recommended)". R-01..R-03, AC-01, AC-03, AC-04.
- S2 "En guachera tambien". R-01, AC-02, AC-03.
- S3 Notification: "Aviso dentro de la app (Recommended)". R-04, AC-01, AC-02.
- S4 Handling: "Ver y cerrar con nota (Recommended)". R-05..R-07, AC-05, AC-06.
- S5 "Los peones tendran acciones muy acotadas pero especificas por su area": the guachera peón gets their own screen with only this action.
- S6 Docs: section in `docs/arquitectura-por-areas.md`.

## Tasks
| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T0 Spec + logbook + contract | S1-S6 | inline | done | 01fb80f1 |
| T1 Server `alerts` module + V8 | S1-S4 | delegated (parallel with T2) | done (RED 17 → GREEN; server 139/139; V1-V8 on PostgreSQL 16 + validate) | 591c06f8 |
| T2 Client `alertas` module, peón screens, vet section | S1-S5 | delegated (parallel with T1) | done (RED → GREEN; client 127/127; build; strict tsc no new errors) | 73b4bbd0 |
| T3 Seam check, E2E, docs, verifier fixes | S6 | inline | done (browser E2E 22/22; doc section 14; B1+B2 fixed) | e03960fb |

## Log
- L1 (2026-12-20) User: "Los peones tendran acciones muy acotadas pero especificas por su area. El peon de recría puede crear una alerta de ternero enfermo para que al veterinario se le notifique. En guachera tambien"
- L2 Answers: "Animal + síntomas (Recommended)"; "Aviso dentro de la app (Recommended)"; "Ver y cerrar con nota (Recommended)". Assumption S-A1 (one open alert per calf) marked in spec.
- L3 Seam + E2E: browser 22/22 against server on 8099 + scratch static/proxy on 4180 (port 8080 is held by the user's own docker compose stack `databovis-backend-1`, left untouched). Parent fixes: "Ir al animal" now opens the calf (initialSelectedId / initialDetailId props, cleared on plain navigation); polling catches up on `visibilitychange`.
- L4 Risk: item 1 (V8 migration, additive) + item 2 (role/area guards) on 591c06f8 → independent verifier launched. UX note for the user: guachera nav shows both "Alertas" (new) and the pre-existing placeholder "Alertas Clínicas · Pronto".
- L5 Verifier on 591c06f8: S1-S3 pass, S4 partial with 2 blockers. B1: framework request errors (unknown symptom, malformed JSON, type mismatch, bean validation) fell to inventory's GlobalExceptionHandler (404/500, no ApiError) → handlers in AlertExceptions. B2: S-A1 check-then-insert race → unique nullable `open_calf_id` (set on create, null on close) + DataIntegrityViolation → same 409. RED (404 instead of 400; no constraint) → GREEN; server 141/141; V1-V8 re-validated on PostgreSQL 16. Non-blocking kept: no optimistic lock on seen/close; case-sensitive emails.
- L6 (2026-12-20) User: "Sacá el marcador alertas clinicas". Removed the "Alertas Clínicas · Pronto" nav item and its ComingSoon screen from GuacheraVetPanel; client 127/127, build, tsc guachera errors unchanged (44); browser: nav shows only the new "Alertas".
