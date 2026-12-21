# Mejoras de UI — paso 1

Objective: step 1 of `docs/mejoras-ui-pendientes.md` (fake data out, alert error state, Leche cards, caravana wrap, paginated animal lists, peón calf lookup by last digits + sex).
Branch: `feature/023-mejoras-ui-paso1` (from `feature/022-alertas-peones`). Delivery: ask-on-risk. Runners: client `pnpm test` (node --test), server `./mvnw -q -o test`.

## Specs

- **S1 (D-01, D-02):** remove or mark as example every invented figure in admin: "Reporte de Traspaso" (`AdminReport.tsx`), fixed metrics in the admin dashboard (average time 45 days, mortality 2.2 %, colostrum 71 %), the always-green "Conectado" indicator, and the dead `{false && …}` chart block. Real figures where the data already exists; otherwise the block is hidden or labeled "Datos de ejemplo" and the PDF download is blocked.
- **S2 (D-03, D-04):** guachera "Tratamientos de hoy" must not show the `INITIAL_GROUPS` mock to vets; fixed dates and field names ("Vie 18 dic", "La Mascota"), the `03201-` prefix and the `veterinario@campo.com` fallback are derived from real data or removed.
- **S3 (D-07):** the alert inbox and the peón's alert list distinguish "the load failed" from "no alerts": show "No pudimos cargar las alertas" with a retry, never the empty state, when the first load failed.
- **S4 (V-01):** at 360 px the three Leche summary cards (Hembras, Machos, Total) are not clipped.
- **S5 (V-02):** at 360 px the caravana in animal cards (Animales, partero "Mis Registros") stays on one line.
- **S6 (U-01):** user verbatim: "todas las tablas que listen los animales deben ser paginadas, no se deben mostrar todos por cantidad". Every list/table of animals is paginated with a shared pagination component ("Mostrando 1–20 de 143", 20 per page), on every screen size (mobile included). Paging is applied to what is rendered; server-side paging is deferred (see L2).
- **S7 (U-02):** user verbatim: "en los peones, debe ser un campo para ingresar el número del ternero, mas no buscarlo el a mano." and "Que tipee solo los últimos dígitos y además indique si es M o H para saber por las dudas". The peón types the last digits of the caravana and picks Macho/Hembra; search by suffix + sex within their area. One match → show it to confirm; several → list only those; none → "No encontramos el ternero …123 en tu área"; sex mismatch → warn. Minimum 3 digits, confirmed by the user (L5).

## Tasks

| ID | Specs | Route | Status | Commit |
|---|---|---|---|---|
| T1 | S6 | inline | done: `utils/pagination.ts` (+6 tests, RED→GREEN) and `components/ui/Pagination.tsx` (`usePagination`, `Pagination`) | cd250274 |
| T2 | S6, S5 | delegated writer (parallel with T3-T6; disjoint surfaces) | done: HistorialClinico (all tiers), GuacheraReportes, RecriaAnimalList, ReadyToAdmitList, PenDetail, VetIngresos, partero "Mis Registros"; caravana nowrap + fluid size; `03201-` removed in ParteroDashboard | cd250274 |
| T3 | S1 | inline | done: `admin/data/transferReport.ts` (+7 tests); report and dashboard use real month figures; "Conectado", dead chart block, mock arrays, "Regenerar" removed; admin tables paginated | d46404f8 |
| T4 | S2 | inline | done: TratamientosHoyView and DailyTreatmentsCard removed (no real data behind them); real date in overview; "Refrescar" wired to reload; `03201-` and email fallback removed; transfer queue paginated | d46404f8 |
| T5 | S3, S4 | inline | done: `listView` rule (+4 tests); inbox and "Mis alertas" show "No pudimos cargar las alertas." with retry; Leche cards stack on mobile | a6f7d2a6, cd250274 |
| T6 | S7 | inline | done: `utils/calfLookup.ts` (+10 tests) and `components/ui/CalfLookup.tsx`; AlertForm and recría operator use it | a6f7d2a6 |

## Log

- L1 (2026-12-20) user: "Dale arranca" — approving step 1 as proposed: "sacar los datos inventados, los arreglos de Leche y de la caravana partida, la paginación y el número del ternero para los peones".
- L2 (2026-12-20) mapping: every area list is loaded whole and the same arrays feed counts, stats and charts (GuacheraOverview cage/pen counts, Litros totals, admin metrics, PenDetail by pen). Paging the server responses would break those, so S6 pages what is rendered with a shared component; true server paging needs count/summary endpoints and goes with R-07. GuacheraEtapas is not mounted anywhere (dead code). The peón calf lookup (S7) filters the area list the peón already loads (it carries caravana and sex), so no new endpoint is needed.
- L3 (2026-12-21) verification. Client: 187 tests, 186 pass; the failing one (`utils/mobileTratamientos.test.ts`, missing export `countTimelineEvents`) fails the same on the base commit e2420d62 and was not touched. `pnpm build` OK. Strict tsc: no new errors in touched files (removed 3 unused imports the change left behind; remaining ones in GuacheraEtapas, Overview, HistorialClinico predate the branch). Browser E2E (`e2e/e23.mjs`, profile dev,demo): 25/26 PASS — S1 admin without invented figures, S2 overview without fixed date/fake card, S3 failed load shows "No pudimos cargar las alertas." + retry, S4 Leche cards not clipped at 360, S5 caravana on one line at 360, S7 peón: numeric field, 3-digit minimum, sex required, confirm one match, sex mismatch, none found, alert sent; operator weighs via lookup. The one FAIL was a script mistake (typed "000", which no demo caravana ends with); the several-matches case is covered by the unit test. Pagination is hidden with the few demo calves (one page) and covered by unit tests. Risk: none (client-only; AlertCalf and GuacheraOverview props are internal).
- L4 next: user to confirm the 3-digit minimum (S7 assumption). Removed views "Tratamientos de hoy" had no real data source; a real one needs the clinical records in the server (D-08).
- L5 (2026-12-21) user: "Confirmo el minimo para buscar son 3 digitos" — S7 assumption confirmed; no code change (MIN_LOOKUP_DIGITS = 3).
