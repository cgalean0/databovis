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
- **S4 (B):** group events — from a pen, the vet selects several animals (or the whole pen) and applies one event to all of them: deslechar, vacunar, egresar.
  - Vacunar, decided by the user (L6): "Solo alcanza con registrar la vacuna y la fecha de cada animal (que será la de todo el grupo por igual, es decir, si vacuna al grupo en la historia de cada animal sale esa vacuna como puesta)". It records no farmacia stock movement. The vaccine name is required ("Indicá la vacuna."). The date defaults to now and cannot be in the future.
  - Egresar: every selected calf exits guachera with the existing rules (8 weeks). It is all or nothing: if one calf cannot exit, none exits, and the message names the calf.
  - Deslechar (assumption): records the weaning on each calf; in the app the calf moves to stage DESLECHADO/DESLECHADA. A calf already weaned is rejected.
  - Every selected calf must be in guachera; at least one is required ("Elegí al menos un animal."). Only the guachera vet applies group events.
- **S5 (C):** the receiving area reviews a transferred group and accepts all of it or rejects some animals. Details to confirm when C starts.
- Authorization: only the guachera vet manages pens (403 "Solo el veterinario de Guachera puede manejar los corrales.").

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S1, S2 | inline | done: V9 migration, pen/member/move entities, service, controller with its own error handler; RED 13/13 → GREEN, server suite 155/155, V1–V9 on PostgreSQL 16 | a7468fdb |
| T2 | S3 | inline | done: pens domain (+7 tests), adapter, hook, "Corrales" section (create, detail, add, move), stage derived from pen; client 193/194 (mobileTratamientos pre-existing), build OK, E2E 21/21 at 1280 and 360 px | (this commit) |
| T3 | S4 | inline | done: V10 + POST/GET group-events, exit checked for every calf before any exit (AnimalsPort.exitBlocker); RED 9/9 → GREEN, server 164/164, V1–V10 on PostgreSQL 16. Client: domain (+4 tests), selection + group form in pen detail, group vaccines in each animal's history, weaned stage; client 197/198, E2E 14/14 | e9d3e447 + (this commit) |
| T4 | S5 | — | blocked: decisions for C | |

## Log

- L1 (2026-12-21) user: "quiero implementar lo del documento cosas-que-agregar.md".
- L2 (2026-12-21) user chose the order "A → B → C, después D y E" and, for pens, "El vet los crea" (option text: "No hay corrales precargados: el vet crea un corral (grupo) cuando junta animales, con tope de 12").
- L3 mapping: guachera stages and pens exist only in the client today (stages in React state + localStorage edits; "corrales" are counts `ceil(machos/12)`); exits are one calf at a time with no accept/reject; recría pens (V7) are the reference model. Treatments live in localStorage only (relevant for D). Leche records are not persisted (relevant for E).
- L4 T1 done. The pen controller extends its own error handler (the animals advice covers the guachera package, so a scoped advice lost to it). Exit and death release the calf from its pen; the move log stays.
- L5 T2 done. With pens on the server, the overview counts occupied male pens from them; before the vet creates any pen it keeps the old estimate. Next: B (group events), which needs the user's decisions first.
- L6 (2026-12-21) user, on vacunar: "Solo alcanza con registrar la vacuna y la fecha de cada animal (que será la de todo el grupo por igual, es decir, si vacuna al grupo en la historia de cada animal sale esa vacuna como puesta)".
- L7 T3 done. Group exit checks every calf first through `AnimalsPort.exitBlocker`, which uses the same rule as `exit`, so one calf that cannot exit stops the group before any calf exits. A @Transactional test cannot see a rollback, so the pre-check is what the test proves. Date: today means now; an earlier day is recorded at 08:00 for the whole group (assumption). Next: C (the receiving area accepts or rejects), which needs the user's decision on rejected animals.
