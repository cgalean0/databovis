# Tasks — Feature 017: Mejora visual mobile (críticos + accesibilidad)

> Actualizar a medida que se completan. Una tarea sin evidencia no está hecha.

## 0. Decisiones

- [x] D-001: tres tiers (390 / 768 / 1280), tablet con burger y sin sidebar persistente.
- [x] D-002: migrar los cinco modales a `ui/dialog` (Radix) con focus trap completo.
- [x] D-003: utilidad compartida `tap-target` (44px).
- [x] Tablas de 7+ columnas de Admin en tablet: tabla compacta con scroll contenido (AC-13).

## 1. Tiers responsive (PR 1)

- [x] Crear `client/src/hooks/useViewportTier.ts` (`mobile` < 768, `tablet` 768-1279, `desktop` >= 1280) con `matchMedia`, listener y cleanup.
- [x] `DashboardLayout.tsx`: reemplazar el `matchMedia` local por `useViewportTier()`; sidebar persistente solo en `desktop`, burger + Sheet en `mobile` y `tablet`.
- [x] `AdminDashboard.tsx:150`: sin cambios en visibilidad. El header oculto bajo `md` es decision de la feature 007 (`007-admin-salud-eficiencia-cria/spec.md:106`) y se conserva.
- [x] `HistorialClinico.tsx:546-560`: eliminar `useIsMobile` local y usar `useViewportTier()`.
- [x] Admin en tablet: las tres tablas ya tienen `overflow-x-auto` en su contenedor (`AdminDashboard.tsx:451,554,650`); sin cambios.

## 2. Encabezados (PR 1)

- [x] `flex-wrap` en la fila de acciones de `GuacheraOverview.tsx:41` (+ grupo de acciones `:46`).
- [x] `flex-wrap` en `GuacheraEtapas.tsx:59`, `GuacheraLitros.tsx:54`, `GuacheraReportes.tsx:66`.
- [x] `flex-wrap` en `AdminDashboard.tsx:518`.

## 3. Touch targets (PR 1)

- [x] Definir `@utility tap-target` en `client/src/styles/tailwind.css` con `@apply min-h-11 min-w-11 inline-flex items-center justify-center` (el cuerpo literal del plan no es CSS valido en Tailwind v4).
- [x] Aplicar `tap-target` a botones de accion y de cierre en `ParteroDashboard.tsx:184,192`, `VetIngresos.tsx:83,89`, `GuacheraEtapas.tsx:211,224,236`, `AdminDashboard.tsx:577` y `RoleSwitcher.tsx:30`.

## 4. Accesibilidad (PR 1)

- [x] `client/index.html:3`: `lang="en"` -> `lang="es"`.
- [x] `aria-label` en botones de solo icono: `VetDetail.tsx:99` y `AdminReport.tsx:67`. Los botones con texto visible no llevan `aria-label` (label-in-name).
- [x] `role="alert"` y `aria-live="assertive"` en errores de `PrePartoForm.tsx:221`, `AdminHealthPanel.tsx:44`, `AdmissionDialog.tsx:150`.

## 5. Modales a `ui/dialog` (PR 2)

- [x] `DeathFormModal.tsx`: migrar a `Dialog` + `DialogContent` + `DialogHeader` + `DialogTitle`; conservar validaciones y `onConfirm`; cierre bloqueado mientras `saving`.
- [x] `VetDetail.tsx:39-60` (`PesoIngresoModal`): migrar a `Dialog`; conservar el campo de peso opcional.
- [x] `AdmissionDialog.tsx`: migrar a `Dialog`; conservar `submitting`, `detailLoading`, `submitError`; bloquear cierre con `onOpenChange` mientras `submitting`.
- [x] `ExitDialog.tsx`: migrar a `Dialog`; conservar motivo y validaciones.
- [x] `ClinicalEventModal.tsx`: migrar a `Dialog`; conservar body con scroll y pestañas.
- [x] Aplicar `max-h-[90vh] overflow-y-auto` a los cinco `DialogContent`.
- [x] `ui/dialog.tsx:68`: `sr-only` "Close" -> "Cerrar".
- [x] Verificar que ninguno conserve `fixed inset-0` propio (grep sin coincidencias).

## 6. Tests y verificación

- [x] `cd client && pnpm build` verde (verificado 2026-12-17: `✓ built in 4.96s`, solo warning preexistente de chunk > 500 kB).
- [ ] AC-01: 390x844, 768x1024, 1280x800 sin solapamiento ni desborde (`document.body.scrollWidth === clientWidth`).
- [ ] AC-02: barrido 390-1280 en pasos de 16px sobre Guachera y Admin, sin navegación móvil + tabla de escritorio.
- [ ] AC-03: encabezados sin desborde a 390x844.
- [ ] AC-04: los cinco modales operables a 390x844 con scroll interno.
- [x] AC-05: los cinco modales usan `ui/dialog`; sin modales hechos a mano (verificado en codigo: sin `fixed inset-0`).
- [ ] AC-06: teclado en los cinco modales: Tab cicla, Escape cierra, foco vuelve al disparador.
- [ ] AC-07: área táctil >= 44x44px en botones de acción.
- [ ] AC-08: todo botón de solo icono con `aria-label`.
- [ ] AC-09: errores con `role="alert"` en el árbol de accesibilidad.
- [ ] AC-10: `lang="es"` en `client/index.html`.
- [ ] AC-11: build verde.
- [ ] AC-12: recorrido manual de los cinco pasos del roadmap.
- [ ] AC-13: tabla compacta de Admin en tablet con scroll contenido.

## 7. Cierre

- [ ] Actualizar estado de la feature a `en revisión` al abrir PR 1 y `hecha` al mergear PR 2 en `roadmap.md`.
- [ ] Registrar evidencia (build + capturas/mediciones) en el PR.
