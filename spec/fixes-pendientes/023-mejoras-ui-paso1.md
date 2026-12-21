# 023 · Mejoras de interfaz, paso 1

[Índice](README.md) · [PR #24](https://github.com/cgalean0/databovis/pull/24) · `feature/023-mejoras-ui-paso1` · `114a98e` frente a `dev` en `60f68f9`

**Integrada en `dev`** en `cff5965`. Los hallazgos se mantienen pendientes hasta verificarlos después de las integraciones.

La entrega pagina listas de animales de 20 en 20, permite buscar por los últimos tres o más dígitos de la caravana y el sexo, distingue errores de carga de bandejas vacías y retira cifras de ejemplo. También ajusta el diseño móvil de Leche y las caravanas.

## Hallazgos

- [x] **023-01 · Alta — El reporte de traspaso presenta datos faltantes como ceros.**
  > Corregido en `f56382dd`: los resúmenes traen calostrado y egreso; con el caso de la ficha da 1 egreso, 60 días y 1 de 1. Falta revisar la impresión en navegador.

  El panel de Administración y el reporte imprimible reciben los listados de Guachera. El resumen de la API no contiene `exitedAt` ni `colostrumGiven`. Al convertirlo, el adaptador deja la fecha de egreso vacía y el calostrado en falso. El cálculo interpreta esos valores como hechos.

  **Prueba en memoria:** ejecutar `toTernero` y `transferReport` con fecha de corte 21/12/2026. Usar un ternero activo calostrado y otro que ingresó el 06/10 y egresó el 05/12. Comparar ambos formatos de los mismos registros:

  | Entrada | Egresos del mes | Permanencia media | Activos calostrados |
  | --- | ---: | ---: | ---: |
  | Resúmenes que recibe la pantalla | 0 | Sin egresos | 0 de 1 |
  | Detalles completos | 1 | 60 días | 1 de 1 |

  **Criterio de cierre:** las dos vistas deben reflejar los datos registrados o indicar que faltan datos, sin sustituirlos por cero. Verificar también la impresión.

  Evidencia: [campos del resumen](https://github.com/cgalean0/databovis/blob/114a98e/server/src/main/java/com/databovis/gbovi/animals/CalfSummary.java#L15-L33), [adaptador](https://github.com/cgalean0/databovis/blob/114a98e/client/src/api/adapters.ts#L77-L88), [origen del informe](https://github.com/cgalean0/databovis/blob/114a98e/client/src/modules/admin/views/AdminEntry.tsx#L23-L31) y [cálculo mensual](https://github.com/cgalean0/databovis/blob/114a98e/client/src/modules/admin/data/transferReport.ts#L25-L45).

- [ ] **023-02 · Media — El operario de Recría no puede volver al buscador para pesar otro animal en escritorio.**

  Abrir Recría como operario en una ventana de al menos 64 rem (normalmente 1024 px), buscar y confirmar un ternero, registrar su peso e intentar seleccionar otro. La ficha sustituye al buscador y el único botón de regreso se oculta en escritorio. Guardar el pesaje actualiza la lista, pero no libera la selección.

  **Criterio de cierre:** registrar dos pesajes para dos animales distintos sin recargar ni cambiar de usuario. Comprobar que cada peso quede asociado al ID correcto.

  Evidencia: [selección del operario](https://github.com/cgalean0/databovis/blob/114a98e/client/src/modules/recria/views/RecriaOperatorEntry.tsx#L56-L77) y [botón de regreso](https://github.com/cgalean0/databovis/blob/114a98e/client/src/modules/recria/components/RecriaAnimalDetail.tsx#L53-L60). Confirmado en el código y el CSS compilado; recorrido en navegador pendiente.

## Verificación

Pasaron los 5 archivos de pruebas modificados y 23 de 24 en el cliente completo. Persiste [MOV-01](019-farmacia-central.md). Vite compiló con advertencia por tamaño. El árbol de `server/` coincide con el de `dev`; no se repitieron las pruebas del backend. Sin aplicación en ejecución ni verificación visual en móvil.
