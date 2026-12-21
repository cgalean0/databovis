# Hallazgos de prioridad alta (spec/fixes-pendientes)

Objective: fix the high-priority findings listed in `spec/fixes-pendientes/`. Branch `fix/hallazgos-prioridad-alta` (from `feature/024-guachera-corrales` + `dev`). Delivery: ask-on-risk. Runners: server `./mvnw test` (H2), client `node --test` on `src/**/*.test.ts`.

## Specs

Each spec is the finding's own "Criterio de cierre" (quoted from the finding file).

- S1 (021-01 + 024-03): "toda baja aceptada debe dejar al animal fuera del conteo y de la ración. Cubrir ambas rutas en las pruebas." / "toda salida aceptada libera la plaza y elimina el atraso sin borrar el historial. Repetir las cuatro combinaciones y comprobar también 021-01 en Recría."
- S2 (022-01): "una vez confirmado el cierre, ninguna solicitud pendiente puede cambiar el estado, la nota, el autor ni la fecha del cierre. Probar también dos cierres simultáneos con notas diferentes."
- S3 (024-01): "editar únicamente observaciones no cambia horarios, numeración ni estado de ninguna dosis, incluso si se registraron fuera de orden."
- S4 (017-01): "Verificar al reabrir que se conservan las indicaciones individuales, incluidas las no editadas."
- S5 (020-01): "Verificar que los datos operativos del área se conserven al regresar, sin compartirlos con otra área."
- S6 (023-01): "las dos vistas deben reflejar los datos registrados o indicar que faltan datos, sin sustituirlos por cero. Verificar también la impresión."
- S7 (019-01): "Verificar que se conserven ambos conteos o que se informe el conflicto antes de sobrescribirlos."
- S8 (024-02): "comprobar el alta manual y por protocolo desde la ficha, verificar el autor guardado y conservar el rechazo de roles no autorizados." (author fix already in `cd8c4a62`; verify only)

## Tasks

- [x] T1 · S1 · inline — general death/exit routes close the guachera pen slot, feeding delay and recría stay · `02bb17a4` (RED 3 fails → GREEN, suite 225/225)
- [x] T2 · S2 · inline — alert state changes cannot overwrite a confirmed close · `7acfa404` (RED 2 fails → GREEN, suite 227/227)
- [x] T3 · S3 · inline — editing a treatment keeps its dose schedule · `d86e9893` (RED → GREEN, suite 228/228)
- [x] T4 · S4 · inline — editing a protocol keeps every drug's details · `3c3a3ab7` + `bc7fab9e` (RED module missing → GREEN 4/4, client 289/289)
- [x] T5 · S5 · inline — milk records survive switching area and back · no code change: already fixed by 024 (milk, temperature and delays are server-side); verified in browser
- [x] T6 · S6 · inline — transfer report does not turn missing data into zeros · `f56382dd` (RED server+client → GREEN, server 229/229, client 291/291)
- [x] T7 · S7 · inline — two tabs on one balance do not overwrite each other's counts · `3ecfdf2f` (RED → GREEN 10/10, client 293/293)
- [x] T8 · S8 · inline — verify protocol path sends the vet's email · verified in browser (POST performedBy=veterinario@campo.com, 201); fix was `cd8c4a62`

Route evidence: no Writer trigger (units are sequential, each under ~100–200 lines); parent works inline.

## Log

- L1 (2026-12-21): "Dentro de spec/fixes-pendientes hay algunos errores me parece, listalos" → listed 20 findings. "Dale arranca" (start with the high-priority ones).
- L2: branch created from `feature/024-guachera-corrales` (7 commits not yet in dev) and merged `dev` (`61f93706`).
- L3: T1 — core publishes CalfDied / CalfExitedGuachera in the same transaction; guachera frees pen + delay, recría closes the stay. Note: the general exit route still does not create the recría arrival (CalfLeftGuachera); not part of the finding.
- L4: T2 — conditional JPQL updates (markSeenIfOpen, closeIfNotClosed), no schema change. Race reproduced with REQUIRES_NEW inside an outer transaction.
- L5: T3 — doses are rebuilt only when frequency or duration change. Residual (not in the finding): when the schedule does change, rebuildPending still skips by count of given doses, so out-of-order given doses can shift the new pending slots.
- L6: T4 — on 024 code the bug was: editing the shown drug's dose/route/frequency replaced the whole list with one drug. Pure editedDrugs (guachera/domain/treatmentEdit.ts) edits only drug 0 and keeps the rest. Browser check pending (bundled with T8).
- L7: T5 — browser (1280px, veterinario@campo.com Preparto+Guachera): saved milk temperature 37,3 and a 1-week delay on 0518; switched Guachera → Preparto → Guachera; both still shown. Admin capacities (jaulas/corrales) are still local state, but only admin edits them and admin does not switch area. Dev DB: one TARDE milk record for 2026-12-21 was saved by the check.
- L8: T6 — CalfSummary gains colostrumGiven + exitedAt (additive); adapter falls back to them. Printed report uses the same figures; browser print check pending (running backend on :8080 is not this branch's build).
- L9: T7 — countsToSave sends only changed lines with `previous`; domain refuses a stale overwrite with a message naming the stored value. Browser (one context, several tabs): A 7 + B 3 → both kept; E typing 5 over A's unseen 8 → refused, 8 kept; saving again → 5. Found and fixed during the check: untouched lines now show the stored value after a save, otherwise the baseline moved without the user seeing it.
- L10: T8 + T4 in browser (this branch's backend on :8081, vite proxied to it): protocol "Neumonía" (3 drugs) saved as one treatment, author email. Editing the first drug's dose found a second defect: the form loaded the joined names of all drugs as the first drug's name and renamed it on save. Fixed in `bc7fab9e` (shownDrug). Re-checked: PUT sends the 3 drugs with ids, only the first dose changes.
- L11: Dev DB left by the checks: 4 "Neumonía" treatments on calf 901807ba (one, 1a5dd95c, with its first drug renamed by the pre-fix run), one milk record for 2026-12-21 TARDE.
- L12: spec/fixes-pendientes marked (with commit) only where the check was repeated: 017-01, 019-01, MOV-01, 020-01, 021-01, 022-01, 023-01, 024-01, 024-02, 024-03. Still open: 023-01 print check in browser; all medium/low findings.
