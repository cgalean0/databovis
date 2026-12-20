# Módulos por área (feature 020)
Objective: split the system into independent area modules (preparto, guachera, recría, farmacia, administración) with per-area staff, vet in charge and inter-area handoffs; add Recría. Branch: `feature/020-modulos-por-area` (from `feature/019-farmacia-central`).
Delivery: ask-on-risk (forecast well over 400 lines; chain decided at publish). Test runners: client `cd client && node --test <module>/domain/*.test.ts` + `pnpm build`; server `cd server && ./mvnw test`. Formal spec: `spec/features/020-modulos-por-area/spec.md` (R-01..R-16, AC-01..AC-12, D-01..D-06).

## Specs
- S1 Areas as independent modules: "Quiero tener las areas preparto, guachera, farmacia y administracion como módulos independientes" … "donde cada una mantenga una logica interna con sus propias reglas de negocio y pueda interactuar con las demás areas". Scope: "Front + back". R-06, AC-10, AC-11.
- S2 Staff and vet per area: "el area de preparto tendrá su personal y veterinario a cargo, su lógica de negocio, su stock y demás." "El area de guachera tendra su personal, veterinario a cargo y toda su lógica de negocio aparte." Assignment: "Uno por área, vet puede varias". R-01, R-02, R-04, AC-01, AC-02.
- S3 Support areas without vet: "Tanto el area de administracion como farmacia no tendran a ningun veterinario a cargo ya que son areas donde se encarga otra persona de llevar a cabo las actividades." R-03, AC-03.
- S4 Handoffs keep the workflow: "si un ternero es marcado como listo en preparto le aparezca listo para ingresar al panel del veterinario en guachera. O si tanto preparto como guachera hacen pedidos de manera independiente a la farmacia, la farmacia sepa de esos pedidos." R-07..R-10, AC-04, AC-09.
- S5 Recría: "se debe incluir una nueva area llamada recría, la cual también lleva su propia lógica de negocio y sus operarios y veterianario a cargo." Entry: "Guachera → Recría". Scope: "Pesajes y ganancia, Sanidad, Bajas y egreso, Stock y pedidos". R-11..R-16, AC-05..AC-08.
- S6 Identity: "Usuarios en back, sin login". D-05, AC-01.
- S8 Document: "redacta un documento con los cambios, incluyendo diagramas y explicandome todo lo que hace cada parte".
- S7 Farmacia stays local: "Para despues, tenerlo en cuenta cuando implementemos cada módulo del back". Areas that order: "Las 3 + Tambo/Feedlot".
- Decisions (approved by the user, L8): D-01 calf core + area-owned stages; D-02 guachera exit = ready for recría; D-03 keep `/api/v1/calves` compatible; D-04 in-process Spring events; D-06 roles PEON_GUACHERA, OPERARIO_RECRIA.

## Tasks
| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T0 Spec + logbook | S1-S7 | inline | done | 6c315a3e, da0762cb |
| T1 E1 Areas + users back (catalog, users, assignments, GET /api/v1/users) | S2, S3, S6 | inline | done (RED: users package missing → GREEN 9/9; server suite 69/69) | 80e67b1a |
| T2 E1 Front user switcher by user + area-scoped module mounting | S2, S6 | inline | done (RED: module missing → GREEN 6/6; client 56/56; build OK; browser smoke 10/10 against dev,demo server) | f6d5595a |
| T3 E2 Client shell per area: split VetDashboard and App.tsx state into modules; vet area selector; import boundary check | S1, S2, S4 | delegated (context backstop) | done (boundary test RED 7 violations → GREEN; client 58/58; build OK; browser E2E 13/13 incl. real preparto→guachera handoff) | a18e85dc |
| T4 E3 Server preparto/guachera modules over animals core, handoff events, area routes, architecture test | S1, S4 | delegated (context backstop) | done (RED: area packages missing → GREEN; server 77/77; client 58/58; build; browser E2E 13/13 on area routes, arrivals=1) | bdcb28d7 |
| T8 Explanatory document of the changes with diagrams | S8 | inline | done (7 mermaid diagrams render with mermaid-cli) | (this commit) |
| T5 E4 Recría back: states, readyForRecria, admission, weighings, deaths, exit | S5 | delegated (context backstop) | done (RED: recria classes missing → GREEN; server 102/102; client 58/58; build; demo API smoke) | bb8bd44d |
| T6 E5 Recría front module | S5, S2 | delegated (context backstop) | done (RED: recria rules missing + routing 2 fails → GREEN; client 78/78; build; 10 mermaid charts; browser E2E 19/19) | 5099424b |
| T7 E6 Recría health, stock and orders (RECRIA in farmacia) | S5, S7 | delegated (context backstop) | in progress | — |

## Log
- L1 (2026-12-20) User request verbatim: "Hay un cambio importante que debemos hacer y debemos hacerlo ya. Así que vamos a especificar dicho cambio." then:
  > # Cambios a realizar del desarrollo actual de Databovis
  > ## Division y comportamiento de las areas
  > Hoy no contamos con areas puramente separadas como módulos, es decir, solo contamos con especialidades como partero, veterinario, administrador y farmacia.
  > Como quiero un incluir una nueva area, lo más importante es poder separar estas areas en modulos propios donde cada una mantenga una logica interna con sus propias reglas de negocio y pueda interactuar con las demás areas.
  > Es decir, Quiero tener las areas preparto, guachera, farmacia y administracion como módulos independientes. Donde el area de preparto tendrá su personal y veterinario a cargo, su lógica de negocio, su stock y demás.
  > El area de guachera tendra su personal, veterinario a cargo y toda su lógica de negocio aparte.
  > Tanto el area de administracion como farmacia no tendran a ningun veterinario a cargo ya que son areas donde se encarga otra persona de llevar a cabo las actividades.
  > Entonces lo que propongo es modularizar estas areas a modulos individuales que se comunican entre sí, ya que el flujo de trabajo se debe seguir manteniendo. Por ejemplo que si un ternero es marcado como listo en preparto le aparezca listo para ingresar al panel del veterinario en guachera. O si tanto preparto como guachera hacen pedidos de manera independiente a la farmacia, la farmacia sepa de esos pedidos.
  > Además se debe incluir una nueva area llamada recría, la cual también lleva su propia lógica de negocio y sus operarios y veterianario a cargo.
- L2 (2026-12-20) Answers: Alcance "Front + back (Recommended)"; Ingreso "Guachera → Recría"; Recría "Pesajes y ganancia, Sanidad, Bajas y egreso, Stock y pedidos"; Personal "Uno por área, vet puede varias"; Identidad "Usuarios en back, sin login (Recommended)"; Farmacia "Para despues, tenerlo en cuenta cuando implementemos cada módulo del back"; Áreas "Las 3 + Tambo/Feedlot".
- L3 Exploration map: client organized by role (`types/ternero.ts:3`, `hooks/useAuth.ts`, monolithic `app/views/VetDashboard.tsx`, shared calf state in `App.tsx`); only farmacia is hexagonal. Server `animals` (CalfStatus EN_PREPARTO/EN_GUACHERA/EGRESADO_TRANSICION/MUERTO, `readyByPartero`, `/api/v1/calves` ready/admission/exit/death) and `inventory`; `users/` empty, no area concept. Recría only in docs.
- L5 (2026-12-20) Open Q1 answer: "Esos son solo datos ficticios, ofrecelos para ingresar a recria" → D-02 confirmed for legacy EGRESADO_TRANSICION calves.
- L6 (2026-12-20) Open Q2 answer: "Servicio / vaquillona, Feedlot" → R-15 exit destinations SERVICIO, FEEDLOT.
- L7 (2026-12-20) Open Q3 answer: "Operarios y vet" → R-12.
- L4 Open questions resolved.
- L8 (2026-12-20) User: "Aprobar y arrancar E1" → D-01..D-06 approved.
- L9 T1: `users` module (public Area, Role, UserSummary, UsersPort; internal StaffMember, UserDirectory with R-01..R-03 messages, UserController GET /api/v1/users and /api/v1/areas, StaffSeeder for every profile, Flyway V5). ArchitectureTest guards users.internal. Not verified: Flyway V5 against a real PostgreSQL (tests run on H2 create-drop).
- L10 T2: client `modules/usuarios` (homeViewFor, staffLabel, loadStaff with seed fallback, useStaff external store); switcher is a user select; `onSwitchRole` → `onSwitchUser`; `Usuario` drops password and gains areas; Rol adds PEON_GUACHERA, OPERARIO_RECRIA; areas without a module open `area-pendiente`. Strict tsc: no errors in the touched identifiers (pre-existing errors in App/VetDashboard untouched).
- L11 Next: T3 (E2 client shell per area).
- L12 (2026-12-20) User: "Perfecto para cada area ademas usa skills de frontend" → E2 authorized; apply frontend skills (vercel-react-best-practices while writing, web-design-guidelines audit) on every area module. T3 route: delegated writer (context backstop of the parent session; one unit). Guachera/recría operators keep the pending view: their actions are not specified yet (open question for the user).
- L13 T3 (a18e85dc): App.tsx is a thin shell; `VetDashboard` removed. Area modules: preparto (`PrePartoOperatorEntry`, `PrePartoVetPanel`, `usePrePartoArea`), guachera (`GuacheraVetPanel`, `useGuacheraArea`), admin (`AdminEntry`). `VetShell` + `AreaSelector` (aria-pressed) for vets with several areas; `vetAreasOf(user)`. Each area owns its calf list; handoff only through the server. Shared code moved out of modules: `hooks/useClinicalLocalStore.ts`, `app/components/DeathFormModal.tsx`. `boundaries.test.ts` guards AC-10. web-design-guidelines audit on new views applied (focus-visible, aria labels, overscroll, text-balance). Follow-ups: admin mounts both area hooks (2 extra fetches); vet has no death entry in the Preparto panel (as before); pre-existing label "Alta de alta" in GuacheraTransferQueue (desktop). Panels remount on area switch (litros forms reset).
- L14 Next: T4 (E3 server preparto/guachera modules over animals core, handoff events).
- L15 (2026-12-20) User: "Si luego redacta un documento con los cambios, incluyendo diagramas y explicandome todo lo que hace cada parte" → E3 authorized; then T8 document (S8).
- L16 T4 (bdcb28d7): server modules `preparto` (CalfReadyForGuachera, PrepartoController/Service) and `guachera` (CalfLeftGuachera, GuacheraController/Service, ArrivalsLog listener + /arrivals/count) over `AnimalsPort` (register, list, readyForTransfer, markReady, admit, die, exit). Animals DTOs/enums moved to public `animals.dtos`/`animals.enums` (same JSON). AnimalsExceptionHandler covers area packages. ArchUnit: area internals, preparto ↛ guachera. Client api uses area routes (list and death stay on /calves). Parent fixed the arrivals test to assert a delta. `/api/v1/calves` untouched (D-03).
- L17 T8: `docs/arquitectura-por-areas.md` explains E1-E3 with diagrams (areas, architecture, user routing, vet area switch, AnimalsPort classes, handoff sequence, calf lifecycle) and what's next.
- L18 Next: T5 (E4 recría back) after the user reads the document.
- L19 (2026-12-20) User: "Arranca la E4, como siempre, aplica skills para buenas practicas y deja documentado los cambios" → E4 authorized; java-springboot skill; update docs/arquitectura-por-areas.md and spec.
- L20 Design refinement for E4 (keeps D-03 compatibility): the guachera exit keeps producing `EGRESADO_TRANSICION`, which now means "listo para recría" (no extra flag); recría admission moves it to `EN_RECRIA`. Same observable flow as D-02, without changing `/api/v1/calves/{id}/exit`.
- L21 T5 (bb8bd44d): module `recria` (public ExitDestination, CalfLeftRecria; internal controller/service, RecriaStay, Weighing, DailyGain, RecriaArrivals listener of CalfLeftGuachera, RecriaDemoSeeder), core statuses EN_RECRIA/EGRESADO_RECRIA + AnimalsPort admitToRecria/exitRecria, Flyway V6 (recria_stay, recria_weighing). R-12 checked through UsersPort (403, identity still from the body until 007). Parent fix: a death in recría now closes the stay (RED: exited_by null → GREEN). Docs section 7 + spec D-02/API contract updated. Not verified: V6 on real PostgreSQL.
- L22 Next: T6 (E5 recría front module).
- L23 (2026-12-20) User: "Dale nomas" → E5 authorized (frontend skills + docs, as in L12/L19). Operator scope from R-12: the recría operator records weighings and sees animals; admission, death and exit stay with the recría vet (R-11; assumption for death/exit, recorded).
- L24 T6 (5099424b): client module `recria` (domain rules + validateWeighing, recriaApi adapter, useRecriaArea/useWeighings, RecriaVetPanel, RecriaOperatorEntry); `vetAreasOf` includes RECRIA; OPERARIO_RECRIA → `recria-operario`. Parent E2E 19/19 (first run failed in the parent's script: CSS uppercase labels; app was fine). Open follow-up: weighing dated before the recría admission is accepted (rule not specified).
- L25 Next: T7 (E6 recría health, stock and orders).
- L26 (2026-12-20) User: "Seguí" → E6 authorized (frontend skills + docs as before).
