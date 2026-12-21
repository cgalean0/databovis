# Feature 017 — Mejora visual mobile: críticos de usabilidad y accesibilidad

| Campo | Valor |
|---|---|
| Estado | `especificada` |
| Depende de | 004, 005, 007, 008, 009 (vistas ya implementadas) |
| Bloquea | — |
| Requisitos | RNF-01 (responsive / móvil primero), RNF-02 (accesibilidad) |
| Rama sugerida | `feature/017-ui-mobile-polish` |

## Contexto

`RNF-01` exige que la interfaz opere en navegadores móviles para uso a campo. La implementación cumple en Pre-parto (diseñada mobile-first con `max-w-lg`) pero derivó en defectos que rompen el uso en celular, y no existe un layout de tablet: entre 768 y 1279px conviven la navegación móvil con tablas de escritorio.

Evidencia verificada en el árbol actual:

| # | Defecto | Ubicación |
|---|---|---|
| 1 | El shell pasa a sidebar en `1280px` pero el contenido pasa a cards en `768px`; entre 768 y 1279 se muestra burger + tablas de escritorio. No hay vista de tablet | `DashboardLayout.tsx:25,49,67`; `HistorialClinico.tsx:546` |
| 2 | Filas de acciones sin `flex-wrap` desbordan el ancho | `GuacheraOverview.tsx:41-66`; `GuacheraEtapas.tsx:59`; `GuacheraLitros.tsx:54`; `GuacheraReportes.tsx:66`; `AdminDashboard.tsx:518` |
| 3 | Modales hechos a mano sin altura máxima, sin scroll y sin semántica ni gestión de foco | `DeathFormModal.tsx:72-79`; `VetDetail.tsx:39-41`; `AdmissionDialog.tsx:115-120`; `ExitDialog.tsx:68-74`; `ClinicalEventModal.tsx:451-457` |
| 4 | Touch targets de ~28-32px, bajo el mínimo táctil de 44px | `ParteroDashboard.tsx:184,192`; `VetIngresos.tsx:83,89`; `GuacheraEtapas.tsx:211,224,236`; `RoleSwitcher.tsx:30` |
| 5 | `html lang="en"` con interfaz en español | `client/index.html:3` |
| 6 | Botones de solo icono sin `aria-label`; errores sin `role="alert"` | `VetDetail.tsx:99`; `AdminReport.tsx:67`; `PrePartoForm.tsx:221`; `AdminHealthPanel.tsx:44`; `AdmissionDialog.tsx:150` |

El defecto histórico del `aside` visible desde `662px` **no existe** en el árbol actual: se resolvió en `f2e452b6`.

Nota: el `<header>` de Administración oculto bajo `md` (`AdminDashboard.tsx:150`) **no es un defecto**: es una decisión confirmada de la feature 007 (`007-admin-salud-eficiencia-cria/spec.md:106`). Se conserva.

## Ventanas de referencia

Tres tiers, cada uno con layout propio. El mínimo soportado es **390x844** (iPhone 13).

| Tier | Ancho | Navegación | Contenido |
|---|---|---|---|
| Mobile | 390–767 | Burger + `Sheet` | Una columna, cards, acciones apiladas |
| Tablet | 768–1279 | Burger + `Sheet` (sin sidebar persistente) | Grillas de 2 columnas; tablas solo si entran sin scroll de página |
| Desktop | ≥1280 | Sidebar persistente | Tablas completas, grillas de 3+ columnas |

Regla: ninguna vista puede mostrar una tabla de escritorio mientras la navegación es de tipo móvil. Ese es el defecto #1.

## Alcance

Incluye:

- Layout de tablet explícito en el rango 768–1279px, separado de mobile y de desktop.
- Tablas de 7+ columnas de Admin en tablet: tabla compacta con scroll horizontal contenido en su propio contenedor.
- `flex-wrap` en las filas de acciones de encabezado de Guachera y Admin.
- Migración de todos los modales hechos a mano a `ui/dialog` (Radix): focus trap, cierre con Escape, restauración de foco, altura máxima y scroll interno.
- Touch targets de al menos 44px mediante una utilidad compartida.
- `lang="es"`; `aria-label` en botones de solo icono; `role="alert"` y `aria-live` en errores.
- Garantía de no solapamiento ni desborde desde 390x844.

No incluye:

- Rediseño visual: paleta, tipografía, espaciado global, nuevas pantallas.
- Cambios de backend, contrato de API o datos.
- Login y autorización reales.
- Rail de iconos en tablet.

## Decisiones

**D-001 — Tres tiers con tablet propio (390 / 768 / 1280).** Aprobada.
Mobile y tablet comparten burger; desktop conserva sidebar persistente en `xl`. El contenido deja de asumir escritorio entre 768 y 1279.
Alternativa descartada: breakpoint único en `md` (se pierde navegación lateral en tablet).
Alternativa descartada: rail de iconos de 72px en tablet (componente nuevo, más superficie de cambio).

**D-002 — Migrar los modales a `ui/dialog` con focus trap completo.** Aprobada.
Los cinco modales hechos a mano pasan al primitivo Radix ya instalado: focus trap, Escape, restauración de foco, `aria-modal` y `aria-labelledby` provistos por el primitivo. El estado abierto/cerrado y los formularios se conservan.
Alternativa descartada: solo agregar `max-h` y `role="dialog"` sin migrar (deuda de foco).

**D-003 — Touch targets con utilidad compartida.** Aprobada.
Clase utilitaria `min-h-11 min-w-11` (44px) en `styles/`, aplicada a los botones de acción.
Alternativa descartada: corregir botón por botón.

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | A 390x844, 768x1024 y 1280x800 cada vista usa el layout de su tier y no hay solapamiento ni desborde | Inspección en DevTools a los tres viewports; `document.body.scrollWidth === clientWidth` en cada uno |
| AC-02 | No existe ningún ancho en el que la navegación sea móvil y el contenido muestre tabla de escritorio | Recorrido de 390 a 1280px en pasos de 16px sobre Guachera y Admin |
| AC-03 | A 390x844 ninguna fila de acciones de encabezado desborda | Vistas de Guachera y Admin a 390x844 |
| AC-04 | Todo modal es operable a 390x844: título y botones de guardar/cancelar alcanzables con scroll interno | Abrir `DeathFormModal`, `PesoIngresoModal`, `AdmissionDialog`, `ExitDialog`, `ClinicalEventModal` |
| AC-05 | Los cinco modales usan `ui/dialog` y exponen `role="dialog"`, `aria-modal="true"` y nombre accesible | Inspección del DOM; no queda ningún modal hecho a mano |
| AC-06 | El foco queda atrapado dentro del modal, Escape lo cierra y el foco vuelve al disparador al cerrar | Recorrido con teclado: Tab cicla dentro del modal; Escape cierra; el foco retorna al botón que lo abrió |
| AC-07 | Todo botón de acción tiene al menos 44x44px de área táctil | Medición en DevTools en Pre-parto, Guachera, Clínica y Admin |
| AC-08 | Todo botón de solo icono tiene `aria-label` descriptivo | Inspección del DOM |
| AC-09 | Los mensajes de error se anuncian como alerta | `role="alert"` presente; árbol de accesibilidad del navegador |
| AC-10 | El documento declara `lang="es"` | Inspección de `client/index.html` |
| AC-11 | El build del frontend pasa | `pnpm build` en `client/` |
| AC-12 | Sin regresiones: alta, baja, traslado y egreso siguen funcionando | Recorrido manual de los cinco pasos del roadmap |
| AC-13 | Las tablas de 7+ columnas de Admin en tablet (768–1279) se muestran como tabla compacta con scroll horizontal dentro de su contenedor | Inspección a 768x1024: el scroll ocurre en el contenedor de la tabla, no en la página |

## Contrato de API

No aplica. Feature exclusivamente de frontend.

## Modelo de datos

No aplica.

## Restricciones no funcionales

- **Responsive (RNF-01):** mínimo soportado 390x844. Sin scroll horizontal de página en ningún tier. Tablet 768–1279 tiene layout propio.
- **Accesibilidad (RNF-02):** foco atrapado y restaurado, nombre accesible, área táctil y anuncio de errores según AC-05 a AC-10. No se introducen componentes nuevos: se usan los primitivos Radix ya instalados.
- **Auditoría (RNF-02):** no aplica, no hay mutaciones de dominio.
- **Idempotencia/offline (RNF-03):** no aplica.
- **Sin dependencias nuevas.** `@radix-ui/react-dialog` y `vaul` ya están en `client/package.json`.

## Preguntas abiertas

Ninguna. Decisiones D-001, D-002 y D-003 aprobadas; tablas de 7+ columnas de Admin en tablet: tabla compacta con scroll contenido (AC-13).

## Referencias

- `spec/constitution/tech-stack.md` — sección Arquitectura frontend (desactualizada: afirma que no existe capa de API).
- `spec/product/proposal.md:228` — RNF-01.
- `spec/features/009-vet-animales-y-protocolos/spec.md:120` — riesgo de overflow ya registrado.
- `spec/features/007-admin-salud-eficiencia-cria/spec.md:105-106` — header de Admin oculto bajo `md`.
- `client/src/app/components/DashboardLayout.tsx` — shell compartido de navegación.
- `client/src/app/components/ui/dialog.tsx` — primitivo destino de la migración.
