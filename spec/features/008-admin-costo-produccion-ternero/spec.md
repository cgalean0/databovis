# Feature 008 — Admin: costo de producción por ternero

| Campo | Valor |
|---|---|
| Estado | `propuesta` |
| Depende de | 007 (ubicación en panel admin). Persistencia durable: 010. Definición de rubros/fuente de costos (negocio) |
| Bloquea | — |
| Requisitos | soporte a RF-10/RF-12 (insumos/stock) cuando exista; RNF-01 |
| Rama sugerida | `feature/008-admin-costo-produccion-ternero` |

## Contexto

La propuesta de salud y eficiencia (007) responde cuánto se pierde en animales y cuándo salen, pero no traduce eso a costo. Además, hoy el sistema no registra costos de producción.

Esta feature agrega un **estimador de costo por ternero** en la sección Administración, como propuesta visual para el administrador (control del proceso). Los valores se muestran con datos de referencia/investigación aplicados a los terneros existentes en el front; **no es la implementación final** (cuando se apruebe, se reemplaza por datos reales/carga real).

## Alcance

> Propuesta visual para presentar al administrador. No es la implementación final.

Incluye:

- Tarjeta/bloque en **Administración** (dentro del panel de 007), sin tocar Guachera ni Preparto.
- Fórmula visible: `costos del período / terneros egresados = $ por ternero`.
- Texto de contexto (no guía de carga): indicar que los costos mostrados son de referencia (investigación) y que para reflejar costos propios habría que cargar datos reales (eso se hará si se aprueba la propuesta).
- Cálculo basado en los terneros existentes y datos de referencia inyectados en el front (sin endpoint nuevo):
  - costo de alimentación por ternero (promedio de referencia),
  - costo de farmacia/sanidad por ternero (promedio de referencia, p. ej. gasto promedio de un tambo de 2000 terneros por etapa, aplicado por ternero),
  - total = suma de rubros.
- Rubros visibles en esta propuesta: **Preparto + Guachera** (general), nada más.
- Se alinea al período seleccionado del dashboard.

No incluye:

- Carga/edición de costos por el usuario (irrelevante para la propuesta).
- Endpoints nuevos ni persistencia de costos.
- Integración con contabilidad/ERP.
- Cálculo contable completo (amortizaciones, impuestos, costos indirectos complejos).
- Cambios en Guachera/Preparto.

## Decisiones propuestas

- **D-001 Datos de referencia (solo propuesta):** los costos son valores de referencia/investigación definidos en el front (constantes), aplicados a los terneros existentes. No hay carga por usuario ni endpoint nuevo. Cuando se apruebe la propuesta, esto se reemplaza por datos reales.
- **D-002 Rubros (solo dos, generales):** Preparto + Guachera. Se compone de promedios de referencia por ternero (alimentación y farmacia/sanidad, según lo que defina la investigación) aplicados a la cantidad de terneros del período.
- **D-003 Denominador:** terneros egresados/deslechados en el período (mismo período seleccionado). Si es 0, no se divide: se muestra “sin egresos en el período”.
- **D-004 Texto:** no mostrar “Cargá tus datos…”. Mostrar: estos costos son de referencia tomados de una investigación; para reflejar costos propios habría que cargar los datos reales.
- **D-005 Moneda/período:** ARS (`$`, separador de miles). Se alinea al período seleccionado del dashboard (mensual / 6 meses / anual).

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | Administración muestra el estimador con fórmula visible (`costos del período / terneros egresados = $ por ternero`) y el resultado. | Manual |
| AC-02 | Muestra texto de referencia: costos tomados de una investigación (con fuente/nota); aclara que para reflejar costos propios se deben cargar datos reales. No muestra “Cargá tus datos y calculá tu costo real”. | Manual |
| AC-03 | El cálculo usa valores de referencia inyectados en el front (alimentación + farmacia/sanidad) aplicados a los terneros existentes; sin endpoint nuevo ni carga por usuario. | Revisión de código |
| AC-04 | Muestra solo rubros generales Preparto + Guachera y el total. | Manual |
| AC-05 | Usa `costos del período / terneros egresados` del mismo período seleccionado. Con 0 egresados no divide por cero: muestra aviso claro. | Manual + test de cálculo (helper puro) |
| AC-06 | Se alinea al período seleccionado del dashboard (mensual / 6 meses / anual). | Manual |
| AC-07 | No hay cambios en Guachera ni Preparto; solo Administración. | Revisión de diff |
| AC-08 | Usable en viewport móvil. | Manual (RNF-01) |
| AC-09 | `pnpm build` pasa. | Comando local |

## Contrato de API

No aplica. Propuesta visual: sin endpoints nuevos, sin carga de usuario. Los valores de referencia se definen como constantes en el front.

## Modelo de datos

No aplica. Los datos de referencia son constantes en front. La implementación real (carga/persistencia de costos) se define si la propuesta se aprueba (depende de 010).

## Restricciones no funcionales

- Auditoría (RNF-02): los cambios de costos deben registrar quién/cuándo (definir en plan).
- Idempotencia/offline (RNF-03): no aplica.
- Responsive (RNF-01): usable en móvil.

## Decisiones confirmadas (para la propuesta)

1. **Valores de referencia (investigación, a inyectar en front):** se usan promedios de referencia por ternero para **alimentación** y **farmacia/sanidad**, imputados por etapa (Preparto / Guachera). Los valores numéricos y su fuente se fijan como constantes en el front al implementar la propuesta (nota en código con la fuente).
2. **Texto visible:** “Costos de referencia tomados de una investigación. Para reflejar costos propios, se deben cargar los datos reales del campo.”

## Preguntas abiertas

Ninguna para la propuesta visual (los valores numéricos concretos de la investigación se cargan al implementar).

## Referencias

- `spec/features/007-admin-salud-eficiencia-cria/spec.md`.
- `Proyecto-Guachera/propuesta-admin-salud-eficiencia.md`.
