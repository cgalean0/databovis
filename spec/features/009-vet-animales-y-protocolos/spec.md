# Feature 009 — Vet: Animales y protocolos terapéuticos

| Campo | Valor |
|---|---|
| Estado | `planeada` |
| Depende de | 003 (baja por muerte), 004 (admisión en Guachera), 005 (egreso de Guachera) |
| Bloquea | — |
| Requisitos | RF-03, RF-06, RF-07, RF-11; RNF-01, RNF-02 (parcial) |
| Rama sugerida | `feature/009-vet-animales-y-protocolos` |

## Contexto

Actualmente la experiencia del Veterinario en `VetDashboard` divide la información de los animales de Guachera en dos lugares con responsabilidades solapadas:

1. En `GuacheraOverview.tsx` (líneas 297–407) existe una tabla filtrable (**Lista de Animales**) que ocupa espacio en el resumen operativo de Guachera sin aportar valor al monitoreo de capacidades/consumo, y es hoy el único punto donde viven los botones de **Egresar** (`ExitDialog`) y **Registrar muerte** (`onRequestDeath`).
2. En el menú lateral izquierdo de `VetDashboard.tsx` existe el ítem **Historial Clínico**, que renderiza `HistorialClinico.tsx` con una lista lateral estrecha (`w-64`), búsqueda limitada a `caravana` y `botonIdentificatorio`, sin filtros por etapa o sexo, sin acciones de egreso/baja, sin edición de datos del animal ni de registros clínicos previos, y con un formulario de tratamientos que solo acepta un medicamento en texto libre sin soporte para esquemas terapéuticos por enfermedad.

Esta feature reorganiza el flujo del Veterinario: limpia `GuacheraOverview` quitando la lista de animales, renombra el ítem de navegación **Historial Clínico** a **Animales**, traslada allí la tabla filtrable completa con despliegue de detalle al hacer clic sobre una fila, mantiene conectados al backend los flujos de **Egresar** y **Registrar muerte**, y deja lista la UI y el estado local para editar datos del animal, editar/registrar eventos clínicos y gestionar conjuntos de medicamentos por patología (protocolos sanitarios, RF-07).

## Alcance

Incluye:

- **Navegación en `VetDashboard.tsx`:**
  - Renombrar el ítem del menú lateral izquierdo de **Historial Clínico** a **Animales**, actualizando el encabezado superior (subtítulo y título `h1`) cuando esa área está activa.
  - Agregar el área exclusiva **Clínica** en el menú lateral y en la navegación móvil, con su encabezado superior (`Clínica` / `Gestión de Clínica`) y una vista dedicada que por el momento contiene la gestión de protocolos terapéuticos.
- **Limpieza de `GuacheraOverview.tsx`:**
  - Eliminar el bloque de tabla filtrable **Lista de Animales** (filtros por etapa/sexo, tabla, acciones de egreso/muerte asociadas y sus banners/diálogo si dejan de pertenecer al overview).
  - Conservar sin cambios funcionales las tarjetas de capacidad (**Jaulas** y **Corrales**), alertas de capacidad, `GuacheraTransferQueue`, selector de vista (`Por Etapa` / `Por Semana`) y tablas de consumo por semana.
- **Vista **Animales** (evolución de `HistorialClinico.tsx`):**
  - Reemplazar la barra lateral fija de animales por una **lista/tabla filtrable principal** que absorba los filtros de `GuacheraOverview` (etapa, sexo) más filtro de estado (activos en Guachera vs. histórico con egresados) y búsqueda por `caravana`, `botonIdentificatorio`, `senasaId` y `vacaMadre`.
  - **Paginación en frontend:** mostrar los animales filtrados en páginas de 20 elementos, con controles de navegación (anterior, siguiente y número de página), indicador `Mostrando X–Y de Z` y reinicio a la página 1 al cambiar búsqueda o filtros; los datos se siguen obteniendo del `GET /api/v1/calves` existente.
  - **Despliegue por clic en fila:** al seleccionar/hacer clic en una fila de la tabla, desplegar la ficha del animal con:
    - Resumen conciso con lo más relevante: números de identificación (`caravana`, `botonIdentificatorio`, `senasaId`), `vacaMadre`, `sexo`, `fechaIngresoGuachera` (y días en Guachera), `etapaActual`, `peso` y estado de egreso (`readyForExit`).
    - **Acciones conectadas al backend** (visibles y operativas para animales activos en Guachera):
      - **Egresar:** abre `ExitDialog` y ejecuta `onExit` (`POST /api/v1/calves/{id}/exit`).
      - **Registrar muerte:** ejecuta `onRequestDeath` (`POST /api/v1/calves/{id}/death` vía `DeathFormModal`) para animales con ID de backend (`isBackendId`).
    - **Últimos eventos:** vista resumida de los últimos eventos clínicos y de trazabilidad del animal, con acceso al historial completo por categorías (`Tratamientos`, `Vacunas`, `Pesajes`) y línea de tiempo.
  - **Edición de datos del animal (UI + estado local, sin backend nuevo):**
    - Permitir editar desde el detalle desplegado: `caravana`, `botonIdentificatorio`, `vacaMadre`, `peso` y `etapaActual`.
    - Mantener `senasaId` como identificador oficial de solo lectura.
  - **Carga y edición de eventos clínicos (UI + estado local, sin backend nuevo):**
    - Registrar nuevos eventos clínicos (`Tratamiento`, `Vacuna`, `Pesaje`, `Evaluación` y acción rápida `Evaluación sin novedades`).
    - Editar registros clínicos existentes en estado local (por ejemplo, actualizar resultado, fecha de fin, dosis u observaciones de un tratamiento).
  - **Protocolos / conjuntos de medicamentos por enfermedad (UI + estado local, alineado con RF-07):**
    - Gestionar las plantillas de protocolos desde el área exclusiva **Clínica** (no desde un botón/modal en **Animales**), pudiendo crear, editar y eliminar protocolos asociados a una patología en estado local, definiendo nombre de enfermedad/patología (por ejemplo, `Neumonía`), prioridad clínica por defecto (`ALTA`, `MEDIA`, `BAJA`) y conjunto de medicamentos (fármaco, dosis, vía, frecuencia y duración en días).
    - Al registrar un tratamiento para un animal, permitir seleccionar una patología/protocolo para precargar y contemplar automáticamente todos los medicamentos del conjunto asociado a esa enfermedad, manteniendo también la opción de carga manual de un tratamiento individual.
- **Consistencia visual y accesibilidad:**
  - Reemplazar íconos basados en emojis en `HistorialClinico` por íconos SVG (`lucide-react`) consistentes con el resto de `VetDashboard` y `GuacheraOverview`.
  - Garantizar usabilidad responsive (360 px en móvil y desktop) y controles accesibles (`button type="button"`, `aria-expanded` en filas desplegables, etiquetas visibles en formularios).

No incluye:

- Nuevos endpoints en backend (`PUT/PATCH /api/v1/calves/{id}`, endpoints de historial clínico o endpoints de protocolos).
- Persistencia durable en PostgreSQL o migraciones Flyway (los datos clínicos, ediciones de animal y protocolos viven en estado local del frontend hasta que se conecten al backend en features posteriores como `010`/`011`).
- Descuento automático de stock/inventario al aplicar tratamientos (corresponde a `015`).
- Agenda diaria global priorizada entre todos los terneros (`RF-08` completo).
- Cambios en `GuacheraEtapas`, `GuacheraLitros`, `GuacheraReportes` o `GuacheraTransferQueue`.

## Decisiones

> Spec aprobado el 2026-12-15. Preguntas abiertas cerradas con D-006 (`localStorage`) y D-007 (protocolo de ejemplo precargado para *Neumonía*).

### D-001 — Alcance híbrido: acciones de ciclo de vida al backend, resto en estado local

**Egresar** y **Registrar muerte** mantienen la integración real existente contra `CalfController` (`POST /api/v1/calves/{id}/exit` y `POST /api/v1/calves/{id}/death`). La edición de atributos del animal, la carga/edición de eventos clínicos y la gestión de protocolos terapéuticos operan sobre estado local de React en frontend, dejando la interfaz y contratos de componentes preparados para conectar endpoints reales sin rehacer la UI.

- Alternativa descartada: implementar endpoints `PATCH /api/v1/calves/{id}`, `treatments` y `protocols` en Spring Boot dentro de esta misma feature. Costo: excede el alcance de UI/UX pedido y acopla cambios de backend fuera del flujo ya estabilizado.

### D-002 — Patrón de despliegue al hacer clic en una fila

En la vista **Animales**, la tabla principal muestra la lista filtrable y, al hacer clic sobre una fila, se despliega la información del animal (panel expandido debajo de la fila en desktop / panel de detalle integrado en móvil, manteniendo solo un animal desplegado a la vez o selección clara) con acciones rápidas de **Egresar**, **Registrar muerte**, edición de datos, últimos eventos y sección clínica.

- Alternativa descartada: mantener la barra lateral fija `w-64` de `HistorialClinico.tsx`. Costo: en desktop deja poco espacio para tablas con filtros de etapa/sexo/estado y no responde al comportamiento solicitado de tabla donde cada fila despliega su detalle.

### D-003 — `senasaId` de solo lectura frente a atributos editables del animal

Los campos `caravana`, `botonIdentificatorio`, `vacaMadre`, `peso` y `etapaActual` se pueden editar en el estado compartido del frontend (`setServerTerneros`). `senasaId` se muestra como dato de identificación clave en modo solo lectura para evitar desincronizar el identificador canónico usado por el backend en `Egresar` y `Registrar muerte`.

- Alternativa descartada: permitir editar `senasaId` libremente en el cliente. Costo: crearía divergencia visual respecto al identificador validado en `EN_GUACHERA` por el backend.

### D-004 — Protocolo por patología genera un único registro con los medicamentos contemplados

Cuando el veterinario crea un protocolo (ej. `Neumonía` → `[Antibiótico X, Antiinflamatorio Y, Mucolítico Z]`) y aplica esa patología a un ternero, el formulario muestra la lista completa de medicamentos contemplados (permitiendo ajustar o confirmar antes de guardar) y registra en el historial del animal **un único** `TratamientoRecord` que referencia la patología/protocolo aplicado (`patologia` / `protocoloId`) y conserva el detalle de cada fármaco aplicado en `medicamentos[]` (medicamento, dosis, vía, frecuencia, duración en días y observaciones). La fecha de fin del registro se calcula con la duración máxima entre los fármacos incluidos. En la línea de tiempo y en la tarjeta de tratamiento el registro se muestra como un solo evento de la patología, listando cada fármaco contemplado.

- Alternativa descartada: registrar un `TratamientoRecord` por cada fármaco del protocolo (comportamiento previo). Costo: aplicar un protocolo de 3 fármacos generaba 3 tarjetas/eventos casi idénticos con la misma fecha, hora, patología y motivo, percibiéndose como el mismo tratamiento cargado tres veces.

### D-005 — Mover la responsabilidad de `Egresar` y `Registrar muerte` fuera de `GuacheraOverview`

Al eliminar la tabla de `GuacheraOverview`, `VetDashboard` pasa `exitReadiness`, `exitReadinessLoading`, `exitReadinessError`, `exitingId`, `exitError`, `onExit`, `clearExitError`, `onRequestDeath` y `setServerTerneros` a la vista **Animales** (`HistorialClinico`), y `GuacheraOverview` deja de renderizar `ExitDialog` y el listado de animales.

- Alternativa descartada: dejar `ExitDialog` en `GuacheraOverview` sin tabla. Costo: código muerto sin disparador visible en UI.

### D-006 — Persistencia local en `localStorage` sin backend clínico

Mientras no existan endpoints para historial clínico, protocolos ni edición de atributos del ternero, las ediciones del animal, los registros clínicos y las plantillas de protocolos se persisten en `localStorage` del navegador (bajo claves versionadas de `databovis.guachera.*`), aplicando un overlay local sobre la lista de terneros para sobrevivir recargas de página sin interferir con `Egresar` ni `Registrar muerte`.

- Alternativa descartada: estado React efímero solo en memoria. Costo: pérdida de protocolos y tratamientos cargados ante cualquier recarga o cambio de vista.

### D-007 — Protocolo de ejemplo precargado (`Neumonía`)

En ausencia de datos previos en `localStorage`, el sistema precarga un protocolo de ejemplo para **Neumonía** (`prioridadDefault: "ALTA"`) con un conjunto base de medicamentos, editable o eliminable por el veterinario, para demostrar inmediatamente el flujo de aplicación de tratamientos por patología.

- Alternativa descartada: iniciar con lista vacía de protocolos. Costo: obliga a cargar manualmente un protocolo antes de poder probar la asignación por enfermedad.

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | En `VetDashboard`, el ítem del menú lateral izquierdo dice **Animales** (en lugar de **Historial Clínico**) y al seleccionarlo el encabezado muestra **Animales**. | Inspección visual y revisión de código |
| AC-02 | `GuacheraOverview` ya no renderiza la tabla **Lista de Animales** ni sus filtros de etapa/sexo, conservando tarjetas de capacidad, alertas, `GuacheraTransferQueue` y las vistas `Por Etapa` / `Por Semana`. | Inspección visual en `GuacheraOverview` |
| AC-03 | La vista **Animales** muestra la lista filtrable de animales con búsqueda por `caravana`, `botonIdentificatorio`, `senasaId` y `vacaMadre`, y filtros por etapa, sexo y estado (activos vs. histórico). | Prueba manual con múltiples terneros |
| AC-04 | Al hacer clic sobre una fila de la lista en **Animales**, se despliega el detalle del animal con su resumen relevante (identificadores, madre, sexo, fecha de ingreso/días, etapa, peso, estado de egreso) y sus últimos eventos. | Prueba manual (clic abre/cierra detalle) |
| AC-05 | En el detalle desplegado de un animal activo (`INGRESADO` / `EN_GUACHERA`), el botón **Egresar** abre `ExitDialog` y ejecuta la transición real contra `POST /api/v1/calves/{id}/exit` (incluyendo manejo de `200` y `409`). | Prueba manual con backend `dev,demo` |
| AC-06 | En el detalle desplegado de un animal activo con `isBackendId(id)`, el botón **Registrar muerte** abre `DeathFormModal` y ejecuta `POST /api/v1/calves/{id}/death`; para IDs sin respaldo de backend muestra el aviso correspondiente. | Prueba manual con backend `dev,demo` |
| AC-07 | Desde el detalle desplegado, el usuario puede editar `caravana`, `botonIdentificatorio`, `vacaMadre`, `peso` y `etapaActual` del animal y ver reflejado el cambio en la fila y el resumen en estado local. | Prueba manual |
| AC-08 | Desde el detalle desplegado, el usuario puede cargar nuevos eventos clínicos (tratamiento, vacuna, pesaje, evaluación, evaluación rápida) y editar tratamientos/registros existentes (por ejemplo resultado, fecha fin u observaciones). | Prueba manual |
| AC-09 | El usuario puede crear, editar y eliminar protocolos/conjuntos de medicamentos asociados a una patología (por ejemplo `Neumonía` con múltiples fármacos) desde el área **Clínica**. | Prueba manual/E2E |
| AC-10 | Al registrar un tratamiento eligiendo una patología con protocolo definido, todos los medicamentos del conjunto quedan contemplados y se registra un único evento de tratamiento en el historial del animal bajo esa patología, listando cada fármaco aplicado. | Prueba manual |
| AC-11 | La vista **Animales** y su detalle desplegable son usables sin desborde horizontal en viewport móvil de 360 px y en desktop. | Prueba manual responsive (360 px y 1280 px) |
| AC-12 | `pnpm build` pasa sin errores y no se introducen cambios en `server/`. | Ejecución local de `pnpm build` |
| AC-13 | La lista **Animales** se pagina en frontend con 20 animales por página, muestra navegación entre páginas y resumen `Mostrando X–Y de Z`, y vuelve a la página 1 al cambiar búsqueda o filtros. | Prueba manual/E2E con más de 20 animales |
| AC-14 | El sidebar muestra **Clínica** y al seleccionarlo se muestra la gestión de protocolos; **Animales** ya no muestra el botón **Protocolos**, y el modal clínico sigue leyendo los protocolos guardados desde Clínica. | Prueba manual/E2E |

## Contrato de API

No se crean ni modifican endpoints de backend en esta feature. Se reutilizan sin cambios los endpoints existentes de `CalfController` (features `001`, `003` y `005`):

| Acción en UI | Método y ruta | Estado |
|---|---|---|
| Egresar animal | `POST /api/v1/calves/{id}/exit` | Conectado al backend |
| Consultar readiness de egreso | `GET /api/v1/calves/{id}` | Conectado al backend |
| Registrar muerte | `POST /api/v1/calves/{id}/death` | Conectado al backend |
| Editar datos del animal (`caravana`, `botonIdentificatorio`, `vacaMadre`, `peso`, `etapaActual`) | — | Pendiente de backend (solo estado local + botón de guardado) |
| Registrar/editar tratamientos, vacunas, pesajes, evaluaciones y protocolos | — | Pendiente de backend (solo estado local + botones/formularios) |

## Modelo de datos

Extensión de tipos frontend en `client/src/app/data/clinicalTypes.ts` (sin cambios de esquema SQL ni Flyway):

- `PrioridadClinica`: `"ALTA" | "MEDIA" | "BAJA"`
- `ProtocoloMedicamento`:
  - `id: string`
  - `medicamento: string`
  - `dosis: string`
  - `via: ViaMedicamento`
  - `frecuencia: string`
  - `duracionDias?: number`
  - `observaciones?: string`
- `ProtocoloSanitario`:
  - `id: string`
  - `patologia: string` (ej. `"Neumonía"`)
  - `prioridadDefault: PrioridadClinica`
  - `medicamentos: ProtocoloMedicamento[]`
  - `observaciones?: string`
- `TratamientoRecord`: agregar campos opcionales `patologia?: string`, `protocoloId?: string`, `prioridad?: PrioridadClinica` y `medicamentos?: ProtocoloMedicamento[]` para vincular los fármacos aplicados desde un protocolo sin romper tratamientos individuales.

## Restricciones no funcionales

- Auditoría (RNF-02): las acciones de **Egresar** y **Registrar muerte** mantienen la auditoría en backend (`performedBy` y eventos de dominio). Las acciones clínicas y de edición en estado local registran `responsable` (`userNombre`) y fecha en memoria hasta su integración en `010`/`011`.
- Idempotencia/offline (RNF-03): **Egresar** y **Registrar muerte** mantienen bloqueo de doble envío mientras la petición está en curso (`exitingId` / `savingDeath`). Las acciones locales no requieren red.
- Responsive (RNF-01): la tabla de animales, el panel desplegado al hacer clic y los modales de protocolos/eventos deben adaptarse a viewport de 360 px sin desborde horizontal.

## Preguntas abiertas

Sin preguntas abiertas bloqueantes. Las definiciones de persistencia en `localStorage` y precarga de protocolo de ejemplo quedaron cerradas en D-006 y D-007.

## Referencias

- Propuesta funcional: `spec/product/proposal.md` (`RF-03`, `RF-06`, `RF-07`, `RF-11`)
- Features relacionadas: `spec/features/003-preparto-baja/spec.md`, `spec/features/005-egreso-de-guachera/spec.md`
- Archivos frontend afectados principales:
  - `client/src/app/views/VetDashboard.tsx`
  - `client/src/modules/guachera/views/GuacheraOverview.tsx`
  - `client/src/modules/guachera/components/HistorialClinico.tsx`
  - `client/src/app/data/clinicalTypes.ts`
