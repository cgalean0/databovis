# Partero: edit a calf record, detail screen on mobile (feature 025)
Branch: feature/024-guachera-corrales (working tree, not committed). Delivery: ask-on-risk.
Runners: server `./mvnw test` (H2, dev profile); client `node --test` on `src/**/*.test.ts`.

## Specs
- S1: "Me gustaría que el partero pueda editar la informacion del animal en caso de que a la hora de registrarse el animal no haya recibido un tratamiento pero después sí." Scope chosen by the user: "Todo el registro" (every field of the Nuevo ternero form). Assumption confirmed in the question: editable only while the calf is in preparto (before guachera admits it), and every edit records who and when.
- S2: Treatments already recorded are clinical history (RNF-02, `CalfTreatment` rows are immutable, no orphanRemoval): an edit keeps them and can only add new ones.
- S3: "quiero un botón que despliegue esto de editar la informacion o marcarlo como muerto."
- S5: "Ojo, solo se puede modificar los datos del ternero en preparto siempre y cuando el ternero aun siga en preparto, una vez que sale el partero ya no puede hacer nada"
- S4: "En mobil al tocar la tarjeta del animal se lo debe llevar a una pantalla aparte donde contenga la informacion del animal, la posibilidad de editar, marcar como listo o marcar como que se murió"

## Tasks
- T1 (S1, S2) inline — server: `PUT /api/v1/preparto/calves/{id}`, `CalfUpdateRequest`, `UPDATED` event with the changed fields, duplicate botón check, only EN_PREPARTO; `CalfResponse.treatments` (additive). Status: done — RED 404 → GREEN 5/5 (PrepartoEditIntegrationTest); full server suite 221/221.
- T2 (S1, S2) inline — client: `updateCalf`, PrePartoForm edit mode (prefilled, existing treatments locked, new ones addable). Status: done — calfForm.test.ts RED → GREEN 5/5; notes-erase bug found by E2E, pinned by test.
- T3 (S3, S4) inline — client: card actions menu (Editar / Registrar muerte), mobile detail screen (info + Editar + Marcar LISTO + Registrar muerte). Status: done — E2E mobile 390 and tablet 820 against the dev stack.

- T4 (S5) inline — server: preparto death route refuses a calf no longer EN_PREPARTO (409 "El ternero ya no está en Pre-parto."); client: partero death uses that route, 409 on any action shows the server reason and reloads the list. Status: done — RED 200 → GREEN, server suite 222/222; E2E stale list: death/ready/edit all 409, cards lose their actions.

## Log
- L1 (2026-12-21): "Me gustaría que el partero pueda editar la informacion del animal en caso de que a la hora de registrarse el animal no haya recibido un tratamiento pero después sí. Entonces quiero un botón que despliegue esto de editar la informacion o marcarlo como muerto. En mobil al tocar la tarjeta del animal se lo debe llevar a una pantalla aparte donde contenga la informacion del animal, la posibilidad de editar, marcar como listo o marcar como que se murió"
- L2: User picked "Todo el registro" for the editable scope.
- L3: Discovery: `CalfResponse` does not echo treatments ("not part of this read contract"); the edit form needs them, so T1 adds them as an optional field. No migration: `calf_event.type` is VARCHAR(16) without CHECK.
- L4 (2026-12-21): E2E found the edit erased `notes` (the form has no notes field); `toUpdateRequest` now sends the recorded notes back, test added. E2E: PUT 200 with UPDATED event by partero@campo.com, added treatment locked as "Ya aplicado" on the next edit, a no-change save adds no event, Marcar LISTO from the detail works, tablet "Acciones" menu shows Editar / Registrar muerte. Dev DB: calves 0001 (notes erased by the first run, weight 33.5, DEXA) and 0002 (METACAM, LISTO) were modified.
- L5: Not committed (user has not asked). No independent verifier run (risk items 1, 2 named in the reply).
- L6 (2026-12-21): "Ojo, solo se puede modificar los datos del ternero en preparto siempre y cuando el ternero aun siga en preparto, una vez que sale el partero ya no puede hacer nada". Edit and ready were already guarded (409). Gap found: the partero's death used the shared /api/v1/calves/{id}/death, which accepts calves in guachera/recría; a stale list could kill an admitted calf (RED: 200). Fixed in T4. Mark-ready 409 used to say "Verificá la conexión"; now it shows the server reason. Dev DB: calves 0004, 0005, 0006, 0008, 0010, 0012 were admitted to guachera by the E2E.
