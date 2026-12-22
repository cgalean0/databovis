# Cómo se calcula el costo de un ternero

> Guía para alguien que no conoce el proyecto ni el código. Explica de dónde sale cada peso del costo de un ternero, con ejemplos.
>
> Todos los números de los ejemplos se calcularon con el código real y los valores precargados al 21/12/2026. Las decisiones formales están en `spec/features/025-admin-configuracion-costos/spec.md` (precios) y `spec/features/026-admin-costo-vaquillona/spec.md` (costo por animal).

## 1. La idea en una frase

**Costo de un ternero = lo que consumió cada día × lo que valía ese consumo ese día, sumado sobre todos los días que estuvo vivo.**

Cada día se valora con el precio de **ese** día, no con el de hoy. Si la leche aumentó en diciembre, los días de noviembre siguen valiendo con el precio de noviembre.

## 2. Qué se cuenta y qué no

| Se cuenta | No se cuenta (decisión del 21/12/2026) |
|---|---|
| **Leche** que toma en Guachera | Mano de obra |
| **Sanidad**: medicamentos que **ya** se le dieron | Iniciador (alimento balanceado de Guachera) |
| **Dieta** de Recría | Inseminación |

Además:
- **Solo dosis ya dadas.** Nunca se calculan tratamientos futuros o programados que no se aplicaron.
- **Un dato que falta no vale $0.** Si falta un precio o un índice de inflación, ese importe se muestra como **incompleto** o **Sin valor**. Sumarlo como cero haría parecer más barato al ternero.

## 3. Las etapas del ternero

| Etapa | Desde | Hasta | Duración típica |
|---|---|---|---|
| Preparto | El nacimiento | El ingreso a Guachera | 1 día |
| Guachera | El ingreso a Guachera | El ingreso a Recría | 56 días (8 semanas) |
| Recría | El ingreso a Recría | El egreso, la muerte o hoy | Sin duración fija (pregunta abierta al cliente) |

Los días se cuentan con fracción y se cortan en la muerte, el egreso o el día de hoy si el animal sigue en el campo.

## 4. Dónde se cargan los precios

En la app, el usuario **Administrador** entra a **Configuración de costos**. Tiene cinco pestañas: Leche, Medicamentos, Dietas, Inflación e Historial. Solo el administrador ve y edita esta sección.

Reglas de cualquier cambio de precio:
1. **Fecha de vigencia.** Cada precio tiene una fecha "vigente desde". Un cambio nunca pisa el precio anterior: agrega uno nuevo desde una fecha. Así los días viejos se siguen valorando con el precio viejo.
2. **Motivo obligatorio.** Por ejemplo, "Nuevo precio OCLA de diciembre". Queda en el **Historial** con quién lo cambió, cuándo, el valor anterior y el nuevo.
3. **Valores de partida.** El sistema trae precios precargados, investigados en internet, cada uno con su fuente y fecha de consulta.

Hoy estos precios se guardan en el navegador del administrador, no en el servidor. Si el administrador usa otra computadora, no los ve.

## 5. Cada rubro, con ejemplos

### 5.1 Leche: lo que el tambo deja de vender

La leche que toma el ternero sale del propio tambo y no se paga. Igual tiene costo: es leche que **se deja de vender**. Por eso se valora al **precio que recibe el productor por litro**.

- **Precio precargado:** $559,41 por litro, el de noviembre de 2026 publicado por OCLA (SIGLeA).
- **Litros por día:** salen de la tabla de alimentación que usa Guachera, según el sexo y la semana de vida.

**Hembras** (litros por día):

| Semana | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Litros/día | 4 | 4 | 6 | 8 | 8 | 6 | 4 | 4 |

**Ejemplo, una hembra en las 8 semanas:** (4+4+6+8+8+6+4+4) × 7 días = **308 litros**. A $559,41 son **$172.298,28**.

**Machos:** se alimentan en grupos de 12, y la tabla da los litros del grupo (40 a 60 litros por día). Se divide por 12.

**Ejemplo, un macho en las 8 semanas:** 400 litros por día de grupo sumando las 8 semanas × 7 días ÷ 12 = **233,33 litros**. A $559,41 son **$130.529,00**.

**Si el precio cambia en el medio:** si el administrador carga $600 desde el 15/12, los días desde el 15/12 valen $600 por litro. Los anteriores siguen a $559,41.

### 5.2 Sanidad: los medicamentos que se le dieron

Cada medicamento tiene un precio de referencia por **presentación**, por ejemplo "frasco de 100 ml a $24.746". De ahí se saca el **precio por ml**, y cada dosis se valora con los ml que recibió el animal.

**Dosis fija.** Dexametasona: $24.746 ÷ 100 ml = $247,46 por ml.
- Una dosis de 1 ml = **$247,46**.

**Dosis según el peso** ("2 ml cada 15 kg"). Florfenicol: $22.706 ÷ 100 ml = $227,06 por ml.
- **Ternero pesado en 45 kg:** 2 × 45 ÷ 15 = 6 ml → 6 × $227,06 = **$1.362,36**.
- **Ternero sin pesar:** se usa un **peso de referencia por edad**, una línea recta de 38,4 kg al nacer a 107 kg a los 80 días.
  - Con 20 días pesa 55,6 kg de referencia → 7,41 ml → **$1.683,27**.
  - Pasados los 80 días sin pesaje se usan 107 kg, y el importe se marca como **estimado**.

**Medicamento sin precio conocido.** Desde el 22/12/2026 el precargado trae precio para todos. Los que no tienen precio publicado (Meloxicam, Niketamida, "ATB") llevan uno **estimado por su compuesto**, con la cuenta en la nota de la fuente (mejora M-02). La regla sigue para un medicamento que se agregue sin precio:
- Se valora con el **promedio de las otras dosis con precio de ese mismo animal** y se marca como **estimado**.
- **Ejemplo:** el ternero recibió Florfenicol ($1.362,36), Dexametasona ($247,46) y un medicamento nuevo sin precio. Ese vale ($1.362,36 + $247,46) ÷ 2 = **$804,91**. Su sanidad total es **$2.414,73**, con una dosis estimada.
- **Si ninguna dosis del animal tiene precio,** no hay promedio posible: la sanidad queda **incompleta**, nunca $0.

**Nombres distintos para el mismo medicamento.** En los registros aparece "DEXA", "METACAM" o "Nuflor". Cada medicamento tiene **alias**, así que "DEXA" se reconoce como Dexametasona y "Nuflor" como Florfenicol. No importan mayúsculas ni acentos. El administrador puede agregar alias.

**De dónde salen las dosis:**
- **Preparto:** los tratamientos que se le dan al nacer.
- **Guachera y Recría:** los tratamientos del veterinario, solo las aplicaciones marcadas como dadas.

### 5.3 Dieta de Recría

En Recría, cada corral tiene una dieta con los **kg por animal y por día**. El administrador le pone a cada dieta un **precio por kg**. Si una dieta no tiene precio propio, se usa un **precio genérico**.

- **Precio genérico precargado: $334,55 por kg de materia seca** ($167,28 tal cual). Es una ración estimada de 50 % silo de maíz, 35 % maíz molido y 15 % expeller de soja, con los precios del INTA Rafaela de marzo de 2026 llevados a pesos de diciembre con la inflación (ver 5.5).
- **Ejemplo:** un corral con 5 kg de materia seca por animal y por día, durante 30 días → 5 × $334,55 × 30 = **$50.182,50** por animal.

**Duda abierta con el cliente:** no está claro si los kg de las dietas son de **materia seca** o de alimento **tal cual**. El precio genérico es por kg de materia seca. Si los kg cargados son tal cual, el costo da más alto de lo real.

### 5.4 Terneros nacidos antes del primer precio cargado

Los precios se cargaron en diciembre de 2026, pero hay terneros nacidos antes. Para esos días se toma el primer precio y se **lleva hacia atrás con la inflación**, como si se preguntara "¿cuánto valía esto en ese momento?".

**Cuenta:** precio cargado × índice de inflación (IPC) del mes del consumo ÷ IPC del mes del precio cargado.

**Ejemplo:** 3 ml de Florfenicol dados en mayo de 2026. El precio cargado es $227,06 por ml, de diciembre. El IPC de mayo es 11.607,39 y el de diciembre es 13.224,35 (estimado, ver 5.5).
- Precio en mayo: $227,06 × 11.607,39 ÷ 13.224,35 = $199,30 por ml.
- La dosis cuesta 3 × $199,30 = **$597,90**, marcada como **aproximado por IPC**.

**Si falta el IPC de un mes en el medio de la serie,** ese precio queda **Sin valor**.

### 5.5 Costo nominal y costo ajustado por inflación

Con inflación, $1.000 de mayo no valen lo mismo que $1.000 de octubre. Por eso se muestran dos números:

- **Costo nominal:** la suma de lo gastado, cada día con su precio de ese día.
- **Costo ajustado:** cada mes de gasto llevado a pesos del último mes con IPC publicado, para poder comparar.

**Cuenta:** gasto del mes × IPC del último mes publicado ÷ IPC del mes del gasto.

**Ejemplo:** $100.000 gastados en mayo de 2026, en pesos de diciembre: $100.000 × 13.224,35 ÷ 11.607,39 = **$113.930,36**.

**Meses que INDEC todavía no publicó** (noviembre y diciembre de 2026): van con un índice **estimado**, el punto medio del rango esperado (noviembre 1,6 % a 1,7 %, diciembre 1,6 % a 1,9 %). La pestaña Inflación los marca como estimados, y el dato oficial los reemplaza cuando el administrador lo carga.

La serie de IPC (INDEC, nivel general) viene cargada desde enero de 2024. El administrador carga los meses nuevos en la pestaña Inflación, cuando INDEC los publica.

## 6. Ejemplo completo: una ternera, de punta a punta

**La ternera:**
- **Nacimiento:** 28/09/2026. Al nacer, en Preparto, recibió Niketamida 2 ml y Dexametasona 1 ml.
- **Guachera:** del 29/09 al 24/11, 56 días. El 20/10, con 22 días y sin pesaje, recibió Florfenicol "2 ml / 15 kg".
- **Recría:** desde el 24/11 hasta hoy, 21/12, son 27 días, en un corral de 5 kg de materia seca por día con dieta sin precio propio (precio genérico).

Los precios cargados son de diciembre. Lo anterior se lleva hacia atrás con el IPC de cada mes (5.4).

**Leche** (308 litros en total):
- **Septiembre** (2 días, 8 litros): a $538,63 por litro, el precio de noviembre llevado a septiembre.
- **Octubre** (186 litros): a $550,33, el precio de noviembre llevado a octubre.
- **Noviembre** (114 litros): a $559,41, el precio cargado.

**Sanidad:**
- **Niketamida 2 ml, septiembre:** $935,35 por ml (estimado por compuesto) llevado a septiembre = $885,11 → **$1.770,23**.
- **Dexametasona 1 ml, septiembre:** $247,46 llevado a septiembre = **$234,17**.
- **Florfenicol, octubre:** peso de referencia a los 22 días: 57,3 kg → 2 × 57,3 ÷ 15 = 7,64 ml × $219,53 (llevado a octubre) = **$1.677,23**.

**Dieta:** 7 días de noviembre × 5 kg × $328,80 (llevado a noviembre) + 20 días de diciembre × 5 kg × $334,55 = **$44.962,86**.

| Mes | Leche | Sanidad | Dieta | Total del mes (nominal) | En pesos de diciembre |
|---|---|---|---|---|---|
| Septiembre | $4.309,05 | $2.004,40 | — | $6.313,45 | $6.671,75 |
| Octubre | $102.361,30 | $1.677,23 | — | $104.038,53 | $107.605,88 |
| Noviembre | $63.772,74 | — | $11.507,86 | $75.280,60 | $76.598,01 |
| Diciembre | — | — | $33.455,00 | $33.455,00 | $33.455,00 |
| **Total** | **$170.443,09** | **$3.681,63** | **$44.962,86** | **$219.087,58** | **$224.330,64** |

Cómo se lee:
- **Costo nominal de la ternera hasta hoy: $219.087,58.** El 78 % es leche.
- **Costo ajustado: $224.330,64.** Cada mes llevado a pesos de diciembre. Noviembre y diciembre usan el IPC estimado (5.5).
- **Marcas que vería el usuario:** importes **aproximados por IPC**. La Niketamida ya no va como dosis estimada: tiene un precio estimado por compuesto, que se ve en su fuente.

## 7. Costo por vaquillona lograda

Es el objetivo final: **cuánto cuesta criar una hembra hasta su primera inseminación**.

- **Fin del recorrido:** no hay registro de inseminación. Se toma como fin el **egreso de Recría con destino "Servicio"**.
- **Solo vaquillonas vivas:** el costo por vaquillona es el **promedio del costo de las hembras que llegaron a Servicio**.
- **Muertes aparte:** lo gastado en las que murieron no se les suma a las vivas. Se muestra aparte como **pérdida por mortalidad**.
- **Machos:** el mismo cálculo, hasta su egreso (por ejemplo a Feedlot) o su muerte.

**Ejemplo:** llegan a Servicio tres hembras que costaron $480.000, $510.000 y $495.000. El costo por vaquillona lograda es ($480.000 + $510.000 + $495.000) ÷ 3 = **$495.000**. Si además murió una ternera en la que se gastaron $60.000, ese importe figura como pérdida por mortalidad y **no** sube los $495.000.

## 8. En qué estado está todo esto (21/12/2026)

| Parte | Estado |
|---|---|
| Pantalla **Configuración de costos**, precios precargados, historial, alias, IPC | Hecho (feature 025) |
| Reglas de cálculo de esta guía: precio vigente, dosis, peso de referencia, promedio, IPC hacia atrás, ajuste | Hechas y probadas en el código (025) |
| El servidor devuelve los tratamientos del nacimiento | Hecho (025) |
| **Sumar el costo de cada ternero** (sección 6) y el **costo por vaquillona** (sección 7) en una pantalla | Pendiente (feature 026). Espera respuestas del cliente |
| Panel viejo "Costo de producción" de Administración | Sigue con valores fijos e incluye iniciador. Se reemplaza con la 026 |

**Preguntas abiertas al cliente:**
1. ¿Con qué peso o edad una hembra está lista para la primera inseminación (cuánto dura Recría)?
2. ¿Alcanza con tomar el egreso a Servicio como inseminación, o hay que registrarla?
3. ¿La leche se calcula con la tabla estándar o con los atrasos de alimentación que carga el veterinario?
4. ¿Se muestra también un costo por vaquillona que reparta las pérdidas por mortalidad?
5. ¿Se acepta un cambio chico en el servidor para guardar el destino del egreso de Recría como dato propio?
6. Los kg de las dietas, ¿son de materia seca o de alimento tal cual?

## 9. Dónde está cada cosa en el código

Para quien tenga que tocarlo:

| Qué | Dónde |
|---|---|
| Reglas de precios: vigencia, IPC, cambios con motivo | `client/src/modules/admin/costos/domain/rules.ts` |
| Valoración de dosis, peso de referencia, promedio | `client/src/modules/admin/costos/domain/drugPricing.ts` |
| Valores precargados y sus fuentes | `client/src/modules/admin/costos/data/seed.ts` |
| Pantalla | `client/src/modules/admin/costos/views/CostSettingsView.tsx` |
| Tabla de litros por semana | `client/src/utils/consumption.ts` |
| Tratamientos del nacimiento en la respuesta del ternero | `server/.../animals/dtos/BirthTreatmentResponse.java` |
