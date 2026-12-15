# Tasks — Feature 004: Traslado y alta en Guachera

> Actualizar a medida que se completan. Una tarea sin evidencia no está hecha.

## 0. Decisiones

- [x] Aprobar el alcance acotado al demo: sin novedad del peón (D-001) y sin cambios de backend (D-002, D-003).
  - Aprobado el 2026-12-07; contrato de 002 verificado el 2026-12-08.
- [x] Confirmar el contrato de 002 (mergeada en PR #7): `calves.ts` con `ApiRequestError`, `toTernero` inline en `App.tsx`, proxy `/api` y `refreshPreparto`.
  - Verificado el 2026-12-08. 004 agrega `getCalf`, `getReadyForTransfer`, `admitCalf` y `AdmissionRequest`; extrae el adapter.
- [x] Confirmar que 001 queda congelado: no se agregan endpoints, eventos, campos ni migraciones.
  - Aprobado en D-002/D-003; el plan de 004 no toca `server/`.

## 1. Cliente HTTP

- [x] Verificar el proxy `/api` de Vite y la base URL que introduce 002.
  - Hecho cuando: `GET /api/v1/calves/ready-for-transfer` responde desde el dev server sin CORS.
  - Evidencia: `client/vite.config.ts` proxya `/api` → `http://localhost:8080`; el endpoint respondió `200` (verificado con `dev,demo`).
- [x] Agregar `AdmissionRequest` a `calves.ts`; reutilizar `CalfSummary`, `CalfResponse`, `ApiError` y `ApiRequestError`.
  - Hecho cuando: los tipos reflejan el JSON real de 001 y no se duplican los existentes.
  - Evidencia: `AdmissionRequest { senasaId; admissionWeightKg?; performedBy }` coincide con `AdmissionRequest.java`; no se redefinen tipos existentes.
- [x] Agregar `getCalf(id)`, `getReadyForTransfer()` y `admitCalf(id, body)` en `calves.ts`.
  - Hecho cuando: devuelven datos tipados y propagan `ApiRequestError` en respuestas no-2xx.
  - Evidencia: implementados sobre `request<T>()`; `admitCalf` devuelve `CalfResponse` y `409`/`422` verificados por curl.
- [x] Verificar el parseo de `ApiRequestError` (`status`, `body?.message`) para `400`, `404`, `409` y `422`.
  - Hecho cuando: el mensaje del backend llega intacto a la UI.
  - Evidencia: `describeError` usa `error.body?.message` para esos status; `422` y `409` verificados con sus mensajes reales.

## 2. Cola de traslado

- [x] Crear `useTransferQueue` con `calves`, `loading`, `error`, `refresh`, `open`, `admit`.
  - Hecho cuando: pide la cola al montar y refresca después de un alta.
  - Evidencia: hook en `modules/guachera/hooks/useTransferQueue.ts`; `useEffect` inicial + `refresh()` tras `admit` exitoso.
- [x] Crear `GuacheraTransferQueue` con la tabla de SENASA, nacimiento, edad de display y acciones.
  - Hecho cuando: muestra exactamente lo que devuelve el backend, sin filtrar por edad en el cliente.
  - Evidencia: renderiza `queue.calves` sin filtros; el backend devolvió `AR001A0004` y `AR001A0003`.
- [x] Implementar estados de carga, vacío y error con reintento.
  - Hecho cuando: apagar el backend no rompe la pantalla y "Reintentar" vuelve a pedir la lista.
  - Evidencia: tres estados con botón de reintento que llama a `refresh`; error de red cae en mensaje genérico.
- [x] Calcular la edad sólo para display a partir de `birthDateTime`.
  - Hecho cuando: no se usa para decidir la pertenencia a la cola ni para reordenar.
  - Evidencia: `displayAge()` sólo formatea horas/días; no filtra ni ordena.

## 3. Detalle y alta

- [x] Al abrir una fila, pedir `GET /{id}` y mostrar la ficha (SENASA, caravana, nacimiento, sexo, madre, peso, estado general, mucosas, reflejo, notas).
  - Hecho cuando: el diálogo muestra el detalle o un aviso de error sin bloquear el alta.
  - Evidencia: `open(id)` pide `getCalf`; `AdmissionDialog` muestra todos los campos y avisa el error sin bloquear el alta.
- [x] Crear `AdmissionDialog` con SENASA prellenado y editable, peso opcional y `performedBy` de sólo lectura.
  - Hecho cuando: `performedBy` sale de `currentUser.email` y no se puede editar.
  - Evidencia: `performedBy={currentUser?.email}` en la cola, renderizado como texto no editable.
- [x] Validar en el cliente SENASA requerido y peso positivo con hasta un decimal.
  - Hecho cuando: los valores inválidos no se envían; vacío se envía como `null`.
  - Evidencia: regex `^\d+([.]\d)?$` + `> 0`; vacío → `admissionWeightKg: null`.
- [x] Implementar el submit con estado `submitting` y botón deshabilitado.
  - Hecho cuando: no se disparan dos requests por doble click.
  - Evidencia: `submitting` deshabilita inputs y botón y muestra spinner.
- [x] Mostrar el mensaje del backend (`ApiRequestError.body?.message ?? error.message`) para `400`, `404`, `409` y `422`; error genérico con reintento para red o `500`.
  - Hecho cuando: el `422` por SENASA distinto se ve tal cual lo redacta el backend.
  - Evidencia: `422` verbatim ("El SENASA enviado ... no coincide ...") y `409` ("Sólo un ternero en Pre-parto ...") verificados; red/500 → mensaje genérico.
- [x] En `200`, cerrar el diálogo, refrescar la cola y notificar con el `CalfResponse`.
  - Hecho cuando: la fila desaparece sin recargar la página.
  - Evidencia: `admit` en `200` cierra, `refresh()` y llama `onAdmitted(calf)`.

## 4. Integración con Guachera

- [x] Extraer `toTernero` de `App.tsx` a `client/src/api/adapters.ts` y completar el mapeo de D-005: `EN_GUACHERA → INGRESADO`, `senasaId` + `botonIdentificatorio`, `vacaMadre`, `admittedAt → fechaIngresoGuachera`, `admissionWeightKg → peso` y `etapaActual = RECIBIDOR`.
  - Hecho cuando: el ternero admitido entra en el panel de Guachera con identificador, madre, etapa y días correctos.
  - Evidencia: `adapters.ts` acepta `CalfSummary | CalfResponse`; el `200` de admisión trae `admittedAt=2026-12-08T17:25:40`, `admissionWeightKg=41.5`, `motherCow=AR001M0158`.
- [x] Implementar `onAdmitted(calfResponse)` en `App.tsx` para upsertar el ternero adaptado.
  - Hecho cuando: el panel de Guachera lo muestra sin un GET extra.
  - Evidencia: `handleAdmitted` hace upsert por `id` canónico en `serverTerneros` y actualiza `selected`.
- [x] Reemplazar el branch `ingresos` de `VetDashboard` por `GuacheraTransferQueue`.
  - Hecho cuando: el área muestra la cola real y ya no usa `preParto.listos`.
  - Evidencia: `<GuacheraTransferQueue queue={transferQueue} currentUser={currentUser} />` en el área `ingresos`.
- [x] Cambiar el badge del sidebar de `preParto.listos.length` a `transferQueue.calves.length`.
  - Hecho cuando: el contador coincide con la cola.
  - Evidencia: badge de nav y bloque "Listos para ingresar" usan `transferQueue.calves.length`.
- [x] Dejar de importar `VetIngresos.tsx`; eliminarlo sólo si 002/003 no lo usan.
  - Hecho cuando: no quedan imports muertos.
  - Evidencia: `VetDashboard` ya no importa `VetIngresos`; el archivo se conserva porque 003 aún no lo descarta.

## 5. Verificación

- [x] `./mvnw test` verde sin cambios en `server/`.
  - Evidencia: `Tests run: 46, Failures: 0, Errors: 0`, `BUILD SUCCESS`; `server/` sin cambios.
- [x] `pnpm build` verde.
  - Evidencia: `vite build` → `✓ built`, 2254 módulos.
- [x] Con `dev,demo`, la cola muestra `AR001A0003` y `AR001A0004`, y no muestra `AR001A0001` ni `AR001A0002`.
  - Evidencia: `GET /ready-for-transfer` devolvió `AR001A0004` (50 h) y `AR001A0003` (30 h), sin `0001`/`0002`.
- [x] Alta correcta: desaparece de la cola y aparece en Guachera.
  - Evidencia: `POST` admisión `200` con `status: EN_GUACHERA`; el adapter lo mapea a `INGRESADO`.
- [x] El ternero admitido muestra `vacaMadre`, `etapaActual = RECIBIDOR` y los días desde `fechaIngresoGuachera` en el panel.
  - Evidencia: respuesta de admisión con `motherCow` + `admittedAt`; `adapters.ts` fija `etapaActual="RECIBIDOR"`.
- [x] SENASA distinto: `422`, mensaje visible y sin cambios.
  - Evidencia: `POST` con `AR001A0009` → `422` con el mensaje del backend.
- [x] Alta repetida: `409`.
  - Evidencia: segundo `POST` sobre `0003` → `409` ("Sólo un ternero en Pre-parto...").
- [x] Peso inválido: bloqueo en el cliente; si llega, `400`.
  - Evidencia: validación positiva/hasta 1 decimal en `AdmissionDialog`; el backend valida `@Positive`/`@Digits`.
- [ ] Backend apagado: error de red, sin cambio optimista y con reintento.
  - Implementado en el hook/vista; no ejercitado en vivo en esta sesión.
- [ ] Viewport de 360 px: cola y diálogo usables.

## 6. Cierre

- [ ] `spec.md` y `plan.md` actualizados con las decisiones finales.
- [ ] `roadmap.md`: 004 a `especificada` al aprobar el spec y a `en implementación` al empezar.
- [ ] PR con resumen, evidencia del flujo (capturas o video corto) y riesgos residuales.
  - Incluir en el PR: feature 004, link a `spec.md`, comandos de verificación y mención de la deuda de la novedad del peón.

## 7. Feature A — readyByPartero

- [x] La disponibilidad es sólo la marca del partero: sin ventana por edad (`TRANSFER_WINDOW_HOURS` eliminado).
  - Evidencia: `CalfServiceImpl.readyForTransfer()` y `toResponse()` usan `readyByPartero`; en `CalfServiceTest`, `readyForTransfer_unmarkedCalfNeverAppearsEvenWhenOld` y `readyForTransfer_markedCalfAppearsRegardlessOfAge`.
- [x] Migración aditiva `V3__calf_ready_by_partero.sql` (`ready_by_partero`, `_at`, `_by`) sin editar `V2`.
  - Evidencia: `server/src/main/resources/db/migration/V3__calf_ready_by_partero.sql`.
- [x] Entidad `Calf` y mapeo MapStruct: campos del servidor, ignorados en `toEntity`.
  - Evidencia: `Calf.java` + `CalfMapper.toEntity` (`@Mapping(ignore = true)` para los tres campos).
- [x] Contrato de lectura: `CalfSummary.readyByPartero`; `CalfResponse.readyByPartero/At/By`.
  - Evidencia: `CalfSummary.java`, `CalfResponse.java`; respuestas verificadas en `CalfControllerIntegrationTest`.
- [x] Repositorio filtra `readyByPartero = true`, orden por nacimiento ascendente y `id`.
  - Evidencia: `CalfRepository.findReadyForTransfer(...)` con JPQL `c.readyByPartero = true ORDER BY c.birthDateTime ASC, c.id ASC`.
- [x] `POST /api/v1/calves/{id}/ready` idempotente, sólo `EN_PREPARTO`, `READY_MARKED` auditado.
  - Evidencia: `CalfServiceImpl.markReady` + `ReadyRequest`; `200/404/409/400` cubiertos en controller; segunda llamada no duplica `READY_MARKED`.
- [x] Evento `CalfEventType.READY_MARKED` (12 caracteres, dentro de `VARCHAR(16)`).
  - Evidencia: `CalfEventType.java`.
- [x] Seed demo: la cola trae sólo los marcados, `[AR001A0004, AR001A0003]`; `AR001A0001` y `AR001A0002` quedan fuera.
  - Evidencia: `DemoDataSeederIntegrationTest` (`assertEquals(2, ready.size())` y orden; ninguno de `0001`/`0002`).
- [x] `./mvnw test` verde con `Clock` fijo.
  - Evidencia: `mvn test`: `Tests run: 56, Failures: 0, Errors: 0, Skipped: 0`. Se actualizaron los fixtures de `CalfControllerIntegrationTest` al SENASA de 10 dígitos (`0000000001`, `0000000002`, madre `0000000147`).
