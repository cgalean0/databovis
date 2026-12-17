# Tasks — Feature 007: Admin: indicadores de salud y eficiencia de cría

> Actualizar a medida que se completan. Una tarea sin evidencia no está hecha.

## 0. Decisiones y spec

- [x] Actualizar `spec.md` con causa de muerte estructurada + detalle condicional y dos dimensiones de etapa de muerte.
- [x] Crear `plan.md` y `tasks.md` con implementación dividida en Bloque 1 (Backend + Modal) y Bloque 2 (Admin Front).

## 1. Base de datos (Bloque 1)

- [x] Crear migración `V4__calf_death_category.sql` (`death_category` + `death_detail`).

## 2. Backend (Bloque 1)

- [x] Crear enum `DeathCategory`.
- [x] Actualizar `Calf`, `DeathRequest`, `CalfResponse`, `CalfMapper`, `CalfServiceImpl` y `DemoDataSeeder`.
- [x] Actualizar `CalfServiceTest` y `CalfControllerIntegrationTest` y verificar `./mvnw test`.

## 3. Contrato HTTP y Modal de baja (Bloque 1)

- [x] Actualizar `client/src/types/ternero.ts` y `client/src/api/calves.ts`.
- [x] Actualizar `client/src/modules/preparto/components/DeathFormModal.tsx` y `client/src/app/App.tsx`.

## 4. Frontend Admin (Bloque 2)

- [x] Actualizar `client/src/api/adapters.ts`.
- [x] Crear `client/src/utils/adminMetrics.ts` y `client/src/utils/adminMetrics.test.ts` (con `node --test` verde).
- [x] Crear `client/src/modules/admin/hooks/useAdminHealthData.ts`.
- [x] Crear `AdminHealthCharts.tsx`, `AdminHealthGeneral.tsx`, `AdminHealthStages.tsx` y `AdminHealthPanel.tsx`.
- [x] Integrar en `client/src/modules/admin/views/AdminDashboard.tsx` y reemplazar los gráficos fijos.

- [x] Retirar las cinco tarjetas de resumen y las dos listas de últimos ingresos de Administración. Verificación: búsqueda sin coincidencias, pruebas de métricas y compilación con Vite.

- [x] Ocultar el encabezado de Administración en móvil. Estilo verificado en Chromium: oculto a 390 px y visible a 1440 px.

- [x] Incorporar menú lateral desplegable en móvil y tablet. Chromium con datos simulados: navegación y Escape a 320, 390, 820 y 1024 px; cierre al ampliar y navegación fija a 1440 px.

- [x] Compartir DashboardLayout entre Administración y Veterinaria sin añadir menú a Partero. Chromium con datos simulados: navegación veterinaria a 390, 820, 1024 y 1440 px, opciones deshabilitadas y regresión de Administración.

- [x] Sustituir Morbilidad en la vista general por Muertes por causa, con cantidad y porcentaje sobre todas las muertes del período, incluidas las no clasificadas. Verificación: 24 pruebas, compilación con Vite y Chromium con datos simulados a 320, 390 y 1440 px.

## 5. Cierre

- [ ] Verificar `pnpm build` / `vite build`, tests backend/frontend y recorrido manual (`dev,demo`) incluyendo viewport móvil.
- [ ] Actualizar estado en `spec/constitution/roadmap.md` y `spec.md` al abrir PR.
