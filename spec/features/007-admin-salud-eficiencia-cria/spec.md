# Feature 007 — Admin: indicadores de salud y eficiencia de cría

| Campo | Valor |
|---|---|
| Estado | `propuesta` |
| Depende de | 006 (front consumiendo API, sin SEED). Datos persistentes reales: 010 |
| Bloquea | 008 |
| Requisitos | RF-02, RF-03 (mortalidad/baja), RF-04/RF-05 (ingreso guachera), RF-11 (egreso/desleche); RNF-01 |
| Rama sugerida | `feature/007-admin-salud-eficiencia-cria` |

## Contexto

Hoy la sección Administración muestra un resumen general (nacimientos/ingresados/egresados del mes), dos gráficos de ingresos/muertes y nacimientos/muertes neonatales con datos fijos, y detalle por módulo. No responde de forma directa cuánto se está perdiendo, cuándo salen los terneros, ni en qué etapa/condición se concentran los problemas.

Esta feature agrega, **solo en Administración**, indicadores de salud y eficiencia de cría para dar un panorama rápido y comparable por período.

## Alcance

> Propuesta visual para presentar al administrador (control y registro del proceso). No es la implementación final: define qué se ve y qué responde.

Incluye:

- Todo dentro de la sección **Administración** (sin cambios en las pantallas de Guachera ni Preparto).
- Organización en dos niveles en la misma pantalla:
  1. **Panorama general** (campo completo, Preparto + Guachera juntos).
  2. **Detalle por etapa** (Preparto y Guachera).
- Respeto del período seleccionado (mensual / 6 meses / anual), igual que los gráficos actuales.

### Panorama general
- **Mortalidad general:** % de mortalidad + lectura “Nacieron X / Murieron Y” en el período, con comparación vs. período anterior.
- **Morbilidad general (causas de muerte):** % de morbilidad = terneros con causa de muerte registrada / total del período (“X de Y”). Ranking general de causas de muerte (Preparto + Guachera juntas). La causa se lee del campo `causa de muerte`; para agruparla se extrae/normaliza desde el texto (palabras clave) y se relaciona con una causa general confirmada: muerte natural, diarrea, neumonía/respiratoria, debilidad al nacer, accidente/lesión, otra/sin clasificar. Si no matchea, queda como “Otra / sin clasificar”. Indicador sanitario (no monetario).
- **Curva de supervivencia:** línea con eje X = días desde nacimiento/ingreso (0, 7, 14, 21, 30, 45, 60) y eje Y = % de terneros vivos; marca el tramo de mayor caída.
- **Salidas (egresos/deslechados):** tarjeta “Salen esta semana: N” y “Próximos 30 días: N”.

### Detalle por etapa
- **Preparto — mortalidad:** “Nacieron X / Murieron Y” + %.
- **Preparto — morbilidad/causas:** ranking de causas predominantes de muerte (normalizadas desde el texto de causa) en preparto.
- **Guachera — mortalidad:** “Ingresaron X / Murieron Y” + %.
- **Guachera — morbilidad/causas:** ranking de causas predominantes de muerte en guachera (misma normalización).
- **Guachera — dificultad por etapa interna:** barras/tabla por Jaula / Transición / Corral con muertes por etapa.
- **Guachera — proyección de deslechado:** gráfico de barras por semana (o mes) con cantidad de terneros que llegan a desleche por **regla fija** de edad; complementa la tarjeta de salidas.

No incluye:

- Costo de producción por ternero (va en 008).
- Carga/edición de datos clínicos; la feature solo lee el dato existente (causa de muerte).
- Cambios en pantallas de Guachera ni Preparto.
- Reportes PDF nuevos.
- Persistencia/decisiones de esquema (se resuelven en 010).

## Decisiones propuestas

- **D-001 Fuente de datos:** la feature se implementa sobre datos leídos de la API (post 006, sin SEED). En perfil demo H2 la base es volátil (se reinicia); la métrica es real respecto de los datos cargados. Persistencia durable queda para 010.
- **D-002 Mortalidad por etapa (definición):**
  - **Preparto:** denominador = terneros **nacidos en el período**; numerador = muertes en preparto en el período. Muestra “Nacieron X / Murieron Y (Z%)”.
  - **Guachera:** denominador = terneros **ingresados a guachera en el período**; numerador = muertes en guachera en el período. Muestra “Ingresaron X / Murieron Y (Z%)”.
  - **General:** **nacidos en el período** vs. muertes totales de esos animales en el período (sin doble conteo).
- **D-003 Morbilidad y causa (solo causa de muerte):** % morbilidad = terneros con **causa de muerte registrada** / total del período (“X de Y”). No usa tratamientos ni condiciones de ingreso.
  - La causa se toma del campo `causa de muerte` (texto). Para agrupar, se extrae/normaliza desde el texto por palabras clave y se mapea a una **causa general** (catálogo chico visible en UI, p. ej. “muerte natural”, “diarrea”, “neumonía/respiratoria”, “debilidad al nacer”, “otra”).
  - Si el texto no matchea ninguna causa general, queda como “Otra / sin clasificar” (pero se cuenta).
  - Esto es presentación/agrupación en front para la propuesta (sin endpoint nuevo); el catálogo definitivo se define si la propuesta se aprueba.
- **D-004 Proyección de desleche:** por **regla fija** de edad (8 semanas = 56 días, base: desde ingreso a guachera), no por condición real. Es estimación operativa. Semanas futuras respecto de “hoy”; los ya deslechados no entran como “a salir”.

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | Administración muestra bloque “Panorama general” con: mortalidad general (Nacidos X / Muertos Y + %), morbilidad (X de Y + %, basada en causa de muerte registrada), ranking general de causas de muerte (Preparto+Guachera), curva de supervivencia y tarjeta de salidas (esta semana / próximos 30 días). | Manual |
| AC-02 | Debajo muestra “Detalle por etapa”: Preparto (nacidos/muertos + %; ranking de causas de muerte) y Guachera (ingresados/muertos + %; ranking de causas de muerte; muertes por etapa interna Jaula/Transición/Corral; proyección de deslechado por semana/mes por regla fija). | Manual |
| AC-03 | Cambiar el período (mensual / 6 meses / anual) actualiza todos los indicadores del bloque (tarjetas y gráficos). | Manual |
| AC-04 | La mortalidad distingue denominador por contexto: “Nacieron” (Preparto/general) vs “Ingresaron” (Guachera); no hay doble conteo en el general. | Manual + test de cálculo (si hay helper puro) |
| AC-05 | Morbilidad y ranking se basan solo en la causa de muerte registrada (normalizada a causas generales); no muestra valores monetarios. | Manual |
| AC-06 | La proyección de deslechado usa regla fija de edad y es coherente con las tarjetas “salen esta semana / próximos 30 días” para el mismo conjunto de datos. | Manual + test de cálculo (si hay helper puro) |
| AC-07 | Curva de supervivencia muestra el eje de días definido (0,7,14,21,30,45,60) y el % vivo decreciente/monótono no creciente. | Manual |
| AC-08 | Con cero datos, el bloque muestra estado vacío/0 sin romper la pantalla. | Manual |
| AC-09 | Los indicadores son exclusivos de Administración. Solo se comparte la navegación adaptable con el panel veterinario. | Revisión de diff |
| AC-10 | Usable en viewport móvil (sin overflow horizontal que impida lectura). | Manual (RNF-01) |
| AC-11 | `pnpm build` pasa. | Comando local |

## Contrato de API

A definir en el `plan.md` (decisión obligatoria ahí). Dos opciones válidas:

- **Opción A (preferida para demo/H2):** cálculo en cliente a partir de `GET /api/v1/calves` (y estados necesarios) ya expuesto. Sin endpoint nuevo.
- **Opción B (si A no alcanza por datos faltantes):** endpoint de solo lectura `GET /api/v1/admin/health-metrics?period=...` que devuelve agregados. No muta estado.

El plan debe justificar la opción elegida y listar qué dato falta si se elige B. No se duplica lógica de negocio de transición (eso sigue en 001).

## Modelo de datos

No aplica en esta propuesta. Requiere datos de nacimiento, ingreso, muerte (fecha/causa), etapa actual/historial y tratamientos/condiciones. Si falta algún dato (p. ej. causa clínica estructurada), se registra como dependencia en el `plan.md`.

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
