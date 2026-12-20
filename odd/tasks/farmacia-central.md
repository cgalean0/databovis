# Farmacia central (feature 019)
Objective: frontend-only pharmacy MVP (back-office + vet orders). Branch: `feature/019-farmacia-central` (from `feature/mobileUI`, user rebases later).
Delivery: ask-on-risk. Test runner: `cd client && node --test src/modules/farmacia/domain/*.test.ts`; build `pnpm build`. Formal rules R-01..R-19 and AC-01..AC-12: `spec/features/019-farmacia-central/spec.md`.

## Specs
- S1 Central pharmacy stock: "llevar el stock de qué y cuantos medicamentos tengo hoy en stock". Total per product, integer units by presentation ("Solo total por producto", "Por presentación con enteros"). No price ("la farmacia maneja solo cantidades"). Rules R-01..R-08.
- S2 Audit: "mantener una auditoría sobre quien solicita los medicamentos, para que area (Guachera, Preparto, Tambo1, Tambo2, Feedlot), qué se llevo, etc." Rules R-07, R-14, AC-10.
- S3 Pharmacy manager: "administrado por una persona encargada de esa area, quien será la encargada de recibir pedidos de compras externas, dar de alta productos y mantener todo el stock actualizado". Role ENCARGADO_FARMACIA in mock switcher, no login ("agregar el rol de ENCARGADO_FARMACIA mas no implementar aún el login"). Rules R-01..R-04, R-09.
- S4 Shortage document: "Es solo ingreso, pero que permita generar un documento el cual solo detalle lo faltante para realizar un pedido, ya que ese pedido viaja a la oficina central". Format: "Ambos, el PDF y el CSV". Rules R-05, R-16..R-19.
- S5 Vet orders as cart: "podes realizar pedidos a la farmacia central como si fuera un carrito de compras para que la farmacia se los prepare y ellos lo pasen a retirar". "El que pide los medicamentos siempre es un Veterinario"; "Se elije en cada pedido, un veterinario puede pedir para varias areas". Partial delivery: "Si, parcial". Rules R-10..R-15.
- S6 Platforms and persistence: "tanto para desktop, tablet y mobile"; "Solo frontend con localStorage, es un MVP. Siempre dejando todo armado para luego conectarlo con el back".
- S7 Per-area stock: "incluir en cada una de las demás areas una sección donde tengan anotado que medicamentos tienen en su propio stock". Consumption: "Consumo manual (Recommended)" — vet registers usage, plus count adjustment. Rules R-20..R-25.
- S8 Order from the area: "la pestaña para que realicen el pedido desde el area". Area fixed in that tab. AC-15.
- S9 Pharmacy sees all area stocks read-only (assumption from D-12, proposed and not objected). AC-16.
- S10 Balance: "También pongamos la opcion de realizar balance, de tal manera que todos los meses a fin de mes o cuando sea se pueda realizar un balance de los productos". Decision: "Conteo + reporte (Recommended)". Central pharmacy only (assumption). Rules R-26..R-31, AC-18..AC-22.
- Out of scope (deferred): automatic discount from treatments; lots/expiry; login; backend.

## Tasks
| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 Domain types + rules + tests (U1) | S1-S5 | inline | done (RED: module missing → GREEN 26/26) | 9aefcaeb |
| T2 Port, localStorage adapter, seed, provider, role/view (U2) | S3, S6 | inline | done (adapter tests 5/5, build OK, strict tsc OK) | aca50c38 |
| T3 Back-office products/intake/adjust/movements (U3) | S1-S3, S6 | inline | done (strict tsc + build OK; E2E covered) | 3e7b63fb |
| T4 Shortage doc PDF+CSV (U4) | S4, S6 | inline | done (CSV tests in T1; strict tsc + build OK; doc view E2E; browser print dialog not automatable) | cfee6c48 |
| T5 Vet cart + my orders (U5) | S2, S5, S6 | inline | done (strict tsc module OK, no new errors in VetDashboard; build OK) | 75c7b2f7 |
| T6 Pharmacy order inbox (U6) + visual fixes from E2E | S2, S5, S6 | inline | done (E2E 15/15 headless Chrome, desktop/tablet/mobile) | f5855956 |
| T7 Area stock domain: receive on pickup, consumption, adjust, migration (U7) | S7 | inline | done (RED: missing exports + migration TypeError; GREEN 42/42) | 50570f26 |
| T8 Vet area view: Stock / Pedir (fixed area) / Pedidos (U8) | S7, S8, S6 | inline | done (E2E 31/31: AC-13..AC-15) | 94e7b09f |
| T9 Pharmacy read-only area stock section (U9) | S9, S6 | inline | done (E2E AC-16) | 94e7b09f |
| T10 Balance domain: open, counts, close with adjustments, period summary, CSV, migration (U10) | S10 | inline | done (RED: missing module + migration; caught cursor bug; GREEN 50/50) | 19896db4 |
| T11 Balance UI: section, count sheet, printable report (U11) | S10, S6 | inline | done (E2E 41/41: AC-18..AC-21, mobile) | U11 commit |

Route evidence: sequential dependent units on shared domain → no parallel-writer reason; all inline.

## Log
- L1 (2026-12-20) User request: "Bien, lo primero es que necesito un módulo que se encargue del stock de la farmacia dentro del campo, es decir, llevar el stock de qué y cuantos medicamentos tengo hoy en stock. Además necesito mantener una auditoría sobre quien solicita los medicamentos, para que area (Guachera, Preparto, Tambo1, Tambo2, Feedlot), qué se llevo, etc. Todo esto finalmente debe estar administrado por una persona encargada de esa area, quien será la encargada de recibir pedidos de compras externas, dar de alta productos y mantener todo el stock actualizado. Luego ademas, es incluir en cada una de las demás areas una sección donde tengan anotado que medicamentos tienen en su propio stock y podes realizar pedidos a la farmacia central como si fuera un carrito de compras para que la farmacia se los prepare y ellos lo pasen a retirar."
- L2 Decisions D-01..D-09 (see spec). First delivery = "back-office mas pedidos". Branch from feature/mobileUI: "Sacalo de feature/mobileUI yo luego acomodo tood".
- L3 Known pre-existing failure on base: `src/utils/mobileTratamientos.test.ts` imports missing export `countTimelineEvents` (018 PR 2 incomplete). Not in scope.
- L4 T1 committed 9aefcaeb; RDD assess medium/under_budget (pending boundary 9aedf9cd).
- L5 Type check: repo has no tsc; strict tsc run from scratchpad over src/modules/farmacia (typescript in scratch dir, React types from pnpm store). Clean for T2.
- L6 E2E (headless Chrome via puppeteer-core in scratchpad, vite preview): 15/15 PASS covering AC-01, AC-02, AC-03, AC-06 (doc view), AC-07, AC-08 (partial 4 requested -> 3 delivered, stock 18 -> 15), AC-10, vet cancel, tablet no overflow. Console only shows /api 404/500 (no backend running; pre-existing app calls).
- L7 Visual fixes found by screenshots: mobile dialog grid overflow, tablet product actions icon-only, role switcher horizontal scroll on narrow screens, cart line stacking, compact filter selects. RoleSwitcher change touches shared component (visual only).
- L8 Not verified: actual browser print-to-PDF dialog and CSV file download click (CSV content unit-tested).
- L9 (2026-12-20) User: "Sí, aplicá todos los arreglos" after web-design-guidelines audit. Fixes: confirm dialogs for pickup/cancel, SegmentedControl replaces incomplete ARIA tabs, polite live region announcements, PharmacyError.field + inline field errors with focus, overscroll-contain dialogs, form autocomplete off + names, movements paged by 50, placeholders with …, translate="no" on codes, icons aria-hidden, transition-colors, curly quotes, text-balance. Evidence: 31/31 unit, strict tsc, build, E2E 23/23. Field assertions added alongside implementation (no separate RED observed).
- L10 (2026-12-20) User: "Ahora seguí con el stock propio de cada área y además la pestaña para que realicen el pedido desde el area". Decision: consumption = "Consumo manual (Recommended)".
- L11 (2026-12-20) T7 50570f26: RED (missing exports; legacy storage TypeError) → GREEN 42/42. Seed adds PED-0003 PREPARTO picked up + one consumption. Decision: domain lets any vet cancel a pending order (spec R table says "Veterinario"); UI shows Cancel only on the vet's own orders now that area views list every vet's orders. FormDialog form gets noValidate so number min/max never preempt domain errors. Vet nav label "Pedidos a farmacia" → "Farmacia". Evidence T8/T9: strict tsc clean, build OK, E2E 31/31 (desktop, mobile 390, tablet 820). Not verified by hand: real devices.
- L12 (2026-12-20) RDD: assess high_risk; user granted review (lenses risk, reliability) over 9cec709e..94e7b09f; approved and acknowledged, lineage review-e5b234f441461a6c. Non-blocking advisories: cart resets on area switch (by design, key={area}); adjustAreaStock role check untested; nav label rename; noValidate on shared FormDialog; R1-001 at VetPharmacyOrders.tsx:410 (cancel confirm).
- L13 (2026-12-20) User: "El registro de ingreso de compra se encuentra roto, el campo de elegir el nombre del producto que ingreso y la cantida". Reproduced in Chrome: product select 30px wide, qty 653px — `w-24` lost against `w-full` from inputClass. Fix: sizedInputClass (no width) for intake and shortage qty inputs; intake row stacks on mobile. E2E 32/32 with new width check.
- L14 (2026-12-20) User: "También pongamos la opcion de realizar balance, de tal manera que todos los meses a fin de mes o cuando sea se pueda realizar un balance de los productos". Decision: "Conteo + reporte (Recommended)".
- L15 (2026-12-20) T10 19896db4: RED (missing module, migration) → GREEN; the test caught a period-cursor bug (next balance counted the previous balance adjustments). T11: balance section with count sheet (partial save, only-pending filter, inline count errors), close confirm with differences, discard, printable report + CSV. Initial stock of a new product (INITIAL_STOCK_REASON) now counts as opening, not adjustment (RED 2 → GREEN 50/50). Evidence: strict tsc clean, build OK, E2E 41/41 incl. reload persistence, close blocked with uncounted, stock = count, mobile 390 no overflow. Not verified: real print dialog / CSV click. Assumption: balance covers central pharmacy only (not area stocks).
