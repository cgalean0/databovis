# Feature 003 — Pre-parto: baja por muerte

| Campo | Valor |
|---|---|
| Estado | `en revisión` |
| Depende de | 002 |
| Bloquea | 006 |
| Requisitos | RF-03; RNF-01, RNF-02 (parcial, vía 001) |
| Rama sugerida | `feature/003-preparto-baja` |

## Contexto

El backend de animales ya expone `POST /api/v1/calves/{id}/death` (001): recibe fecha y hora, causa y autor; deja el ternero en `MUERTO` y registra el evento `DIED` en el historial. El frontend todavía no ofrece ninguna forma de hacer la baja: la lista de Pre-parto ya se lee del backend (002), pero no hay acción de muerte conectada.

Esta feature conecta esa baja a la interfaz y deja la lista consistente después de registrarla.

## Alcance

Incluye:

- Registrar la muerte de un ternero `EN_PREPARTO` desde la pantalla del partero.
- Registrar la muerte de un ternero `EN_GUACHERA` desde la pantalla del veterinario.
- Formulario de baja: fecha y hora de muerte (obligatoria), causa (obligatoria, máximo 200 caracteres) y autor = email de la sesión.
- La fecha y hora no puede ser posterior al momento en que se registra: el selector de fecha no ofrece días futuros y el backend rechaza la operación con su mensaje.
- Si el ternero ya está en un estado terminal (por ejemplo `MUERTO`), no se registra nada y se muestra el mensaje del backend.
- Tras el éxito, refrescar la lista de la pantalla donde se hizo la baja.
- Mostrar el mensaje del backend cuando la operación falle (`400`, `404` o `409`).
- UI usable en móvil (RNF-01).

No incluye:

- Cambios de backend: el endpoint, el DTO y las reglas ya existen en 001.
- Estados distintos de `MUERTO`.
- Edición o borrado de eventos del historial.
- Autenticación real: el autor sale del login mock.
- Offline e idempotencia (RNF-03): el demo es una sesión guiada.

## Alcance ampliado respecto del roadmap

El roadmap describe la baja en Pre-parto hecha por el partero. Esta feature habilita además al veterinario, en Guachera, que es el área que registra los eventos. El cambio queda registrado acá porque modifica el alcance de la fila 2 del recorrido del demo.

## Requisito técnico habilitante

La pantalla de Guachera hoy no lee del backend: sus terneros salen del estado local del prototipo (`SEED` y el cambio de estado en memoria) y sus identificadores no existen en la base. Sin un identificador real, la baja del veterinario no puede funcionar.

Mínimo necesario: leer `GET /api/v1/calves?status=EN_GUACHERA` y sumar esos terneros a la lista, con el mismo patrón que 002 ya usa para `EN_PREPARTO`. El perfil `demo` ya siembra tres terneros en Guachera, así que el caso es verificable sin cargar datos a mano.

## Decisiones

- **D-001 Fecha de muerte:** el backend es el dueño de la regla "no posterior a ahora" y responde `400` con su mensaje. El formulario solo limita con atributos nativos (`max` en la fecha, `required`, `maxLength`); no repite la comparación de fechas, porque el reloj del cliente y el del servidor pueden diferir.
- **D-002 Autor:** `performedBy` es el email del usuario de la sesión mock, igual que `createdBy` en el alta (002).
- **D-003 Fuente de Guachera:** la lista de Guachera se lee del backend; los terneros con identificador local del prototipo no ofrecen la acción de baja.
- **D-005 Mezcla en Guachera:** los terneros de `EN_GUACHERA` se **suman** a la semilla del navegador en vez de reemplazarla, porque el cliente todavía no tiene el paso de admisión y la semilla es lo único que llena las columnas de etapa. Cada refresco reemplaza solo las filas que trajo el refresco anterior, reconocidas por identificador con forma de UUID (`src/utils/ids.ts`); la semilla queda intacta. Reemplazar la semilla entera queda para 004 (admisión conectada).
- **D-006 Verificación:** el cliente no tiene runner de tests; los criterios se verifican a mano hasta que una feature justifique agregar uno en su `plan.md`.
- **D-004 Errores:** se muestra el `message` del `ApiError`; la lista no cambia cuando la baja falla.

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | El partero registra la muerte de un ternero `EN_PREPARTO` con fecha, hora y causa: responde `200`, el ternero queda `MUERTO` y desaparece de la lista activa tras refrescar. | Manual |
| AC-02 | El veterinario registra la muerte de un ternero `EN_GUACHERA`: responde `200` y desaparece de la lista de Guachera tras refrescar. | Manual |
| AC-03 | Fecha y hora posteriores al momento de registrar: el selector de fecha no ofrece días futuros (`max`) y el backend rechaza la operación con "La fecha de muerte no puede ser posterior al ahora."; se muestra el mensaje y nada cambia. | Manual |
| AC-04 | Fecha anterior al nacimiento, o anterior al ingreso cuando el ternero está en Guachera: se muestra el mensaje del backend y nada cambia. | Manual |
| AC-05 | Ternero ya `MUERTO`: se muestra "El ternero está en un estado terminal; no admite transiciones." y nada cambia. | Manual |
| AC-06 | Ternero en un estado que no admite muerte (por ejemplo `EGRESADO_TRANSICION`): se muestra el mensaje del backend y nada cambia. | Manual |
| AC-07 | La acción de baja se puede usar con teclado y en viewport móvil; el error se anuncia en texto, no solo por color. | Manual (RNF-01) |

## Contrato de API

Usa el contrato de 001.

- `POST /api/v1/calves/{id}/death`
- Request `DeathRequest`: `at` (fecha y hora, `YYYY-MM-DDTHH:mm:00`), `cause` (texto, máximo 200), `performedBy` (email).
- Response `200`: `CalfResponse` con `status = MUERTO`, `deathAt` y `deathCause`.
- Errores: `ApiError { message, status, timestamp, path }`.
  - `400`: fecha inválida (posterior a ahora, anterior al nacimiento o anterior al ingreso).
  - `404`: el ternero no existe.
  - `409`: estado terminal o estado que no admite la transición.

`at` viaja como hora local de la zona configurada en el backend (`app.time-zone`, por defecto `America/Argentina/Cordoba`), sin offset. Si el cliente está en otra zona horaria, el contrato necesita `OffsetDateTime`; eso es deuda de 001, no de esta feature.

## Modelo de datos

No aplica: no hay cambios de esquema ni migraciones. El evento `DIED` ya está en el modelo de 001.

## Restricciones no funcionales

- Auditoría (RNF-02): la baja queda registrada como evento `DIED` con fecha, autor y causa; no se edita ni se borra.
- Idempotencia/offline (RNF-03): fuera del demo. Una segunda baja responde `409`, que es el comportamiento esperado.
- Responsive (RNF-01): el formulario de baja se usa en viewport móvil.

## Verificación

Backend con el perfil `dev,demo` (H2 en memoria, 9 terneros sembrados) y el cliente en `vite dev`.

| AC | Resultado | Evidencia |
|---|---|---|
| AC-01 | Cumple | Baja del partero desde la lista; el ternero sale de `EN_PREPARTO` y de la pantalla. |
| AC-02 | Cumple | Baja del veterinario desde la tabla de Guachera; el ternero sale de la lista. |
| AC-03 | Cumple | `POST` con `at = 2030-01-01T10:00` → `400` "La fecha de muerte no puede ser posterior al ahora." El selector (`max`) no ofrece días futuros, así que desde la interfaz solo se llega al mensaje con la fecha de hoy y hora futura. |
| AC-04 | Cumple | `at = 2020-01-01` → `400` "…anterior al nacimiento."; `at = 2026-12-02T10:00` sobre un ternero ingresado el `2026-12-02T16:05` → `400` "…anterior al ingreso en Guachera." |
| AC-05 | Cumple | `POST` sobre un ternero `MUERTO` → `409` "El ternero está en un estado terminal; no admite transiciones." |
| AC-06 | Cumple | `POST` sobre un ternero `EGRESADO_TRANSICION` → `409` con el mismo mensaje: `requireNotTerminal` corre antes que la guarda de estado, porque el egreso a transición también es terminal. |
| AC-07 | Cumple con salvedad | El botón y el formulario son alcanzables con teclado y el error se anuncia por `role="alert"`. Salvedad: el diálogo no se cierra con `Esc` (ver deuda). |

También verificado: `404` con un identificador inexistente; y la traza de auditoría del ternero dado de baja devuelve `CREATED`, `ADMITTED` y `DIED` con fecha, autor y causa.

La vista y el contador de muertos no existen todavía; el dato se consulta con `GET /api/v1/calves?status=MUERTO`. Queda como deuda de reportes.

## Deuda detectada

| Tema | Detalle | Dónde queda |
|---|---|---|
| Vista y contador de terneros muertos | No hay pantalla que los muestre: solo dejan de aparecer en las listas activas. | 014 (reportes y KPIs) |
| Migración de las tablas de animales | `V1__baseline.sql` crea solo inventario; `calf` y `calf_event` existen por `ddl-auto: create-drop` del perfil `demo`. Con PostgreSQL y el perfil `dev` el backend no arranca. | 008 (persistencia del dominio) |
| Cierre del diálogo con `Esc` | El modal solo se cierra con "Cancelar" o al confirmar. | 014 o accesibilidad de 006 |
| `fetch` sin tiempo límite | `request` en `api/calves.ts` no usa `AbortSignal.timeout`; una red colgada deja el botón en "Registrando…". | 006 (ensayo del demo) |

## Preguntas abiertas

Ninguna. El alcance del veterinario quedó confirmado: registra la baja en Guachera, no en Pre-parto.

## Referencias

- `spec/features/001-modelo-de-ternero-y-transiciones/spec.md`: contrato de la muerte.
- `spec/features/002-preparto-alta/spec.md`: conexión de la lista de Pre-parto al backend.
- `spec/constitution/roadmap.md`: fila 2 del recorrido del demo y fila 5 (transición inválida).
