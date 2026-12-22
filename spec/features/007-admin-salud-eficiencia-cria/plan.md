# Plan — Feature 007: Admin: indicadores de salud y eficiencia de cría

## Enfoque

Implementación en dos bloques coordinados para mantener PRs revisables (≤ 400 líneas):

1. **Bloque 1 (Backend + Modal de baja):** reemplazar el texto único de causa de muerte por una categoría estructurada (`DeathCategory`, 6 opciones obligatorias) y un texto explicativo (`deathDetail`, opcional salvo cuando la categoría es `OTRA`), junto con nueva migración Flyway y actualización de `DeathFormModal`.
2. **Bloque 2 (Frontend Administración):** calcular los indicadores en el cliente (Opción A del spec) desde `GET /api/v1/calves` + `GET /api/v1/calves/{id}` para las bajas, mostrando **Panorama general** y **Detalle por etapa** (distinguiendo etapa productiva Preparto/Guachera y etapa por semanas de vida).

## Cambios por capa

### Backend

- Nuevo enum `com.databovis.gbovi.animals.internal.enums.DeathCategory` (`MUERTE_NATURAL`, `DIARREA`, `NEUMONIA_RESPIRATORIA`, `DEBILIDAD_AL_NACER`, `ACCIDENTE_LESION`, `OTRA`).
- `Calf.java`: reemplazar `deathCause` por `deathCategory` (`@Enumerated(EnumType.STRING)`) y `deathDetail` (`VARCHAR(200)`).
- `DeathRequest.java`: recibir `at`, `@NotNull DeathCategory category`, `@Size(max = 200) String detail`, `@NotBlank @Email String performedBy`, más validación `@AssertTrue` que exige `detail` no vacío cuando `category == OTRA`.
- `CalfResponse.java` y `CalfMapper.java`: exponer `deathCategory` y `deathDetail`.
- `CalfServiceImpl.java`: persistir `deathCategory` y `deathDetail` (recortado/null si viene blanco) y registrar en el evento `DIED` un detalle legible (`category` + `detail`).
- `DemoDataSeeder.java`: sembrar la baja demo usando `DeathCategory.NEUMONIA_RESPIRATORIA` y detalle clínico de ejemplo.
- Tests: actualizar `CalfServiceTest` y `CalfControllerIntegrationTest` cubriendo el contrato nuevo y la regla `OTRA` -> `detail` obligatorio (`400`).

### Base de datos

- Nueva migración `server/src/main/resources/db/migration/V4__calf_death_category.sql`:
  - Renombrar columna `death_cause` a `death_detail` (`VARCHAR(200)`).
  - Agregar columna `death_category VARCHAR(32)`.
  - No se modifican `V1`–`V3`. En perfil `dev,demo` (H2), `ddl-auto=create-drop` genera el esquema desde `Calf`.

### Frontend

- **Tipos y API (`client/src/types/ternero.ts`, `client/src/api/calves.ts`):** definir `CausaMuerte` y `CAUSAS_MUERTE` alineadas al enum `DeathCategory` del backend, actualizar `DeathRequest` (`category`, `detail`) y `CalfResponse` (`deathCategory`, `deathDetail`), y agregar `fechaMuerte`, `causaMuerte`, `detalleMuerte` en `Ternero`.
- **Modal de baja (`client/src/modules/preparto/components/DeathFormModal.tsx` + `client/src/app/App.tsx`):** selector obligatorio de categoría + textarea explicativo opcional que pasa a ser obligatorio cuando se elige `OTRA`.
- **Adaptador (`client/src/api/adapters.ts`):** conservar `fechaIngresoGuachera` en bajas admitidas previamente y mapear `deathAt`, `deathCategory` y `deathDetail`.
- **Cálculo puro + tests (`client/src/utils/adminMetrics.ts`, `client/src/utils/adminMetrics.test.ts`):**
  - Ventanas por período (`mensual` = último mes calendario, `6-meses`, `anual`) y período anterior equivalente.
  - Mortalidad general y por etapa (Preparto, Guachera y, desde M-04, Recría; cada una con su denominador).
  - En el panorama general, reutilizar el ranking por `causaMuerte` y el total de fallecidos del mismo corte. Mostrar cantidades y porcentajes en un único bloque, sin alterar los rankings por etapa.
  - Distribución de muertes en dos dimensiones: etapa productiva (Preparto vs Guachera) y semanas de vida desde `fechaNacimiento` hasta `fechaMuerte`.
  - Curva de supervivencia (días 0, 7, 14, 21, 30, 45, 60). La proyección de desleche se quitó en M-04.
  - Muertes por etapa interna de Guachera (con fallback visible "Otra / sin etapa" mientras backend no registre etapa interna).
- **Hook de datos (`client/src/modules/admin/hooks/useAdminHealthData.ts`):** consulta `listCalves()` y `getCalf(id)` solo para `MUERTO` con `Promise.allSettled`, exponiendo `terneros`, `loading`, `error`, `warning`, `reload`.
- **UI Admin (`client/src/modules/admin/components/`):** `AdminHealthPanel`, `AdminHealthGeneral`, `AdminHealthStages`, `AdminHealthCharts`.
- **Vista (`client/src/modules/admin/views/AdminDashboard.tsx`):** reemplazar los gráficos fijos de `adminArea === "dashboard"` por `AdminHealthPanel`.

## Archivos afectados

| Archivo | Acción | Bloque |
|---|---|---|
| `server/src/main/resources/db/migration/V4__calf_death_category.sql` | Crear migración Flyway | 1 |
| `server/src/main/java/.../animals/internal/enums/DeathCategory.java` | Crear enum | 1 |
| `server/src/main/java/.../animals/internal/model/Calf.java` | Modificar campos de muerte | 1 |
| `server/src/main/java/.../animals/internal/dtos/DeathRequest.java` | Modificar + validación condicional | 1 |
| `server/src/main/java/.../animals/internal/dtos/CalfResponse.java` | Modificar campos de salida | 1 |
| `server/src/main/java/.../animals/internal/mappers/CalfMapper.java` | Actualizar `@Mapping` | 1 |
| `server/src/main/java/.../animals/internal/service/impl/CalfServiceImpl.java` | Persistir categoría y detalle | 1 |
| `server/src/main/java/.../animals/internal/config/DemoDataSeeder.java` | Actualizar semilla demo | 1 |
| `server/src/test/java/.../CalfServiceTest.java` | Actualizar + agregar casos | 1 |
| `server/src/test/java/.../CalfControllerIntegrationTest.java` | Actualizar + probar `400` en `OTRA` | 1 |
| `client/src/types/ternero.ts` | Agregar catálogo y campos de muerte | 1 |
| `client/src/api/calves.ts` | Actualizar `DeathRequest` y `CalfResponse` | 1 |
| `client/src/modules/preparto/components/DeathFormModal.tsx` | Selector categoría + detalle condicional | 1 |
| `client/src/app/App.tsx` | Pasar `category` y `detail` a `registerDeath` | 1 |
| `client/src/api/adapters.ts` | Mapear admisión y muerte | 2 |
| `client/src/utils/adminMetrics.ts` | Crear helpers puros | 2 |
| `client/src/utils/adminMetrics.test.ts` | Crear tests con `node --test` | 2 |
| `client/src/modules/admin/hooks/useAdminHealthData.ts` | Crear hook de lectura | 2 |
| `client/src/modules/admin/components/AdminHealth*.tsx` | Crear 4 componentes UI | 2 |
| `client/src/modules/admin/views/AdminDashboard.tsx` | Integrar `AdminHealthPanel` | 2 |

## Tests

- Backend: `JAVA_HOME="$HOME/.jdks/jdk-21.0.13.1+2" ./mvnw test` dentro de `server/`.
- Frontend métricas: `node --test src/utils/adminMetrics.test.ts` dentro de `client/`.
- Frontend build: `pnpm build` (o `./node_modules/.bin/vite build`) dentro de `client/`.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Cambio de contrato en `POST /api/v1/calves/{id}/death` | Se actualizan en el mismo Bloque 1 el backend, tests de integración, `calves.ts` y `DeathFormModal.tsx`. |
| Tamaño del PR supera 400 líneas | Dividir en Bloque 1 (Backend + Modal de baja) y Bloque 2 (Indicadores Admin). |
| Backend no persiste etapa interna al morir (Jaula/Transición/Corral) | Mostrar las filas con 0 y agrupar bajas de Guachera sin etapa en "Otra / sin etapa", además del desglose real por semanas de vida. |
| N+1 de detalles para bajas | Se consulta `getCalf(id)` solo para `status = MUERTO` usando `Promise.allSettled`. |

## Alternativas consideradas

- **Empaquetar categoría + detalle dentro del `String cause` actual:** descartado porque contamina el dominio y obliga a parsear texto en el cliente.
- **Endpoint agregado `GET /api/v1/admin/health-metrics`:** diferido a 010/016; Opción A alcanza para el volumen actual sin duplicar lógica de transición.

## Orden de implementación

1. Paso 0: Spec, plan y tasks actualizados.
2. Paso 1: Enum `DeathCategory` y migración `V4__calf_death_category.sql`.
3. Paso 2: `Calf`, DTOs (`DeathRequest`, `CalfResponse`), `CalfMapper`, `CalfServiceImpl` y `DemoDataSeeder`.
4. Paso 3: Tests backend (`CalfServiceTest`, `CalfControllerIntegrationTest`) y `./mvnw test`.
5. Paso 4: Contrato HTTP (`calves.ts`, `ternero.ts`) y `DeathFormModal.tsx` + `App.tsx`.
6. Paso 5: Adaptador (`adapters.ts`).
7. Paso 6: Helpers puros (`adminMetrics.ts` + `adminMetrics.test.ts`).
8. Paso 7: Hook de datos (`useAdminHealthData.ts`).
9. Paso 8: Componentes UI (`AdminHealthPanel`, `AdminHealthGeneral`, `AdminHealthStages`, `AdminHealthCharts`).
10. Paso 9: Integración en `AdminDashboard.tsx`, build y verificación manual.

## Verificación

```bash
cd server && JAVA_HOME="$HOME/.jdks/jdk-21.0.13.1+2" ./mvnw test
cd ../client && node --test src/utils/adminMetrics.test.ts && ./node_modules/.bin/vite build
```
