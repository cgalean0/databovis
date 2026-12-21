# Recría: corrales, dietas y lectura de comederos + ajuste de farmacia (feature 021)
Objective: recría pens with diets and feed-bunk readings for the recría vet, plus restricting pharmacy orders to the vet's areas in charge. Branch: `feature/021-recria-corrales-dietas` (from `feature/020-modulos-por-area`).
Delivery: ask-on-risk. Test runners: client `cd client && node --test src/modules/*/domain/*.test.ts src/modules/*/adapters/*.test.ts src/modules/boundaries.test.ts` + `pnpm build`; server `cd server && ./mvnw -o test`. Formal spec: `spec/features/021-recria-corrales-dietas/spec.md` (R-01..R-10, AC-01..AC-07).

## Specs
- S1 Pens: "En recría cada animal va a estar asociado a un cierto corral". 12 pens from the attached plan; assignment "Al ingresar + mover (Recommended)"; optional location for a future satellite view ("A definir, me gustaría que se pueda tener una vision desde el satélite ya que nos permitiria tener corrales desparramados por el campo y los prodiamos ubicar facilmente. Ademas quiero agregar mas funcionalidades con estas vistas"). R-01..R-04, AC-02, AC-03, AC-07.
- S2 Diets: "cada corral va a contener una dieta específica debido a la edad de animales" … "sepa que estan comiendo en que corral y poder ajustar las dietas de estos animales". "Solo nombre y kg totales"; "El vet las da de alta". R-05..R-07, AC-04, AC-06.
- S3 Feed-bunk reading: "al recorrer cada uno de los corrales y revisar los comederos puedo puntuar que tanto comieron los animales y poder decidir si es necesario aumentar la ración o no". "Lectura del 1 al 5", "1 = vacío, 5 = lleno"; "Lo decide el vet a mano"; readers "Operario y vet (Recommended)". R-08..R-10, AC-05.
- S4 Pens view in the recría vet panel. AC-01.
- S5 Pharmacy: "El veterinario solo podrá pedir medicamentos para el area en el que se encuentra a cargo y nada más que eso, si un veterinario no está a cargo del area la opcion de esa area no le debe aparecer. Lo que quiero decir es que si un veterinario no está encargado de esa area directamente no pueda realizar el pedido." Supersedes feature 020 S7 ("Las 3 + Tambo/Feedlot") and the E6 `orderAreasFor` rule: Tambo 1, Tambo 2 and Feedlot have no vet in charge, so no vet can order for them anymore.
- S6 Docs: keep `docs/arquitectura-por-areas.md` (or a new section/doc) updated, as in feature 020.

## Tasks
| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T0 Spec + logbook | S1-S6 | inline | done | 62af826d, 39ff21e9 |
| T1 Pharmacy: order only for areas in charge (domain rule + UI) | S5 | inline | done (RED: vet ordered for RECRIA/FEEDLOT → GREEN; client 89/89; build; browser 5/5) | bd8d6e87 |
| T2 Server: pens, diets, readings, pen moves in `recria` | S1-S3 | delegated (parallel with T3, disjoint surfaces) | done (RED 17/17 failing → GREEN; server 119/119; V1-V7 on PostgreSQL 16 + validate OK; independent verifier: S1-S3 pass, no blockers) | 853280de |
| T3 Client: pens view, admission with pen, move, diets, readings | S1-S4 | delegated (parallel with T2, disjoint surfaces) | done (RED → GREEN; client 108/108; build; strict tsc; browser E2E) | 450f73a3 |
| T4 Docs | S6 | inline | done (doc section 13, 16 mermaid charts render) | — |

## Log
- L1 (2026-12-20) User: "Antes de pasar a las acciones de los peones vamos a agregar más funcionalidades al area de recría. Y otro ajuste a la funcionalidad de farmacia", then the recría request (verbatim in spec 021) with the pen plan image.
- L2 Answers: "Lectura del 1 al 5"; "Solo nombre y kg totales"; "Lo decide el vet a mano"; "1 = vacío, 5 = lleno"; "Al ingresar + mover (Recommended)"; "Operario y vet (Recommended)"; plano "A definir…" (satellite view later); "El vet las da de alta".
- L3 Pharmacy request (S5) verbatim above. Consequence noted: orders for Tambo 1/Tambo 2/Feedlot are no longer possible for anyone (no vet in charge); existing seed order for TAMBO_1 moves to GUACHERA.
- L4 T1 (bd8d6e87): Actor gets `areas`; createOrder rejects areas not in charge ("Solo podés pedir medicamentos para las áreas que tenés a cargo."); VetPharmacyOrders orders only for its panel area, no selector; orderAreasFor removed; duplicate id `vet-area-label` renamed in the pharmacy view (found in browser check). Doc section 12 added.
- L5 (2026-12-20) User on GPS view proposal (contour as GeoJSON now, satellite map as a later feature): "Perfecto, mandale gas". API contract added to spec 021; T2 and T3 launched in parallel against it.
- L6 T2/T3 seam: server 119/119, client 108/108, build, strict tsc (found and fixed a type error in T1's VetPharmacyOrders `includes`). V1-V7 applied on a throwaway local PostgreSQL 16 container with ddl-auto=validate: app started, 12 pens (closes the V5/V6 PostgreSQL follow-up of feature 020).
- L7 Browser E2E (e21.mjs + m21*.mjs): all AC-01..AC-07 checks pass; operator reads but sees no diet/move actions. Parent fixes found: histories showed raw email → `useStaffName` via usuarios public API; mobile detail clipped on the right because the section grid had no explicit column → `grid-cols-1` in PensSection, AnimalsSection, SanidadSection (the last two pre-existing). Two script-only false failures (operator form shows after picking a pen; mobile "Corrales" lives under "Más").
- L8 Risk: item 1 (migration V7: new tables + nullable column, no existing data touched) and item 2 (role/area guards) on 853280de → independent verifier launched.
- L9 Verifier on 853280de: S1/S2/S3 pass, no blockers; Recria* 33/33. Non-blocking notes kept as follow-ups: no optimistic lock on Pen/RecriaStay (two vets editing the same pen at once could interleave history); admission route still has no RecriaAccess check (pre-existing, "como hoy"); listPens does one reading query per pen.
- L10 Close: T0-T4 done. Next for the user: satellite view feature (later), peón actions, weighing before admission, admission authorization.
