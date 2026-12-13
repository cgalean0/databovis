# Roadmap — demo 16/12/2026

**Decisión:** el orden lo define el demo del miércoles 16/12. La feature 001 está `en implementación` y es la siguiente; 002 y 004 arrancan en paralelo cuando cierre. Todo lo que no esté en el recorrido de alta/baja de Pre-parto y entrada/salida de Guachera queda para después, aunque esté en la propuesta v1.0. Este roadmap reemplaza al anterior.

**Qué cambió:** identidad y roles pasa de `001` a `007`. El demo no necesita autenticación real: el login mock alcanza para mostrar los roles. La feature `001` ahora es el modelo del ternero y sus transiciones.

## Recorrido del demo

| # | Quién | Acción | Resultado visible |
|---|---|---|---|
| 1 | Pre-parto | Da de alta un ternero con SENASA, nacimiento y evaluación inicial | Queda `EN_PREPARTO` y aparece en su lista |
| 2 | Pre-parto | Registra la muerte de un ternero de Pre-parto con fecha, hora y causa | Queda `MUERTO` y sale de la lista activa |
| 3 | Veterinario | Ve los terneros con ≥ 24 h, valida el SENASA y da el alta | Queda `EN_GUACHERA` con fecha de ingreso |
| 4 | Veterinario | Egresar un ternero que cumplió 8 semanas | Queda `EGRESADO_TRANSICION` |
| 5 | Cualquiera | Intenta una transición inválida (egresar sin 8 semanas, dar de baja dos veces) | El backend responde `409` con un mensaje claro |

El punto 5 es el que demuestra que hay lógica de negocio y no un CRUD.

## Features

| ID | Feature | RF | Depende de | Estado | Entrega |
|---|---|---|---|---|---|
| 001 | Modelo de ternero y transiciones | RF-01, RF-03, RF-04, RF-05, RF-11 | — | `en revisión` | Backend completo de las cuatro transiciones, reglas, estados y datos de demo en memoria. |
| 002 | Pre-parto: alta | RF-01 | 001 | `propuesta` | Formulario actual conectado a `POST /api/v1/calves`, con SENASA, tipo de parto y calostro reconciliados. |
| 003 | Pre-parto: baja | RF-03 | 002 | `en revisión` | Registro de muerte y listas actualizadas. |
| 004 | Traslado y alta en Guachera | RF-04, RF-05 | 002 | `propuesta` | Lista de ≥ 24 h y alta del veterinario con validación de SENASA. |
| 005 | Egreso de Guachera | RF-11 | 004 | `propuesta` | Alerta de 8 semanas y egreso a transición. |
| 006 | Ensayo del demo | — | 003, 005 | `propuesta` | Guion, datos de demo y prueba en la máquina de presentación. |

**Reparto:** 001 concentra todo el backend porque las cuatro transiciones son una sola máquina de estados; separarlas genera conflictos sin beneficio. 002–005 son frontend e integración. Con el contrato de 001 aprobado, un desarrollador puede tomar 002+003 (Pre-parto) y el otro 004+005 (Guachera).

## Fuera del demo

| Tema | Por qué | Dónde queda |
|---|---|---|
| Persistencia, Flyway, PostgreSQL | El demo corre con datos en memoria | 008 |
| Login y autorización reales | El mock del frontend alcanza para mostrar roles | 007 |
| Inventario y descuento de stock | No forma parte del recorrido | 013 |
| Tratamientos con stock, agenda y protocolos | Requieren persistencia y más alcance | 009, 010 |
| Ración láctea automática | Fuera del recorrido | 011 |
| Parámetros diarios y movimientos internos | Fuera del recorrido | 012 |
| KPIs y reportes | Fuera del recorrido | 014 |
| Vista y contador de terneros muertos | La baja los saca de las listas activas pero ninguna pantalla los muestra | 014 |
| Offline e idempotencia | El demo es una sesión guiada, no campo real | Post-demo |

## Backlog post-demo

| ID | Feature | Depende de | Estado |
|---|---|---|---|
| 007 | Identidad y roles | — | `backlog` |
| 008 | Persistencia del dominio | 001, 007 | `propuesta` |
| 009 | Historial clínico | 008 | `propuesta` |
| 010 | Tratamientos, protocolos y agenda | 009 | `propuesta` |
| 011 | Ración láctea | 008 | `propuesta` |
| 012 | Parámetros diarios y movimientos | 008 | `propuesta` |
| 013 | Integración de inventario | 010, 012 | `propuesta` |
| 014 | Reportes y KPIs | 011, 013 | `propuesta` |

## Estado actual del código

- El repo Git real es `databovis/`.
- El frontend es un prototipo con estado en memoria (`SEED`, hooks locales): no hay cliente HTTP.
- El backend sólo tiene `inventory` (`/api/products`) y `shared`.
- No existen `animals`, `users` ni `sanity`.
- El perfil `dev` permite todo y desactiva CSRF: el demo no necesita cambios de seguridad.
- `./mvnw test` depende hoy de PostgreSQL para levantar el contexto; 001 lo desacopla con un perfil de test en H2.

## Reglas del demo

- **Sin migraciones ni diseño de esquema.** El perfil `demo` usa H2 en memoria con `ddl-auto=create-drop`. Flyway sigue siendo dueño del esquema en `dev` y producción.
- **Sin tocar `inventory`.** Si hace falta, se usa su contrato público.
- **El backend manda.** El frontend no inventa transiciones ni estados: los pide a la API.
- **Sin dependencias nuevas** salvo H2 (runtime) y lo que se justifique en el `plan.md` de la feature.
- **Cada transición tiene tests.** El demo se ensaya con `./mvnw test` verde y el recorrido manual completo.
- **Responsive.** El alta y las acciones de baja/egreso se prueban en viewport móvil.

## Plan B

Si 001 se atrasa, el demo mínimo es: alta (002) + alta en Guachera (004) + rechazo de una transición inválida. La baja (003) y el egreso (005) se muestran con datos de demo ya cargados o se pasan a la semana siguiente. No se recorta la lógica de estados: es lo que se quiere mostrar.

## Cómo se actualiza

- Al empezar: estado `en implementación` y carpeta creada desde `_template`.
- Al abrir PR: `en revisión`.
- Al mergear: `hecha`.
- Si se bloquea: `bloqueada` y motivo en el `spec.md`.
- No se crean carpetas vacías: la lista de lo que viene es este archivo.
