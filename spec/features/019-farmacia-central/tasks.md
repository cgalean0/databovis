# Tasks — Feature 019: Farmacia central

> Actualizar a medida que se completan. Una tarea sin evidencia no está hecha.

## 0. Decisiones

- [x] D-01..D-09 cerradas con el usuario (2026-12-20).

## 1. Base de datos

- No aplica.

## 2. Backend

- No aplica.

## 3. Frontend

- [x] U1 — Dominio: tipos, reglas de productos, movimientos, ingresos, pedidos, faltantes y CSV.
- [x] U2 — Puerto `PharmacyRepository`, adaptador `localStorage`, seed, provider, rol `ENCARGADO_FARMACIA` y vista `farmacia-dashboard`.
- [x] U3 — Back-office: productos (alta, edición, activar), ingreso de compras, ajustes, movimientos.
- [x] U4 — Documento de faltantes: armado, registro, PDF imprimible y CSV.
- [x] U5 — Vet: catálogo, carrito con área destino, mis pedidos, cancelar.
- [x] U6 — Farmacia: bandeja de pedidos, preparar, entrega parcial, listo, retirado, rechazar.

## 4. Tests

- [x] Reglas R-01..R-19 cubiertas con `node --test` (31 tests: dominio, CSV, adaptador y seed).
- [x] Recorrido E2E en Chrome headless (mobile, tablet y desktop): 15/15. Falta probar a mano el diálogo de impresión a PDF y la descarga del CSV.

## 5. Cierre

- [x] `pnpm build` OK.
- [x] Spec en estado `implementada`.
