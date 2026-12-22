# Plan — Feature 025: configuración de costos

## Enfoque

Submódulo `costos` dentro del módulo `admin` del cliente, con la misma forma hexagonal que farmacia (019): dominio puro con las reglas, un puerto `CostSettingsRepository` y un adaptador `localStorage`. La vista se monta como una sección nueva del menú de Administración. El servidor solo cambia para devolver los tratamientos del alta en Preparto (D-09).

## Cambios por capa

### Backend

Solo D-09: el módulo `animals` agrega `birthTreatments` (medicamento, dosis, hora) a `CalfResponse` y a su mapper. Sin migración ni endpoint nuevo; los datos ya están en la tabla de tratamientos del ternero. PR chico aparte con prueba de integración del endpoint. Los precios siguen sin servidor (D-08).

### Frontend

Todo dentro de `client/src/modules/admin/costos/`. Otros módulos solo usan lo que exporta `client/src/modules/admin/index.ts`, y este submódulo solo importa el `index.ts` de otros módulos (regla R-06 de 020, `boundaries.test.ts`).

| Capa | Archivo | Responsabilidad |
|---|---|---|
| Dominio | `domain/types.ts` | `Validity`, `MilkPrice`, `DrugPrice`, `DietPrice`, `CpiEntry`, `CostChange`, `CostSettings` |
| Dominio | `domain/rules.ts` | Validar y aplicar cambios (R-01 a R-03, R-06, R-08, R-09); precio vigente en una fecha (R-04); ajuste por IPC (D-06) |
| Dominio | `domain/drugPricing.ts` | Asociar el texto del tratamiento a un medicamento por nombre o alias; leer la dosis (`"3 ml"`, `"2 ml / 15 kg"`); precio por ml o por dosis (R-05); costo de una dosis dada y promedio de respaldo (D-03, R-07) |
| Datos | `data/seed.ts` | Valores precargados con fuente y fecha: leche (lee `client/src/data/costReferences.ts`, no duplica), medicamentos con alias, dieta genérica, IPC y peso de referencia |
| Puerto | `ports/CostSettingsRepository.ts` | `getSnapshot`, `subscribe`, `changeMilkPrice`, `changeDrugPrice`, `setDrugAliases`, `changeDietPrice`, `setCpi` (asíncronos, como farmacia) |
| Adaptador | `adapters/localStorageCostSettingsRepository.ts` | Clave `databovis.costos.v1`, seed si está vacío, aviso entre pestañas con el evento `storage` |
| Hook | `hooks/useCostSettings.ts` | Snapshot y acciones para la vista, con el usuario actual como actor |
| Vista | `views/CostSettingsView.tsx` | Pestañas Leche, Medicamentos, Dietas, Inflación e Historial |
| Componentes | `components/PriceChangeDialog.tsx`, `DrugPriceTable.tsx`, `DietPriceTable.tsx`, `CpiTable.tsx`, `CostHistory.tsx` | Formularios (valor, vigencia, motivo) y tablas, con estados vacío y de error |

Cambios fuera del submódulo, mínimos:

- `client/src/hooks/useNavigation.ts`: agregar `"costos"` al tipo de `adminArea`.
- `client/src/modules/admin/views/AdminDashboard.tsx`: entrada del menú y render de `CostSettingsView` cuando `adminArea === "costos"`. Nada más se mueve de ese archivo (ya tiene 648 líneas).
- `client/src/modules/recria/index.ts`: exportar la lectura de dietas (`listDiets`), hoy interna del adaptador de Recría.
- `client/src/modules/admin/index.ts`: exportar `useCostSettings`, `priceAt`, `doseCost` y `toTodayPesos`, que usa 026.

### Base de datos

Ninguna.

## Archivos afectados

| Archivo | Acción |
|---|---|
| `client/src/modules/admin/costos/**` | Crear |
| `client/src/modules/admin/index.ts` | Modificar (exportar) |
| `client/src/modules/recria/index.ts` | Modificar (exportar `listDiets`) |
| `client/src/hooks/useNavigation.ts` | Modificar (una opción) |
| `client/src/modules/admin/views/AdminDashboard.tsx` | Modificar (entrada de menú y render) |
| `client/src/data/costReferences.ts` | Sin cambios; lo lee el seed |

## Tests

- `domain/rules.test.ts`: motivo obligatorio, precio negativo, vigencia futura, precio antes y después de un cambio, reemplazo en la misma fecha conservando el historial, IPC faltante, ejemplo numérico de ajuste.
- `domain/drugPricing.test.ts`: AC-06 (dosis por peso y fija), AC-07 (respaldo marcado como estimado), AC-08 (alias, mayúsculas y acentos), dosis programada no dada no suma, presentación por dosis (vacuna).
- `adapters/localStorageCostSettingsRepository.test.ts`: seed en vacío, persistencia, dato corrupto (se informa, no se pisa en silencio).
- `boundaries.test.ts` sigue verde.
- Prueba manual a 360 px, tablet y escritorio.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| Nombres de medicamentos escritos de muchas formas | Alias editables por el administrador; lo no reconocido usa el promedio y queda marcado como estimado, para que se vea qué falta asociar |
| Dosis escritas en formatos no previstos | Lectura acotada a `N ml` y `N ml / M kg`; el resto cae al promedio marcado. Lista de formatos no reconocidos visible en la vista |
| Precios de internet desactualizados o de otra provincia | Fuente y fecha visibles en cada valor; el administrador los corrige con motivo |
| Que un precio sin cargar se lea como $0 | R-01: "Sin valor"; 026 marca el importe incompleto |
| Datos en un solo navegador | Es lo pedido para la propuesta (D-08). El puerto permite pasar al servidor sin cambiar la vista |

## Alternativas consideradas

- **Guardar en el servidor:** descartado por ahora a pedido del usuario.
- **Costo promedio único por dosis:** más simple, pero no distingue un antiinflamatorio barato de un antibiótico caro. Queda como respaldo (D-03).
- **Agregar precios al catálogo de farmacia:** cambiaría la 019 (D-09) y la farmacia no maneja precios. Se puede revisar con la 027.

## Orden de implementación

1. Investigación de precios, dieta genérica, IPC y peso de referencia (fuentes y fechas en este plan).
2. PR 1 (~300 líneas): dominio (`rules`, `drugPricing`), seed, puerto, adaptador y pruebas.
3. PR 2 (~350 líneas): hook, vista, componentes, entrada de menú y exportes.
4. PR chico del servidor (D-09), independiente de los anteriores.

### Corrección del 21/12/2026: PRs reales

La estimación de tamaño quedó corta, sobre todo porque no contaba las pruebas (casi la mitad de las líneas). Como los PR no superan ~400 líneas y no se recortan pruebas (`WORKFLOW.md`), cada parte se dividió por unidad de trabajo. El alcance no cambió.

| Parte del plan | Estimado | Real | PRs |
|---|---|---|---|
| Spec, plan y roadmap | — | solo documentos | #26 |
| PR 1: dominio, seed, puerto y adaptador | ~300 | ~1.270 | #27 reglas e IPC (D-12) · #28 valoración de dosis · #29 precargado, puerto y adaptador |
| PR 2: pantalla | ~350 | ~1.180 | #30 hook y presentación · #31 vista Leche, Medicamentos (lectura) e Historial, y menú · PR 6 edición de precio y alias de medicamentos · PR 7 Dietas, Inflación y exportes (T17) |
| PR 3: servidor (D-09) | chico | ~90 | PR 8 |

## Estimación

Unos 3 a 4 días de un desarrollador:

- Investigación de precios: medio día a 1 día.
- Dominio y adaptador con pruebas: 1 día.
- Vista responsive con sus pestañas: 1 a 1,5 días.
- Verificación: medio día.
- Cambio del servidor (D-09): medio día.

## Verificación

```bash
cd client
node --test src/modules/admin/costos/**/*.test.ts src/modules/boundaries.test.ts
pnpm build
pnpm dev   # rol ADMIN → Configuración de costos → cambiar un precio con motivo → recargar
```

## Fuentes del precargado

Consulta del 21/12/2026. Son precios publicados en tiendas online argentinas, en ARS, con IVA cuando la tienda lo incluye. **Ninguna tienda publica la fecha del precio**, y varias muestran el producto sin stock. Por eso son un escenario de referencia, no una cotización. El administrador los corrige con motivo (D-07).

Cuando el buscador informa la antigüedad aproximada de la página, el precio se lleva a pesos de octubre de 2026 con el IPC oficial (D-10): `precio × 12.785,93 / IPC del mes estimado`. El resto se toma como actual.

### Medicamentos

| Medicamento (alias) | Presentación | Precio | Precio por unidad | Fuente | Nota |
|---|---|---:|---:|---|---|
| Florfenicol 30 % | 100 ml | $22.706 | $227,06/ml | [La San Martín](https://lasanmartin.com/producto/florfenicol-300-100-ml/) | Sin fecha: se toma como actual. Otra tienda: $21.625,70 de hace unos 832 días (sep. 2024), que por IPC da $38.822,71 hoy ([El Jockey](https://veterinariaeljockey.com.ar/product/florfenicol300/)). La diferencia sugiere que el de La San Martín también puede ser viejo. El 22/12/2026 la página ya no estaba; en EE. UU. el Nuflor de 100 ml sale US$ 89,95 ([Upco](https://upco.com/product/nuflor-florfenicol/)), unos $146.400 al dólar del BCRA de $1.628. Se mantiene el precio local |
| Oxitetraciclina LA 20 % | 250 ml | $80.074 | $320,30/ml | [Veterinaria Online](https://veterinariaonline.com.ar/producto/oxitetraciclina-l-a-elanco/) | Elanco |
| Flunixin meglumina | 50 ml | $9.821 | $196,42/ml | [Campo y Ciudad](https://campociudad.com.ar/productos/antiinflamatorio-flunixin-x-50-cc-ganafort-nf5q3/) | Sin stock. El de 250 ml figura a $27.810 + IVA ([Campo y Ciudad Vet](https://www.campociudadvet.com.ar/ganaderia-flunixin-x-250-cc-ganafort--det--120)) |
| Bromhexina (Bisolvon) | 100 ml | $23.657,92 | $236,58/ml | [Agro-Veterinaria](https://agro-veterinaria.com.ar/producto/bromhexina-inyectable-x-100-ml/) | 300 mg/100 ml |
| Dexametasona (DEXA) | 100 ml | $24.746 | $247,46/ml | [Campo y Ciudad](https://campociudad.com.ar/productos/dexametasona-i-a-x-100-ml-vetue-vfmsx/) | Vetue |
| Ivermectina 1 % | 500 ml | $22.202 | $44,40/ml | [Cibercampo](https://www.cibercampo.com.ar/c/veterinaria/132) | Listado de categoría |
| Toltrazuril 5 % | 10 ml | $18.065,15 | $1.806,51/ml | [Vetmasagro](https://vetmasagro.com/tienda/tolzucox-susp-5-jga-x10ml/) | **Aproximado por IPC:** $16.400 de hace unos 229 días (may. 2026, IPC 11.607,39) × 1,10153. Presentación chica; la de mayor volumen sale más barata por ml |
| Vacuna clostridial polivalente | 50 dosis | $25.458 | $509,16/dosis | [Mundo Veterinario](https://www.mundoveterinario.com.ar/productos/ZOOCLOSTRIVAC-MAX-X-250-ML-50-DS-199) | En stock. Otra: $25.557 ([Campo y Ciudad](https://www.campociudad.com.ar/productos/c-d-v-cdvac-clostridial-poliv-trad-x-50-ds/)) |
| Vitamina ADE | 100 ml | $28.874 | $288,74/ml | [Veterinaria Online](https://veterinariaonline.com.ar/producto/vitaminico-ade/) | Otra: $33.066,88 ([Agro-Veterinaria](https://agro-veterinaria.com.ar/producto/vitamina-ade-x-100-ml/)) |
| Oxitocina | 50 ml | $35.196 | $703,92/ml | [Campo y Ciudad](https://campociudad.com.ar/productos/oxitocina-x-50ml-over-6ju8g/) | Sin stock. Es de uso en la vaca, no en el ternero |
| Meloxicam 2 % (Metacam) | 100 ml | $34.919 | $349,19/ml | Estimado por compuesto (M-02) | Sin precio publicado en Argentina; las tiendas de Australia y Reino Unido piden cuenta. Mismo costo por tratamiento que el flunixin: $196,42/ml × 2 ml cada 45 kg = $349,19/ml × 2,5 ml cada 100 kg |
| Niketamida | 10 ml | $9.353,45 | $935,35/ml | [Agro-Veterinaria](https://agro-veterinaria.com.ar/categoria-producto/medicamentos/estimulante-del-sistema-nervioso-central/) | Estimado (M-02): sin precio de niketamida en Argentina, Perú ni México. Se toma Cardioton x 10 ml, estimulante del sistema nervioso central de la misma categoría |
| Antibiótico genérico (ATB) | 100 ml | $27.368 | $273,68/ml | Estimado por compuesto (M-02) | Promedio por ml del florfenicol y la oxitetraciclina precargados |
| Sales de rehidratación oral | 24 dosis | $167.639 | $6.984,96/dosis | [Veterinaria Online](https://veterinariaonline.com.ar/categoria/sales-rehidratantes/) | Diakur Plus, 24 sobres de 100 g para terneros, un sobre por toma. Consulta del 22/12/2026 (M-02) |

### Peso de referencia (P-01)

Para dosis por peso cuando el animal no tiene pesaje: interpolación lineal entre **38,4 kg al nacer** y **107 kg a los 80 días** (unos 0,86 kg/día). Fuente: terneras Holando de un tambo comercial argentino ([ResearchGate](https://www.researchgate.net/publication/357348677_FACTORES_ASOCIADOS_A_LA_GANANCIA_DIARIA_DE_PESO_EN_TERNERAS_DE_CRIANZA_ARTIFICIAL)). Pasados los 80 días se usa el último pesaje de Recría; si no hay, el importe queda marcado como estimado.

### Inflación (IPC)

Serie oficial: IPC nacional, nivel general, base diciembre 2016 = 100, publicada por el INDEC en [Datos Argentina](https://datos.gob.ar/series/148.3_INIVELNAL_DICI_M_26) (serie `148.3_INIVELNAL_DICI_M_26`). Descargada el 21/12/2026 con:

```bash
curl "https://apis.datos.gob.ar/series/api/series/?ids=148.3_INIVELNAL_DICI_M_26&format=csv&start_date=2024-01-01"
```

Último mes oficial en la serie: **octubre de 2026 = 12.785,9321**. El 22/12/2026 la API todavía no tenía noviembre. **M-02:** noviembre y diciembre van **estimados** con el punto medio del rango que dio el usuario (noviembre 1,6 % a 1,7 % → 1,65 %; diciembre 1,6 % a 1,9 % → 1,75 %): **noviembre = 12.996,9000** y **diciembre = 13.224,3458**. La pestaña Inflación los marca como estimados y el dato oficial los reemplaza. Los precios viejos se llevan a pesos de diciembre. Valores usados en las actualizaciones de este plan:

| Mes | Índice |
|---|---:|
| 2024-05 | 6.073,7165 |
| 2024-09 | 7.122,2421 |
| 2025-12 | 10.121,3715 |
| 2026-05 | 11.607,3937 |
| 2026-10 | 12.785,9321 |

El seed carga la serie completa desde el mes del primer nacimiento registrado, con la misma consulta.

### Dieta de Recría

**Desde M-02 (22/12/2026)** el genérico sale del informe [Precios agropecuarios de referencia del INTA Rafaela, n.º 118, marzo de 2026](https://www.ocla.org.ar/contents/news/details/36047018-inta-precios-de-referencia-marzo-2026) (publicado por OCLA), llevado a pesos de diciembre por IPC (× 1,19385). El informe no trae una ración de recría, así que la mezcla es **estimada**: 50 % silo de maíz, 35 % maíz molido y 15 % expeller de soja, en materia seca.

| Ingrediente | Marzo 2026 | Por kg de MS |
|---|---:|---:|
| Silo de maíz de 1.ª embolsado | $1.189.141/ha ÷ 9.000 kg MS/ha (rinde medio) | $132,13 |
| Maíz molido | $319/kg tal cual, 87 % MS | $366,67 |
| Expeller de soja | $515/kg tal cual, 90 % MS | $572,22 |

Mezcla: $280,23/kg MS en marzo → **$334,55/kg MS** en diciembre, y **$167,28/kg tal cual** con 50 % de MS. Lo que sigue es la referencia anterior, que queda como antecedente.

No se encontró un precio de 2026 por kg de ración de recría. La referencia más cercana es $170.000 por tonelada de materia seca, de un artículo de hace unos 949 días, sin composición de la dieta ([De Frente al Campo](https://www.defrentealcampo.com.ar/cria-recria-vs-recria-feedlot-quien-da-mas/)).

**Precio genérico precargado, aproximado por IPC:** $170.000 × 12.785,9321 / 6.073,7165 (may. 2024) = **$357.871,24 por tonelada de MS = $357,87 por kg de MS**. Se marca como estimado hasta que el cliente informe su costo real de ración.

Ojo con la unidad: las dietas de 021 guardan **kg por animal y día** sin aclarar si es materia seca o tal cual. Resuelto con D-13: el administrador elige la base y el genérico existe en las dos versiones.

**Genérico tal cual:** $357,8712 × 0,50 = **$178,94 por kg tal cual**. El 50 % de MS es el de una ración de recría típica con silo de maíz (30–35 % de MS), concentrado y heno (85–90 %). Los cálculos de consumo se hacen en MS, pero el alimento se pesa tal cual ([Cálculo de MS para suplementación en bovinos](https://www.slideshare.net/slideshow/calculo-de-ms-para-suplementacion-en-bovinos-pptx/284224125)); por eso la base por defecto es tal cual. Se marca como estimado, igual que el de MS.
