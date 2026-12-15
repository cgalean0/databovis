# Tasks — Feature 005: Egreso de Guachera

> Actualizar a medida que se completan. Una tarea sin evidencia no está hecha.

## 0. Decisiones

- [x] Aprobar D-001 a D-008: frontend sin backend, readiness del backend, botón habilitado para todos, sin `at`, `EGRESADO` en el modelo, feedback inline y actualización desde la respuesta.
  - Hecho cuando: no quedan preguntas abiertas bloqueantes en `spec.md`.
- [x] Confirmar con 004 el contrato de `client/src/api`, `toTernero` y el estado compartido de terneros.
  - Evidencia: 004 expone `getCalf`/`CalfResponse`/`ApiRequestError` en `client/src/api/calves.ts` y `toTernero(CalfSummary | CalfResponse)` en `client/src/api/adapters.ts`; `App.tsx` mantiene `serverTerneros` y `useGuacheraState` lo recibe. 004 está implementada en el working tree (sin commit).
- [x] Confirmar que 001 queda congelado: no se agregan endpoints, eventos, campos ni migraciones.
  - Evidencia: 005 sólo consume `GET /{id}` y `POST /{id}/exit`; el plan no toca `server/`.

## Review Workload Forecast

- Batch 1 (secciones 1-3: API, modelo/adapter, readiness/estado): ~220-280 líneas.
- Batch 2 (secciones 4-5: UI, diálogo, historial): ~250-320 líneas.
- Cada batch queda por debajo de 400 líneas; no hace falta partir en PRs encadenados si se aplican secuencialmente.
- Decisión antes de apply: No para el batch 1.

## 1. Cliente HTTP

- [x] Agregar `ExitRequest` a `client/src/api/calves.ts`.
  - Hecho cuando: refleja `{ at?, performedBy }` del backend.
  - Evidencia: `ExitRequest { at?: string; performedBy: string }` (calves.ts:75), alineado al record backend `ExitRequest(LocalDateTime at, String performedBy)`.
- [x] Agregar `exitCalf(id, body)` en `client/src/api/calves.ts` y reutilizar `getCalf(id)` de 004.
  - Hecho cuando: devuelven tipos canónicos y propagan `ApiError` en respuestas no-2xx.
  - Evidencia: `exitCalf` hace `POST /api/v1/calves/{id}/exit` con `request<CalfResponse>` (calves.ts:148). `getCalf` se reutiliza sin duplicar; el `request`/`ApiRequestError` existente ya propaga `ApiError`.
- [x] Verificar el parseo de errores `400`, `404` y `409`.
  - Hecho cuando: el mensaje del backend llega intacto a la UI.
  - Evidencia: `exitCalf` pasa por el helper `request`, que parsea el body `ApiError` y lanza `ApiRequestError(status, body)`; el hook usa `err.message` (body.message) para 400/404/409.

## 2. Modelo y adapter

- [x] Agregar `EGRESADO` a `EstadoPreparto` y `fechaEgreso?` a `Ternero`.
  - Hecho cuando: el modelo del prototipo puede representar un ternero egresado.
  - Evidencia: `EstadoPreparto` incluye `"EGRESADO"` y `Ternero.fechaEgreso?: string` (ternero.ts:8,53).
- [x] Extender `toTernero` de 004 en `client/src/api/adapters.ts`: `EGRESADO_TRANSICION → EGRESADO`, `fechaEgreso = exitedAt`.
  - Hecho cuando: el adapter sigue siendo el único lugar que conoce ambos modelos.
  - Evidencia: `egresado = status === "EGRESADO_TRANSICION"` → `estadoPreparto = "EGRESADO"`; `fechaEgreso = detail?.exitedAt` (adapters.ts:45-48,78).
- [x] Actualizar `StatusPill` y todos los `Record<EstadoPreparto, ...>` para incluir `EGRESADO`.
  - Hecho cuando: no queda ningún mapa exhaustivo sin la nueva clave.
  - Evidencia: único `Record<EstadoPreparto, ...>` es `StatusPill` (display.tsx:5); se agregó la clave `EGRESADO`. `rg "Record<EstadoPreparto"` devuelve sólo ese match; no hay otros mapas exhaustivos ni `switch` sobre `EstadoPreparto`.

## 3. Readiness y estado

- [x] Pedir `GET /{id}` por cada ternero `INGRESADO` y armar `exitReadiness` (`readyForExit`, `admittedAt`, `exitedAt`, días).
  - Hecho cuando: el badge se basa en el backend y la lista no se filtra por días en el cliente.
  - Evidencia: `useEffect` en `useGuacheraState` hace `Promise.allSettled(ids.map(getCalf))` sobre `ingresados` y arma `exitReadiness: Record<id, ExitReadiness>` con `readyForExit`/`admittedAt`/`exitedAt`/`days` (días sólo display vía `daysSince`).
- [x] Implementar estados de carga y error de la readiness.
  - Hecho cuando: si falla un detalle, el panel no se rompe y el egreso sigue disponible.
  - Evidencia: `exitReadinessLoading`/`exitReadinessError`; un detalle fallido se omite (`failed += 1`) y se setea error no bloqueante sin romper el resto del mapa.
- [x] Derivar `egresados` y `guacheraHistorico` en `useGuacheraState`.
  - Hecho cuando: la lista activa excluye `EGRESADO` y el histórico lo incluye.
  - Evidencia: `ingresados` sigue filtrando `INGRESADO`; `egresados = filter(estadoPreparto === "EGRESADO")`; `guacheraHistorico = [...ingresados, ...egresados]`.
- [x] Implementar `exitCalf` con `performedBy` del mock y sin `at`.
  - Hecho cuando: en `200` actualiza `serverTerneros` y `selected` con `toTernero`; no hay cambio optimista.
  - Evidencia: acción `exitCalf(id)` llama `exitCalfRequest(id, { performedBy: currentUser?.email })` (sin `at`); en `200` `toTernero` + upsert en `serverTerneros` y `selected`; en error usa `ApiRequestError.message` o mensaje genérico; retorna boolean. Sin update optimista.
- [x] Deshabilitar el botón mientras `exitingId` está activo.
  - Hecho cuando: un doble click genera un solo request.
  - Evidencia: la acción de la fila usa `disabled={exitingId !== null}` y `ExitDialog` recibe `submitting={exitingId !== null}`; el confirm del diálogo hace early return si `submitting || !id`. `exitingId` se limpia en `finally`, así que un request concurrente no se duplica.

## 4. UI

- [x] Agregar el badge "Listo para egreso" y los días de permanencia en `GuacheraOverview`.
  - Hecho cuando: `AR001A0008` lo muestra; `AR001A0006` y `AR001A0007` no.
  - Evidencia: columna "Egreso" lee `exitReadiness[t.id]` y muestra "Listo para egreso" / "En espera" + `{days}d en Guachera`, con estados "Consultando…" y "—". Runtime `dev,demo`: `readyForExit=true` sólo para `AR001A0008` (0006 y 0007 false).
- [x] Agregar la columna "Egreso" con la acción "Egresar" para todos los terneros activos.
  - Hecho cuando: la acción está disponible aun sin cumplir 56 días, para demostrar el `409`.
  - Evidencia: botón "Egresar" renderizado por fila sin condicionar a `readyForExit` (D-003); deshabilitado sólo mientras `exitingId !== null`.
- [x] Crear `ExitDialog` con identidad, días, readiness, confirmación y estados.
  - Hecho cuando: el diálogo explica la readiness y no bloquea el intento.
  - Evidencia: `client/src/modules/guachera/components/ExitDialog.tsx` (identidad SENASA/botón, caravana, madre, sexo, días; banner de readiness listo/en espera; "Podés intentarlo igual"; `role="dialog"`/`aria-modal`).
- [x] Mostrar `ApiError.message` en `409`, `400` y `404`; error genérico con reintento para red.
  - Hecho cuando: el `409` de las 8 semanas se ve tal cual lo redacta el backend.
  - Evidencia: `exitCalf` del hook usa `err.message` para `ApiRequestError` y mensaje genérico para red; el diálogo muestra `error` y cambia el CTA a "Reintentar egreso". Runtime: el body del 409 de 0007 trae el mensaje exacto de 8 semanas.
- [x] Agregar feedback inline de éxito/error sin montar un sistema de toasts.
  - Hecho cuando: el egreso exitoso se confirma en el panel y no hay `toast()` global.
  - Evidencia: banner verde `exitSuccess` ("Ternero egresado: …") y banner ámbar `exitReadinessError` no bloqueante en `GuacheraOverview`; no se agregó `sonner`/toasts.
- [ ] Verificar el panel y el diálogo en 360 px.
  - Hecho cuando: no hay overflow ni controles inaccesibles.
  - Pendiente: verificación visual en navegador. El código mitiga el riesgo (tabla dentro de `overflow-x-auto`, diálogo `p-3` + `max-h-[92vh] overflow-y-auto`), pero falta la pasada en viewport real.

## 5. Historial

- [x] Pasar `guacheraHistorico` a `HistorialClinico` en `VetDashboard`.
  - Hecho cuando: el ternero egresado sigue consultable después del egreso.
  - Evidencia: `<HistorialClinico … ingresadosTerneros={guacheraHistorico} />`; `guacheraHistorico = [...ingresados, ...egresados]`. Runtime: tras egresar, `GET /{id}` devuelve `EGRESADO_TRANSICION`, por lo que el adapter lo mantiene en `egresados`.
- [x] Verificar que no se tocan las etapas internas ni `GuacheraEtapas`.
  - Hecho cuando: `TRANSICION`, `DESLECHADA` y `DESLECHADO` conservan su comportamiento.
  - Evidencia: `GuacheraEtapas.tsx` y los valores internos de etapa no aparecen en el diff; el cambio se limita a `GuacheraOverview`, el hook, el adapter y el modelo de estado canónico.

## 6. Verificación

- [x] `./mvnw test` verde sin cambios en `server/`.
  - Evidencia: `Tests run: 46, Failures: 0, Errors: 0, Skipped: 0` — BUILD SUCCESS (sin cambios en `server/`).
- [x] `pnpm build` verde.
  - Evidencia: `vite build` → `✓ 2255 modules transformed` · `✓ built in 6.30s` (sin errores; warning de chunk >500 kB preexistente).
- [x] Con `dev,demo`: `AR001A0008` listo; `AR001A0006` y `AR001A0007` no; `AR001A0009` fuera de la lista activa.
  - Evidencia: `GET ?status=EN_GUACHERA` → 0006/0007/0008, sin 0009; `GET /{id}` → `readyForExit=true` sólo en 0008.
- [x] Egresar `AR001A0008`: `200`, sale de la lista activa y queda `EGRESADO` en el historial.
  - Evidencia: `POST /{0008}/exit` → `200`, `EGRESADO_TRANSICION`, `exitedAt` no nulo, evento `EXITED`; el listado activo ya no lo trae y `GET /{0008}` sigue devolviendo `EGRESADO_TRANSICION`.
- [x] Egresar `AR001A0007`: `409` con "El ternero no cumple las 8 semanas para egresar."
  - Evidencia: `POST /{0007}/exit` → `409` con ese mensaje exacto; `GET /{0007}` inmediato sigue `EN_GUACHERA` (sin mutación).
- [x] Egresar un terminal por `curl`: `409`.
  - Evidencia: `POST /{0009}/exit` → `409` "El ternero está en un estado terminal; no admite transiciones." Además `POST` a un UUID inexistente → `404`.
- [x] Backend apagado: error de red, sin cambio optimista.
  - Evidencia de código: `exitCalf` sólo muta `serverTerneros`/`selected` dentro del `try` tras un `200`; cualquier excepción cae en `catch` y setea `exitError` genérico, sin tocar el estado. Verificación visual con backend apagado queda para el ensayo del demo.
- [x] Doble click en confirmar: un solo request.
  - Evidencia de código: `disabled={exitingId !== null}` en la fila y `submitting` en el diálogo; `handleConfirm` hace early return mientras `submitting` es true. Verificación visual queda para el ensayo del demo.
- [ ] Viewport de 360 px: panel y diálogo usables.
  - Pendiente: pasada visual en navegador (misma tarea que 4.6).

## 7. Cierre

- [x] `spec.md` y `plan.md` actualizados con las decisiones finales.
  - Evidencia: `spec.md` marca el cierre de implementación (2026-12-13) y `plan.md` registra el resultado del flujo verificado; D-001 a D-008 se cumplieron sin desvíos.
- [x] `roadmap.md`: 005 a `especificada` al aprobar el spec y a `en implementación` al empezar.
  - Evidencia: fila 005 en `en implementación`.
- [ ] PR con resumen, evidencia del flujo (capturas o video corto) y riesgos residuales.
  - Incluir en el PR: feature 005, link a `spec.md`, comandos de verificación y la nota de que el N+1 y el egreso demorado quedan para post-demo.
