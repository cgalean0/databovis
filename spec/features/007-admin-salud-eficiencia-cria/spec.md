# Feature 007 — Admin: indicadores de salud y eficiencia de cría

| Campo | Valor |
|---|---|
| Estado | `en implementación` |
| Depende de | 006 (front consumiendo API, sin SEED). Datos persistentes reales: 010 |
| Bloquea | 008 |
| Requisitos | RF-02, RF-03 (mortalidad/baja), RF-04/RF-05 (ingreso guachera), RF-11 (egreso/desleche); RNF-01 |
| Rama sugerida | `feature/007-admin-salud-eficiencia-cria` |

## Contexto

Hoy la sección Administración muestra un resumen general (nacimientos/ingresados/egresados del mes), dos gráficos de ingresos/muertes y nacimientos/muertes neonatales con datos fijos, y detalle por módulo. No responde de forma directa cuánto se está perdiendo, cuándo salen los terneros, ni en qué etapa/condición se concentran los problemas.

Esta feature agrega, **solo en Administración**, indicadores de salud y eficiencia de cría para dar un panorama rápido y comparable por período.

## Alcance

El panel de Administración excluye las tarjetas de nacimientos y egresos del mes, población actual en Guachera y ocupación de jaulas y corrales. No se muestran los últimos ingresos en el panel general ni en la vista administrativa de Guachera.

> Propuesta visual y contrato de datos para presentar al administrador (control y registro del proceso).

Incluye:

- **Indicadores en Administración** (organizados en dos niveles en la misma pantalla):
  1. **Panorama general** (campo completo, Preparto + Guachera + Recría juntos; Recría desde M-04).
  2. **Detalle por etapa**, distinguiendo las **dos dimensiones de etapa de muerte**:
     - **Etapa productiva:** Preparto vs. Guachera vs. Recría (Recría desde M-04).
     - **Etapa por semanas de vida:** edad del ternero al morir en semanas desde el nacimiento (Semana 1, Semana 2, ..., Semana 9+).
- Respeto del período seleccionado (mensual / 6 meses / anual), igual que los gráficos actuales.
- **Registro estructurado de causa de muerte en la baja** (`DeathFormModal`, compartido por Preparto y Guachera, y contrato backend `POST /api/v1/calves/{id}/death`): selector obligatorio de causa general + campo de texto explicativo opcional (obligatorio cuando se selecciona `OTRA`).

### Panorama general
- **Mortalidad general:** % de mortalidad + lectura “Nacieron X / Murieron Y” en el período, con comparación vs. período anterior.
- **Muertes por causa:** desglose único de las muertes del período con cantidad y porcentaje sobre el total de fallecidos. Ranking general de causas de muerte (Preparto + Guachera juntas) agrupado por la causa estructurada elegida al registrar la baja (`MUERTE_NATURAL`, `DIARREA`, `NEUMONIA_RESPIRATORIA`, `DEBILIDAD_AL_NACER`, `ACCIDENTE_LESION`, `OTRA`). Indicador sanitario (no monetario).
- **Curva de supervivencia:** línea con eje X = días desde nacimiento/ingreso (0, 7, 14, 21, 30, 45, 60) y eje Y = % de terneros vivos; marca el tramo de mayor caída.
- ~~**Salidas (egresos/deslechados):** tarjeta “Salen esta semana: N” y “Próximos 30 días: N”.~~ *(M-04: se quitó del tablero; ver [mejoras](../../mejoras/README.md).)*

### Detalle por etapa
- **Preparto — mortalidad:** “Nacieron X / Murieron Y” + %.
- **Preparto — morbilidad/causas:** ranking de causas de muerte en preparto.
- **Guachera — mortalidad:** “Ingresaron X / Murieron Y” + %.
- **Guachera — morbilidad/causas:** ranking de causas de muerte en guachera.
- **Recría — mortalidad y causas (M-04):** “Ingresaron X / Murieron Y” + % y ranking de causas de muerte en Recría.
- **Comparación por etapa (M-04):** cada tarjeta de etapa muestra la variación en puntos contra el período anterior, como la mortalidad general.
- **Muertes por semanas de vida:** distribución de bajas según la edad en semanas desde el nacimiento (`birthDateTime` hasta `deathAt`), diferenciando visualmente las que ocurrieron en Preparto, Guachera o Recría.
- **Guachera — dificultad por etapa interna:** barras/tabla por Jaula / Transición / Corral con muertes por etapa (muestra “Otra / sin etapa” mientras el backend no registre etapa interna).
- ~~**Guachera — proyección de deslechado:** gráfico de barras por semana (o mes) con cantidad de terneros que llegan a desleche por **regla fija** de edad; complementa la tarjeta de salidas.~~ *(M-04: se quitó del tablero; ver [mejoras](../../mejoras/README.md).)*

No incluye:

- Costo de producción por ternero (va en 008).
- Carga o edición de otros datos clínicos; fuera del modal de baja (`DeathFormModal`), no se modifican pantallas ni flujos de Guachera ni Preparto.
- Reportes PDF nuevos.
- Persistencia de etapa interna de Guachera al morir ni rediseño completo del esquema (se resuelven en 010).

## Decisiones propuestas

- **D-001 Fuente de datos:** la feature se implementa sobre datos leídos de la API (post 006, sin SEED). En perfil demo H2 la base es volátil (se reinicia); la métrica es real respecto de los datos cargados. Persistencia durable queda para 010.
- **D-002 Mortalidad por etapa (definición):**
  - **Preparto:** denominador = terneros **nacidos en el período**; numerador = muertes en preparto en el período. Muestra “Nacieron X / Murieron Y (Z%)”.
  - **Guachera:** denominador = terneros **ingresados a guachera en el período**; numerador = muertes en guachera en el período. Muestra “Ingresaron X / Murieron Y (Z%)”.
  - **Recría (M-04):** denominador = terneros **ingresados a Recría en el período** (último evento `RECRIA_ADMITTED`); numerador = muertes en Recría en el período. Muestra “Ingresaron X / Murieron Y (Z%)”.
  - **General:** **nacidos en el período** vs. muertes totales de esos animales en el período (sin doble conteo).
- **D-003 Causa de muerte estructurada + detalle explicativo (reemplaza inferencia por palabras clave):**
  - La causa general **no se infiere desde texto libre**. Al registrar una baja (`POST /api/v1/calves/{id}/death`), el usuario selecciona obligatoriamente una categoría del enum (`MUERTE_NATURAL`, `DIARREA`, `NEUMONIA_RESPIRATORIA`, `DEBILIDAD_AL_NACER`, `ACCIDENTE_LESION`, `OTRA`) y cuenta con un campo de texto explicativo (`detail`, máx. 200 caracteres) para explayarse.
  - El texto explicativo es **opcional**, excepto cuando la categoría seleccionada es `OTRA`, caso en el cual es **obligatorio** (validado en frontend y backend).
  - En el panorama general, porcentaje por causa = muertes de esa causa / todas las muertes del período × 100. Incluir «Sin causa registrada» por separado. Si no hay muertes, mostrar un estado vacío. No usa tratamientos ni condiciones de ingreso.
- **D-004 Proyección de desleche** *(sin uso desde M-04)*: por **regla fija** de edad (8 semanas = 56 días, base: desde ingreso a guachera), no por condición real. Es estimación operativa. Semanas futuras respecto de “hoy”; los ya deslechados no entran como “a salir”.
- **D-005 Dos dimensiones de etapa de muerte:**
  - **Etapa productiva:** muerte en **Preparto** (sin `admittedAt` o `deathAt < admittedAt`) vs. muerte en **Guachera** (`deathAt >= admittedAt`) vs. muerte en **Recría** (`deathAt >=` ingreso a Recría; desde M-04, tiene prioridad sobre Guachera).
  - **Etapa por semanas de vida:** semana desde el nacimiento al momento de la muerte (`floor((deathAt - birthDateTime) / 7 días) + 1`: Semana 1, Semana 2, ..., Semana 9+).

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | Administración muestra bloque “Panorama general” con: mortalidad general (Nacidos X / Muertos Y + %), un único desglose de muertes por causa (Preparto + Guachera, cantidad y porcentaje del total de muertes), curva de supervivencia. Desde M-04 suma Recría y no muestra la tarjeta de salidas. | Manual |
| AC-02 | Debajo muestra “Detalle por etapa”: Preparto (nacidos/muertos + %; ranking de causas de muerte), Guachera (ingresados/muertos + %; ranking de causas de muerte; muertes por etapa interna Jaula/Transición/Corral), Recría (ingresados/muertos + %; ranking de causas, desde M-04) y distribución de muertes por semanas de vida diferenciando Preparto, Guachera y Recría. | Manual + test de cálculo |
| AC-03 | Cambiar el período (mensual / 6 meses / anual) actualiza todos los indicadores del bloque (tarjetas y gráficos). | Manual |
| AC-04 | La mortalidad distingue denominador por contexto: “Nacieron” (Preparto/general) vs “Ingresaron” (Guachera); no hay doble conteo en el general. | Manual + test de cálculo |
| AC-05 | El desglose general y los rankings por etapa usan la categoría estructurada elegida al registrar la muerte (sin inferencia por texto ni valores monetarios). | Manual + test de cálculo |
| AC-06 | ~~La proyección de deslechado usa regla fija de edad y es coherente con las tarjetas “salen esta semana / próximos 30 días” para el mismo conjunto de datos.~~ Retirado en M-04. | — |
| AC-07 | Curva de supervivencia muestra el eje de días definido (0,7,14,21,30,45,60) y el % vivo decreciente/monótono no creciente. | Manual |
| AC-08 | Con cero datos, el bloque muestra estado vacío/0 sin romper la pantalla. | Manual |
| AC-09 | Fuera del modal de baja (`DeathFormModal`, para elegir causa + detalle) y de la navegación lateral adaptable del panel veterinario, no hay cambios en flujos ni pantallas de Guachera ni Preparto; los indicadores viven solo en Administración. | Revisión de diff |
| AC-10 | Usable en viewport móvil (sin overflow horizontal que impida lectura). | Manual (RNF-01) |
| AC-11 | `pnpm build` y `./mvnw test` pasan en verde. | Comando local |
| AC-12 | Al registrar muerte (`POST /api/v1/calves/{id}/death` y `DeathFormModal`), `category` es obligatorio y `detail` es opcional salvo cuando `category = OTRA`, donde el texto explicativo es obligatorio (`400` en backend y validación en formulario). | Test backend + manual |

## Contrato de API

Se mantiene **Opción A** para los indicadores de Administración (cálculo en cliente sobre `GET /api/v1/calves` + `GET /api/v1/calves/{id}` para bajas) y se actualiza el contrato de baja de `001`/`003`:

- `POST /api/v1/calves/{id}/death`
  - Request `DeathRequest`: `at` (`LocalDateTime`, obligatorio), `category` (`DeathCategory` enum obligatorio: `MUERTE_NATURAL`, `DIARREA`, `NEUMONIA_RESPIRATORIA`, `DEBILIDAD_AL_NACER`, `ACCIDENTE_LESION`, `OTRA`), `detail` (`String`, opcional máx. 200 caracteres; obligatorio no vacío cuando `category = OTRA`), `performedBy` (`Email`, obligatorio).
- `CalfResponse`: reemplaza `deathCause` por `deathCategory` (`DeathCategory`) y `deathDetail` (`String`, nullable).

## Modelo de datos

- Nueva migración Flyway (`V4__calf_death_category.sql`): agrega columna `death_category VARCHAR(32)` a `calf` y renombra `death_cause` a `death_detail` (`VARCHAR(200)`), manteniendo consistencia con Hibernate (`ddl-auto=validate`).
- En `CalfEvent` (`DIED`), `detail` registra la etiqueta de la categoría y, si existe, el texto explicativo.

## Restricciones no funcionales

- Auditoría (RNF-02): indicadores de solo lectura; no modifican eventos.
- Idempotencia/offline (RNF-03): no aplica (consulta).
- Responsive (RNF-01): tarjetas y gráficos legibles en móvil. El encabezado «Panel de control» se oculta por debajo de md y se conserva en escritorio.
- En Administración y Veterinaria, la navegación lateral se abre mediante un botón de menú en móvil y tablet (menos de 1280 px). En escritorio se mantiene fija.

## Decisiones confirmadas (para la propuesta)

1. **Causas generales (normalización):** muerte natural, diarrea, neumonía/respiratoria, debilidad al nacer, accidente/lesión, otra/sin clasificar.
2. **Regla fija de desleche (proyección):** 8 semanas = 56 días desde el ingreso a guachera.

## Preguntas abiertas

Ninguna para la propuesta visual.

## Referencias

- `spec/constitution/roadmap.md` (016 Reportes y KPIs).
- `spec/features/003-preparto-baja/spec.md` (causa de muerte registrada).
- `Proyecto-Guachera/propuesta-admin-salud-eficiencia.md` (borrador funcional acordado).
