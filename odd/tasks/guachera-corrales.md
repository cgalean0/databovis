# Guachera: corrales y grupos (A → B → C)

Objective: items of `docs/cosas-que-agregar.md` in the order the user chose: A) real guachera pens on the server with a management view, B) group events, C) group transfer with accept/reject by the receiving area. D (daily treatments) and E (Leche) come after, as separate deliveries.
Branch: `feature/024-guachera-corrales` (from `feature/023-mejoras-ui-paso1`). Delivery: ask-on-risk. Runners: server `./mvnw -q -o test`, client `node --test` + `pnpm build`.

## Specs

User text (verbatim, `docs/cosas-que-agregar.md`):

> "Los animales machos se deben quedar en corrales de un grupo de 12 animales, entonces el veterinario debe decidir a que corral enviarlos, esto permite que por corral podamos controlar a cada uno de estos grupos por semanas iguales (se asume que un grupo conformado por animales de casi la misma fecha de nacimiento comparten la misma semana de edada), esto nos permite deslechar, vacunar, y egresar en grupos cuando se trata de MACHOS."
> "Cuando un grupo de Hembras pasan a TRANSICION, se genera un grupo de 12 hembras, de las cuales se vacuna y se larga el grupo completo a recría."
> "Debemos meter una vista para poder manejar estas opciones, donde tengamos las opciones de que el veterinario pueda mover un animal de corral, o ver el estado de los corrales tanto de transicion como de los machos."
> "Además se debe permitir conformar grupos de traspaso, para evitar tener que pasar animal por animal. sino que selecionar un conjunto de estos a los cuales se le quiere aplicar un evento X."
> "Además el area que va a recibir ese grupo de animales, debera chequear si recibe todo el grupo o rechaza alguno."

- **S1 (A, pens):** the guachera vet creates pens ("El vet los crea": no pens preloaded). Two kinds: males (MACHOS) and females in transition (TRANSICION). A pen holds at most 12 animals: the 13th is rejected ("El corral ya tiene 12 animales."). Only male calves go to a MACHOS pen and only female calves to a TRANSICION pen. Pens and membership live on the server.
- **S2 (A, move):** the vet assigns a guachera calf to a pen or moves it to another; each move is recorded (from, to, who, when). A calf that leaves guachera (exit or death) leaves its pen.
- **S3 (A, view):** a "Corrales" section in the guachera vet panel shows the pens of each kind with occupancy x/12 and the age-week range of their animals, lets the vet create a pen, see its animals, and assign/move animals. In the app, a calf in a MACHOS pen is at stage CORRAL and one in a TRANSICION pen at stage TRANSICION.
- **S4 (B):** group events — from a pen, the vet selects several animals (or the whole pen) and applies one event to all of them: tratamiento (vacunar, desparasitar, …), deslechar, egresar.
  - Tratamiento (L6, rewritten by L8): "Vacunar no agrega el evento "Vacunación en grupo" sino que lo que hace es que a cada uno de ellos les aplica directamente el tratamiento que se les hace. Si desparacitaron entonces en el timeline del ternero sale "desparacitacion tal dia"." Each calf gets its own record on its timeline: the name of what was applied and the date, the same for the whole group. No farmacia stock movement. Name required ("Indicá qué se aplicó."), date defaults to now, no future dates.
  - Egresar: every selected calf exits guachera with the existing rules (8 weeks); all or nothing, the message names the calf.
  - Deslechar: records the weaning on each calf; the calf shows as DESLECHADO/DESLECHADA.
  - Every selected calf must be in guachera; at least one is required ("Elegí al menos un animal."). Only the guachera vet applies group events.
- **S6 (deslechar with a weaned calf, L8):** "Si un ternero del grupo ya estaba deslechado debe permitirle al veterinario decidir que hacer con el, ver si se trata de un error y cancelar todo el traspaso del grupo, o no incluir ese animal y deslechar al resto."
- **S5 (C, receiving area, L8):** the receiving area (recría) reviews a group that exited guachera and accepts all of it or rejects some animals, each with a reason. "Que vuelva a Guachera y el veterinario de guachera decida que hacer con el, si mandarlo a un corral o que. Contando con su motivo de rechazo." A rejected calf goes back to guachera (status EN_GUACHERA, same admission date); the guachera vet sees it with the reason and decides (assign it to a pen, or take it off the list). Accepted calves are admitted to recría into the pen chosen for the group.
- **S7 (identification, L8):** "Al ingresar terneros en cualquiera de las areas se deben corroborar los números que traen en su identificacion, si por alguna razon perdieron el botón o caravana entonces se debe cambiar el numero de caravana y botón a uno nuevo pero mantener toda la historia que venia con el número viejo." On admission to guachera and to recría, the receiver confirms the caravana and botón; if they were lost, new numbers replace them on the same calf (its whole history stays) and the change is recorded on the timeline.
- **S8 (D, daily treatments to-do):** "Todo panel de veterinario debe tener una seccion de vista rapida y una de vista detalla de la TODO-LIST de tratamientos del dia, para indicarle los pendientes que tiene para hoy, como por ejemplo al ternero 5567 le toca la segunda dosis para tal enfermedad." Correction L15: "Sacale la tarjeta a preparto, ellos no llevan este mecanismo de aviso. Solo guachera y recria". The guachera and recría vet panels get a quick view and a detailed view of today's pending doses, per calf, with dose number and disease. Treatments move to the server so the doses due can be computed and marked as given.
  - Design (D):
    - A treatment has one or more drugs. Each drug has a dose, a route, a frequency ("Dosis única" or "c/Nh": c/8h, c/12h, c/24h, c/48h, c/72h) and a duration in days.
    - The server builds each drug's dose schedule when the treatment is created: dose 1 at the start, then one every N hours while inside the duration (at least 1 dose).
    - The to-do of an area lists the doses due up to the end of today that are not given yet, from active treatments (result not "Curado", not ended), of calves that are currently in that area. Each item shows "2ª dosis de 3", the drug, the dose and the disease. Overdue doses are marked.
    - The vet marks a dose as given; it also goes on the calf's timeline.
    - Treatments already saved in the browser are imported once to the server, so nothing is lost.
    - Assumption: manual treatments choose the frequency from that list and give a duration, so the schedule can be computed.
  - API contract (server module `treatments`, base `/api/v1/treatments`):
    - `GET ?calfId=` → treatments of a calf; `GET ?area=` → every treatment with that area (the client store loads one area at a time).
    - `POST` `{calfId, area, pathology?, reason, priority?, protocolId?, startedAt, notes?, drugs:[{drug, dose, route, frequency, durationDays}], performedBy, legacyId?}` → 201 treatment.
    - `PUT /{id}` `{pathology?, reason, priority?, endedOn?, result?, notes?, drugs, performedBy}`: given doses stay; pending doses are rebuilt.
    - `GET /today?area=GUACHERA|RECRIA|PREPARTO` → `[{doseId, treatmentId, calfId, caravana, senasaId, pathology, reason, drug, dose, route, number, total, dueAt, overdue}]`, overdue first, then by dueAt.
    - `POST /doses/{doseId}/given` `{performedBy}` → 200 dose. A second call → 409 "La dosis ya fue dada.".
    - `POST /import` `{treatments:[POST body + result?, endedOn?]}` → `{imported, skipped}`, idempotent by legacyId.
    - Treatment JSON: `{id, calfId, area, pathology, reason, priority, protocolId, startedAt, endedOn, result, notes, createdBy, legacyId, drugs:[{id, drug, dose, route, frequency, durationDays, doses:[{id, number, dueAt, givenAt, givenBy}]}]}`.
    - Rules:
      - Only a vet (role VETERINARIO) writes; other users get 403 "Solo un veterinario puede registrar tratamientos.".
      - Messages: "Indicá el motivo del tratamiento.", "Agregá al menos un medicamento.", "La frecuencia no es válida.", "La duración debe ser de al menos 1 día." (400).
      - An unknown calf gets 404.
      - Frequency: "Dosis única" or "c/Nh" with N in 1..168. Import is lenient: an unparsable legacy frequency keeps its text and gets one dose at the start; the import duration is endedOn − start in days (at least 1).
      - Dose k (from 0) is due at startedAt + k·N hours while it is before startedAt + durationDays. A dose is due today when dueAt ≤ end of today (server clock), it is not given, and the treatment is active (result ≠ "Curado" and (endedOn empty or dueAt's date ≤ endedOn)). overdue = dueAt before the start of today.
      - PUT: a drug carrying `id` keeps its given doses; its pending doses are rebuilt and numbering continues. A drug that is missing from the body loses its pending doses, and it is deleted when none was given. A drug without `id` is new.
      - Marking a dose given also adds a TREATED event to the calf through AnimalsPort.recordTreatment, e.g. "Amoxicilina · 2ª dosis de 3".
      - The calf's area for the to-do: EN_GUACHERA → GUACHERA, in recría → RECRIA, registered at birth and not admitted yet → PREPARTO.
- **S9 (E, Leche → pedido al tambo):** source item: "En la sección LECHE, se debe mejorar toda la informacion que tiene y darle utilidad o sacarla y meter el manejo de semanas en otro lado. Dejando la toma de temperatura en el dashboard principal." User decision (L18): "Pensaba tener una seccion donde al veterinario se le calcule directamente cuantos litros necesita pedir al tambo para cada toma, teniendo en cuenta que se actualiza con cada ingreso de cada animal + algunas modificaciones que el haga como atrasar un animal, etc."
  - Design (E):
    - The Leche section opens with the order to the tambo: "Pedir N L para la toma de la mañana" and the same for the tarde, plus the daily total.
    - Its breakdown is computed from the calves currently in guachera and recalculated on every admission, stage change and pen change:
      - Recibidor: 2 L per calf per toma, both sexes.
      - Hembras not weaned (JAULAS, TRANSICION): CONSUMO_HEMBRAS[adjusted week].porToma per calf.
      - Machos in CORRAL: per real pen (024), CONSUMO_MACHOS[average adjusted week of its members].porToma per pen. Machos without a pen form groups of 12 (ceil) at their average week, marked "Sin corral".
      - Weaned calves are excluded.
    - Adjusted week = week of age (getSemanaActual) minus the calf's delay (0-3 weeks, getSemanaAjustada). The vet sets the delay per calf in the Leche section ("Atrasar"), and it is saved on the server.
    - The daily milk temperature (mañana and tarde: temperature °C, hora, Brix) moves to a card on the guachera main dashboard and is saved on the server. The Leche section no longer has that form.
    - The dashboard's "Por semana" tab uses the same calculation, so the liters always match.
    - Assumption: only the guachera vet records the temperature and the delays (same guard as pens).
  - API contract (guachera module):
    - `GET /api/v1/guachera/feeding-delays` → `[{calfId, weeks}]`.
    - `PUT /api/v1/guachera/feeding-delays/{calfId}` `{weeks, performedBy}` → 200 `{calfId, weeks}`. weeks 0 removes the delay.
      - 400 "El atraso debe ser de 0 a 3 semanas."
      - 400 "El ternero no está en Guachera."
      - 403 for a non-vet, using the existing guachera vet guard and message.
      - The delay is cleared when the calf leaves guachera (exit or death).
    - `GET /api/v1/guachera/milk-records?date=yyyy-mm-dd` → `[{date, toma: "MANANA"|"TARDE", temperature, time: "HH:mm", brix, recordedBy, recordedAt}]`.
    - `PUT /api/v1/guachera/milk-records/{date}/{toma}` `{temperature, time, brix, performedBy}` → 200 record (one per date and toma; a second PUT replaces it).
      - 400 "La temperatura debe estar entre 0 y 80 °C."
      - 400 "El Brix debe estar entre 0 y 40."
      - 400 "Indicá la hora."
      - 400 "La fecha no puede ser posterior a hoy."
      - 403 for a non-vet.
- Authorization: only the guachera vet manages pens (403 "Solo el veterinario de Guachera puede manejar los corrales.").

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S1, S2 | inline | done: V9 migration, pen/member/move entities, service, controller with its own error handler; RED 13/13 → GREEN, server suite 155/155, V1–V9 on PostgreSQL 16 | a7468fdb |
| T2 | S3 | inline | done: pens domain (+7 tests), adapter, hook, "Corrales" section (create, detail, add, move), stage derived from pen; client 193/194 (mobileTratamientos pre-existing), build OK, E2E 21/21 at 1280 and 360 px | a3800e1c |
| T3 | S4 | inline | done: V10 + POST/GET group-events, exit checked for every calf before any exit (AnimalsPort.exitBlocker); RED 9/9 → GREEN, server 164/164, V1–V10 on PostgreSQL 16. Client: domain (+4 tests), selection + group form in pen detail, group vaccines in each animal's history, weaned stage; client 197/198, E2E 14/14 | e9d3e447, 3cabcba0 |
| T5 | S4 | inline | done: TRATAMIENTO replaces VACUNAR; each calf gets a TREATED CalfEvent (detail = what was applied); client timeline titled with it (VacunaRecord.titulo). Group tests rewritten (RED 5 → GREEN 9/9) | 982deed3 |
| T6 | S6 | inline | done: splitWeaned (+1 test); the form asks "¿Es un error?" with "Cancelar el deslechado del grupo" or "Deslechar solo los otros N"; the server still rejects as a safety net | 982deed3 |
| T4 | S5 | inline | done: server 48753e59 — V11 recria_arrival + guachera_return, group exit carries transferGroupId, GET /recria/arrivals, POST /recria/arrivals/receive, AnimalsPort.returnToGuachera + CalfReturnedToGuachera (animals public, no guachera→recría dependency), GET /guachera/returns + resolve; RED 7/7 → GREEN, suite 170/170, V1–V11 on PostgreSQL 16. Client: recría ArrivalGroups (receive.ts +4 tests) replaces ReadyToAdmitList/AdmitDialog; "Devueltos por Recría" in Corrales; request() accepts 204; E2E 13/13 | 48753e59, 08b6338a |
| T8a | S8 | delegated (parallel units, disjoint surfaces) | done: module treatments, V12 (verified on PostgreSQL 16: 12 migrations, schema validates), 19 integration tests RED→GREEN, 3 ArchUnit rules; server 197/197. Import marks doses due before today as given (no overdue flood), skips unknown calves | 615a2db4 |
| T8b | S8 | delegated (parallel units) | done: api/treatments.ts, TreatmentStore (server cache + one-time import; only records the server holds by legacyId are removed locally), frequency select + "Duración (días)"; parent fix: start sent as farm local date-time (was UTC instant, shifted doses 3 h) RED→GREEN, tested in TZ UTC too | 8b108aa5 |
| T8c | S8 | delegated (parallel units) | done: module tratamientos (quick view card + "Tratamientos de hoy" view, mark "Dada") in the guachera and recría vet panels (preparto removed per L15); today list syncs old browser treatments first (parent fix). Client 244/245 (mobileTratamientos pre-existing); E2E 18/18 incl. 360 px | (this commit) |
| T9a | S9 | delegated (parallel units, disjoint surfaces) | done: feeding delays + milk records, V13 (verified on PostgreSQL 16: 13 migrations, schema validates), cleared on exit/death via GuacheraPenService.release; 17 tests RED→GREEN; server 216/216 | cb4ed560 |
| T9b | S9 | delegated (parallel units) | done: milkOrder.ts (12 tests RED→GREEN), Leche = "Pedido al tambo" with per-calf "Atraso" saved on the server, MilkTemperatureCard on the dashboard (parent: hora defaults to now), "Por semana" from the same calculation; client 256/257; E2E e24e 13/13 incl. 360 px | (this commit) |
| T7 | S7 | inline | done: the botón is the SENASA number (client maps botonIdentificatorio = senasaId). POST /api/v1/calves/{id}/identification changes caravana and/or SENASA on the same calf, with an ID_CHANGED event (old → new); RED 4/4 → GREEN 5/5. Client: utils/identity.ts (+4 tests); guachera admission "El ternero perdió la caravana o el botón"; recría reception requires "Coinciden" or new numbers per accepted calf. Server 175/175, client 208/209, E2E 17/17 | 038f34f7, (this commit) |

## Log

- L1 (2026-12-21) user: "quiero implementar lo del documento cosas-que-agregar.md".
- L2 (2026-12-21) user chose the order "A → B → C, después D y E" and, for pens, "El vet los crea" (option text: "No hay corrales precargados: el vet crea un corral (grupo) cuando junta animales, con tope de 12").
- L3 mapping: guachera stages and pens exist only in the client today (stages in React state + localStorage edits; "corrales" are counts `ceil(machos/12)`); exits are one calf at a time with no accept/reject; recría pens (V7) are the reference model. Treatments live in localStorage only (relevant for D). Leche records are not persisted (relevant for E).
- L4 T1 done. The pen controller extends its own error handler (the animals advice covers the guachera package, so a scoped advice lost to it). Exit and death release the calf from its pen; the move log stays.
- L5 T2 done. With pens on the server, the overview counts occupied male pens from them; before the vet creates any pen it keeps the old estimate. Next: B (group events), which needs the user's decisions first.
- L6 (2026-12-21) user, on vacunar: "Solo alcanza con registrar la vacuna y la fecha de cada animal (que será la de todo el grupo por igual, es decir, si vacuna al grupo en la historia de cada animal sale esa vacuna como puesta)".
- L7 T3 done. Group exit checks every calf first through `AnimalsPort.exitBlocker`, which uses the same rule as `exit`, so one calf that cannot exit stops the group before any calf exits. A @Transactional test cannot see a rollback, so the pre-check is what the test proves. Date: today means now; an earlier day is recorded at 08:00 for the whole group (assumption). Next: C (the receiving area accepts or rejects), which needs the user's decision on rejected animals.
- L8 (2026-12-21) user: "Que vuelva a Guachera y el veterinario de guachera decida que hacer con el, si mandarlo a un corral o que. Contando con su motivo de rechazo. Si un ternero del grupo ya estaba deslechado debe permitirle al veterinario decidir que hacer con el, ver si se trata de un error y cancelar todo el traspaso del grupo, o no incluir ese animal y deslechar al resto. Otra cosa, Vacunar no agrega el evento "Vacunación en grupo" sino que lo que hace es que a cada uno de ellos les aplica directamente el tratamiento que se les hace. Si desparacitaron entonces en el timeline del ternero sale "desparacitacion tal dia". Al ingresar terneros en cualquiera de las areas se deben corroborar los números que traen en su identificacion, si por alguna razon perdieron el botón o caravana entonces se debe cambiar el numero de caravana y botón a uno nuevo pero mantener toda la historia que venia con el número viejo."
- L9 T5/T6 done. V10 was edited in place (vaccine → treatment): the branch is unmerged and nothing outside dev/test ran it.
- L10 T4/T7 done. A kept botón is not format-checked (demo data like AR001A0004 predates RF-01); only a new botón must have 10 digits. Rejected calves come back through AnimalsPort.returnToGuachera, which publishes CalfReturnedToGuachera (animals public): guachera must not depend on recría (ArchitectureTest). Next: D (daily treatments to-do in every vet panel) and E (Leche), pending the user's go-ahead.
- L11 (2026-12-21) user: "Arrancá con D".
- L12 mapping (explorer): treatments only in localStorage, no dose log; frecuencia free text; guachera protocol path keeps per-drug frecuencia/duracionDias in medicamentos[]; recría one record per drug; preparto has only the immutable calf_treatment at birth. Route: three parallel writers (server, client store, client to-do) on the contract above; parent seam check at the end.
- L13 T8 seam check: E2E e24d 18/18 (create with schedule, peón 403, quick view "3 pendientes · 2 atrasadas", detailed "1ª dosis de 3" + "Atrasada", Dada 3→2 + timeline "Amoxicilina · 1ª dosis de 3", legacy import idempotent, recría/preparto quick view + 360 px). Found and fixed: UTC start shift; import waited for a clinical screen. Risk: item 2 (new vet-only write guard) → independent verifier on 615a2db4. Open for the user: preparto cannot create multi-dose treatments yet (its list stays empty).
- L14 Independent verifier on 615a2db4: no blockers; every write path requires a VETERINARIO (performedBy body identity, same as the rest of the app until login). Its two probes added as regression tests (import with a bad item after good ones writes nothing; writes without performedBy are 4xx, not 500): 21/21. Follow-ups: concurrent "Dada" has no optimistic lock (low risk); reads have no auth until login (007).
- L15 (2026-12-21) user: "Sacale la tarjeta a preparto, ellos no llevan este mecanismo de aviso. Solo guachera y recria". Preparto panel restored to its pre-T8c version; TodayArea narrowed to GUACHERA | RECRIA. The server /today keeps accepting PREPARTO (unused).
- L16 (2026-12-21) user: "Arranca" (E). Source item, verbatim from docs/cosas-que-agregar.md: "En la sección LECHE, se debe mejorar toda la informacion que tiene y darle utilidad o sacarla y meter el manejo de semanas en otro lado. Dejando la toma de temperatura en el dashboard principal."
- L17 E mapping (explorer): Leche = GuacheraLitros.tsx (vet panel "litros"). It has 5 blocks: liters per toma, daily milk record (temperature/hora/Brix mañana and tarde), hembras table with per-calf "Atraso" (0-3 weeks), machos by synthetic corrales (ceil(n/12), not the real 024 pens), and recibidor at a fixed 2 L. Nothing is persisted (useState): the record and the atrasos are lost on reload. The liters duplicate GuacheraOverview "Por semana" (which ignores atrasos), so the two can disagree. No server model. Proposal to the user pending.
- L18 (2026-12-21) user answer on Leche: "Pensaba tener una seccion donde al veterinario se le calcule directamente cuantos litros necesita pedir al tambo para cada toma, teniendo en cuenta que se actualiza con cada ingreso de cada animal + algunas modificaciones que el haga como atrasar un animal, etc." Route: two parallel writers (server, client) on the S9 contract.
- L19 T9 seam check: E2E e24e 13/13. Temperature saved and kept after reload; Leche "Pedir 8 L" per toma → atraso 3 on CAR-A0007 → 6 L, saved and kept after reload; "Por semana" shows the same daily liters; 360 px with no overflow. Found: the hora was empty, so saving asked for it → it now defaults to the current time. Risk: none beyond the existing guard (reused requireVet); the release() change on the shared exit/death path is covered by the delay-cleared tests and the full suite.
