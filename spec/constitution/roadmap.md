# Roadmap

**Decisión:** el demo del 16/12/2026 ya pasó. Lo que sigue es la **propuesta final** que se presenta al cliente. Entran las features de Administración (025, 026) y Farmacia (027, 028), con prioridad en Administración. Las correcciones de las features ya integradas (`spec/fixes-pendientes/`) no se tocan hasta que se decida empezar con ellas.

**Qué cambió (21/12/2026):**

- Se actualizaron los estados de 001–024: todas las features con código ya están integradas en `dev`.
- Se agregaron 023 y 024, que no tenían fila. Su especificación está en `odd/tasks/`, no en `spec/features/`.
- Se agregaron 025–028.
- La numeración del backlog anterior (010–016) queda solo como referencia de temas; varios ya se resolvieron dentro de otras features.

## Recorrido del demo del 16/12 (cerrado)

| # | Quién | Acción | Resultado visible |
|---|---|---|---|
| 1 | Pre-parto | Da de alta un ternero con SENASA, nacimiento y evaluación inicial | Queda `EN_PREPARTO` y aparece en su lista |
| 2 | Pre-parto | Registra la muerte de un ternero de Pre-parto con fecha, hora y causa | Queda `MUERTO` y sale de la lista activa |
| 3 | Veterinario | Ve los terneros que el partero marcó listos, valida el SENASA y da el alta | Queda `EN_GUACHERA` con fecha de ingreso |
| 4 | Veterinario | Egresa un ternero que cumplió 8 semanas | Queda `EGRESADO_TRANSICION` |
| 5 | Cualquiera | Intenta una transición inválida | El backend responde `409` con un mensaje claro |

## Propuesta final (en curso)

Se agrega al recorrido:

| # | Quién | Acción | Resultado visible |
|---|---|---|---|
| 6 | Administrador | Abre la configuración de costos, ve los valores de referencia precargados y cambia uno con su motivo | El cambio queda en el historial y los costos se recalculan |
| 7 | Administrador | Ve el costo de cada animal y el de una vaquillona hasta la primera inseminación, nominal y ajustado por inflación | Costo real por animal y estimación teórica |
| 8 | Veterinario → Farmacia | Un veterinario pide medicamentos y el encargado los prepara desde la app de farmacia | El pedido viaja por la API y se ve en las dos apps |

## Features

"Integrada" = mergeada en `dev` (no en `master`). Una feature integrada no está `hecha` mientras tenga tareas abiertas o fichas en `spec/fixes-pendientes/`.

| ID | Feature | Depende de | Estado | Integración | Pendiente |
|---|---|---|---|---|---|
| 001 | Modelo de ternero y transiciones | — | `en revisión` | `dev` (PR #5, #6) | 7 tareas abiertas en `tasks.md` |
| 002 | Pre-parto: alta | 001 | `en revisión` | `dev` (PR #7) | Spec sin plan ni tasks |
| 003 | Pre-parto: baja | 002 | `en revisión` | `dev` (PR #10) | — |
| 004 | Traslado y alta en Guachera | 002 | `hecha` | `dev` | 5 tareas abiertas en `tasks.md` |
| 005 | Egreso de Guachera | 004 | `hecha` | `dev` (PR #12) | 3 tareas abiertas en `tasks.md` |
| 006 | Migración frontend → backend | 005 | `propuesta` | — | En la práctica la absorbieron 001–005 y 020 (el cliente usa `client/src/api`). Decidir si se cierra. |
| 007 | Admin: salud y eficiencia de cría | 006 | `en implementación` | `dev` (PR #15) | 2 tareas abiertas |
| 008 | Admin: costo de producción por ternero | 007 | `en implementación` | `dev` (PR #18) | T06, T08 y T10. La amplían 025 y 026: desde el #53 la tarjeta calcula con el costo por animal (D-12 de la 026). Se cierra con 025 y 026. |
| 009 | Vet: animales y protocolos | 003, 004, 005 | `en implementación` | `dev` | 1 tarea abierta |
| 017 | UI: mejora visual mobile | 004–009 | `en revisión` | `dev` (PR #19) | 14 tareas abiertas; [fichas](../fixes-pendientes/017-ui-mobile-polish.md) |
| 019 | Farmacia central (solo cliente, `localStorage`) | 017 | `en revisión` | `dev` (PR #20) | [fichas](../fixes-pendientes/019-farmacia-central.md) |
| 020 | Módulos por área + Recría | 019 | `en revisión` | `dev` (PR #21) | [fichas](../fixes-pendientes/020-modulos-por-area.md) |
| 021 | Recría: corrales, dietas y comederos | 020 | `en revisión` | `dev` (PR #22) | [fichas](../fixes-pendientes/021-recria-corrales-dietas.md) |
| 022 | Alertas de ternero enfermo desde peones | 021 | `en revisión` | `dev` (PR #23) | [fichas](../fixes-pendientes/022-alertas-peones.md) |
| 023 | Mejoras de UI, paso 1 (spec en `odd/tasks/mejoras-ui-paso1.md`) | 022 | `en revisión` | `dev` (PR #24) | [fichas](../fixes-pendientes/023-mejoras-ui-paso1.md) |
| 024 | Guachera: corrales, grupos, tratamientos y leche (spec en `odd/tasks/guachera-corrales.md`) | 023 | `en revisión` | `dev` (PR #25) | [fichas](../fixes-pendientes/024-guachera-corrales.md) |
| **025** | [Admin: configuración de costos](../features/025-admin-configuracion-costos/spec.md) | 008, 021, 024 | `en implementación` | `dev` (PR #27–#33 y PR 8) | Dominio, precargado, pantalla y servidor (D-09) hechos. Falta T20 (recorrido en tablet y capturas) y los datos de T05 a T07 (precios de medicamentos, dieta genérica e IPC) |
| **026** | [Admin: costo por animal y de vaquillona hasta la 1.ª inseminación](../features/026-admin-costo-vaquillona/spec.md) | 025, 020, 021 | `en implementación` | `dev` (PR #42–#53) | Hechos: costo por animal, Por animal (gasto del período, extremos, etapas, histogramas y costo por semana) y Producción con los precios de 025. Frenados por el cliente: tarjeta de vaquillona (P-02, P-05) y simulador (P-01). Falta T18 (recorrido con capturas) |
| **027** | Farmacia en el servidor (API) | 019, 020 | `propuesta` | — | Se especifica después de 025 y 026 |
| **028** | Farmacia como app aparte | 027 | `propuesta` | — | Se especifica después de 027 |

`007-identidad-y-roles` (login real) comparte número con la 007 de Administración por un renumerado anterior. Sigue en `backlog` y queda fuera de la propuesta: alcanza el selector de usuarios mock.

## Orden

1. **025 → 026** (Administración, prioridad). 026 usa los precios de 025.
2. **027 → 028** (Farmacia), en paralelo con 025/026 si lo toma el otro desarrollador. 028 depende de 027: dos apps en direcciones distintas no comparten `localStorage`, así que sin servidor la app aparte no vería los pedidos.
3. Correcciones de `spec/fixes-pendientes/`, cuando se decida. No se mezclan con 025–028.

Con 025 y 026 hechas, la 008 se cierra: sus referencias pasan a ser los valores iniciales de 025, y su tarjeta calcula con el costo por animal de la 026 (D-12). Su cálculo propio (`client/src/utils/productionCosts.ts`) se reemplaza.

## Temas del backlog anterior

| Tema | Dónde quedó |
|---|---|
| Persistencia del dominio (ex 010) | Incremental: PostgreSQL + Flyway V1–V13 en 001, 020, 021, 022 y 024 |
| Historial clínico, tratamientos y agenda (ex 011, 012) | Parcial en 009 y 024 (tratamientos con calendario de dosis en el servidor) |
| Ración láctea (ex 013) | Parcial en 024 (pedido de leche por toma, atrasos por ternero). Falta el historial de los atrasos: deuda [DT-01 de la 026](../features/026-admin-costo-vaquillona/spec.md#deuda-pendiente) |
| Parámetros diarios (ex 014) | Parcial en 024 (temperatura y Brix de la leche) |
| Integración de inventario (ex 015) | 027. El descuento automático desde tratamientos sigue fuera de alcance |
| Reportes y KPIs (ex 016) | Parcial en 007; costos en 025 y 026 |
| Login real | `007-identidad-y-roles`, `backlog` |
| Offline e idempotencia | 027 la aplica a los movimientos de stock de farmacia; el resto sigue pendiente |

## Reglas

- Las ramas salen de `dev` y los PR apuntan a `dev` (ver `WORKFLOW.md`).
- Flyway es dueño del esquema en `dev` y producción. El perfil `demo` sigue con H2 `create-drop`.
- Sin dependencias nuevas salvo las justificadas en el `plan.md` de la feature.
- Toda mutación clínica o de stock es auditable.
- Responsive: cada pantalla nueva se prueba a 360 px, tablet y escritorio.

## Cómo se actualiza

- Al empezar: estado `en implementación` y carpeta creada desde `_template`.
- Al abrir PR: `en revisión`.
- Al mergear sin pendientes: `hecha`.
- Si se bloquea: `bloqueada` y motivo en el `spec.md`.
- No se crean carpetas vacías: la lista de lo que viene es este archivo.
