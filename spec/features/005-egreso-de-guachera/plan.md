# Plan — Feature 005: Egreso de Guachera

## Enfoque

Agregar la alerta de 8 semanas y la acción de egreso al panel de Guachera, consumiendo el contrato existente de 001. La readiness (`readyForExit`) se lee del detalle de cada ternero activo, porque no hay endpoint de listado. El egreso llama a `POST /{id}/exit` con `performedBy` del mock y actualiza el estado compartido con el `CalfResponse` de la respuesta, a través del adapter de 004. No se toca el backend.

## Cambios por capa

### Backend

Sin cambios. Se consumen dos endpoints existentes:

- `GET /api/v1/calves/{id}` — readiness y detalle por ternero activo.
- `POST /api/v1/calves/{id}/exit` — egreso a transición.

La lista activa (`GET /api/v1/calves?status=EN_GUACHERA`) queda como referencia del contrato; el panel parte del estado compartido de 004 y no la vuelve a pedir.

`./mvnw test` debe seguir verde sin modificaciones.

### Frontend

```text
client/src/
├── api/                                  # base creada por 002/004
│   ├── calves.ts                         # 005 agrega ExitRequest y exitCalf; reutiliza getCalf
│   └── adapters.ts                       # extender toTernero de 004
├── modules/guachera/
│   ├── hooks/
│   │   └── useGuacheraState.ts           # readiness, exitCalf, egresados, guacheraHistorico
│   ├── components/
│   │   ├── ExitDialog.tsx                # nuevo: confirmación + errores
│   │   └── HistorialClinico.tsx          # sin cambios de código; recibe el feed ampliado
│   ├── views/
│   │   └── GuacheraOverview.tsx          # columna Egreso + badge + acción
│   └── index.ts                          # exportar ExitDialog si aplica
├── components/ui/
│   └── display.tsx                       # StatusPill con EGRESADO
├── types/
│   └── ternero.ts                        # EstadoPreparto += "EGRESADO"; fechaEgreso?
└── app/
    ├── App.tsx                           # pasar readiness/onExit a VetDashboard
    └── views/VetDashboard.tsx            # props a GuacheraOverview; historial con egresados
```

Flujo de datos:

1. `useGuacheraState` ya recibe `serverTerneros`, `setServerTerneros`, `selected`, `setSelected` y `currentUser`.
2. Al cambiar `ingresados` (los `INGRESADO` del adapter), el hook pide `getCalf(id)` por cada uno y arma un mapa `exitReadiness: Record<id, { readyForExit, admittedAt, exitedAt, days }>`.
3. `GuacheraOverview` muestra el badge "Listo para egreso" cuando `readyForExit` es `true` y el día de permanencia como texto. No usa esos datos para habilitar el botón.
4. "Egresar" abre `ExitDialog` con la identidad del ternero, los días y la readiness. La acción está disponible para cualquier activo (D-003).
5. Confirmar llama a `exitCalf(id, { performedBy: currentUser.email })`, sin `at`.
6. En `200`, `toTernero(calfResponse)` actualiza `serverTerneros`; el ternero pasa a `EGRESADO`, sale de `ingresados` y entra en `egresados`. Se actualiza `selected` si corresponde.
7. En `409/400/404`, se muestra `ApiError.message` en el diálogo y no se toca el estado. En error de red, mensaje genérico con reintento.
8. `HistorialClinico` recibe `guacheraHistorico` (`INGRESADO` + `EGRESADO`) para mantener la trazabilidad del egresado.

Detalles de implementación:

- **Readiness:** el badge usa `readyForExit` del backend. Los días se calculan desde `admittedAt` sólo para mostrar; no gatean el request.
- **N+1 acotado:** el demo tiene 3 terneros `EN_GUACHERA`. Si la lista crece, post-demo se evalúa un endpoint de lectura `ready-for-exit`.
- **Estados del hook:** `exitReadiness`, `exitReadinessLoading`, `exitReadinessError`, `exitingId`, `exitError`.
- **Adapter:** `toTernero` mapea `EGRESADO_TRANSICION → EGRESADO` y setea `fechaEgreso = exitedAt`. El adapter sigue siendo el único lugar que conoce ambos modelos.
- **`EstadoPreparto`:** agregar `"EGRESADO"`. Revisar todos los `Record<EstadoPreparto, ...>`; como mínimo `StatusPill` en `components/ui/display.tsx`. `PrePartoForm` usa `Record<string, ...>` con fallback y no rompe.
- **Lista activa:** `ingresados` sigue filtrando `INGRESADO`. `egresados` filtra `EGRESADO`. `guacheraHistorico = [...ingresados, ...egresados]`.
- **Historial:** cambiar el feed de `HistorialClinico` de `ingresados` a `guacheraHistorico` en `VetDashboard`.
- **Reportes y admin:** fuera de alcance en 005. Si el demo necesita exportar un egresado, se puede usar `GET /{id}` o ampliar el feed después; no se toca `GuacheraReportes`/`AdminReport` en esta feature.
- **`GuacheraEtapas`:** no se toca. Hoy está roto por props faltantes en `VetDashboard`; 005 se apoya en `GuacheraOverview`, que está correctamente cableado.
- **Etapas internas:** `TRANSICION`, `DESLECHADA` y `DESLECHADO` no se modifican. El estado canónico `EGRESADO` es independiente.
- **Feedback:** banner inline de éxito/error. No se monta `sonner` ni se agregan toasts globales.
- **Fechas:** se muestran los strings ISO locales del backend sin convertirlos a UTC. `exitedAt` lo pone el servidor.

### Base de datos

- Sin migraciones ni seeds nuevos.
- Sin cambios de esquema. El demo usa H2 en memoria de 001.

## Archivos afectados

| Archivo | Acción |
|---|---|
| `client/src/api/calves.ts` | Agregar `ExitRequest` y `exitCalf()`; reutilizar `getCalf()` de 004 |
| `client/src/modules/guachera/hooks/useGuacheraState.ts` | Readiness, `exitCalf`, `egresados`, `guacheraHistorico` |
| `client/src/modules/guachera/components/ExitDialog.tsx` | Crear |
| `client/src/modules/guachera/views/GuacheraOverview.tsx` | Columna Egreso, badge y acción |
| `client/src/modules/guachera/index.ts` | Exportar `ExitDialog` si aplica |
| `client/src/api/adapters.ts` | Extender `toTernero` de 004 |
| `client/src/types/ternero.ts` | `EstadoPreparto += "EGRESADO"`; `fechaEgreso?` |
| `client/src/components/ui/display.tsx` | `StatusPill` con `EGRESADO` |
| `client/src/app/App.tsx` | Pasar readiness y `onExit` a `VetDashboard` |
| `client/src/app/views/VetDashboard.tsx` | Props a `GuacheraOverview`; historial con `guacheraHistorico` |
| `spec/features/005-egreso-de-guachera/*` | Completar spec, plan y tasks |
| `spec/constitution/roadmap.md` | 005 a `especificada` al aprobar; `en implementación` al empezar |

## Tests

El proyecto no tiene runner de tests de frontend. Esta feature no agrega uno.

Verificación:

- `./mvnw test` verde, como prueba de que el backend quedó intacto.
- `pnpm build` verde.
- Guion manual sobre `SPRING_PROFILES_ACTIVE=dev,demo`:
  - `AR001A0008` (57 días) muestra "Listo para egreso"; `AR001A0006` (10) y `AR001A0007` (30) no.
  - `AR001A0009` (ya egresado) no aparece en la lista activa.
  - Egresar `AR001A0008`: `200`, sale de la lista activa y sigue en el historial como `EGRESADO`.
  - Egresar `AR001A0007`: `409` con "El ternero no cumple las 8 semanas para egresar." y sin cambios.
  - Egresar un terminal por `curl`: `409`.
  - Backend apagado: error de red, sin cambio optimista.
  - Doble click en confirmar: un solo request.
  - Viewport de 360 px: panel y diálogo usables.

## Resultado de implementación

Implementado según D-001 a D-008, sin desvíos. Verificación del 2026-12-13 con `SPRING_PROFILES_ACTIVE=dev,demo`:

- `GET ?status=EN_GUACHERA` → 0006/0007/0008 presentes, 0009 ausente; `readyForExit=true` sólo en 0008.
- `POST /{0007}/exit` → `409` "El ternero no cumple las 8 semanas para egresar." y sin mutación.
- `POST /{0009}/exit` → `409` terminal; UUID inexistente → `404`.
- `POST /{0008}/exit` → `200`, `EGRESADO_TRANSICION` con `exitedAt` y evento `EXITED`; sale de la lista activa y sigue consultable.
- `pnpm build` verde y `./mvnw test` 46/0/0 sin tocar `server/`.

Pendiente sólo la pasada visual (360 px y UX con backend apagado) y el PR.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| 004 no está implementada y 005 depende del adapter, del cliente HTTP y del estado compartido | Confirmar el contrato de 004 antes de empezar; 005 no crea un mapper paralelo. |
| El N+1 de detalles crece con la lista | En el demo son 3 terneros. Si crece, post-demo se agrega un endpoint de lectura. |
| Agregar `EGRESADO` a `EstadoPreparto` rompe mapas exhaustivos | Buscar todos los `Record<EstadoPreparto, ...>` y actualizarlos (`StatusPill` como mínimo). |
| El egresado desaparece del historial si no se amplía el feed | `HistorialClinico` recibe `guacheraHistorico`; es un AC explícito. |
| `GuacheraEtapas` está roto por props faltantes | 005 usa `GuacheraOverview`; no se apoya en `GuacheraEtapas`. |
| Confundir la etapa `TRANSICION` con el estado `EGRESADO_TRANSICION` | El adapter agrega `EGRESADO`; las etapas internas no se tocan. |
| Calcular los 56 días en el cliente | El badge usa `readyForExit`; los días son sólo display y no gatean. |
| Un segundo egreso | Botón deshabilitado mientras `exitingId` está activo; el backend igual responde `409`. |
| El estado compartido todavía tiene ids del prototipo (`T-00x`) antes de 002 | 005 asume que 002/004 cargan terneros canónicos con UUID. Verificar en la integración. |
| El botón habilitado en terneros no listos parece un error de UX | Es intencional para demostrar el `409` (D-003); el badge y el diálogo explican la readiness. |
| No hay sistema de toasts | Feedback inline en el panel y el diálogo. |

## Alternativas consideradas

- **Agregar `GET /calves/ready-for-exit`:** más limpio que el N+1, pero es un cambio de backend y el roadmap asigna 002–005 a frontend/integración. Diferido.
- **Calcular `admittedAt + 56 días` en el cliente:** evita el N+1, pero duplica la regla de 001 D-002. Descartado.
- **Poner el egreso en `GuacheraEtapas`:** ya tiene diálogo y acciones, pero está roto por props faltantes. Se usa `GuacheraOverview`.
- **Agregar `EGRESADO` como etapa del prototipo:** mezcla etapa interna con estado canónico. Descartado; se agrega al estado.
- **Montar `sonner` y usar toasts:** cambio global fuera del alcance. Feedback inline.
- **Usar `exportarDeslechado` como egreso:** es una descarga JSON, no una transición. Descartado.

## Orden de implementación

1. Confirmar el contrato de 004 (`api/calves.ts`, `api/adapters.ts`, `toTernero`, estado compartido).
2. Agregar `ExitRequest`, `exitCalf` y el parseo de errores.
3. Extender `toTernero` y `EstadoPreparto`; actualizar `StatusPill` y los mapas.
4. Implementar readiness y `exitCalf` en `useGuacheraState`; derivar `egresados` y `guacheraHistorico`.
5. Agregar la columna Egreso, el badge y la acción en `GuacheraOverview`.
6. Crear `ExitDialog` con confirmación, estados y errores.
7. Pasar `guacheraHistorico` a `HistorialClinico`; verificar que el egresado sigue consultable.
8. Recorrido manual, responsive y `pnpm build`.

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

1. Entrar como veterinario → Guachera. `AR001A0008` debe mostrar "Listo para egreso".
2. Egresar `AR001A0008`: confirmar. La fila sale de la lista activa y el ternero queda como `EGRESADO` en el historial.
3. Egresar `AR001A0007`: debe responder `409` con el mensaje de las 8 semanas.
4. Intentar egresar `AR001A0009` por `curl`: `409` por estado terminal.
5. Apagar el backend y confirmar un egreso: error de red, sin cambios.
6. Repetir el panel en 360 px.
