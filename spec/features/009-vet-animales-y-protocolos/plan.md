# Plan — Feature 009: Vet: Animales y protocolos terapéuticos

## Enfoque

Reorganizar el módulo veterinario exclusivamente en frontend (sin tocar `server/`): eliminar la tabla `Lista de Animales` de `GuacheraOverview.tsx`, renombrar **Historial Clínico** a **Animales** en `VetDashboard.tsx` y transformar `HistorialClinico.tsx` en una tabla filtrable con despliegue por clic en fila. Se mantienen conectados al backend existente **Egresar** (`POST /api/v1/calves/{id}/exit`) y **Registrar muerte** (`POST /api/v1/calves/{id}/death`), mientras que la edición de atributos del animal, los registros clínicos y las plantillas de protocolos por patología (con **Neumonía** precargada como ejemplo) persisten en `localStorage` mediante un hook dedicado.

## Cambios por capa

### Backend

Sin cambios. Se reutilizan sin alteraciones los endpoints existentes de `CalfController`:

- `GET /api/v1/calves/{id}` (readiness de egreso en `useGuacheraState`).
- `POST /api/v1/calves/{id}/exit` (`Egresar` vía `onExit` + `ExitDialog`).
- `POST /api/v1/calves/{id}/death` (`Registrar muerte` vía `onRequestDeath` + `DeathFormModal`).

`./mvnw test` debe permanecer verde sin modificaciones en `server/`.

### Frontend

```text
client/src/
├── app/
│   ├── App.tsx                                    # Limpiar props huérfanas de overviewFilter* si aplica
│   ├── data/
│   │   └── clinicalTypes.ts                       # PrioridadClinica, ProtocoloMedicamento, ProtocoloSanitario, AnimalLocalEdits, TratamientoRecord extendido
│   └── views/
│       └── VetDashboard.tsx                       # Menú y header "Animales"; pasar props de egreso/muerte/edición a HistorialClinico
└── modules/guachera/
    ├── hooks/
    │   └── useClinicalLocalStore.ts               # Nuevo: estado en localStorage (clinica, protocolos con seed Neumonía, animalEdits)
    ├── views/
    │   └── GuacheraOverview.tsx                   # Quitar tabla Lista de Animales, filtros, ExitDialog y banners asociados
    └── components/
        ├── HistorialClinico.tsx                   # Vista principal "Animales": filtros, tabla, fila desplegable, ExitDialog, acceso a Protocolos
        ├── AnimalExpandedDetail.tsx               # Nuevo: ficha resumida, acciones backend (Egresar/Muerte), edición de animal, últimos eventos y tabs clínicos
        ├── ClinicalEventModal.tsx                 # Nuevo: alta/edición de eventos clínicos + selector de protocolo por patología
        └── ...
└── modules/clinica/
    ├── views/
    │   └── ClinicaView.tsx                        # Nuevo: área exclusiva Clínica con gestión de protocolos
    └── components/
        └── ProtocolosManager.tsx                  # Nuevo: CRUD de protocolos terapéuticos por enfermedad
```

#### Flujo de datos y estado

1. **Lista de animales y filtros (`HistorialClinico.tsx`):**
   - Recibe `ingresadosTerneros` (`guacheraHistorico`: activos `INGRESADO` + egresados `EGRESADO`) junto con `exitReadiness`, `exitReadinessLoading`, `exitReadinessError`, `exitingId`, `exitError`, `onExit`, `clearExitError`, `onRequestDeath` y `setServerTerneros`.
   - Aplica sobre cada ternero el overlay de `animalEdits` almacenado en `localStorage` (`useClinicalLocalStore`) para reflejar ediciones locales de `caravana`, `botonIdentificatorio`, `vacaMadre`, `peso` y `etapaActual` incluso tras recargar la página.
   - Filtra por búsqueda (`caravana`, `botonIdentificatorio`, `senasaId`, `vacaMadre`), `etapaActual`, `sexo` (`todos` / `H` / `M`) y `estado` (`INGRESADO` activos / `EGRESADO` / todos, por defecto activos o todos según filtro claro).

2. **Despliegue al hacer clic en una fila (`AnimalExpandedDetail.tsx`):**
   - Un único `expandedId` controla qué fila está desplegada (`aria-expanded`). En desktop se renderiza un panel expandido debajo de la fila; en móvil (`< 768px`) se muestran tarjetas apiladas con despliegue inline para evitar scroll horizontal en 360 px.
   - Muestra el resumen conciso: `caravana`, `senasaId` (solo lectura), `botonIdentificatorio`, `vacaMadre`, `sexo`, `fechaNacimiento`, `fechaIngresoGuachera` (días y semana), `etapaActual`, `peso` y badge de egreso (`readyForExit`).
   - Para animales activos (`estadoPreparto === "INGRESADO"`): botones **Egresar** (abre `ExitDialog` conectado a `onExit`) y **Registrar muerte** (llama a `onRequestDeath`, habilitado cuando `isBackendId(t.id)`).
   - Permite editar inline `caravana`, `botonIdentificatorio`, `vacaMadre`, `peso` y `etapaActual` (usando `STAGE_ORDER[ternero.sexo]` de `client/src/utils/stages.ts` para restringir etapas válidas por sexo), guardando en `animalEdits` (`localStorage`) y sincronizando `setServerTerneros`.
   - Muestra los **Últimos eventos** (máximo 4–5 eventos más recientes de `buildTimeline`) y pestañas/secciones para el detalle completo de `Tratamientos`, `Vacunas`, `Pesajes` y `Línea de Tiempo`, con botón de edición sobre cada registro clínico existente.

3. **Protocolos terapéuticos por patología (`ClinicaView.tsx` + `ProtocolosManager.tsx` + `ClinicalEventModal.tsx`):**
   - `useClinicalLocalStore` inicializa `databovis.guachera.protocolos.v1` con un protocolo precargado de **Neumonía** (`prioridadDefault: "ALTA"`, con fármacos de ejemplo como Florfenicol, Flunixin meglumina y Bromhexina) si no hay datos previos en `localStorage`.
   - Desde el área exclusiva **Clínica** del sidebar, el veterinario puede crear, editar o eliminar protocolos definiendo patología, prioridad por defecto y N medicamentos (`medicamento`, `dosis`, `via`, `frecuencia`, `duracionDias`, `observaciones`). El botón **Protocolos** y su modal se eliminan de **Animales**.
   - Al abrir **Agregar evento → Tratamiento**, el formulario ofrece dos modos:
     - **Por protocolo / patología:** al elegir una enfermedad (ej. `Neumonía`), precarga automáticamente la lista completa de medicamentos del protocolo (permitiendo ajustar dosis/observaciones o quitar alguno antes de confirmar) y guarda un único `TratamientoRecord` con `patologia`, `protocoloId`, `prioridad` y el detalle de cada fármaco incluido en `medicamentos[]`.
     - **Tratamiento individual:** carga manual de un único medicamento como hasta ahora.
   - Al editar un tratamiento existente, permite actualizar `medicamento`, `dosis`, `via`, `frecuencia`, `fechaInicio`, `fechaFin`, `motivo`, `resultado` (`Curado` / `Mejorando` / `Sin cambios` / `Empeoró`) y `observaciones`.

4. **Limpieza de `GuacheraOverview.tsx` y `VetDashboard.tsx`:**
   - Eliminar el bloque de `Lista de Animales` (líneas 297–407), `ExitDialog` y sus estados/banners de `GuacheraOverview.tsx`.
   - Renombrar en `VetDashboard.tsx` el ítem del sidebar y el header a **Animales**, pasando las props de egreso, muerte y `setServerTerneros` hacia `HistorialClinico`.

5. **Consistencia visual y accesibilidad:**
   - Reemplazar todos los emojis usados como íconos (`💊`, `💉`, `📊`, `⚕️`, `🟢`, `📅`, `✅`) en `HistorialClinico` por íconos `lucide-react`.
   - Usar tokens de tema (`bg-card`, `border-border`, `text-foreground`, `text-muted-foreground`, `bg-primary`), `type="button"` en botones, etiquetas `<label htmlFor>` asociadas a sus campos y áreas táctiles mínimas adecuadas en 360 px.

### Base de datos

Sin cambios. No se agregan tablas ni migraciones Flyway. La persistencia clínica, de protocolos y de ediciones locales reside en `localStorage`.

## Archivos afectados

| Archivo | Acción |
|---|---|
| `client/src/app/data/clinicalTypes.ts` | Modificar: agregar `PrioridadClinica`, `ProtocoloMedicamento`, `ProtocoloSanitario`, `AnimalLocalEdits` y campos de protocolo en `TratamientoRecord` (incluido `medicamentos[]`) |
| `client/src/modules/guachera/hooks/useClinicalLocalStore.ts` | Crear: persistencia en `localStorage`, overlay de ediciones y seed de protocolo Neumonía |
| `client/src/modules/clinica/views/ClinicaView.tsx` | Crear: área exclusiva **Clínica** con gestión de protocolos |
| `client/src/modules/clinica/components/ProtocolosManager.tsx` | Crear: gestión CRUD inline de protocolos por patología |
| `client/src/modules/guachera/components/ClinicalEventModal.tsx` | Crear: alta/edición de eventos clínicos y aplicación automática de protocolos |
| `client/src/modules/guachera/components/AnimalExpandedDetail.tsx` | Crear: panel desplegable con resumen, acciones backend, edición de animal y registros clínicos |
| `client/src/modules/guachera/components/HistorialClinico.tsx` | Modificar: tabla filtrable **Animales**, despliegue por fila, `ExitDialog` e integración de modales |
| `client/src/modules/guachera/views/GuacheraOverview.tsx` | Modificar: eliminar `Lista de Animales`, filtros, `ExitDialog` y props/imports huérfanos |
| `client/src/app/views/VetDashboard.tsx` | Modificar: renombrar a **Animales** y rewirear props entre `GuacheraOverview` y `HistorialClinico` |
| `client/src/app/App.tsx` | Revisar/limpiar props de filtro del overview si dejan de usarse |

## Tests

El repositorio frontend no tiene suite de tests unitarios configurada; tampoco se agregan dependencias nuevas sin justificación.

Verificación prevista:

- `./mvnw test` (en `server/`) verde, confirmando que el backend no fue alterado.
- `pnpm build` (en `client/`) verde sin errores de compilación/bundle.
- Prueba manual con `SPRING_PROFILES_ACTIVE=dev,demo` + `pnpm dev`:
  1. Verificar en `VetDashboard` que el menú izquierdo dice **Animales** y que `GuacheraOverview` ya no muestra la tabla *Lista de Animales*, conservando capacidad, cola de ingresos y vistas `Por Etapa` / `Por Semana`.
  2. Filtrar y buscar en **Animales** por `caravana`, `botonIdentificatorio`, `senasaId`, `vacaMadre`, etapa, sexo y estado.
  3. Hacer clic en una fila para desplegar detalle, verificar resumen y últimos eventos; probar **Egresar** (`200` y `409`) y **Registrar muerte**.
  4. Editar `caravana`, `botonIdentificatorio`, `vacaMadre`, `peso` y `etapaActual`, recargar la página y comprobar persistencia en `localStorage` con `senasaId` solo lectura.
  5. Verificar protocolo precargado de *Neumonía*, crear/editar/eliminar un protocolo nuevo y aplicarlo a un ternero comprobando que se contemplan y registran todos sus medicamentos; editar luego el resultado de un tratamiento y verificar tras recargar.
  6. Probar layout responsive en viewport 360 px y 1280 px sin desborde horizontal.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| `localStorage` corrupto o deshabilitado en navegador | Envolver lecturas/escrituras en `try/catch` con fallback seguro a estado inicial y validación básica de arrays/objetos. |
| Desincronización entre ediciones locales (`animalEdits`) y recargas desde backend | Aplicar el overlay de `animalEdits` al derivar la vista de animales en **Animales** sin mutar `senasaId`, `id` ni `estadoPreparto` autoritativos del servidor. |
| PR único demasiado grande (> 400 líneas por refactor de `HistorialClinico.tsx`) | Partir la implementación en 2 unidades/PRs secuenciales según `WORKFLOW.md`: PR 1 (tipos, store, limpieza de overview, tabla + detalle desplegable + egreso/muerte + edición animal) y PR 2 (protocolos + modal clínico con aplicación por patología + edición de registros clínicos). |
| Desborde horizontal en móvil (360 px) al tener tabla + panel desplegado | Renderizar tabla en `md+` y tarjetas desplegables en `< md`, con botones adaptables y modales `max-h-[90vh] overflow-y-auto`. |

## Alternativas consideradas

- **Mantener todo en `HistorialClinico.tsx`:** descartado porque ya supera 1.150 líneas y mezclar tabla, detalle desplegable, edición, protocolos y modales en un único archivo dificulta la revisión y el mantenimiento.
- **Usar `overviewFilterEtapa` / `overviewFilterSexo` globales en `App.tsx`:** se puede mover el estado de filtros localmente a `HistorialClinico` (o reutilizar estado existente) para desacoplar `App.tsx` de filtros que ya no usa `GuacheraOverview`.

## Orden de implementación

1. **Unidad 1 (Base de datos locales, limpieza y vista Animales base):**
   - Extender `clinicalTypes.ts` y crear `useClinicalLocalStore.ts` (con persistencia en `localStorage` y protocolo de ejemplo `Neumonía`).
   - Limpiar `GuacheraOverview.tsx` y actualizar `VetDashboard.tsx` (`Animales` + rewireo de props).
   - Implementar la tabla filtrable con fila desplegable, resumen relevante, acciones backend (`Egresar` / `Registrar muerte`) y edición de datos del animal (`AnimalExpandedDetail.tsx` + `HistorialClinico.tsx`).
2. **Unidad 2 (Protocolos terapéuticos y gestión clínica completa):**
   - Crear `ClinicaView.tsx` + `ProtocolosManager.tsx` (área **Clínica** y CRUD de conjuntos de medicamentos por enfermedad).
   - Crear `ClinicalEventModal.tsx` con soporte para aplicar protocolos por patología (contemplando automáticamente todos sus medicamentos), alta individual y edición de registros clínicos existentes.
   - Integrar últimos eventos, pestañas clínicas con edición y pasada completa de íconos SVG + responsive 360 px.

## Verificación

```bash
# Build frontend
cd client && pnpm build

# Tests backend intactos
cd server && ./mvnw test
```
