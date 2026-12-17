# Plan — Feature 017: Mejora visual mobile (críticos + accesibilidad)

## Enfoque

Un contrato responsive único de tres tiers (`mobile` < 768, `tablet` 768–1279, `desktop` ≥ 1280) expuesto por un hook `useViewportTier()`, que reemplaza las dos verdades actuales (`matchMedia(80rem)` en el shell y `useIsMobile(768)` en HistorialClinico). Todo lo demás son correcciones acotadas: `flex-wrap` en encabezados, utilidad compartida de 44px, arreglos de accesibilidad y, en el segundo PR, la migración de los cinco modales hechos a mano a `ui/dialog` (Radix, ya instalado).

Entrega en **dos PRs encadenados** (~250-320 y ~300-380 líneas) para respetar el límite de ~400 líneas por PR.

## Cambios por capa

### Backend

Sin cambios.

### Frontend

**PR 1 — Tiers, encabezados, touch targets y accesibilidad**

- Nuevo `client/src/hooks/useViewportTier.ts`: devuelve `'mobile' | 'tablet' | 'desktop'` con `matchMedia` en 768 y 1280, con listener y cleanup. Única fuente de verdad de los tiers.
- `DashboardLayout.tsx`: el sidebar persistente y el burger se rigen por el tier (`desktop` → sidebar; `mobile`/`tablet` → burger + Sheet). Se elimina el `matchMedia` local (`:24-31`) y se reemplaza por el hook.
- `AdminDashboard.tsx:150`: sin cambios. El `<header>` oculto bajo `md` es decisión de la feature 007 y se conserva; solo se agrega `flex-wrap` para que no desborde.
- `HistorialClinico.tsx:546-560`: se elimina el `useIsMobile` local; la conmutación tabla/cards usa `useViewportTier()`.
- Tablas de 7+ columnas de Admin en tablet: se mantiene la tabla, con scroll horizontal contenido en su contenedor (`overflow-x-auto`) y `whitespace-nowrap`; en mobile ya son cards. Ver AC-13.
- `flex-wrap` en las filas de acción de encabezado: `GuacheraOverview.tsx:41-66`, `GuacheraEtapas.tsx:59-70`, `GuacheraLitros.tsx:54-65`, `GuacheraReportes.tsx:66-77`, `AdminDashboard.tsx:518`.
- Utilidad de touch target en `client/src/styles/tailwind.css`: `@utility tap-target { min-h-11 min-w-11 inline-flex items-center justify-center; }`. Se aplica a los botones de acción y de cierre en Pre-parto, Guachera, Clínica, Admin y `RoleSwitcher.tsx:30`.
- `client/index.html:3`: `lang="en"` → `lang="es"`.
- `aria-label` en botones de solo icono: `VetDetail.tsx:99` (volver), `AdminReport.tsx:67` (volver). Los botones con texto visible no llevan `aria-label` para no romper label-in-name.
- `role="alert"` y `aria-live="assertive"` en mensajes de error: `PrePartoForm.tsx:221`, `AdminHealthPanel.tsx:44`, `AdmissionDialog.tsx:150`.

**PR 2 — Migración de modales a `ui/dialog`**

- `DeathFormModal.tsx` (`modules/preparto/components/`): reemplazar el `div` fijo por `Dialog` + `DialogContent` + `DialogHeader` + `DialogTitle`. Conservar `onConfirm`, validaciones y campos.
- `VetDetail.tsx:39-60` (`PesoIngresoModal`): idem, `DialogTitle` "Ingresar a Guachera".
- `AdmissionDialog.tsx`: idem; conservar `submitting`, `detailLoading`, `submitError` y el bloqueo de cierre mientras envía (`onOpenChange` que ignora el cierre si `submitting`).
- `ExitDialog.tsx`: idem.
- `ClinicalEventModal.tsx`: idem; conservar el body con scroll y las pestañas.
- `DialogContent` recibe `max-h-[90vh] overflow-y-auto` en los cinco; el primitivo aporta `role="dialog"`, `aria-modal`, focus trap, Escape y restauración de foco.
- Nota de implementación: los padres renderizan los cinco modales de forma condicional y sin `DialogTrigger`, así que la restauración de foco del primitivo no tiene `triggerRef`. Cada modal captura `document.activeElement` en `onOpenAutoFocus` y lo restaura en `onCloseAutoFocus`.
- `ui/dialog.tsx:68`: `sr-only` "Close" → "Cerrar".
- Ninguno de los modales debe quedar con `fixed inset-0` propio.

### Base de datos

Sin cambios.

## Archivos afectados

| Archivo | Acción |
|---|---|
| `client/src/hooks/useViewportTier.ts` | Crear |
| `client/src/app/components/DashboardLayout.tsx` | Modificar (tiers) |
| `client/src/modules/admin/views/AdminDashboard.tsx` | Modificar (header, wrap) |
| `client/src/modules/guachera/components/HistorialClinico.tsx` | Modificar (tier) |
| `client/src/modules/guachera/views/GuacheraOverview.tsx` | Modificar (wrap) |
| `client/src/modules/guachera/views/GuacheraEtapas.tsx` | Modificar (wrap, targets) |
| `client/src/modules/guachera/views/GuacheraLitros.tsx` | Modificar (wrap) |
| `client/src/modules/guachera/views/GuacheraReportes.tsx` | Modificar (wrap) |
| `client/src/modules/preparto/views/ParteroDashboard.tsx` | Modificar (targets, aria) |
| `client/src/modules/preparto/views/VetIngresos.tsx` | Modificar (targets, aria) |
| `client/src/modules/preparto/components/PrePartoForm.tsx` | Modificar (role=alert) |
| `client/src/modules/preparto/views/VetDetail.tsx` | Modificar (aria, modal) |
| `client/src/modules/preparto/components/DeathFormModal.tsx` | Modificar (migrar a Dialog) |
| `client/src/modules/guachera/components/AdmissionDialog.tsx` | Modificar (migrar a Dialog, role=alert) |
| `client/src/modules/guachera/components/ExitDialog.tsx` | Modificar (migrar a Dialog) |
| `client/src/modules/guachera/components/ClinicalEventModal.tsx` | Modificar (migrar a Dialog) |
| `client/src/app/components/RoleSwitcher.tsx` | Modificar (targets) |
| `client/src/app/components/ui/dialog.tsx` | Modificar (texto de cierre) |
| `client/src/styles/tailwind.css` | Modificar (utilidad tap-target) |
| `client/index.html` | Modificar (lang) |

## Tests

El repo no tiene runner de tests de frontend; la verificación es build + recorrido manual en DevTools. Cada AC del spec se verifica según su columna de verificación.

- `pnpm build` en `client/`.
- Recorrido manual en 390x844, 768x1024 y 1280x800 (AC-01).
- Barrido de 390 a 1280 en pasos de 16px sobre Guachera y Admin (AC-02).
- Recorrido con teclado de los cinco modales: Tab cicla, Escape cierra, foco vuelve al disparador (AC-06).
- Medición de área táctil en DevTools (AC-07).
- Recorrido de los cinco pasos del roadmap (AC-12).

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Cambiar el breakpoint del shell a 768 altera la navegación en tablet y puede romper layouts que asumían sidebar | El hook centraliza el criterio; se recorre 390-1280 en pasos de 16px (AC-02) |
| Migrar cinco modales con estado propio (`submitting`, `detailLoading`, `submitError`) puede romper el flujo de envío | Conservar estado y callbacks sin cambios; bloquear el cierre con `onOpenChange` mientras `submitting`; recorrido manual de alta, baja, egreso y evento clínico |
| El foco de Radix al montar puede saltar al primer campo o al botón de cierre | Verificar con teclado en cada modal; `DialogContent` acepta `onOpenAutoFocus` si hace falta |
| Aplicar `tap-target` a botones en contenedores ajustados puede forzar desborde a 390px | Verificar AC-01 y AC-03 en cada vista tocada; el `flex-wrap` del encabezado acompaña |
| `@utility` de Tailwind v4 no reconocido según la versión instalada | Verificar con `pnpm build`; si falla, definir la clase en `styles/globals.css` con `@layer utilities` |

## Alternativas consideradas

- **Breakpoint único en `md`** — descartada: se pierde la navegación lateral en tablet.
- **Rail de iconos en tablet** — descartada: componente nuevo, más superficie de cambio.
- **Solo `max-h` + `role="dialog"` sin migrar a Radix** — descartada: deja la deuda de focus trap.
- **Corregir touch targets botón por botón** — descartada: más superficie y probable inconsistencia.

## Orden de implementación

1. Hook `useViewportTier` y su integración en `DashboardLayout`, `AdminDashboard` y `HistorialClinico`.
2. `flex-wrap` en encabezados.
3. Utilidad `tap-target` y aplicación a botones de acción.
4. `lang="es"`, `aria-label`, `role="alert"`.
5. PR 1: build + recorrido de AC-01 a AC-03, AC-07 a AC-12.
6. Migración de `DeathFormModal` y `PesoIngresoModal`.
7. Migración de `AdmissionDialog`, `ExitDialog` y `ClinicalEventModal`.
8. PR 2: build + recorrido de AC-04 a AC-06 y AC-12.

## Verificación

```bash
cd client && pnpm build
```

Prueba manual en DevTools:
- 390x844 (iPhone 13), 768x1024 (tablet), 1280x800 (desktop).
- Barrido 390 → 1280 en pasos de 16px sobre Guachera y Admin.
- Teclado en los cinco modales: Tab, Escape, retorno de foco.
- Recorrido completo de los cinco pasos del roadmap.
