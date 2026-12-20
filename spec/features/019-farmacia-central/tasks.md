# Tasks — Feature 019: Farmacia central

> Actualizar a medida que se completan. Una tarea sin evidencia no está hecha.

## 0. Decisiones

- [x] D-01..D-09 cerradas con el usuario (2026-12-20).

## 1. Base de datos

- No aplica.

## 2. Backend

- No aplica.

## 3. Frontend

- [ ] U1 — Dominio: tipos, reglas de productos, movimientos, ingresos, pedidos, faltantes y CSV.
- [ ] U2 — Puerto `PharmacyRepository`, adaptador `localStorage`, seed, provider, rol `ENCARGADO_FARMACIA` y vista `farmacia-dashboard`.
- [ ] U3 — Back-office: productos (alta, edición, activar), ingreso de compras, ajustes, movimientos.
- [ ] U4 — Documento de faltantes: armado, registro, PDF imprimible y CSV.
- [ ] U5 — Vet: catálogo, carrito con área destino, mis pedidos, cancelar.
- [ ] U6 — Farmacia: bandeja de pedidos, preparar, entrega parcial, listo, retirado, rechazar.

## 4. Tests

- [ ] Reglas R-01..R-19 cubiertas con `node --test`.
- [ ] Recorrido manual AC-01..AC-12 en mobile, tablet y desktop.

## 5. Cierre

- [ ] `pnpm build` OK.
- [ ] Spec en estado `implementada`.
