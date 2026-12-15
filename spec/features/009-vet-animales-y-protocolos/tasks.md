# Tasks — Feature 009: Vet: Animales y protocolos terapéuticos

> Actualizar a medida que se completan. Una tarea sin evidencia no está hecha.

## 0. Decisiones

- [x] Aprobar `spec.md` (revisión y cierre de preguntas abiertas D-006 y D-007).
  - Evidencia: respuestas registradas en `spec.md` (`localStorage` para persistencia local y ejemplo precargado de protocolo) y formalizadas en D-006 y D-007.
- [x] Completar `plan.md`.
  - Evidencia: `spec/features/009-vet-animales-y-protocolos/plan.md` completo con arquitectura, flujo, archivos, riesgos y orden en 2 unidades revisables.

## Review Workload Forecast

- **PR / Unidad 1 (limpieza de `GuacheraOverview`, menú `Animales`, store `localStorage`, tabla filtrable, fila desplegable, edición animal y `Egresar`/`Registrar muerte`):** ~320–380 líneas netas entre archivos tocados.
- **PR / Unidad 2 (`ProtocolosModal`, `ClinicalEventModal` con aplicación por patología y edición de eventos clínicos, pasada SVG y responsive 360 px):** ~300–380 líneas.
- Ambas unidades dejan `pnpm build` verde y respetan el límite de ~400 líneas de `spec/WORKFLOW.md`.

## 1. Base de datos

- No aplica (sin migraciones ni cambios en `server/`).

## 2. Backend

- No aplica (se reutilizan `GET /api/v1/calves/{id}`, `POST /api/v1/calves/{id}/exit` y `POST /api/v1/calves/{id}/death`).

## 3. Frontend — Unidad 1 (Limpieza, navegación y tabla Animales con acciones backend)

- [x] Extender `client/src/app/data/clinicalTypes.ts` con `PrioridadClinica`, `ProtocoloMedicamento`, `ProtocoloSanitario`, `AnimalLocalEdits` y campos `patologia?`, `protocoloId?`, `prioridad?` en `TratamientoRecord`.
  - Evidencia: tipos creados; `AnimalLocalEdits` incluye auditoría local (`responsable`, `fechaActualizacion`).
- [x] Crear `client/src/modules/guachera/hooks/useClinicalLocalStore.ts` con lectura/escritura segura en `localStorage` (`clinica`, `protocolos` con ejemplo precargado de `Neumonía`, y `animalEdits`).
  - Evidencia: validación estructural de mapas/arrays, seed de Neumonía y helpers `readAnimalEdits`/`mergeAnimalEdits`.
- [x] Eliminar la tabla `Lista de Animales`, sus filtros y `ExitDialog` de `client/src/modules/guachera/views/GuacheraOverview.tsx`, conservando tarjetas de capacidad, alertas, `GuacheraTransferQueue` y vistas `Por Etapa` / `Por Semana`.
  - Evidencia: tabla y `ExitDialog` eliminados; import muerto `STAGE_META` limpiado.
- [x] Renombrar **Historial Clínico** a **Animales** en `client/src/app/views/VetDashboard.tsx` (sidebar y encabezado) y pasar props de egreso, muerte y `setServerTerneros` a `HistorialClinico`.
  - Evidencia: menú/encabezado **Animales**; props `overviewFilter*` y `userEmail` eliminadas; navegación móvil agregada para 360 px.
- [x] Refactorizar `client/src/modules/guachera/components/HistorialClinico.tsx` con búsqueda (`caravana`, `botonIdentificatorio`, `senasaId`, `vacaMadre`), filtros (`etapa`, `sexo`, `estado`) y fila desplegable en desktop/móvil.
  - Evidencia: búsqueda/filtros, fila desplegable accesible por teclado y render exclusivo desktop/móvil.
- [x] Crear `client/src/modules/guachera/components/AnimalExpandedDetail.tsx` con resumen relevante, **Egresar** (`ExitDialog`), **Registrar muerte** (`onRequestDeath` + `isBackendId`), edición local de `caravana`/`botonIdentificatorio`/`vacaMadre`/`peso`/`etapaActual` (`senasaId` solo lectura) y vista de últimos eventos.
  - Evidencia: detalle desplegado con acciones backend, edición local auditada y pestañas clínicas.

## 4. Frontend — Unidad 2 (Protocolos terapéuticos y carga/edición clínica)

- [x] Crear `client/src/modules/guachera/components/ProtocolosModal.tsx` para listar, crear, editar y eliminar protocolos asociados a una patología y sus medicamentos.
  - Evidencia: CRUD de protocolos; estado del formulario se resetea al cerrar/reabrir.
- [x] Crear `client/src/modules/guachera/components/ClinicalEventModal.tsx` con alta de tratamiento individual o por protocolo (precargando todos los medicamentos de la enfermedad elegida), vacuna, pesaje y evaluación, más modo de edición de registros clínicos existentes.
  - Evidencia: alta/edición de los 4 tipos; validación de fechas vacías/inválidas y frecuencia libre editable.
- [x] Conectar la edición de tratamientos/eventos y la actualización de resultado/fecha fin/observaciones en `AnimalExpandedDetail.tsx` y `HistorialClinico.tsx`.
  - Evidencia: edición de tratamientos, vacunas, pesajes y evaluaciones desde pestañas; cierre de modal limpia el target.
- [ ] Reemplazar íconos emoji por `lucide-react` y verificar diseño responsive en 360 px y 1280 px.
  - Evidencia parcial: sin emojis y responsive implementado en código (nav móvil y render exclusivo desktop/móvil); falta verificación visual manual 360/1280.

## 5. Verificación y Cierre

- [x] Ejecutar `cd client && pnpm build` y registrar salida sin errores.
  - Evidencia: `vite build` OK (2258 módulos, 4.79s; solo warning de chunk >500 kB).
- [x] Ejecutar `cd server && ./mvnw test` y confirmar suite verde sin cambios en `server/`.
  - Evidencia: 56 tests, 0 failures, 0 errors (`./mvnw test`, reportes surefire actualizados 2026-12-15 17:36).
- [ ] Probar flujo manual con `SPRING_PROFILES_ACTIVE=dev,demo`: limpieza de `GuacheraOverview`, menú **Animales**, despliegue por fila, **Egresar** (`200` y `409`), **Registrar muerte**, edición de animal en `localStorage`, protocolo de *Neumonía* y vista responsive 360 px.
- [ ] Actualizar estado de `009` en `spec/constitution/roadmap.md` a `en revisión` / `hecha` al abrir y mergear PRs.
