# Feature 025 — Admin: configuración de costos

| Campo | Valor |
|---|---|
| Estado | `en implementación` |
| Depende de | 008 (cálculo y referencias), 021 (dietas de Recría), 024 (plan de leche y tratamientos en el servidor) |
| Bloquea | 026 |
| Requisitos | RNF-01 (responsive), RNF-02 (auditoría de cambios) |
| Rama sugerida | `feature/025-admin-configuracion-costos` |

## Contexto

La 008 calcula el costo de producción con precios fijos en el código (`client/src/data/costReferences.ts`): leche a $559,41/L e iniciador a $676/kg. Nadie puede cambiarlos sin tocar el código. Además, `tarifasCompletas` es `null`, por lo que el total, el costo por egreso y la pérdida por mortalidad no se publican.

El administrador necesita un menú para definir los **costos promedio generales** que después se aplican a cada animal según el tiempo que estuvo vivo en cada etapa (026). No se cargan costos por animal.

Hoy el sistema no maneja precios de medicamentos: la farmacia solo lleva cantidades (D-09 de 019) y los tratamientos guardan el medicamento y la dosis como texto. Para estimar la sanidad, esta feature agrega una **tabla de precios de referencia por medicamento**, investigada en internet, y la cruza con las dosis aplicadas a cada animal.

Forma parte de la **propuesta final** que se presenta al cliente: los valores vienen precargados para mostrar, y el administrador puede cambiarlos.

## Pedido del usuario

> Quien edita los costos es sólo el admin. Queremos para mostrar que ya de por sí vengan cargados los costos, pero para modificar los costos en general, no por ternero, sino para decir: como el promedio de costos es x, se lo aplico a cada ternero multiplicado por su tiempo de estadía o vivo.

> Leche es gratis porque la provee el tambo, pero se pierde de vender, así que habría que buscar una base teórica para asumir cómo calcularla. Sanidad sí, incluye la sección de tratamientos. Mano de obra no.

> Los costos de iniciador no, de dieta sí y de inseminación no. [Se cuentan] las dadas.

> Lo que propongo hacer es que calcule en base a los terneros y los tratamientos un estimativo de cuánto vale cada dosis, buscado en internet porque no se manejan hoy precios, y aplicarle eso; o sea que el cálculo de sanidad venga cruzado con lo de dosis aplicadas. Lo investigamos y lo ponemos como precargado.

> Habría que calcularlo con el precio del momento, mostrar el costo y mostrar el costo con inflación también. [La serie de inflación] desde el primer nacimiento.

> No necesitamos por ahora esa información en el servidor.

> Se pueden sobrescribir documentando por qué los cambiaron y cómo fue el cambio.

## Alcance

Incluye:

- Pestaña **Precios** dentro de la sección **Costos** del menú de Administración, visible y editable solo con el rol `ADMIN`. (21/12/2026, pedido del usuario: los costos tienen su propia sección, separada del Dashboard General, porque van a crecer con la 026. Antes era la entrada "Configuración de costos".)
- Tres grupos de precios, todos precargados con fuente y fecha:
  - Leche ($/L).
  - Medicamentos: precio de referencia por medicamento, convertido a precio por ml o por dosis.
  - Dietas de Recría ($/kg).
- Edición de cada precio con motivo obligatorio y fecha de vigencia. Cada cambio queda en un historial.
- Serie mensual de inflación (IPC) desde el mes del primer nacimiento registrado.
- Persistencia en el navegador (`localStorage`), detrás de un puerto para poder pasarla al servidor después.

No incluye:

- Costos por animal (los calcula 026 a partir de estos precios).
- Iniciador, inseminación, mano de obra, instalaciones, amortizaciones ni otros costos indirectos.
- Endpoints o tablas en el servidor.
- Precios en el catálogo de farmacia (D-09 de 019 se mantiene; la tabla de esta feature es una referencia de Administración).

## Rubros

| Rubro | Qué se configura | Cantidad que lo multiplica (la calcula 026) |
|---|---|---|
| Leche | Precio por litro ($/L) | Litros por día según sexo y semana, de la tabla de consumo del sistema (`client/src/utils/consumption.ts` y `RECIBIDOR_LITERS` de `milkOrder.ts`) |
| Sanidad | Precio de referencia de cada medicamento (D-03) | Dosis **dadas** del animal: tratamientos de Guachera y Recría (`/api/v1/treatments`, dosis con `givenAt`). Tratamientos del alta en Preparto (`CalfTreatment`), una aplicación cada uno, expuestos por D-09 |
| Dieta de Recría | Precio por kg de cada dieta ($/kg) y un precio genérico para las dietas sin precio propio | kg por animal y día del corral (021) × días en el corral |

## Medicamentos que usa hoy el sistema

Relevado del código el 21/12/2026. Es la lista que se investiga para el precargado.

| Origen | Medicamentos | Dosis registrada |
|---|---|---|
| Alta en Preparto (enum `Drug`) | Niketamida, Dexametasona (DEXA), Meloxicam (METACAM), Bromhexina (BISOLVON), antibiótico genérico (ATB) | Texto, por ejemplo `"2 ml"`; una aplicación |
| Tratamientos y protocolos de Guachera y Recría (024, 009) | Texto libre. Protocolo de ejemplo: Florfenicol 30 %, Flunixin meglumina, Bromhexina | Texto, por ejemplo `"2 ml / 15 kg"` o `"3 ml"`; dosis con fecha y `givenAt` |
| Catálogo de farmacia (019) | Florfenicol 30 %, Oxitetraciclina LA, Flunixin meglumina, Meloxicam 2 %, Bromhexina, Ivermectina 1 %, Toltrazuril 5 %, vacuna clostridial polivalente, Vitamina ADE, sales de rehidratación oral, Oxitocina | Presentación (`100 ml`, `50 dosis`, `1 kg`) |

## Decisiones propuestas

- **D-01 Solo el administrador.** La sección solo aparece con el rol `ADMIN`. Los demás roles no la ven ni la editan.
- **D-02 Leche al costo de oportunidad.** La leche la entrega el tambo sin pago, pero se deja de vender. Se valora al **precio que recibe el productor por litro** (SIGLeA/OCLA, mensual). Valor inicial: $559,41/L, noviembre de 2026 (ya documentado en la 008). Alternativa descartada: precio de un sustituto lácteo, porque el campo no lo compra.
- **D-03 Sanidad cruzada con las dosis dadas.** Cada medicamento tiene un precio de referencia de su presentación (por ejemplo, $X el frasco de 100 ml), investigado en internet con fuente y fecha. De ahí sale el **precio por ml** (o por dosis, en vacunas y presentaciones por dosis). El costo de una dosis dada es `ml de la dosis × precio por ml`.
  - **Dosis fija** (`"3 ml"`): se usan esos ml.
  - **Dosis por peso** (`"2 ml / 15 kg"`): ml = 2 × peso del animal / 15. El peso sale del último pesaje o del peso de ingreso; sin peso, se usa el peso de referencia por edad de D-11.
  - **Medicamento sin precio o dosis que no se puede leer:** se usa el **costo promedio por dosis** de las dosis que sí se pudieron valorar, y se marca como estimado. Nunca se toma como $0.
  - El nombre escrito en el tratamiento se asocia a un medicamento de la tabla por nombre o alias (por ejemplo, "Metacam" → Meloxicam), sin distinguir mayúsculas ni acentos.
- **D-04 Dietas.** Las dietas las crea el veterinario de Recría (021) con nombre y kg por animal y día. El administrador fija un precio por kg para cada dieta. Las dietas sin precio propio usan un **precio genérico de dieta de Recría**, precargado desde una referencia investigada. El precio de una dieta es por kg en la base que fija D-13.
- **D-05 Vigencia.** Cada precio tiene una fecha "vigente desde". Un día de consumo se valora con el precio vigente ese día (costo nominal). Un cambio nunca reescribe valores anteriores: agrega una nueva vigencia.
- **D-06 Inflación.** Se precarga la serie mensual del IPC (INDEC, nivel general) **desde el mes del primer nacimiento registrado**. El costo en pesos de hoy es `costo del mes × IPC del último mes cargado / IPC del mes del consumo`. Si aparece un nacimiento anterior al primer mes cargado, o falta un mes, ese costo se muestra sin ajustar y se avisa; nunca se completa con 1 ni con 0.
- **D-07 Historial obligatorio.** Cada cambio (de precio, de alias o de IPC) guarda el valor anterior, el nuevo, la fecha de vigencia, el motivo (obligatorio), el usuario y la fecha del cambio. Los valores precargados figuran como primera entrada, con su fuente. Cada tarjeta del historial muestra con su rótulo el valor anterior («Antes»), el nuevo («Ahora», destacado), la vigencia y el motivo (M-05). Lo más actual va arriba: primero el último cambio y, entre cambios del mismo momento (los precargados), la vigencia más reciente.
- **D-09 Tratamientos del alta en Preparto (opción A, confirmada el 21/12/2026).** Hoy se guardan pero `CalfResponse` no los devuelve. Se agregan a la respuesta del ternero como lista de solo lectura (medicamento, dosis, hora). Es el único cambio en el servidor: no hay migración ni endpoint nuevo, y el campo nuevo no rompe a los clientes actuales.
- **D-10 Precios viejos actualizados por inflación.** Si una fuente indica, aunque sea aproximadamente, la antigüedad del precio, se lleva a pesos de hoy: `precio × IPC del último mes cargado / IPC del mes del precio`. Se registra el precio original, su mes estimado y el resultado, marcado como "aproximado por IPC". Un precio sin fecha conocida se toma como actual.
- **D-11 Peso de referencia (P-01, aprobada el 21/12/2026).** Para una dosis por peso en un animal sin pesaje ni peso de ingreso: línea recta de 38,4 kg al nacer a 107 kg a los 80 días de vida. Pasados los 80 días sin pesaje, el importe se marca como estimado con el peso de los 80 días.
- **D-12 Precios hacia atrás con IPC (aprobada el 21/12/2026).** Para un día anterior a la primera vigencia de un precio, se usa esa primera vigencia llevada a pesos de ese momento: `precio × IPC del mes del día / IPC del mes de la vigencia`. Así, un ternero nacido antes de diciembre se valora con la inflación de su época. El importe se marca como "aproximado por IPC". Un mes posterior al último IPC publicado usa el último índice cargado (todavía no hay dato para ajustar). Si falta el IPC de un mes dentro de la serie, el precio queda "Sin valor".
- **D-13 Base de los kg de las dietas: tal cual o materia seca (pedido del usuario, 21/12/2026).** Los kg de las dietas de 021 no dicen si son de materia seca (MS) o de alimento tal cual. El administrador elige la base con la que se cargan; por defecto, **tal cual**. Es lo habitual en un tambo mediano: la ración se formula en MS, pero lo que se carga en el mixer y se reparte en el comedero se pesa tal cual, y esos son los kg que registra el corral. El precio genérico existe en las dos versiones y se usa el de la base elegida:
  - Materia seca: $357,87/kg MS (D-04, plan).
  - Tal cual: el de MS × 50 % de MS, el contenido típico de una ración de recría con silo de maíz, concentrado y heno: $178,94/kg.
  - Cambiar la base sigue R-02 (motivo obligatorio) y D-07 (historial), sin fecha de vigencia: describe cómo están cargados los kg, no un precio que cambia en el tiempo. El precio propio de una dieta se entiende en la base elegida.
- **D-08 Sin servidor.** Se guarda en `localStorage`, clave `databovis.costos.v1`, detrás del puerto `CostSettingsRepository`, igual que farmacia en 019.

## Reglas

- R-01: Un precio es un número mayor o igual a 0 con hasta 2 decimales. Un precio sin cargar se muestra como "Sin valor", nunca como $0.
- R-02: Un cambio exige motivo (5 a 500 caracteres) y fecha de vigencia. La fecha no puede ser posterior a hoy.
- R-03: Si ya hay una vigencia en la misma fecha para el mismo precio, el cambio la reemplaza y el historial conserva las dos entradas.
- R-04: El precio de una fecha es el de la vigencia más reciente que empieza ese día o antes. Si no hay ninguna, se aplica D-12; si D-12 no puede calcularlo, queda "Sin valor" para esa fecha.
- R-05: El precio de un medicamento guarda presentación (cantidad y unidad: ml o dosis), precio de la presentación, fuente y fecha de consulta. El precio por unidad se calcula, no se carga.
- R-06: Un alias pertenece a un solo medicamento. Agregar o quitar un alias sigue R-02 y D-07.
- R-07: Solo se valoran las dosis **ya aplicadas** (con `givenAt`). No se calculan dosis futuras ni programadas que no se dieron (confirmado por el usuario el 21/12/2026).
- R-08: El valor del IPC de cada mes es mayor que 0. Cargarlo o corregirlo sigue R-02 y D-07.
- R-09: Volver a los valores de referencia es un cambio más, con motivo, y queda en el historial.

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | Con el rol `ADMIN`, el menú de Administración muestra "Costos" y adentro la pestaña "Precios". Con otro rol no aparece. | Manual |
| AC-02 | Al entrar por primera vez, leche, cada medicamento de la lista relevada, el precio genérico de dieta y la serie de IPC tienen su valor de referencia, fuente y fecha. | Manual |
| AC-03 | Cambiar un precio sin motivo no se permite. Con motivo, el valor nuevo queda vigente desde la fecha elegida. | Test de reglas + manual |
| AC-04 | El historial muestra, para cada cambio: valor anterior, valor nuevo, vigencia, motivo, usuario y fecha. | Test de reglas + manual |
| AC-05 | El precio de una fecha anterior a un cambio sigue siendo el anterior. | Test de reglas |
| AC-13 | Un día anterior a la primera vigencia usa ese precio llevado hacia atrás con el IPC y queda marcado como aproximado (D-12). | Test de reglas |
| AC-14 | La pestaña Dietas muestra el precio genérico tal cual y el de MS, con la base elegida (por defecto tal cual). Las dietas sin precio propio usan el genérico de esa base. Cambiar la base exige motivo y queda en el historial. Los datos guardados antes de este cambio se migran con base tal cual sin perder lo cargado (D-13). | Test de reglas + adaptador + manual |
| AC-06 | Una dosis `"2 ml / 15 kg"` en un animal de 45 kg con un medicamento a $10/ml cuesta $60. Una dosis `"3 ml"` cuesta 3 × precio por ml. | Test de reglas |
| AC-07 | Un medicamento sin precio o con dosis ilegible se valora con el promedio por dosis y se marca como estimado. | Test de reglas |
| AC-08 | "Metacam" y "meloxicam" se valoran con el mismo precio. | Test de reglas |
| AC-09 | La conversión con IPC da el resultado de D-06. Un mes sin IPC no se ajusta y muestra aviso. | Test de reglas |
| AC-10 | Los datos sobreviven a recargar la página. | Manual |
| AC-11 | Usable a 360 px, tablet y escritorio. | Manual |
| AC-12 | `pnpm build` y las pruebas de Node pasan. | Comando |

## Contrato de API

No hay endpoints nuevos (D-08). Único cambio de contrato (D-09): `GET /api/v1/calves/{id}` (y el listado si ya devuelve `CalfResponse`) agrega `birthTreatments: [{ drug, dose, time }]`, de solo lectura. Se leen las dietas existentes con `GET /api/v1/recria/diets` para listarlas con su precio. El puerto `CostSettingsRepository` define las operaciones que un backend expondría después.

## Modelo de datos

No aplica en base. En `localStorage`, clave `databovis.costos.v1`:

```ts
{
  version: 2, // la 1 no tenía dietBasis ni el genérico tal cual: se migra al leer (D-13)
  milk: Validity<{ pricePerLiter }>[],
  drugs: { id, name, aliases[], prices: Validity<{ presentationAmount, unit: "ml" | "dosis", presentationPrice, source, consultedOn }>[] }[],
  dietBasis: "TAL_CUAL" | "MS",
  diets: { dietId | "GENERICA" | "GENERICA_TAL_CUAL", prices: Validity<{ pricePerKg, source? }>[] }[],
  cpi: { month: "YYYY-MM", value }[],
  changes: { id, target, from, to, validFrom, reason, actor, at }[]
}
// Validity<T> = T & { validFrom: "YYYY-MM-DD" }
```

## Restricciones no funcionales

- Auditoría (RNF-02): historial de D-07. Con el selector mock, el usuario es el seleccionado.
- Idempotencia/offline (RNF-03): no aplica (todo es local).
- Responsive (RNF-01): 360 px, tablet y escritorio.

## Preguntas abiertas

Ninguna. P-01 se resolvió con D-11 y P-02 con D-09. Spec aprobada por ambos desarrolladores el 21/12/2026.

## Investigación pendiente (precargado)

Cada valor se registra con fuente, fecha de consulta, presentación y precio, como en el plan de la 008.

- Precio de presentación de cada medicamento de la lista relevada, en Argentina.
- Precio genérico por kg de una dieta de Recría.
- Serie del IPC (INDEC, nivel general) desde el mes del primer nacimiento registrado.
- Peso de referencia por edad (D-11).

## Referencias

- `spec/features/008-admin-costo-produccion-ternero/spec.md` y `plan.md` (fuentes de leche).
- `client/src/data/costReferences.ts`, `client/src/utils/productionCosts.ts`.
- `client/src/utils/consumption.ts`, `client/src/modules/guachera/domain/milkOrder.ts`.
- `server/.../animals/enums/Drug.java`, `V12__treatments.sql` (dosis con `given_at`), `V7__recria_pens.sql` (dietas).
- `client/src/hooks/useClinicalLocalStore.ts` (protocolos), `client/src/modules/farmacia/data/seed.ts` (catálogo).
- Patrón de puerto y `localStorage`: `client/src/modules/farmacia/ports/PharmacyRepository.ts`.
