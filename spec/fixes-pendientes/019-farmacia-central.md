# 019 · Farmacia central

[Índice](README.md) · [PR #20](https://github.com/cgalean0/databovis/pull/20) · `feature/019-farmacia-central` · `b6ed57c` frente a `3021149`

El circuito cubre compras, pedidos, entregas parciales, stock por área, faltantes y balances. La [especificación](../features/019-farmacia-central/spec.md) prevé una demo en el mismo navegador, con cambio de rol y almacenamiento local. No se espera sincronización entre dispositivos.

## Stock y balances

- [x] **019-01 · Alta — Una pestaña puede sobrescribir conteos de otra (R-28 y R-29).**
  > Corregido en `3ecfdf2f`: se conservan ambos conteos (7 y 3) y un valor no visto se informa en lugar de sobrescribirse; probado con varias pestañas.
  1. Abrir el mismo balance en dos pestañas del mismo navegador antes de contar.
  2. En A, guardar 7 unidades del primer producto. En B, modificar solo el segundo y guardar.
  3. El borrador de B envía todas las filas, incluso las anteriores al guardado de A. El 7 puede volver a quedar vacío o recuperar un valor obsoleto. El cierre también guarda antes de ajustar el stock.
  4. Verificar que se conserven ambos conteos o que se informe el conflicto antes de sobrescribirlos. [BalancesSection.tsx:113–161](https://github.com/cgalean0/databovis/blob/b6ed57c/client/src/modules/farmacia/components/BalancesSection.tsx#L113-L161).

- [ ] **019-02 · Media — No se puede corregir el stock de un área desde cero (R-23).**
  1. Como veterinario, consumir la última unidad o ajustar el stock de un producto a cero.
  2. Intentar corregir el conteo a 2 con un motivo. La fila se oculta junto con su única acción Ajustar.
  3. Verificar que se pueda corregir sin generar un pedido ficticio y que quede registrado el movimiento. [rules.ts:492–494](https://github.com/cgalean0/databovis/blob/b6ed57c/client/src/modules/farmacia/domain/rules.ts#L492-L494) y [AreaStockPanel.tsx:36–96](https://github.com/cgalean0/databovis/blob/b6ed57c/client/src/modules/farmacia/components/AreaStockPanel.tsx#L36-L96).

## Prueba móvil incluida en esta rama

- [x] **MOV-01 · La prueba de tratamientos no inicia.** Desde `client/`, ejecutar `node --test src/utils/mobileTratamientos.test.ts`. El archivo importa `countTimelineEvents` y `countTreatmentCards`, que el módulo no exporta. La carga falla en el primer nombre. Verificar que se ejecuten las pruebas de comportamiento, no solo que compile la aplicación. Se incorporó en `ed2657b`, después de la revisión de la 017; no pertenece al dominio de Farmacia. [Importaciones](https://github.com/cgalean0/databovis/blob/b6ed57c/client/src/utils/mobileTratamientos.test.ts#L10-L19).
  > Corregido en `18745086`: el archivo ejecuta sus 20 pruebas.

## Evidencia

Vite compiló. Con Node 24 pasaron los 5 archivos de pruebas de Farmacia; en el cliente completo pasaron 10 de 11. Para los dos hallazgos de stock se revisó el código y se reprodujo el comportamiento del dominio en memoria. Queda pendiente repetir los pasos en navegador.
