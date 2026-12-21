# Feature 022 — Alertas de ternero enfermo desde los peones

| Campo | Valor |
|---|---|
| Estado | `propuesta` |
| Depende de | `feature/021-recria-corrales-dietas` (rama base) |
| Requisitos | Auditoría (RNF-02), responsive (RNF-01) |
| Rama | `feature/022-alertas-peones` |

## Pedido del usuario (verbatim)

> Los peones tendran acciones muy acotadas pero especificas por su area. El peon de recría puede crear una alerta de ternero enfermo para que al veterinario se le notifique. En guachera tambien

Decisiones del usuario (2026-12-20):

- Contenido: "Animal + síntomas (Recommended)": elige el ternero y marca síntomas de una lista corta, con una observación opcional.
- Aviso: "Aviso dentro de la app (Recommended)": contador y lista de alertas abiertas en el panel de la vet de esa área, que se actualiza sola cada pocos segundos.
- Cierre: "Ver y cerrar con nota (Recommended)": la vet la marca "vista" y la cierra con una nota; desde la alerta puede ir al animal; el peón ve el estado de sus alertas.

## Alcance

Incluye: crear alertas desde el peón de guachera (`PEON_GUACHERA`) y el operario de recría (`OPERARIO_RECRIA`); la bandeja de alertas en los paneles de la vet de Guachera y de Recría; los estados ABIERTA → VISTA → CERRADA; la vista "Mis alertas" del peón. El peón de guachera deja de ver "Módulo en preparación" y pasa a tener su propia pantalla, cuya única acción es la alerta.

No incluye: notificaciones push al teléfono; alertas desde Preparto; otras acciones de los peones.

## Reglas

- **R-01** Un peón crea una alerta solo para un ternero de su área: el peón de guachera para terneros `EN_GUACHERA`, el operario de recría para terneros `EN_RECRIA`. Otro ternero se rechaza con 409 "El ternero no está en tu área.". Otro usuario recibe 403 "Solo el personal de campo del área puede crear alertas.".
- **R-02** La alerta lleva al menos un síntoma de la lista: No come, Decaimiento, Diarrea, Tos o respiración agitada, Fiebre o temblor, Cojera, Otro. Sin síntomas: "Marcá al menos un síntoma.". Con "Otro", la observación es obligatoria: "Contá qué le ves al ternero.". La observación es opcional en los demás casos (hasta 500 caracteres).
- **R-03** La alerta queda ABIERTA, con su área, ternero, síntomas, observación, quién la creó y cuándo.
- **R-04** La vet ve las alertas de las áreas que tiene a cargo: un contador de alertas no cerradas y la lista, más reciente primero. El panel consulta de nuevo cada 15 segundos.
- **R-05** La vet marca una alerta ABIERTA como VISTA (queda quién y cuándo). Luego la cierra con una nota obligatoria ("Escribí cómo se resolvió la alerta."), por ejemplo "tratado con Florfenicol" o "falsa alarma". También puede cerrar una alerta ABIERTA directamente. Una alerta CERRADA no cambia más ("La alerta ya está cerrada."). Solo una vet a cargo del área de la alerta: otro usuario recibe 403 "Solo el veterinario a cargo del área puede atender la alerta.".
- **R-06** Desde la alerta, la vet abre el animal en su panel para registrar el tratamiento con lo que ya existe.
- **R-07** El peón ve sus propias alertas con su estado (Abierta, Vista, Cerrada) y la nota de cierre.
- **Supuesto S-A1** (no pedido explícitamente, para evitar alertas repetidas): si el ternero ya tiene una alerta no cerrada, se rechaza con 409 "Este ternero ya tiene una alerta abierta.".

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | Pedro Gómez (operario de recría) crea una alerta para CAR-A0010 con "No come" y "Diarrea". La Dra. Quiroga ve el contador en 1 y la alerta en su panel de Recría sin recargar la página. | test server + E2E |
| AC-02 | Julio Ferreyra (peón de guachera) crea una alerta para un ternero en guachera. El Dr. Villalba la ve en su panel de Guachera y no en el de Recría. | test server + E2E |
| AC-03 | El peón de guachera no puede alertar un ternero en recría (409) ni el operario de recría uno en guachera. El partero recibe 403. | test server |
| AC-04 | Sin síntomas, o con "Otro" sin observación, se rechaza con su mensaje. | test dominio + server |
| AC-05 | La vet marca vista y cierra con "tratado con Florfenicol". El peón ve la alerta Cerrada con esa nota. Cerrar sin nota se rechaza; cerrar dos veces se rechaza. | test server + E2E |
| AC-06 | La Dra. Quiroga (solo Recría) no puede atender una alerta de Guachera (403). | test server |

## Contrato de la API (módulo `alerts`)

Rutas bajo `/api/v1/alerts`. Las escrituras llevan `performedBy` (email) y se autorizan con `UsersPort`, como en recría.

| Método y ruta | Quién | Cuerpo / parámetros | Respuesta |
|---|---|---|---|
| `POST /` | `PEON_GUACHERA` (área GUACHERA) u `OPERARIO_RECRIA` (área RECRIA) | `{calfId, symptoms: Symptom[], note?, performedBy}` | 201 `AlertResponse` |
| `GET /?area=GUACHERA\|RECRIA&open=true` | todos | `open=true` devuelve ABIERTA y VISTA; sin `open`, todas | `AlertResponse[]`, más reciente primero |
| `GET /?reportedBy=<email>` | todos | alertas creadas por esa persona | `AlertResponse[]`, más reciente primero |
| `GET /count?area=…` | todos | — | `{open: number}` (ABIERTA + VISTA) |
| `POST /{id}/seen` | vet a cargo del área | `{performedBy}` | `AlertResponse` |
| `POST /{id}/close` | vet a cargo del área | `{note, performedBy}` | `AlertResponse` |

- `Symptom` = `NO_COME | DECAIMIENTO | DIARREA | RESPIRATORIO | FIEBRE | COJERA | OTRO` (etiquetas: "No come", "Decaimiento", "Diarrea", "Tos o respiración agitada", "Fiebre o temblor", "Cojera", "Otro").
- `AlertResponse {id, area: "GUACHERA"|"RECRIA", calfId, caravana, senasaId, symptoms: Symptom[], note|null, status: "ABIERTA"|"VISTA"|"CERRADA", reportedBy, reportedAt, seenBy|null, seenAt|null, closedBy|null, closedAt|null, closingNote|null}`.
- El área de la alerta sale del estado del ternero al crearla (`EN_GUACHERA` → GUACHERA, `EN_RECRIA` → RECRIA).
- Errores: 404 "No existe el ternero." / "No existe la alerta."; los demás como en las reglas (400 validación, 403 permisos, 409 estado).
- Datos: migración Flyway `V8__calf_alerts.sql` (tabla de alertas y de sus síntomas). Seeder de demo (perfil `demo`): ninguna alerta inicial.

## Pantallas (cliente, módulo `alertas`)

- **Peón de guachera**: pantalla propia (reemplaza "Módulo en preparación") con "Avisar ternero enfermo" (elige el ternero de guachera, marca síntomas, observación) y "Mis alertas".
- **Operario de recría**: suma la misma sección a su vista actual.
- **Vet**: en los paneles de Guachera y Recría, una sección "Alertas" con contador en la navegación, lista de alertas no cerradas (ternero, síntomas, quién, hace cuánto, estado) y acciones "Marcar vista", "Cerrar" (con nota) e "Ir al animal".
