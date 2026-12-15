# Feature 004 — Traslado y alta en Guachera

| Campo | Valor |
|---|---|
| Estado | `en implementación` |
| Depende de | 002 (cliente HTTP, tipos canónicos, adapter y proxy de Vite); 001 (contrato backend, implementado) |
| Bloquea | 005 |
| Requisitos | RF-04 (parcial, sin novedad del peón), RF-05; RNF-01, RNF-02 |
| Rama sugerida | `feature/004-traslado-y-alta-en-guachera` |

> Spec aprobado el 2026-12-07. Las decisiones D-001 a D-008 quedan cerradas. Contrato de 002 verificado el 2026-12-08 (PR #7); ver `Preguntas abiertas`.
>
> **Actualización 2026-12-13 (Feature A):** la ventana por edad (24 h) se reemplaza por el marcado explícito del partero, persistido. Un ternero de Pre-parto está listo para trasladar sólo si el partero lo marcó: la edad no hace listo a nadie. Esta actualización **reemplaza** lo que el texto original diga sobre las 24 h y sobre el "backend congelado / sin cambios / sin migraciones". Ver `Actualización 2026-12-13 — Feature A` al final del documento.

## Contexto

Hoy el área **Ingresos Futuros** del veterinario lista `preParto.listos`, es decir los terneros que el partero marcó a mano como `LISTO` en el prototipo. El alta en Guachera es un cambio local (`vetAction(id, "INGRESADO")`) sobre el estado en memoria: no llama a la API, no valida el SENASA físico, no consulta la disponibilidad en el backend y no registra auditoría.

El backend de la feature 001 ya expone el contrato real:

- `GET /api/v1/calves/ready-for-transfer`: terneros `EN_PREPARTO` que el partero marcó como listos, más antiguos primero.
- `GET /api/v1/calves/{id}`: detalle completo del ternero.
- `POST /api/v1/calves/{id}/admission`: transición `EN_PREPARTO → EN_GUACHERA`.

La feature 002 es la que introduce el cliente HTTP, los tipos canónicos y el proxy de Vite. Esta feature conecta la cola de traslado y el alta del veterinario a ese contrato, y usa los errores del backend (`409`, `422`) como parte de lo que el demo quiere mostrar: no es un CRUD, hay lógica de negocio.

**Alcance de datos:** el demo sigue sin persistencia. El backend usa H2 en memoria (`dev,demo`); esta feature no crea tablas ni migraciones.

## Alcance

Incluye:

- Reemplazar la cola de "Ingresos Futuros" por la lista real de `GET /ready-for-transfer` (sólo `EN_PREPARTO` marcados por el partero).
- Mostrar por fila el SENASA, la fecha/hora de nacimiento y una edad calculada **sólo para display**. La disponibilidad (la marca del partero) la decide el backend, nunca el cliente.
- Ver el detalle del ternero bajo demanda (`GET /{id}`): caravana, sexo, vaca madre, peso, estado general, mucosas, reflejo de succión y notas.
- Diálogo de alta en Guachera: confirmación editable del SENASA físico, peso de ingreso opcional y `performedBy` tomado de la sesión mock.
- Manejo de errores con el `ApiError` del backend: `400`, `404`, `409`, `422` y error de red.
- Actualización de la cola y del panel de Guachera después de un alta exitosa.
- Adaptación del ternero canónico al modelo del prototipo para que el panel de Guachera siga funcionando.
- Estados de carga, vacío y error; comportamiento responsive.

No incluye:

- **Novedad o impedimento del Peón de Guachera (RF-04).** El backend no lo soporta y el recorrido del demo lo asigna al veterinario. Queda documentado como deuda post-demo; el rol `PEON_GUACHERA` es de 007.
- ~~Cambios de backend: no se agregan endpoints, eventos ni campos, y no se modifica la regla de admisión de 001.~~ Superado por la Feature A: se agregan columnas, endpoint y evento de forma aditiva.
- Etapas internas de Guachera, litros, farmacia, stock y egreso (005, 011, 012, 013).
- Autenticación real. `performedBy` sale del login mock y 007 lo reemplaza.
- Offline e idempotencia (RNF-03). El demo es una sesión guiada.
- Cliente HTTP, proxy de Vite o tipos canónicos base: los introduce 002; 004 los reutiliza y extiende.

## Decisiones

### D-001 — Alcance acotado: sin novedad del peón

La entrega de 004 en el roadmap es "lista de los terneros marcados por el partero y alta del veterinario con validación de SENASA". RF-04 completo también pide que el Peón registre una novedad de impedimento, pero el backend no tiene campo, evento ni endpoint para eso, y el demo se recorre desde el usuario veterinario.

Se implementa la cola y el alta del veterinario. La novedad del peón queda como deuda explícita: el rol llega en 007 y la funcionalidad en una feature post-demo. Costo aceptado: RF-04 se cumple parcialmente en el demo.

### D-002 — `CalfSummary` para la cola y detalle bajo demanda

`GET /ready-for-transfer` devuelve `CalfSummary` (`id`, `senasaId`, `status`, `birthDateTime`, `admittedAt`), no el ternero completo. La cola se construye con ese payload y, cuando el veterinario abre un ternero, se pide `GET /{id}` para mostrar la ficha completa.

No se cambia el endpoint para que devuelva `CalfResponse` (001 está congelado) ni se hacen N+1 requests por cada fila. Costo: un request extra al abrir el diálogo; si falla, el alta sigue disponible con los datos del resumen.

### D-003 — La cola es la compuerta; la admisión no revalida la marca del partero

El backend permite admitir cualquier ternero `EN_PREPARTO`, esté marcado o no: la disponibilidad (la marca del partero) vive en el listado, no en la transición. Esta feature no cambia 001. La UI sólo ofrece el alta desde la cola, que ya viene filtrada por el backend.

Riesgo aceptado para el demo: un request manual podría admitir un ternero sin marcar. No es un caso del guion. Post-demo se evalúa mover la regla al servicio de admisión.

### D-004 — `performedBy` sale de la sesión mock

Sin autenticación real, el alta envía el email del usuario mock activo (`useAuth.currentUser.email`), no un campo editable. El backend valida formato de email y registra el evento `ADMITTED` con `performedBy` y `at`. 007 reemplaza este dato por el usuario autenticado.

### D-005 — Adapter canónico → prototipo para el panel de Guachera

El panel de Guachera sigue tipado con el `Ternero` del prototipo (`estadoPreparto`, `etapaActual`, `caravana`). 002 dejó `toTernero(calf)` inline en `App.tsx` y sólo cubre el alta de Pre-parto; 004 lo extrae a `client/src/api/adapters.ts` y lo extiende para que un `EN_GUACHERA` se vea como `INGRESADO`, con `admittedAt` y `admissionWeightKg`.

Así el ternero recién admitido aparece en el panel sin reescribir las pantallas de etapas. El adapter es el único lugar que conoce ambos modelos; 005/011 lo reemplazan cuando el panel migre al modelo canónico.

| Canónico (`CalfResponse`) | Prototipo (`Ternero`) | Nota |
|---|---|---|
| `id` (UUID) | `id` | |
| `senasaId` | `senasaId` + `botonIdentificatorio` | Hasta que 002 unifique la identidad en la UI; 002 hoy deja `botonIdentificatorio` vacío |
| `caravana` | `caravana` | |
| `birthDateTime` | `fechaNacimiento` + `horaParto` | Separar el ISO local |
| `sex` (`M`/`H`) | `sexo` | |
| `weightKg` | `peso` | Peso de nacimiento |
| `admissionWeightKg` | `peso` | En el alta, si viene |
| `motherCow` | `vacaMadre` | |
| `generalState` | `estadoGeneral` | `ESTABLE` → `Estable`, etc. |
| `status = EN_GUACHERA` | `estadoPreparto = INGRESADO` | Es lo que filtra el panel |
| `admittedAt` | `fechaIngresoGuachera` | |
| — | `etapaActual = JAULAS` (hembra) / `RECIBIDOR` (macho) | Default de frontend para un ingreso nuevo, por sexo |
| `createdAt` | `fechaCreacion` | |

El `toTernero` actual de 002 sólo mapea los campos del resumen y hardcodea el resto: `estadoPreparto: "EN_PREPARTO"`, `vacaMadre: ""`, `botonIdentificatorio: ""`, sin `fechaIngresoGuachera` ni `etapaActual`. 004 completa el mapeo de esta tabla, manteniendo `senasaId` y completando `botonIdentificatorio` para las vistas que muestran ese campo.

`notes` y los campos clínicos que el prototipo no modela se muestran en el diálogo desde el canónico; no se fuerzan dentro de `Ternero`.

### D-006 — El mensaje de error lo redacta el backend

La UI muestra el mensaje del backend (`ApiRequestError.body?.message`) tal cual para `400`, `404`, `409` y `422`. No duplica textos de negocio en el cliente. Para error de red o `500` inesperado usa un mensaje genérico con reintento. Esto mantiene una sola redacción (la del backend) y evita que el frontend invente causas.

### D-007 — La cola vive en el módulo `guachera`

El alta en Guachera es el límite del área de Guachera. La nueva cola se crea en `client/src/modules/guachera` y reemplaza a `VetIngresos` en el área `ingresos` del veterinario. Así no quedan dos fuentes de "listos" (la de `preParto.listos` y la de la API).

El contador del sidebar deja de leer `preParto.listos.length` y pasa a leer el largo de la cola de traslado. El resto de `VetDashboard` no se refactoriza en esta feature.

### D-008 — Sin dependencias nuevas

Se usa `fetch` a través del cliente HTTP de 002, y los componentes Tailwind/Radix ya presentes. No se agrega axios, librería de formularios ni framework de tests. El proyecto no tiene runner de tests de frontend y crearlo es otra feature; la verificación es `pnpm build` más el guion manual.

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | La cola muestra exactamente los terneros de `GET /ready-for-transfer`; no hay filtro por edad en el cliente. | Manual + `curl` al endpoint |
| AC-02 | Si no hay terneros listos, la cola muestra un estado vacío claro. | Manual con la cola vacía |
| AC-03 | Si el fetch falla, se muestra un error con botón de reintento y no se rompe la pantalla. | Manual apagando el backend |
| AC-04 | Abrir un ternero muestra su ficha completa desde `GET /{id}`: SENASA, caravana, nacimiento, sexo, madre, peso, estado general y notas. | Manual |
| AC-05 | Un alta con SENASA coincidente devuelve `200`, cierra el diálogo, quita la fila de la cola y el ternero aparece en el panel de Guachera. | Manual (guion del demo) |
| AC-06 | Un SENASA distinto devuelve `422`, muestra el mensaje del backend y no modifica la cola ni el ternero. | Manual + `curl` |
| AC-07 | Un alta sobre un ternero ya ingresado o terminal devuelve `409`, muestra el mensaje y refresca la cola. | Manual |
| AC-08 | Un SENASA faltante o con formato inválido devuelve `400` y muestra el mensaje de validación. | Manual |
| AC-09 | El peso de ingreso es opcional; vacío se envía como `null`. Un valor ≤ 0 o con más de un decimal se bloquea en el cliente y, si llega, el backend responde `400`. | Manual |
| AC-10 | `performedBy` es el email del usuario mock activo y no es editable. | Revisión de código |
| AC-11 | Sin red, el alta muestra un error claro y no aplica cambios optimistas. | Manual apagando el backend |
| AC-12 | Mientras el alta está en curso, el botón se deshabilita y no se envía dos veces. | Manual + revisión de código |
| AC-13 | La cola y el diálogo son usables en viewport de 360 px. | Manual responsive |
| AC-14 | `pnpm build` pasa y `./mvnw test` sigue verde (backend intacto). | Ejecución local |
| AC-15 | No se agregan dependencias y ningún `fetch` queda fuera del módulo de API. | Revisión de código |
| AC-16 | Con el seed demo, `AR001A0003` (30 h) y `AR001A0004` (50 h) aparecen; `AR001A0001` (5 h) y `AR001A0002` (12 h) no aparecen. | Manual con `dev,demo` |

## Contrato de API

Contrato **congelado por la feature 001**. Esta feature no lo modifica; sólo lo consume.

Base: `/api/v1/calves`.

| Método | Ruta | Uso en 004 |
|---|---|---|
| `GET` | `/ready-for-transfer` | Cola de traslado. |
| `GET` | `/{id}` | Ficha del ternero al abrir el alta. |
| `POST` | `/{id}/admission` | Alta en Guachera. |

### Cola de traslado

`GET /api/v1/calves/ready-for-transfer` → `200` con `List<CalfSummary>`, ordenado por `birthDateTime` ascendente (más antiguos primero). Regla: sólo `EN_PREPARTO` con `readyByPartero = true`; la edad no decide.

```json
[
  {
    "id": "0b0f4f7e-8a4d-4f4e-9d0e-2f7c1a9b3c11",
    "senasaId": "AR001A0004",
    "status": "EN_PREPARTO",
    "birthDateTime": "2026-12-14T04:30:00",
    "admittedAt": null,
    "readyByPartero": true
  }
]
```

### Detalle

`GET /api/v1/calves/{id}` → `200` con `CalfResponse` (respuesta completa de 001). Campos relevantes para esta pantalla: `senasaId`, `caravana`, `birthDateTime`, `sex`, `motherCow`, `weightKg`, `generalState`, `mucousColor`, `suctionReflex`, `notes`, `status`, `ageHours`, `readyForTransfer`. `404` si no existe.

### Alta en Guachera

```json
POST /api/v1/calves/{id}/admission
{
  "senasaId": "AR001A0004",
  "admissionWeightKg": 41.5,
  "performedBy": "veterinario@campo.com"
}
```

- `senasaId`: obligatorio, se normaliza (trim + mayúsculas) y se valida con la expresión regular de RF-01. Debe coincidir con el del ternero.
- `admissionWeightKg`: opcional, positivo, hasta un decimal.
- `performedBy`: obligatorio, email.

Respuesta `200` con el `CalfResponse` ya en `EN_GUACHERA`, con `admittedAt`, `admissionWeightKg` y el evento `ADMITTED` agregado.

Errores: `400` validación o body inválido, `404` no encontrado, `409` estado inválido o terminal, `422` SENASA que no coincide. Formato `ApiError`:

```json
{
  "message": "El SENASA enviado (AR001A0009) no coincide con el del ternero (AR001A0004).",
  "status": 422,
  "timestamp": "2026-12-16T10:12:00",
  "path": "/api/v1/calves/0b0f.../admission"
}
```

Notas de contrato:

- Fechas en `ISO_LOCAL_DATE_TIME` sin offset, zona `America/Argentina/Cordoba`. El cliente las muestra tal cual; no las reescribe a UTC.
- `admittedAt` lo pone el servidor con su `Clock`; el cliente no envía fecha de ingreso.
- La admisión responde `200`, no `201`.
- Una segunda admisión devuelve `409`; no hay idempotencia key en el demo.

## Modelo de datos

No aplica en el alcance original.

~~No hay tablas, columnas ni migraciones nuevas.~~ La Feature A agrega tres columnas a `calf` (ver `Actualización 2026-12-13 — Feature A`). El esquema efímero lo crea Hibernate en el perfil `demo` a partir de la feature 001. La auditoría del alta es el evento `ADMITTED` que escribe el backend con `at` y `performedBy`.

## Restricciones no funcionales

- **Auditoría (RNF-02):** el alta agrega un evento `ADMITTED` con fecha, hora y `performedBy`. La UI no escribe auditoría ni permite borrar eventos. El mensaje de error no oculta ni inventa la causa.
- **Idempotencia/offline (RNF-03):** fuera del demo. No hay reintento automático ni cola offline; una segunda admisión se rechaza con `409`. El botón se deshabilita mientras hay un request en curso.
- **Responsive (RNF-01):** la cola y el diálogo se usan en móvil. En pantallas chicas la tabla degrada a tarjetas o scroll horizontal controlado, y el diálogo no supera el viewport.

## Preguntas abiertas

No quedan preguntas bloqueantes.

### Resueltas en la integración con 002 (2026-12-08)

- **Contrato del cliente:** 002 está mergeada (PR #7). El cliente vive en `client/src/api/calves.ts` y expone `listCalves`, `registerCalf`, `CalfSummary`, `CalfResponse`, `ApiError` y `ApiRequestError`. 004 agrega `getCalf`, `getReadyForTransfer`, `admitCalf` y `AdmissionRequest` (todo aditivo).
- **Adapter:** `toTernero` quedó inline en `App.tsx` y sólo cubre el resumen de Pre-parto. 004 lo extrae a `client/src/api/adapters.ts` y completa el mapeo de D-005.
- **Refresh compartido:** `refreshPreparto` sólo refresca `EN_PREPARTO` y oculta errores; la cola de traslado usa su propio `refresh` y no depende de él.
- **Errores:** `calves.ts` lanza `ApiRequestError` con `.status` y `.body: ApiError | null`; la UI usa `error.body?.message ?? error.message`.

### Resueltas al aprobar

- **Contadores del área `ingresos`:** se reemplazan por "listos para trasladar" y "más antiguo"; los estados del prototipo no existen en el modelo canónico.
- **Marca del partero en la admisión:** no se revalida en el backend durante el demo (D-003). Post-demo se evalúa junto con la idempotencia.
- **Email del veterinario:** se usa el del mock (`veterinario@campo.com`); el seed se alinea en 007.
- **Novedad del peón:** feature post-demo propia; 007 sólo identidad y roles.

## Actualización 2026-12-13 — Feature A: marcado por partero

> Sección **aditiva**. No reescribe la historia: deja constancia de lo que cambia y de lo que queda superado por esta actualización.

### Qué reemplaza

- **La disponibilidad la decide la marca del partero, no la edad.** `readyForTransfer = status == EN_PREPARTO && readyByPartero`. No hay ventana por edad: un ternero de 30 h sin marcar no aparece en la cola y uno marcado sí aparece, aunque tenga 11 h. La unión de 12 h que existió en un commit intermedio quedó descartada y no forma parte de la regla.
- **Se supera la restricción de "backend congelado / sin cambios / sin migraciones".** El backend de 001 se extiende de forma aditiva (columnas, DTOs, query, endpoint y evento). No se modifica ningún endpoint existente ni la máquina de estados: `readyByPartero` es un flag, no un nuevo `CalfStatus`.
- **AC-16 sigue vigente tal como está:** con el seed demo aparecen `AR001A0003` (30 h) y `AR001A0004` (50 h) —los dos marcados por el partero— y no aparecen `AR001A0001` (5 h) ni `AR001A0002` (12 h).

### Cambios de modelo y esquema

- Migración nueva `V3__calf_ready_by_partero.sql` (Flyway, no se edita `V2`):
  - `calf.ready_by_partero BOOLEAN NOT NULL DEFAULT FALSE`
  - `calf.ready_by_partero_at TIMESTAMP`
  - `calf.ready_by_partero_by VARCHAR(255)`
- Entidad `Calf`: `boolean readyByPartero`, `LocalDateTime readyByParteroAt`, `String readyByParteroBy`. Son campos del servidor: `CalfMapper.toEntity` los ignora.
- `CalfSummary`: agrega `boolean readyByPartero` al final.
- `CalfResponse`: agrega `boolean readyByPartero`, `LocalDateTime readyByParteroAt`, `String readyByParteroBy` junto a `readyForTransfer`.
- Evento de auditoría `READY_MARKED` (12 caracteres, entra en `calf_event.type VARCHAR(16)`) con `at` y `performedBy`.

### Endpoint nuevo

`POST /api/v1/calves/{id}/ready` con body `{ "performedBy": "email" }` (`@NotBlank @Email`; se hace `trim` en el servicio).

- Sólo `EN_PREPARTO`. `200` con el `CalfResponse` y `readyByPartero = true`.
- **Idempotente:** si ya estaba marcado, devuelve `200` sin agregar un segundo evento `READY_MARKED` ni pisar `readyByParteroAt`/`readyByParteroBy`.
- Errores: `400` body inválido o email inválido, `404` id inexistente, `409` estado distinto de `EN_PREPARTO` o terminal (mensaje: "Solo un ternero en Pre-parto puede marcarse listo.").

### Cola de traslado (GET /ready-for-transfer)

Devuelve `List<CalfSummary>`, siempre `EN_PREPARTO`, con `readyByPartero = true`, ordenada por `birthDateTime ASC, id ASC`. No cambia el contrato del endpoint (sólo se agrega `readyByPartero` a cada fila).

### Criterios de aceptación nuevos

| ID | Criterio | Verificación |
|---|---|---|
| AC-17 | Un ternero sin marcar no aparece en la cola aunque hayan pasado 30 h: la edad no hace listo. | Test de servicio con `Clock` fijo |
| AC-18 | Un ternero de 11 h marcado listo aparece en la cola y `readyForTransfer = true`. | Test de servicio/controller con `Clock` fijo |
| AC-19 | `readyForTransfer` del detalle sólo es `true` para un `EN_PREPARTO` marcado. | Test de controller |
| AC-20 | El marcado persiste (`readyByParteroAt`, `readyByParteroBy`) y se lee desde la API. | Test de servicio + controller |
| AC-21 | El marcado es idempotente y queda auditado: una sola `READY_MARKED` con `performedBy` y `at` del `Clock`. | Test de servicio + controller |
| AC-22 | Un ternero terminal o ya admitido no se puede marcar listo (`409`); un body inválido o sin `performedBy` es `400`. | Test de controller |

`EXIT_WINDOW_DAYS = 56` queda intacto. No se agregan dependencias.

## Referencias

- Propuesta funcional: `spec/product/proposal.md`, secciones 3 y 4 (RF-04, RF-05).
- Contrato backend: `spec/features/001-modelo-de-ternero-y-transiciones/spec.md` (D-001, D-002, D-004, D-005; contrato de API).
- Roadmap: `spec/constitution/roadmap.md` (entrega de 004 y recorrido del demo).
- Stack y estado real: `spec/constitution/tech-stack.md`.
- Prototipo actual: `client/src/modules/preparto/views/VetIngresos.tsx`, `client/src/app/App.tsx` (`vetAction`), `client/src/types/ternero.ts`, `client/src/modules/guachera/hooks/useGuacheraState.ts`.
- Backend implementado: `server/src/main/java/com/databovis/gbovi/animals/internal/controller/CalfController.java`, `.../service/impl/CalfServiceImpl.java`, `.../config/DemoDataSeeder.java`.
