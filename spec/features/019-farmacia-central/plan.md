# Plan — Feature 019: Farmacia central

## Enfoque

Módulo de frontend `client/src/modules/farmacia/` en tres capas: reglas de dominio puras y testeadas, un puerto `PharmacyRepository` con operaciones asíncronas por caso de uso, y un adaptador `localStorage` que aplica las reglas y persiste. Las vistas solo hablan con el puerto a través de un provider de React, así que conectar el backend es escribir un `HttpPharmacyRepository`.

## Cambios por capa

### Backend

No aplica. El módulo `server/.../inventory` existente no se usa ni se toca.

### Frontend

- `domain/types.ts`: tipos con forma de DTO (ids string, fechas ISO, actor en cada registro).
- `domain/rules.ts`: comandos puros `(state, input, actor, ctx) => state`; `ctx` inyecta fecha e ids para tests deterministas. Errores como `PharmacyError` con mensaje para mostrar.
- `domain/shortages.ts`: cálculo de faltantes y CSV del documento.
- `ports/PharmacyRepository.ts`: interfaz por caso de uso.
- `adapters/localStoragePharmacyRepository.ts` + `data/seed.ts`.
- `hooks/PharmacyProvider.tsx`: contexto con estado y acciones; resincroniza con el evento `storage` (dos pestañas del mismo navegador).
- Vistas de farmacia: resumen, productos, ingresos, movimientos, faltantes, pedidos.
- Vistas del vet: catálogo para pedir, carrito con área, mis pedidos.
- Roles: `Rol` + `ENCARGADO_FARMACIA`, `View` + `farmacia-dashboard`, usuario seed, `ROLE_TO_VIEW`.

### Base de datos

No aplica.

## Tests

- `node --test` sobre `domain/*.test.ts`: cada regla R-01..R-19 con su caso feliz y sus rechazos (máquina de estados, stock no negativo, entrega parcial, faltantes, CSV).
- Manual en mobile, tablet y desktop del circuito vet → farmacia.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| `localStorage` no comparte entre dispositivos | Demo en un navegador cambiando de rol; sync entre pestañas con `storage`. |
| Sin `tsc` en el build, un `Record<Rol, …>` incompleto no falla | Buscar con grep todos los usos de `Rol` al agregar el rol. |
| Excel en español abre mal el CSV | Separador `;` + BOM UTF-8. |
| La rama sale de `feature/mobileUI` sin mergear | El usuario rebasea sobre `dev` cuando entre mobileUI. |

## Alternativas consideradas

- Backend real reutilizando `inventory`: descartado para el MVP (D-02).
- Persistir el estado entero con `load/save`: descartado; el puerto por caso de uso es lo que mapea a endpoints.
- Librería de PDF: descartada; `window.print()` con CSS de impresión.

## Orden de implementación

1. U1 — Dominio, reglas y tests.
2. U2 — Puerto, adaptador, seed, provider, rol y vista.
3. U3 — Back-office: productos, ingresos, ajustes, movimientos.
4. U4 — Documento de faltantes (PDF y CSV).
5. U5 — Vet: carrito y mis pedidos.
6. U6 — Farmacia: bandeja de pedidos.

## Verificación

```bash
cd client
node --test src/modules/farmacia/domain/*.test.ts
pnpm build
pnpm dev   # recorrer el circuito en mobile, tablet y desktop
```
