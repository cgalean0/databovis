# Plan — Feature 004: Traslado y alta en Guachera

## Enfoque

Conectar el área de ingresos del veterinario al backend ya implementado en 001, usando el cliente HTTP que introduce 002. La cola de traslado es la única fuente de terneros listos: sale de `GET /ready-for-transfer`, el detalle se pide bajo demanda y el alta llama a `POST /{id}/admission`. El `200` del alta actualiza el panel de Guachera a través del adapter canónico → prototipo. No se toca el backend.

## Cambios por capa

### Backend

> **Superado el 2026-12-13 (Feature A):** el "sin cambios" de esta sección aplica al alcance original. La Feature A extiende el backend de forma aditiva; ver `Feature A — backend` más abajo.

Sin cambios. Se consumen tres endpoints existentes:

- `GET /api/v1/calves/ready-for-transfer`
- `GET /api/v1/calves/{id}`
- `POST /api/v1/calves/{id}/admission`

Si aparece un defecto en 001, se documenta y se coordina; no se modifica en esta feature. `./mvnw test` debe seguir verde sin cambios.

#### Feature A — backend (2026-12-13)

Cambios aditivos sobre el backend de 001; no se reescriben endpoints ni la máquina de estados:

- **Migración:** `V3__calf_ready_by_partero.sql` agrega `ready_by_partero BOOLEAN NOT NULL DEFAULT FALSE`, `ready_by_partero_at TIMESTAMP` y `ready_by_partero_by VARCHAR(255)` a `calf`. No se edita `V2`.
- **Entidad:** `Calf` suma `readyByPartero`, `readyByParteroAt`, `readyByParteroBy`; `CalfMapper.toEntity` los ignora.
- **DTOs:** `CalfSummary.readyByPartero`; `CalfResponse.readyByPartero/At/By`; nuevo `ReadyRequest` interno (`performedBy` con `@NotBlank @Email`).
- **Regla:** `readyForTransfer = EN_PREPARTO && readyByPartero`. No hay ventana por edad: la edad nunca hace listo a un ternero.
- **Repositorio:** `findReadyForTransfer(status)` filtra `readyByPartero = true`, `ORDER BY birthDateTime ASC, id ASC`.
- **Servicio:** `markReady(id, request)` idempotente; sólo `EN_PREPARTO`; terminal o admitido → `InvalidTransitionException` (`409`); agrega evento `READY_MARKED` con `at` del `Clock` y `performedBy` del request.
- **Controller:** `POST /api/v1/calves/{id}/ready` → `200` `CalfResponse`; `400/404/409` según corresponda.
- **Evento:** `CalfEventType.READY_MARKED` (12 caracteres, dentro de `VARCHAR(16)`).
- **Tests:** ternero de 30 h sin marcar fuera de la cola, ternero de 11 h marcado en la cola, idempotencia con una sola `READY_MARKED`, `409` en terminal/admitido, `POST /{id}/ready` (`200/404/409/400`) y seed demo con sólo `AR001A0003` y `AR001A0004` en la cola.

### Frontend

```text
client/src/
├── api/                                  # base creada por 002
│   ├── calves.ts                         # 002: request, ApiRequestError, listCalves, registerCalf
│   │                                     # 004 agrega getCalf / getReadyForTransfer / admitCalf / AdmissionRequest
│   └── adapters.ts                       # 004 extrae y extiende toTernero (hoy inline en App.tsx)
├── modules/guachera/
│   ├── hooks/
│   │   ├── useGuacheraState.ts           # ajuste mínimo: consumir EN_GUACHERA / adapter
│   │   └── useTransferQueue.ts           # nuevo: cola + detalle + alta
│   ├── views/
│   │   └── GuacheraTransferQueue.tsx     # nuevo: reemplaza VetIngresos en el área ingresos
│   ├── components/
│   │   └── AdmissionDialog.tsx           # nuevo: ficha + confirmación SENASA + peso
│   └── index.ts                          # exportar hook y vista
├── app/
│   ├── App.tsx                           # importar toTernero, instanciar useTransferQueue y onAdmitted
│   └── views/VetDashboard.tsx            # renderizar la cola y su contador
```

Flujo de datos:

1. `App.tsx` instancia `useTransferQueue` junto a `preParto` y `guachera`, para que el badge del sidebar y la vista compartan una sola lista.
2. `useTransferQueue` pide `getReadyForTransfer()` al montar y en cada `refresh()`.
3. Abrir una fila dispara `getCalf(id)` y llena el detalle del diálogo. Si falla, se muestra el resumen y se permite el alta igual.
4. `admitCalf(id, { senasaId, admissionWeightKg, performedBy })` con `performedBy = currentUser.email`.
5. En `200`, el hook cierra el diálogo, refresca la cola y llama a `onAdmitted(calfResponse)`.
6. `onAdmitted` adapta el `CalfResponse` con `toTernero` y lo upserta en `serverTerneros`; el panel de Guachera ya filtra `estadoPreparto === "INGRESADO"`, así que muestra el ternero sin un GET extra.

Detalles de implementación:

- **Tipos:** `CalfSummary`, `CalfResponse` y `ApiError` ya existen en `calves.ts`; 004 agrega `AdmissionRequest`. `ApiError` es `{ message, status, timestamp, path }` y `ApiRequestError` lo envuelve con `status` y `body`.
- **Adapter:** `toTernero` acepta `CalfSummary | CalfResponse`; los campos que no vienen en el resumen (`motherCow`, `generalState`, etc.) se mapean cuando el objeto es `CalfResponse`. Así `refreshPreparto` sigue usando el resumen y `onAdmitted` pasa el detalle completo.
- **Errores:** `calves.ts` lanza `ApiRequestError` en respuestas no-2xx. La UI usa `error.body?.message ?? error.message` para `400/404/409/422` y un texto genérico para red o `500`. No se copian mensajes del backend en el cliente.
- **SENASA:** el campo del diálogo viene prellenado con el `senasaId` del resumen y es editable. Eso permite demostrar el `422` editándolo antes de confirmar. Se normaliza a mayúsculas igual que el backend.
- **Peso:** input opcional; se valida positivo y hasta un decimal antes de enviar. Vacío se envía como `null` (no como `0`).
- **Edad:** se calcula desde `birthDateTime` sólo para mostrar ("hace 30 h"). No se usa para decidir si el ternero aparece: eso lo resuelve el backend. No se reordena la lista.
- **Fechas:** se muestran los strings ISO locales del backend sin convertirlos a UTC.
- **Estados del diálogo:** `loading` (detalle), `idle`, `submitting`, `error`. El botón se deshabilita en `submitting`.
- **Estados de la cola:** `loading`, `error` con reintento, `empty`, `data`.
- **Contador del sidebar:** `vetArea === "ingresos"` usa `transferQueue.calves.length` en lugar de `preParto.listos.length`. El resto de las áreas de `VetDashboard` no se toca.
- **`VetIngresos.tsx`:** se deja de importar. El archivo se elimina sólo si 002/003 ya no lo usan, para no chocar con trabajo en paralelo.
- **`useGuacheraState`:** no se reescribe la lógica de etapas. Sólo se garantiza que el panel lea los terneros adaptados y que un `EN_GUACHERA` nuevo aparezca como `INGRESADO`.

### Base de datos

> **Superado el 2026-12-13 (Feature A):** se agrega la migración `V3__calf_ready_by_partero.sql`. El demo sigue usando H2 en memoria de 001.

- ~~Sin migraciones ni seeds nuevos.~~
- ~~Sin cambios de esquema.~~ La Feature A agrega tres columnas a `calf` (ver `Feature A — backend`).

## Archivos afectados

| Archivo | Acción |
|---|---|
| `client/src/api/calves.ts` | Agregar `AdmissionRequest`, `getCalf()`, `getReadyForTransfer()` y `admitCalf()`; reutilizar `ApiRequestError` |
| `client/src/api/adapters.ts` | Extraer `toTernero` de `App.tsx` y completar el mapeo de D-005 |
| `client/src/modules/guachera/hooks/useTransferQueue.ts` | Crear |
| `client/src/modules/guachera/views/GuacheraTransferQueue.tsx` | Crear |
| `client/src/modules/guachera/components/AdmissionDialog.tsx` | Crear |
| `client/src/modules/guachera/index.ts` | Exportar hook y vista |
| `client/src/app/App.tsx` | Importar `toTernero` desde `api/adapters`; instanciar `useTransferQueue`, implementar `onAdmitted`, pasar a `VetDashboard` |
| `client/src/app/views/VetDashboard.tsx` | Renderizar la cola en `ingresos`; cambiar el badge de conteo |
| `client/src/modules/guachera/hooks/useGuacheraState.ts` | Ajuste mínimo para el ternero adaptado |
| `client/src/modules/preparto/views/VetIngresos.tsx` | Dejar de importar; eliminar sólo si queda sin uso |
| `spec/features/004-traslado-y-alta-en-guachera/*` | Completar spec, plan y tasks |
| `spec/constitution/roadmap.md` | 004 a `especificada` al aprobar; `en implementación` al empezar |

## Tests

El proyecto no tiene runner de tests de frontend (`package.json` sólo tiene `dev` y `build`; no hay `tsconfig.json` ni Vitest/Playwright). Esta feature no agrega uno: sería una dependencia nueva fuera de alcance.

Verificación:

- `./mvnw test` verde, como prueba de que el backend quedó intacto.
- `pnpm build` verde.
- Guion manual sobre `SPRING_PROFILES_ACTIVE=dev,demo`:
  - La cola muestra `AR001A0003` (30 h) y `AR001A0004` (50 h); no muestra `AR001A0001` (5 h) ni `AR001A0002` (12 h).
  - Abrir un ternero muestra la ficha completa.
  - Alta con SENASA correcto y peso: desaparece de la cola y aparece en Guachera.
  - Alta con SENASA editado: `422` con el mensaje del backend y sin cambios.
  - Alta repetida del mismo ternero: `409`.
  - Peso `0`, negativo o con dos decimales: bloqueo en el cliente.
  - Backend apagado: error de red con reintento y sin cambio optimista.
  - Cola vacía: estado vacío.
  - Viewport de 360 px: cola y diálogo usables.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| 002 está mergeada (PR #7) pero nombra distinto el cliente y el adapter de lo que asumía el plan original | 004 se adapta a `calves.ts`, `ApiRequestError` y al `toTernero` inline; extrae el adapter y no crea módulos paralelos. |
| Ambos desarrolladores editan `App.tsx` y `VetDashboard.tsx` | 004 toca sólo el branch `ingresos`, el badge y el alta; rebase sobre 002. No refactorizar el resto. |
| El `CalfSummary` no alcanza para la tabla | El resumen se usa para la fila; el detalle completo se pide al abrir. Si el detalle falla, el alta sigue disponible. |
| El adapter no mapea `EN_GUACHERA` y el ternero no aparece en Guachera | Verificar el mapeo con el flujo completo antes del PR; es el AC-05. |
| El `toTernero` actual hardcodea `estadoPreparto`, `vacaMadre` y `botonIdentificatorio`, y no setea `fechaIngresoGuachera`/`etapaActual` | Extraerlo y completar el mapeo de D-005; el panel muestra `vacaMadre`, etapa y días desde `fechaIngresoGuachera`. |
| La admisión no revalida la marca del partero en el backend | Aceptado y documentado (D-003). La UI sólo ofrece el alta desde la cola filtrada. Post-demo se evalúa. |
| Un `500` inesperado cae en el handler de `inventory` y devuelve otro formato | La UI trata cualquier respuesta no parseable como error genérico; no asume `ApiError` en `500`. |
| Doble click en "Ingresar" | Botón deshabilitado durante `submitting`; una segunda admisión igual devuelve `409`. |
| Diferencias de zona horaria al mostrar fechas | Se muestran los strings ISO del backend sin convertirlos a UTC. |
| `VetIngresos.tsx` se elimina mientras 002/003 lo usan | 004 sólo deja de importarlo; la eliminación se coordina. |

## Alternativas consideradas

- **Cambiar `GET /ready-for-transfer` para que devuelva `CalfResponse`:** evita el detail request, pero modifica el contrato congelado de 001 y agranda la respuesta de la lista. Descartado.
- **Pedir el detalle de cada fila (N+1):** muestra todo en la tabla, pero hace un request por ternero y no aporta al demo. Descartado.
- **Implementar la novedad del peón en esta feature:** suma rol, evento y endpoint al backend. El usuario decidió acotar 004 al recorrido del demo. Diferido.
- **Filtrar la disponibilidad en el cliente:** duplica una regla que ya vive en el backend (`readyByPartero`) y puede desincronizarse. Descartado.
- **Admisión mock/local:** no muestra la lógica de negocio ni los `409`/`422` que el demo quiere exhibir. Descartado.
- **Agregar axios o un runner de tests:** dependencias nuevas sin justificación para el demo. Descartado.

## Orden de implementación

1. Contrato de 002 verificado (PR #7): `calves.ts`, `ApiRequestError`, `toTernero` inline. Adaptar nombres y extraer el adapter.
2. Agregar `AdmissionRequest`, `getCalf`, `getReadyForTransfer` y `admitCalf` en `calves.ts`.
3. Crear `useTransferQueue` con carga, refresh, detalle y alta.
4. Crear `GuacheraTransferQueue` con estados de carga, vacío y error.
5. Crear `AdmissionDialog` con ficha, SENASA editable, peso y errores.
6. Extraer y extender `toTernero` en `api/adapters.ts`; implementar `onAdmitted` en `App.tsx`.
7. Reemplazar `VetIngresos` en `VetDashboard` y actualizar el badge del sidebar.
8. Recorrido manual del demo, responsive y `pnpm build`.

## Verificación

```bash
# Backend intacto
cd server
./mvnw test

# Demo sin base de datos
SPRING_PROFILES_ACTIVE=dev,demo ./mvnw spring-boot:run

# Frontend (con el proxy de Vite de 002)
cd client
pnpm dev
pnpm build
```

Prueba manual con el seed de 001:

1. Entrar como veterinario → área **Ingresos**. Deben aparecer `AR001A0003` y `AR001A0004`.
2. Abrir `AR001A0003`: se ve la ficha completa.
3. Confirmar el alta con el SENASA correcto y un peso. La fila desaparece y el ternero aparece en el panel de Guachera.
4. Repetir con `AR001A0004` editando el SENASA a otro valor: `422` y el ternero sigue en la cola.
5. Intentar admitir de nuevo `AR001A0003` (si se fuerza el request): `409`.
6. Apagar el backend y abrir la cola: error de red con reintento.
