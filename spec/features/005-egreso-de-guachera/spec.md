# Feature 005 — Egreso de Guachera

| Campo | Valor |
|---|---|
| Estado | `en implementación` |
| Depende de | 004 (cliente HTTP, adapter y estado compartido de terneros); 002 (base del cliente HTTP); 001 (contrato backend de `exit`, implementado) |
| Bloquea | 006 |
| Requisitos | RF-11; RNF-01, RNF-02 |
| Rama sugerida | `feature/005-egreso-de-guachera` |

> Spec aprobado el 2026-12-07. Las decisiones D-001 a D-008 quedan cerradas; la coordinación del cliente HTTP y el adapter con 004 sigue en `Preguntas abiertas`.
>
> Implementación cerrada el 2026-12-13: D-001 a D-008 se cumplieron sin desvíos y el flujo `dev,demo` se verificó por API (`200` de egreso, `409` de 8 semanas y estado terminal, `404`). Resta la pasada visual en 360 px y el PR.

## Contexto

Hoy no existe el egreso de Guachera en el frontend. El prototipo maneja etapas internas (`RECIBIDOR`, `JAULAS`, `CORRAL`, `DESLECHADA`, `DESLECHADO`) y el botón "Deslechado" sólo descarga un JSON (`exportarDeslechado`); no cambia el estado ni llama a la API. El valor `TRANSICION` de las hembras es una **etapa interna**, no el estado canónico `EGRESADO_TRANSICION`.

El backend de la feature 001 ya implementa la transición real:

- `POST /api/v1/calves/{id}/exit`: `EN_GUACHERA → EGRESADO_TRANSICION`.
- Regla de **56 días** desde `admittedAt`; antes devuelve `409`.
- `readyForExit` se calcula en el backend y se expone en `GET /{id}`.
- El evento `EXITED` registra fecha, hora y `performedBy`.

No existe un endpoint de listado de "listos para egreso": el `List<CalfSummary>` sólo trae `id`, `senasaId`, `status`, `birthDateTime` y `admittedAt`. Esta feature agrega la alerta de 8 semanas y el egreso en el panel de Guachera, consumiendo el contrato existente sin tocar el backend.

**Alcance de datos:** el demo sigue sin persistencia. El backend usa H2 en memoria (`dev,demo`); no hay tablas ni migraciones nuevas.

## Alcance

Incluye:

- Marcar **"Listo para egreso"** en el panel de Guachera cuando el ternero cumple las 8 semanas, leyendo `readyForExit` del backend.
- Mostrar los días de permanencia en Guachera calculados **sólo para display**.
- Acción **"Egresar"** por ternero `EN_GUACHERA`, con diálogo de confirmación.
- Llamada a `POST /api/v1/calves/{id}/exit` con `performedBy` de la sesión mock y sin `at` (el servidor usa su `Clock`).
- Manejo de errores: `409` por menos de 56 días o estado inválido, `400`, `404` y error de red, con el mensaje del backend.
- Actualización del estado compartido con el `CalfResponse` de la respuesta: el ternero sale de la lista activa de Guachera y queda como `EGRESADO`.
- Trazabilidad: el ternero egresado sigue consultable en el historial clínico.
- Estados de carga y feedback inline; comportamiento responsive.

No incluye:

- Endpoint nuevo `ready-for-exit` o cualquier cambio en el backend de 001.
- Egreso demorado, KPIs, reportes o el tablero del Encargado General (feature 014).
- Fecha de egreso elegida por el usuario (`at`). En el demo se usa el ahora del servidor.
- Autenticación real; `performedBy` sale del mock y 007 lo reemplaza.
- Offline e idempotencia (RNF-03).
- Cambios en las etapas internas del prototipo (`Avanzar etapa`, `Deslechado`). El egreso canónico es independiente de esas etapas.
- Arreglar el wiring roto de `GuacheraEtapas`; esta feature se apoya en `GuacheraOverview`, que sí está cableado.
- Reportes y exportaciones administrativas para terneros egresados (post-demo).

## Decisiones

### D-001 — Frontend e integración, sin tocar el backend

005 consume el contrato de 001. Para conocer `readyForExit` (que sólo existe en el detalle), el panel pide `GET /{id}` por cada ternero activo de Guachera y guarda un mapa de readiness. En el demo son 3 terneros: el N+1 es acotado y evita duplicar la regla.

Alternativas descartadas:

- **Agregar `GET /calves/ready-for-exit`:** sería más limpio, pero el roadmap asigna 002–005 a frontend e integración y 001 queda congelado para el demo.
- **Calcular `admittedAt + 56 días` en el cliente:** duplica la regla que 001 D-002 asigna al backend.
- **No mostrar readiness y confiar sólo en el `409`:** cumple la transición, pero no la alerta de 8 semanas que pide RF-11.

### D-002 — La readiness la decide el backend; el cliente sólo muestra

El badge "Listo para egreso" se basa en `readyForExit` del `GET /{id}`. Los días de permanencia se pueden mostrar como texto ("57 días en Guachera"), pero no se usan para habilitar ni bloquear la acción. Consistente con 001 D-002 y con 004 D-003.

### D-003 — El botón "Egresar" se habilita para todos los terneros activos

El guion del demo (punto 5) necesita mostrar que el backend rechaza un egreso inválido con `409`. Por eso la acción no se deshabilita para terneros con menos de 56 días: el badge informa la readiness y el backend es la autoridad. Es una decisión **de demo**; en producción el botón podría deshabilitarse o pedir justificación.

### D-004 — Sin `at` y con `performedBy` del mock

El request de egreso envía sólo `performedBy` (email del usuario mock). `at` es opcional en el backend y se omite para que el servidor use su `Clock`. Esto evita problemas de zona horaria y backdating en el demo. Si post-demo hace falta elegir fecha, se agrega el campo y su validación.

### D-005 — `EGRESADO` en el modelo del prototipo y adapter extendido

El adapter `toTernero` de 004 sigue siendo el único lugar que conoce ambos modelos. 005 lo extiende: `EGRESADO_TRANSICION → EGRESADO` y agrega `fechaEgreso`. Se agrega `EGRESADO` a `EstadoPreparto` y se actualizan los mapas exhaustivos (`StatusPill`, etc.).

La lista activa de Guachera sigue filtrando `INGRESADO`, por lo que el egresado desaparece del panel activo. El historial clínico y la consulta incluyen `EGRESADO` para no perder trazabilidad. No se reutiliza el valor `TRANSICION` de las etapas: son conceptos distintos.

### D-006 — Feedback inline, sin montar un sistema de toasts

`sonner` está instalado pero `<Toaster>` no está montado y no hay llamadas a `toast()`. Esta feature no monta un sistema global: usa un banner inline de éxito/error en el panel y en el diálogo, siguiendo el patrón existente de `HistorialClinico` y `GuacheraReportes`.

### D-007 — Actualización desde la respuesta del backend

El `200` de `exit` devuelve el `CalfResponse` completo con `status`, `exitedAt` y el evento `EXITED`. 005 usa esa respuesta (vía adapter) para actualizar el estado compartido. No hace un GET extra ni un cambio optimista: si el request falla, el ternero no se mueve.

### D-008 — Sin dependencias nuevas

Se reutilizan `fetch` (cliente HTTP de 002), Tailwind y los componentes existentes. No se agrega axios, librería de formularios ni runner de tests de frontend.

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | El panel marca "Listo para egreso" a `AR001A0008` (57 días de ingreso) y no a `AR001A0006` (10) ni `AR001A0007` (30), leyendo `readyForExit` del backend. | Manual + `GET /{id}` |
| AC-02 | `AR001A0009` (ya `EGRESADO_TRANSICION`) no aparece en la lista activa de Guachera. | Manual |
| AC-03 | "Egresar" está disponible para cualquier ternero activo de la lista, incluso sin cumplir 56 días, para poder demostrar el `409`. | Manual |
| AC-04 | Egresar `AR001A0008` devuelve `200`, el ternero sale de la lista activa, queda como `EGRESADO` y su historial sigue consultable. | Manual (guion del demo) |
| AC-05 | Egresar `AR001A0007` (30 días) devuelve `409` con "El ternero no cumple las 8 semanas para egresar." y no modifica el ternero. | Manual + `curl` |
| AC-06 | Egresar un ternero que ya está en estado terminal devuelve `409` con el mensaje del backend. | Manual/`curl` |
| AC-07 | Un id inexistente devuelve `404`; la UI muestra un error claro si ocurre. | `curl` + revisión de código |
| AC-08 | Sin red, el egreso muestra un error claro y no aplica cambios optimistas. | Manual apagando el backend |
| AC-09 | Mientras el egreso está en curso, el botón se deshabilita y no se envía dos veces. | Manual + revisión de código |
| AC-10 | `performedBy` es el email del usuario mock y no se envía `at`. | Revisión de código |
| AC-11 | El panel y el diálogo son usables en viewport de 360 px. | Manual responsive |
| AC-12 | El valor interno `TRANSICION` de las etapas no se altera ni se confunde con `EGRESADO_TRANSICION`. | Revisión de código |
| AC-13 | `pnpm build` pasa y `./mvnw test` sigue verde; no hay cambios en `server/`. | Ejecución local |
| AC-14 | No se agregan dependencias y ningún `fetch` queda fuera del módulo de API. | Revisión de código |

## Contrato de API

Contrato **congelado por la feature 001**. Esta feature no lo modifica; sólo lo consume.

Base: `/api/v1/calves`.

| Método | Ruta | Uso en 005 |
|---|---|---|
| `GET` | `?status=EN_GUACHERA` | Referencia de la lista activa; el panel parte del estado compartido de 004 y no la vuelve a pedir. |
| `GET` | `/{id}` | `readyForExit`, `admittedAt` y detalle para el badge. |
| `POST` | `/{id}/exit` | Egreso a transición. |

### Lista activa

`GET /api/v1/calves?status=EN_GUACHERA` → `200` con `List<CalfSummary>`:

```json
[
  {
    "id": "0b0f4f7e-8a4d-4f4e-9d0e-2f7c1a9b3c11",
    "senasaId": "AR001A0008",
    "status": "EN_GUACHERA",
    "birthDateTime": "2026-10-10T06:30:00",
    "admittedAt": "2026-10-11T09:00:00"
  }
]
```

No incluye `readyForExit`. El panel lo obtiene del detalle.

### Detalle

`GET /api/v1/calves/{id}` → `200` con `CalfResponse`. Campos relevantes: `status`, `admittedAt`, `admissionWeightKg`, `readyForExit`, `exitedAt`, `events`. `404` si no existe.

### Egreso

```json
POST /api/v1/calves/{id}/exit
{
  "performedBy": "veterinario@campo.com"
}
```

- `performedBy`: obligatorio, email.
- `at`: opcional, `ISO_LOCAL_DATE_TIME` sin offset. En 005 se omite; el servidor usa su `Clock`.

Respuesta `200` con el `CalfResponse` ya en `EGRESADO_TRANSICION`, con `exitedAt` y el evento `EXITED` (`"Egreso a transición"`).

Errores:

- `400`: body inválido o `at` posterior al ahora (`"La fecha de egreso no puede ser posterior al ahora."`).
- `404`: ternero inexistente.
- `409`: estado terminal (`"El ternero está en un estado terminal; no admite transiciones."`), no está en Guachera (`"Sólo un ternero en Guachera puede egresar."`) o no cumple las 8 semanas (`"El ternero no cumple las 8 semanas para egresar."`).

Formato `ApiError`:

```json
{
  "message": "El ternero no cumple las 8 semanas para egresar.",
  "status": 409,
  "timestamp": "2026-12-16T10:12:00",
  "path": "/api/v1/calves/0b0f.../exit"
}
```

Notas:

- Fechas en `ISO_LOCAL_DATE_TIME` sin offset, zona `America/Argentina/Cordoba`. El cliente las muestra tal cual.
- `exitedAt` lo pone el servidor; el cliente no envía fecha.
- El egreso responde `200`, no `201`.
- Un segundo egreso devuelve `409`; no hay idempotencia key en el demo.
- La readiness (`readyForExit`) es inclusiva: `admittedAt + 56 días <= now`.

## Modelo de datos

No aplica.

No hay tablas, columnas ni migraciones nuevas. El esquema efímero lo crea Hibernate en el perfil `demo` a partir de la feature 001. La auditoría del egreso es el evento `EXITED` que escribe el backend con `at` y `performedBy`.

## Restricciones no funcionales

- **Auditoría (RNF-02):** el egreso agrega un evento `EXITED` con fecha, hora y `performedBy`. La UI no borra ni edita eventos; el ternero egresado sigue consultable en el historial.
- **Idempotencia/offline (RNF-03):** fuera del demo. No hay reintento automático ni cola offline; un segundo egreso se rechaza con `409`. El botón se deshabilita mientras hay un request en curso.
- **Responsive (RNF-01):** el panel y el diálogo de egreso se usan en móvil; el diálogo no supera el viewport.

## Preguntas abiertas

1. Resuelta: 004 expone `getCalf`, `CalfResponse`, `ApiError`/`ApiRequestError` en `client/src/api/calves.ts` y `toTernero(CalfSummary | CalfResponse)` en `client/src/api/adapters.ts`. 005 agrega `exitCalf` y `ExitRequest` en `calves.ts` y extiende `toTernero`.

### Resueltas al aprobar

- **Reportes y exportaciones de egresados:** el historial clínico sí; reportes y exportaciones administrativas quedan para post-demo (014).
- **Fecha de egreso (`at`):** no se elige en el demo; el servidor usa su `Clock`.
- **Egreso demorado:** no se muestra como etiqueta en el demo; es un indicador de 014.
- **`TRANSICION` vs `EGRESADO_TRANSICION`:** se mantienen separados. 005 sólo agrega el estado canónico `EGRESADO` al adapter y no toca las etapas internas.

## Referencias

- Propuesta funcional: `spec/product/proposal.md`, RF-11 y máquina de estados.
- Contrato backend: `spec/features/001-modelo-de-ternero-y-transiciones/spec.md` (D-001, D-002, D-004, D-005; contrato de API).
- Feature previa: `spec/features/004-traslado-y-alta-en-guachera/spec.md` (adapter, `performedBy`, estado compartido).
- Roadmap: `spec/constitution/roadmap.md` (entrega de 005 y recorrido del demo, puntos 4 y 5).
- Stack y estado real: `spec/constitution/tech-stack.md`.
- Prototipo actual: `client/src/modules/guachera/views/GuacheraOverview.tsx`, `.../GuacheraEtapas.tsx`, `.../hooks/useGuacheraState.ts`, `client/src/utils/export.ts`, `client/src/types/ternero.ts`.
- Backend implementado: `server/src/main/java/com/databovis/gbovi/animals/internal/controller/CalfController.java`, `.../service/impl/CalfServiceImpl.java`, `.../dtos/ExitRequest.java`, `.../config/DemoDataSeeder.java`.
