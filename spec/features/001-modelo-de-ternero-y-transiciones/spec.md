# Feature 001 — Modelo de ternero y transiciones

| Campo | Valor |
|---|---|
| Estado | `en revisión` |
| Depende de | — |
| Bloquea | 002, 003, 004, 005, 006 y 008 |
| Requisitos | RF-01, RF-03, RF-04, RF-05, RF-11; RNF-02 (parcial) |
| Rama sugerida | `feature/001-modelo-de-ternero-y-transiciones` |

> Pendiente de revisión cruzada antes de codificar.
>
> **Actualización (Feature A de 004):** la disponibilidad para trasladar ya no se deriva de la edad: la decide la marca `readyByPartero` del partero y se agrega `POST /{id}/ready`. Ver `spec/features/004-traslado-y-alta-en-guachera/spec.md`.

## Contexto

No existe el paquete `animals`. El único lugar donde hoy viven los estados del ternero es el frontend: `Ternero.estadoPreparto` con cuatro valores del prototipo (`EN_REVISION`, `LISTO`, `NO_LISTO`, `INGRESADO`) que no coinciden con la propuesta. No hay transiciones validadas, ni fecha de egreso, ni registro de muerte.

Esta feature crea la fuente de verdad del backend para el demo: el ternero, su máquina de estados y las cuatro transiciones del recorrido. Es la base de 002–005, que sólo conectan pantallas a este contrato.

**Alcance de datos:** el demo no persiste. El perfil `demo` levanta H2 en memoria y Hibernate crea el esquema efímero. No se escribe ninguna migración Flyway.

## Alcance

Incluye:

- Entidad `Calf` con identidad SENASA, datos de nacimiento, evaluación inicial, tratamientos iniciales y estado.
- Máquina de estados canónica y validación de transiciones.
- Endpoints de alta, consulta, listos para retirar, alta en Guachera, baja por muerte, egreso y línea de tiempo.
- Regla de 56 días (listos para egresar), calculada en el backend; los listos para trasladar los decide la marca `readyByPartero` del partero (ver Feature A de 004).
- Perfil `demo` con H2 en memoria y datos de demo determinísticos.
- Perfil de test en H2 para que `./mvnw test` no dependa de PostgreSQL.
- Contrato OpenAPI y contrato público `AnimalsPort`.

No incluye:

- Migraciones Flyway, PostgreSQL, Redis o persistencia real.
- Autenticación o autorización. El perfil `dev` sigue permitiendo todo.
- Inventario, tratamientos con descuento de stock, raciones, parámetros diarios, KPIs.
- Movimientos internos de corral/etapa.
- Offline e idempotencia.
- Cambios de UI: eso es 002–005.

## Decisiones

### D-001 — Cuatro estados y transición directa

| Desde | Acción | Hacia | Regla |
|---|---|---|---|
| — | Alta | `EN_PREPARTO` | SENASA válido y único entre animales activos |
| `EN_PREPARTO` | Alta en Guachera | `EN_GUACHERA` | El SENASA del body coincide con el del ternero |
| `EN_PREPARTO` | Muerte | `MUERTO` | Fecha/hora y causa obligatorias |
| `EN_GUACHERA` | Muerte | `MUERTO` | Fecha/hora y causa obligatorias |
| `EN_GUACHERA` | Egreso | `EGRESADO_TRANSICION` | ≥ 56 días desde `admittedAt` |
| `MUERTO`, `EGRESADO_TRANSICION` | Cualquiera | — | `409`, estado terminal |

No existe `EN_TRASLADO`. La máquina de estados de la propuesta y RF-05 definen la transición directa `EN_PREPARTO → EN_GUACHERA`; el diagrama de la sección 6 que menciona `EN_TRASLADO` está desactualizado y se ignora.

Reglas de fechas: `death.at` no puede ser anterior al nacimiento (ni al ingreso, si está en Guachera) ni posterior al ahora. `exit.at`, si viene, no puede ser anterior a `admittedAt + 56 días` ni posterior al ahora.

### D-002 — Reglas calculadas, sin scheduler

`readyForTransfer` y `readyForExit` se calculan al leer, con un `Clock` inyectable y la zona `America/Argentina/Cordoba`. No hay proceso programado. Esto permite testear el borde de 56 días con un reloj fijo.

El `Clock` de la aplicación está truncado a segundos: el contrato muestra los instantes sin fracción y el ida y vuelta por la columna los recortaría igual. Así la respuesta es estable y comparable como texto.

### D-003 — H2 en memoria para el demo

El demo tiene que arrancar sin PostgreSQL ni Docker. `application-demo.yml` usa H2, `ddl-auto=create-drop` y `spring.flyway.enabled=false`. Flyway sigue siendo dueño del esquema en `dev` y producción. La dependencia `com.h2database:h2` (runtime) es la única nueva.

### D-004 — Usuario del demo en el body

Sin autenticación real, cada request envía `createdBy` o `performedBy` con el email de la sesión mock. Se guarda en el evento (`performed_by`) como registro de quién hizo cada cosa; el ternero sólo conserva `created_at`, el instante de registro. El usuario no se duplica en la fila del ternero porque el evento `CREATED` ya lo registra. Es una decisión **sólo para el demo**: una feature futura de identidad lo reemplazará por `IdentityPort` y el campo se eliminará del contrato.

### D-005 — Un identificador canónico

`senasaId` es la identidad (10 caracteres, expresión regular de RF-01) y es único entre animales no terminales. `caravana` queda como dato opcional de la caravana física y no identifica. El prototipo usa `botonIdentificatorio` y `caravana` como si fueran dos identidades; 002 unifica la UI.

### D-006 — Contrato público mínimo

Se crea `AnimalsPort` en el paquete raíz, con lectura por id, siguiendo el patrón de `inventory`. Ninguna otra feature importa `animals.internal`. Las features 002–005 consumen HTTP, no Java.

### D-007 — Medicamentos de Pre-parto como conjunto cerrado

El formulario de Pre-parto define cinco tratamientos iniciales: `NIKETAMIDA`, `DEXA`, `METACAM`, `BISOLVON` y `ATB`. Se modelan como enum (`Drug`) para que el contrato y Swagger expongan el conjunto y el alta rechace fármacos fuera de él sin validación duplicada en el frontend. Dosis y hora siguen siendo datos libres.

La feature 013 (integración de inventario) reemplaza este enum por una referencia al catálogo de farmacia. Ese cambio modifica la columna `drug`, no el contrato de la respuesta, que seguirá devolviendo un identificador de medicamento.

### D-008 — La auditoría vive en la línea de tiempo, no en la fila

`calf` no duplica la auditoría. Se eliminan `created_by` y `updated_at`: el evento `CREATED` ya guarda quién y cuándo, y los eventos `ADMITTED`, `DIED` y `EXITED` registran cada transición con `performed_by` y `at`. El ternero conserva sólo `created_at`, el instante de registro que devuelve el contrato.

Los timestamps de estado no son auditoría y se quedan: `admitted_at` es input de la regla de 56 días (D-001) y `exited_at`, `death_at`, `death_cause` y `admission_weight_kg` son el estado actual que expone la respuesta.

### D-009 — Un solo cuerpo de error y banderas omitidas

Toda respuesta de error de la feature usa `ApiError` (`message`, `status`, `timestamp`, `path`), en `shared/web`, con el instante tomado del `Clock` de la aplicación. `AnimalsExceptionHandler` está acotado al paquete `animals` y ordenado con precedencia máxima para ganarle al catch-all de `inventory`, que convertiría estos casos en otros códigos. No maneja `Exception` genérica: un fallo inesperado no se disfraza de error de cliente. Una variable de ruta o un filtro que no se puede convertir también es `400`, no `500`.

Jackson 3 falla ante un `null` para un primitivo, a diferencia de Jackson 2. Las banderas clínicas del alta (`colostrumGiven`, `stands`, `breathingDifficulty`, `weakness`, `malformations`, `dystocicBirth`) son opcionales: sólo `senasaId`, `birthDateTime`, `birthType`, `sex`, `motherCow`, `generalState`, `mucousColor`, `suctionReflex` y `createdBy` son obligatorios. Por eso la aplicación desactiva `fail-on-null-for-primitives` y una bandera ausente se lee como `false`.

### D-010 — `detail` es el texto humano del evento

`calf_event.detail` guarda el texto que la línea de tiempo muestra al usuario y no reemplaza a `type`: `type` es el valor de máquina (ícono, color, filtros y validación) y `detail` es lo que se lee. Por eso el evento `DIED` guarda la causa (`"Neumonía"`), que ningún enum puede contener, y los otros tres guardan una etiqueta fija que hoy se deduce de `type` (`"Alta en Pre-parto"`, `"Alta en Guachera"`, `"Egreso a transición"`).

La etiqueta repetida es redundante a propósito: el backend es dueño de la redacción, igual que es dueño de las ventanas de tiempo (D-002), y el frontend sólo muestra. Una pantalla que prefiera no renderizar `detail` puede ignorarlo sin consecuencias; la columna sigue siendo el lugar donde entra el texto libre que RF-06 pide para observaciones, vacunaciones y cambios de dieta, que ningún enum puede codificar. Borrarla ahorra un `VARCHAR(255)` por evento y obliga a una migración Flyway cuando llegue el primer evento con texto del usuario.

Costo aceptado: hoy tres de los cuatro eventos escriben una etiqueta derivable de `type`, y el `detail` de `DIED` duplica `death_cause` mientras no exista un flujo de corrección (D-008).

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | Un alta válida devuelve `201`, estado `EN_PREPARTO` y un evento `CREATED`. | IT |
| AC-02 | Un SENASA con formato inválido devuelve `400` y no crea nada. | IT + test unitario del validador |
| AC-03 | Un SENASA repetido en un animal activo devuelve `409`. | IT |
| AC-04 | `GET /calves/ready-for-transfer` devuelve sólo `EN_PREPARTO` marcados por el partero (`readyByPartero`). | IT |
| AC-05 | El alta en Guachera pasa a `EN_GUACHERA`, guarda `admittedAt` y agrega el evento. | IT |
| AC-06 | Si el SENASA enviado no coincide, devuelve `422` y el ternero no cambia. | IT |
| AC-07 | La muerte en `EN_PREPARTO` o `EN_GUACHERA` pasa a `MUERTO` con fecha y causa. | IT |
| AC-08 | Una muerte sin causa devuelve `400`. | IT |
| AC-09 | El egreso antes de 56 días devuelve `409`; a los 56 días pasa a `EGRESADO_TRANSICION`. | IT con reloj fijo |
| AC-10 | Cualquier transición desde un estado terminal devuelve `409`. | IT |
| AC-11 | `GET /calves/{id}` devuelve `readyForTransfer`, `readyForExit` y `ageHours` coherentes. | IT |
| AC-12 | Los eventos se devuelven en orden cronológico. | IT |
| AC-13 | La app arranca con `SPRING_PROFILES_ACTIVE=dev,demo` sin PostgreSQL y carga los datos de demo. | Test de contexto |
| AC-14 | `./mvnw test` pasa sin PostgreSQL. | Ejecución local |
| AC-15 | Ninguna clase fuera de `animals` depende de `animals.internal`. | ArchUnit |

## Contrato de API

Base: `/api/v1/calves`.

| Método | Ruta | Uso |
|---|---|---|
| `POST` | `/` | Alta. Devuelve `201`. |
| `GET` | `/` | Lista. Filtros: `status`, `q` (SENASA parcial). |
| `GET` | `/{id}` | Detalle. |
| `GET` | `/ready-for-transfer` | `EN_PREPARTO` con `readyByPartero = true`, más antiguos primero. |
| `POST` | `/{id}/ready` | Marca listo al partero (`readyByPartero`). |
| `POST` | `/{id}/admission` | Alta en Guachera. |
| `POST` | `/{id}/death` | Baja por muerte. |
| `POST` | `/{id}/exit` | Egreso a transición. |
| `GET` | `/{id}/events` | Línea de tiempo. |

Errores: `400` validación, `404` no encontrado, `409` transición inválida o SENASA duplicado, `422` SENASA que no coincide. Formato `ApiError`: `{ message, status, timestamp, path }`.

### Alta

```json
{
  "senasaId": "AR001A0001",
  "caravana": "1234567890",
  "birthDateTime": "2026-12-14T06:30:00",
  "birthType": "A1",
  "sex": "M",
  "weightKg": 38.0,
  "motherCow": "AR001M0147",
  "colostrumGiven": true,
  "colostrumTime": "07:00:00",
  "colostrumBrix": 22.5,
  "generalState": "ESTABLE",
  "mucousColor": "ROSADO",
  "suctionReflex": "NORMAL",
  "stands": true,
  "breathingDifficulty": false,
  "weakness": false,
  "malformations": false,
  "dystocicBirth": false,
  "notes": "",
  "treatments": [
    { "drug": "NIKETAMIDA", "dose": "2 ml", "appliedAt": "06:00:00" }
  ],
  "createdBy": "partero@campo.com"
}
```

Respuesta `201` (campos del request + los que agrega el servidor):

```json
{
  "id": "0b0f4f7e-8a4d-4f4e-9d0e-2f7c1a9b3c11",
  "status": "EN_PREPARTO",
  "ageHours": 3,
  "readyForTransfer": false,
  "readyForExit": false,
  "admittedAt": null,
  "admissionWeightKg": null,
  "exitedAt": null,
  "deathAt": null,
  "deathCause": null,
  "createdAt": "2026-12-14T09:40:00",
  "events": [
    { "type": "CREATED", "at": "2026-12-14T09:40:00", "performedBy": "partero@campo.com", "detail": "Alta en Pre-parto" }
  ]
}
```

### Transiciones

```json
POST /api/v1/calves/{id}/admission
{ "senasaId": "AR001A0001", "admissionWeightKg": 40.0, "performedBy": "veterinario@campo.com" }

POST /api/v1/calves/{id}/death
{ "at": "2026-12-14T18:00:00", "cause": "Neumonía", "performedBy": "partero@campo.com" }

POST /api/v1/calves/{id}/exit
{ "at": "2027-02-08T09:00:00", "performedBy": "veterinario@campo.com" }
```

`at` es `ISO_LOCAL_DATE_TIME` (sin offset) en la zona configurada. En `exit` es opcional: si falta, se usa el ahora del `Clock`.

### Transición inválida

```json
{
  "message": "El ternero no cumple las 8 semanas para egresar.",
  "status": 409,
  "timestamp": "2026-12-16T10:12:00",
  "path": "/api/v1/calves/0b0f.../exit"
}
```

## Modelo de datos

Todo lo crea Hibernate en el perfil `demo`; no hay migración en esta feature.

`calf`:

| Columna | Tipo | Restricción |
|---|---|---|
| `id` | `UUID` | PK |
| `senasa_id` | `VARCHAR(10)` | not null; único entre no terminales (validado en servicio) |
| `caravana` | `VARCHAR(32)` | null |
| `birth_date_time` | `TIMESTAMP` | not null |
| `birth_type` | `VARCHAR(2)` | `A0`–`A9` |
| `sex` | `VARCHAR(1)` | `M` / `H` |
| `weight_kg` | `NUMERIC(5,1)` | null |
| `mother_cow` | `VARCHAR(32)` | null |
| `colostrum_given` | `BOOLEAN` | not null |
| `colostrum_time` | `TIME` | null; obligatorio si `colostrum_given` |
| `colostrum_brix` | `NUMERIC(4,1)` | null; `0.0`–`40.0`; obligatorio si `colostrum_given` |
| `colostrum_donor_cow` | `VARCHAR(10)` | null; formato SENASA `^[0-9]{10}$`; madre donante del calostro (V15) |
| `general_state` | `VARCHAR(16)` | `ESTABLE`, `DEPRIMIDO`, `CRITICO` |
| `mucous_color` | `VARCHAR(16)` | `ROSADO`, `PALIDO`, `CIANOTICO`, `ICTERICO` |
| `suction_reflex` | `VARCHAR(16)` | `NORMAL`, `DEBIL`, `AUSENTE` |
| `stands` | `BOOLEAN` | not null |
| `breathing_difficulty` | `BOOLEAN` | not null |
| `weakness` | `BOOLEAN` | not null |
| `malformations` | `BOOLEAN` | not null |
| `dystocic_birth` | `BOOLEAN` | not null |
| `notes` | `VARCHAR(500)` | null |
| `status` | `VARCHAR(24)` | not null |
| `admitted_at` | `TIMESTAMP` | null |
| `admission_weight_kg` | `NUMERIC(5,1)` | null |
| `exited_at` | `TIMESTAMP` | null |
| `death_at` | `TIMESTAMP` | null |
| `death_cause` | `VARCHAR(200)` | null |
| `created_at` | `TIMESTAMP` | not null; instante de registro, igual al evento `CREATED` |

`calf_treatment`: `id`, `calf_id`, `drug`, `dose`, `applied_at`. `drug` es el enum `NIKETAMIDA`, `DEXA`, `METACAM`, `BISOLVON`, `ATB` (D-007); `dose` y `applied_at` son libres.
`calf_event`: `id`, `calf_id`, `type` (`CREATED`, `ADMITTED`, `DIED`, `EXITED`), `at`, `performed_by`, `detail`.

## Restricciones no funcionales

- **Auditoría (RNF-02):** cada transición agrega un evento con fecha, hora y `performedBy`. No hay borrado ni edición de eventos. El usuario viene del body (D-004).
- **Idempotencia/offline (RNF-03):** fuera del demo. El alta repetida con el mismo SENASA se rechaza por unicidad, no por clave de idempotencia.
- **Responsive (RNF-01):** no aplica al backend; 002–005 lo verifican en la UI.

## Preguntas abiertas

1. ¿El egreso se permite antes de los 56 días con una justificación del veterinario? Propuesta: no en el demo, regla estricta; si se necesita, se agrega `reason` en 005.
2. ¿La baja en Guachera se muestra en el demo o alcanza con el egreso? El backend soporta ambas; la UI depende del tiempo de 005.

## Referencias

- Propuesta funcional: `spec/product/proposal.md`, secciones 3 y 4.
- Prototipo: `client/src/types/ternero.ts`, `client/src/modules/preparto/hooks/usePrePartoState.ts`.
- Patrón de feature: `server/src/main/java/com/databovis/gbovi/inventory/InventoryPort.java`.
