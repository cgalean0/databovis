# Mejoras de UI — paso 1

Objective: step 1 of `docs/mejoras-ui-pendientes.md` (fake data out, alert error state, Leche cards, caravana wrap, paginated animal lists, peón calf lookup by last digits + sex).
Branch: `feature/023-mejoras-ui-paso1` (from `feature/022-alertas-peones`). Delivery: ask-on-risk. Runners: client `pnpm test` (node --test), server `./mvnw -q -o test`.

## Specs

- **S1 (D-01, D-02):** remove or mark as example every invented figure in admin: "Reporte de Traspaso" (`AdminReport.tsx`), fixed metrics in the admin dashboard (average time 45 days, mortality 2.2 %, colostrum 71 %), the always-green "Conectado" indicator, and the dead `{false && …}` chart block. Real figures where the data already exists; otherwise the block is hidden or labeled "Datos de ejemplo" and the PDF download is blocked.
- **S2 (D-03, D-04):** guachera "Tratamientos de hoy" must not show the `INITIAL_GROUPS` mock to vets; fixed dates and field names ("Vie 18 dic", "La Mascota"), the `03201-` prefix and the `veterinario@campo.com` fallback are derived from real data or removed.
- **S3 (D-07):** the alert inbox and the peón's alert list distinguish "the load failed" from "no alerts": show "No pudimos cargar las alertas" with a retry, never the empty state, when the first load failed.
- **S4 (V-01):** at 360 px the three Leche summary cards (Hembras, Machos, Total) are not clipped.
- **S5 (V-02):** at 360 px the caravana in animal cards (Animales, partero "Mis Registros") stays on one line.
- **S6 (U-01):** user verbatim: "todas las tablas que listen los animales deben ser paginadas, no se deben mostrar todos por cantidad". Every list/table of animals is paginated with a shared pagination component ("Mostrando 1–20 de 143"); paging is done by the server where the list comes from the server.
- **S7 (U-02):** user verbatim: "en los peones, debe ser un campo para ingresar el número del ternero, mas no buscarlo el a mano." and "Que tipee solo los últimos dígitos y además indique si es M o H para saber por las dudas". The peón types the last digits of the caravana and picks Macho/Hembra; search by suffix + sex within their area. One match → show it to confirm; several → list only those; none → "No encontramos el ternero …123 en tu área"; sex mismatch → warn. Assumption (proposed to the user, not yet confirmed): minimum 3 digits.

## Tasks

(filled after mapping)

## Log

- L1 (2026-12-20) user: "Dale arranca" — approving step 1 as proposed: "sacar los datos inventados, los arreglos de Leche y de la caravana partida, la paginación y el número del ternero para los peones".
