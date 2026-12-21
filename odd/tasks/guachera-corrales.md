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
- Authorization: only the guachera vet manages pens (403 "Solo el veterinario de Guachera puede manejar los corrales.").

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S1, S2 | inline | done: V9 migration, pen/member/move entities, service, controller with its own error handler; RED 13/13 → GREEN, server suite 155/155, V1–V9 on PostgreSQL 16 | a7468fdb |
| T2 | S3 | inline | done: pens domain (+7 tests), adapter, hook, "Corrales" section (create, detail, add, move), stage derived from pen; client 193/194 (mobileTratamientos pre-existing), build OK, E2E 21/21 at 1280 and 360 px | a3800e1c |
| T3 | S4 | inline | done: V10 + POST/GET group-events, exit checked for every calf before any exit (AnimalsPort.exitBlocker); RED 9/9 → GREEN, server 164/164, V1–V10 on PostgreSQL 16. Client: domain (+4 tests), selection + group form in pen detail, group vaccines in each animal's history, weaned stage; client 197/198, E2E 14/14 | e9d3e447, 3cabcba0 |
| T5 | S4 | inline | done: TRATAMIENTO replaces VACUNAR; each calf gets a TREATED CalfEvent (detail = what was applied); client timeline titled with it (VacunaRecord.titulo). Group tests rewritten (RED 5 → GREEN 9/9) | (this commit) |
| T6 | S6 | inline | done: splitWeaned (+1 test); the form asks "¿Es un error?" with "Cancelar el deslechado del grupo" or "Deslechar solo los otros N"; the server still rejects as a safety net | (this commit) |
| T4 | S5 | inline | done: server 48753e59 — V11 recria_arrival + guachera_return, group exit carries transferGroupId, GET /recria/arrivals, POST /recria/arrivals/receive, AnimalsPort.returnToGuachera + CalfReturnedToGuachera (animals public, no guachera→recría dependency), GET /guachera/returns + resolve; RED 7/7 → GREEN, suite 170/170, V1–V11 on PostgreSQL 16. Client: recría ArrivalGroups (receive.ts +4 tests) replaces ReadyToAdmitList/AdmitDialog; "Devueltos por Recría" in Corrales; request() accepts 204; E2E 13/13 | 48753e59, (this commit) |
| T7 | S7 | inline | pending: confirm or replace caravana/botón on admission to guachera and recría, recorded on the timeline | |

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
