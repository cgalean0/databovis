# Plan — Feature 008: costo de producción por ternero

## Enfoque

En Administración → Dashboard General, insertar el estimador entre Panorama general y Detalle por etapa. Compartir la lista y el selector de la 007. Separar el gasto de la ventana del consumo histórico de los animales fallecidos. Ver [reglas y ejemplo](spec.md#reglas-de-cálculo-confirmadas).

## Cambios por capa y archivos afectados

Rutas relativas a `client/src/`. No se requieren cambios en backend, base de datos, dependencias ni pantallas operativas.

| Archivo | Responsabilidad |
|---|---|
| `data/costReferences.ts` (nuevo) | Registrar alimentación y sanidad por etapa, unidad, fuente, fecha y conversión a ARS por animal y día. Versionar cambios con autor y fecha en Git. |
| `utils/productionCosts.ts` (nuevo) | Función pura: recibir animales, rango y tarifas, devolver importes y cantidades. No solicitar datos ni formatear texto. |
| `utils/productionCosts.test.ts` (nuevo) | Probar con fechas fijas y tarifas sintéticas independientes de la investigación. |
| `modules/admin/hooks/useAdminHealthData.ts` | Completar fechas de egreso y muerte usando el detalle existente. Mantener los indicadores de salud disponibles si falta un detalle. |
| `modules/admin/components/AdminProductionCosts.tsx` (nuevo) | Mostrar total por etapas, pérdida acumulada, costo por egresado, fórmula, fuente y avisos en ARS. |
| `modules/admin/components/AdminHealthPanel.tsx` | Pasar los datos y el período al nuevo bloque sin duplicar consultas ni filtros. |

## Algoritmo y decisiones

1. Reutilizar `rangoPeriodo` de `utils/adminMetrics.ts`. La ventana incluye el inicio y excluye el final: un evento justo al cierre corresponde al intervalo siguiente.
2. Dividir la permanencia al ingreso en Guachera. Preparto empieza al nacer; si no hubo ingreso, no imputar Guachera. Terminar al egreso o muerte registrados. Para animales activos, cortar al cierre.
3. Intersectar cada tramo con la ventana para calcular el gasto del período. Propuesta de prorrateo: duración transcurrida dividida por 24 horas, multiplicada por la tarifa diaria de la etapa. No redondear cada tramo.
4. Para las muertes de la ventana, reutilizar los tramos **sin recortar el inicio**. Dividir la suma histórica por el número de muertes solo cuando sea positivo.
5. Contar egresos por fecha real. Dividir el gasto de la ventana por esta cantidad, nunca por el total de animales. Con cero egresos, conservar los otros indicadores y mostrar el aviso de AC-05.

## Riesgos y alternativas

- El listado no incluye `exitedAt` ni `deathAt`. El hook consulta muertes y egresos en lotes de ocho y reutiliza `toTernero`. No deducir una salida de la edad o la etapa.
- Si falta un detalle o las fechas son incoherentes, no tratar al animal como activo. Indicar qué resultado no puede calcularse. Diferenciar datos incompletos de una lista vacía.
- No usar tarifas inventadas ni presentar un promedio por ciclo como tarifa diaria. Si no hay fuente verificable, mantener los valores de ejemplo solo en pruebas.
- Se descarta sumar la pérdida al gasto: duplicaría consumos y trasladaría gastos previos a la ventana actual.

## Orden, pruebas y verificación

Seguir [tasks.md](tasks.md). Primero probar el cálculo sin React. Después conectar los datos y por último la presentación.

Desde `client/`, ejecutar:

```bash
node --test src/utils/productionCosts.test.ts
node --test --test-isolation=none src/utils/*.test.ts src/modules/admin/data/*.test.ts
pnpm build
```

Verificar el ejemplo de la spec, nacimientos previos, cambio de etapa, muerte antes del ingreso, límites de ventana, cero egresos, cero muertes y datos incompletos. En navegador, cambiar los tres períodos y comprobar que salud y costos se actualicen sin otra carga. Revisar móvil, tablet y escritorio.

## Investigación de tarifas (T06)

| Fuente | Aporte | Límite para la 008 |
|---|---|---|
| [Elizondo-Salazar y Cavanillas-Murillo, 2026, Universidad de Costa Rica](https://doi.org/10.53588/alpa.340103) | Comparación de cuatro dietas en 40 terneras Jersey. Distingue costo por litro y costo por animal al destete. | Son costos en USD de otro sistema productivo. No equivalen a gastos diarios en ARS ni aportan las tarifas sanitarias de cada etapa. |
| [INTA EEA Rafaela, ensayo de 2024, 48.º Congreso AAPA](https://congreso48aapa.unca.edu.ar/upload/48CongresoPosterBienestarAnimalyEtologia.pdf) | El ensayo de preferencia de cama describe una dieta con 6 litros diarios de leche y balanceado iniciador. | Es un dato de consumo en ese ensayo, no un precio ni un presupuesto completo de alimentación. |

Para calcular una tarifa de alimentación se necesitan cantidades por animal y día multiplicadas por precios locales de la misma fecha. La sanidad requiere un costo atribuible a cada etapa y su duración de referencia. No convertir un costo al destete en una tarifa de Preparto ni completar faltantes con cero. Mantener T06 abierta hasta documentar los cuatro valores en ARS.

## Contrato del cálculo (T05)

`calcularCostos(registros, rango, tarifas)` usa el estado original de la API y las fechas de nacimiento, ingreso y cierre. Conservar esos datos en el hook antes de convertirlos a `Ternero`: el adaptador de la 007 no conserva el estado MUERTO si se pierde la fecha. Una respuesta nula significa datos incompletos o inválidos (incluidas tarifas negativas o no finitas); un promedio nulo significa que falta denominador, no que el promedio sea cero. Usar el mismo horario local que el selector para las fechas de prueba.

## De los precios y el ternero al resultado

### Precios consultados el 15/12/2026

[Referencias en TypeScript](../../../client/src/data/costReferences.ts). Los precios son una fotografía manual, no una consulta automática. Para actualizarlos, registrar fuente, fecha, unidad y precio y volver a verificar los ejemplos.

| Insumo | Cantidad de referencia | Precio en ARS | Subtotal por animal y día |
|---|---|---|---:|
| Leche comercializable | [INTA Rafaela](https://congreso48aapa.unca.edu.ar/upload/48CongresoPosterBienestarAnimalyEtologia.pdf): 6 L/día en el ensayo | [OCLA/SIGLeA, noviembre de 2026](https://ocla.org.ar/noticias/37981946-variabilidad-de-precios-siglea-noviembre-2026): $559,41/L al productor | $3.356,46 |
| Iniciador | [ALPA 2026, tabla 2](https://doi.org/10.53588/alpa.340103): 14.331 g secos en 8 semanas, grupo de leche íntegra | [El Galpón Oberá](https://elgalpon.ar/product-category/alimento-balanceado/bovinos/): $16.900/25 kg = $676/kg, sin fecha de actualización publicada | $198,85 |

Conversión: 14,331 kg de materia seca / 0,87 / 56 días = 0,29415 kg de producto por día. El 87 % corresponde al alimento del estudio, no a un análisis de la bolsa cotizada. La combinación de ensayos y precios es un escenario, no una dieta observada en el campo. El promedio constante no describe el consumo de cada edad. La leche propia se valora por la venta a la que se renuncia, no como compra. El subtotal de **$3.555,31** se redondea solo para mostrarlo.

Referencias no imputadas:

- [Calostro bovino deshidratado, Campo Ciudad](https://campociudad.com.ar/productos/calostro-bovino-sos-cria-235g-ciale-puomi/): $125.834 por presentación de 235 g. No consta que el establecimiento compre o use esa presentación por nacimiento.
- [MOTIVAR, sanidad en lechería](https://media.motivar.com.ar/adjuntos/355/documentos/100/013/0100013810.pdf#page=9): estimación de $5.000 por animal en tratamientos durante los primeros 60 días. No representa toda la sanidad, ni discrimina Preparto ni acredita precios de diciembre de 2026.

### Cómo seguir el flujo

1. [AdminDashboard](../../../client/src/modules/admin/views/AdminDashboard.tsx) monta [AdminHealthPanel](../../../client/src/modules/admin/components/AdminHealthPanel.tsx) con el período seleccionado.
2. [useAdminHealthData](../../../client/src/modules/admin/hooks/useAdminHealthData.ts) llama a [listCalves](../../../client/src/api/calves.ts) para obtener estado, nacimiento e ingreso de cada ternero. Solicita el detalle con getCalf para muertes y egresos. [toTernero](../../../client/src/api/adapters.ts) transforma el resultado para los indicadores de salud.
3. **T07:** `modules/admin/data/adminRecords.ts` conserva el orden y el estado de cada resumen ante fallos parciales y descarta detalles de otra identidad o estado. El hook conserva los registros antes de adaptarlos.
4. **Ejecutable en pruebas:** [costReferences.test.ts](../../../client/src/utils/costReferences.test.ts) importa el subtotal, agrega tarifas ficticias claramente separadas y pasa un registro de ejemplo a [calcularCostos](../../../client/src/utils/productionCosts.ts). Desde client: `node src/utils/costReferences.test.ts`.
5. **T08 parcial:** el panel usa resumirConsumo con los registros, rangoPeriodo y el subtotal diario. El corte temporal se fija al cargar para evitar diferencias entre filtros. Mientras tarifasCompletas sea null, los importes que requieren precios no verificados quedan sin publicar. Con tarifas completas se usa calcularCostos. El cálculo separa las etapas en admittedAt, recorta el gasto al período y, para las muertes seleccionadas, vuelve a calcular desde el nacimiento. No se suma esa pérdida al gasto.
