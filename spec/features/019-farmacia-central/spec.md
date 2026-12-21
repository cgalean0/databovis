# Feature 019 — Farmacia central

| Campo | Valor |
|---|---|
| Estado | `implementada` |
| Depende de | `feature/mobileUI` (navegación mobile del vet, tiers responsive de 017) |
| Bloquea | — |
| Requisitos | Auditoría de medicamentos (RNF-02), responsive (RNF-01) |
| Rama sugerida | `feature/019-farmacia-central` |

## Contexto

El campo tiene una farmacia central que abastece de medicamentos a las áreas Guachera, Preparto, Tambo 1, Tambo 2, Feedlot y Recría (se sumó con la feature 020). Hoy no hay registro de qué hay en stock, quién pidió qué ni para qué área. La farmacia la administra un encargado que recibe las compras externas, da de alta productos y mantiene el stock. Los veterinarios piden medicamentos para las áreas.

Es un MVP para mostrar el circuito: sin backend ni login real. El dominio queda detrás de un puerto (`PharmacyRepository`) para reemplazar el adaptador `localStorage` por uno HTTP sin tocar las vistas.

## Alcance

Incluye:

- Rol `ENCARGADO_FARMACIA` en el selector de roles mock, con su vista inicial.
- Catálogo de productos: alta, edición, activar/desactivar.
- Stock total por producto en unidades enteras de presentación, con stock mínimo y alerta de faltante.
- Ingreso de compras externas y ajustes manuales de stock.
- Historial de movimientos auditado.
- Documento de faltantes exportable a PDF (vista imprimible) y CSV, con registro de documentos generados.
- Pedidos de veterinarios a la farmacia tipo carrito, con área destino por pedido.
- Bandeja de pedidos de la farmacia con entrega parcial.
- Vistas desktop, tablet y mobile.

- Stock propio de cada área: recepción al retirar pedidos, consumo manual y ajuste por conteo (entrega 2).
- Pestaña para pedir desde el área, con el área fijada (entrega 2).
- Balance de productos de la farmacia central: conteo físico, ajuste de diferencias y reporte del período, imprimible y CSV (entrega 3).

No incluye:

- Descuento automático desde los tratamientos de Guachera.
- Lotes y vencimientos.
- Precios o costos.
- Login real, usuarios persistidos (feature 007).
- Backend, endpoints, migraciones.
- Órdenes de compra a proveedores (el pedido a proveedor lo hace la oficina central).

## Decisiones

| ID | Decisión |
|---|---|
| D-01 | Sin login: se agrega `ENCARGADO_FARMACIA` al selector mock. |
| D-02 | Solo frontend con `localStorage`, detrás del puerto `PharmacyRepository` (operaciones asíncronas por caso de uso). |
| D-03 | Stock total por producto, sin lotes ni vencimientos. |
| D-04 | Cantidades enteras por presentación (frasco, caja, ampolla, blíster, bolsa, unidad). |
| D-05 | Quien pide es siempre un `VETERINARIO`; elige el área destino en cada pedido. |
| D-06 | Entrega parcial permitida: la farmacia fija la cantidad entregada por ítem. |
| D-07 | Compras externas: solo ingreso de mercadería. El documento de faltantes viaja a la oficina central, que compra. |
| D-08 | Documento de faltantes en PDF y CSV. |
| D-09 | La farmacia maneja solo cantidades, sin precio. |
| D-10 | El stock del área sube al marcar un pedido `RETIRADO`, con lo entregado. |
| D-11 | El stock del área baja por consumo manual que registra el veterinario; también se puede ajustar por conteo. |
| D-13 | El balance combina conteo físico y reporte del período ("Conteo + reporte"). Se hace cuando la farmacia quiere, típicamente a fin de mes. |
| D-12 | La sección del vet se organiza por área: Stock, Pedir (área fijada) y Pedidos del área. La farmacia ve el stock de todas las áreas en solo lectura. |

## Reglas de negocio

### Productos

- R-01: Campos: código (autogenerado `MED-0001`), nombre comercial (3 a 100 caracteres), principio activo, tipo de presentación, contenido de presentación (texto, p. ej. `100 ml`), laboratorio, categoría, stock mínimo (entero ≥ 0), activo.
- R-02: Categorías: antibiótico, antiinflamatorio, antiparasitario, vacuna, vitaminas y minerales, hormonal, otros.
- R-03: El alta puede traer stock inicial (entero ≥ 0); si es mayor a 0 genera un movimiento `AJUSTE` con motivo `Stock inicial`.
- R-04: La edición no cambia el stock. Un producto no se borra: se desactiva. Un producto inactivo no se puede pedir ni ingresar.
- R-05: Faltante: producto activo con `stock < stockMínimo`. Cantidad sugerida: `stockMínimo - stock`.

### Movimientos de stock

- R-06: Tipos: `INGRESO` (compra), `EGRESO_PEDIDO` (pedido entregado), `AJUSTE` (corrección manual).
- R-07: Cada movimiento registra producto, cantidad (con signo), stock resultante, actor (id, nombre, rol), fecha, y según el tipo: referencia al ingreso o al pedido, área destino, motivo.
- R-08: El stock nunca queda negativo. Un ajuste exige motivo.
- R-09: Ingreso de compra: proveedor, número de remito o factura, fecha de recepción, uno o más ítems con cantidad entera > 0, observaciones opcionales. Genera un `INGRESO` por ítem.

### Pedidos

- R-10: Solo un `VETERINARIO` crea pedidos. Área destino obligatoria: Guachera, Preparto, Tambo 1, Tambo 2, Feedlot o Recría. Al menos un ítem, cantidad entera > 0, productos activos. El mismo producto repetido se suma en un ítem.
- R-11: Estados y transiciones:

| Desde | Hacia | Quién | Condición |
|---|---|---|---|
| — | `PENDIENTE` | Veterinario | Crea el pedido |
| `PENDIENTE` | `EN_PREPARACION` | Farmacia | — |
| `PENDIENTE` | `CANCELADO` | Veterinario | — |
| `PENDIENTE`, `EN_PREPARACION` | `RECHAZADO` | Farmacia | Motivo obligatorio |
| `EN_PREPARACION` | `LISTO_PARA_RETIRAR` | Farmacia | Cantidades entregadas definidas |
| `LISTO_PARA_RETIRAR` | `RETIRADO` | Farmacia | El vet pasa a retirar |

- R-12: Al pasar a `LISTO_PARA_RETIRAR` la farmacia define la cantidad entregada por ítem: entero entre 0 y lo pedido, sin superar el stock. La suma entregada debe ser mayor a 0 (si no hay nada para entregar, se rechaza). Se descuenta el stock y se genera un `EGRESO_PEDIDO` por ítem con cantidad > 0, con el área del pedido.
- R-13: Como cancelar y rechazar solo ocurren antes de descontar stock, nunca se devuelve stock.
- R-14: Cada transición queda en el historial del pedido: estado anterior, estado nuevo, actor, fecha y nota (motivo de rechazo).
- R-15: Número de pedido legible `PED-0001`, correlativo.

### Documento de faltantes

- R-16: Parte de los faltantes (R-05). El encargado edita la cantidad a pedir, quita productos y agrega otros productos activos. Cantidad entera > 0.
- R-17: Al generarlo queda registrado con número `FAL-0001`, fecha, actor e ítems (con los datos del producto al momento de generarlo), y se puede reimprimir y volver a exportar.
- R-18: PDF: vista con formato de documento y estilos de impresión, exportada con la impresión del navegador.
- R-19: CSV: separador `;`, BOM UTF-8, fin de línea CRLF, campos con `;`, comillas o saltos de línea entre comillas dobles. Columnas: `Código;Producto;Principio activo;Presentación;Laboratorio;Categoría;Stock actual;Stock mínimo;Cantidad a pedir`.

### Stock por área

- R-20: Cada área lleva su stock por producto (entero ≥ 0). Empieza vacío.
- R-21: Al pasar un pedido a `RETIRADO` se suma al área del pedido la cantidad entregada de cada ítem y se genera un movimiento de área `RECEPCION` por ítem con cantidad > 0, con referencia al pedido.
- R-22: Consumo: solo un `VETERINARIO`; área válida, producto con stock en el área, cantidad entera > 0 y no mayor al stock del área; nota opcional. Genera `CONSUMO` (cantidad negativa).
- R-23: Ajuste de área: solo un `VETERINARIO`; stock contado entero ≥ 0, distinto del actual; motivo obligatorio. Genera `AJUSTE`.
- R-24: Cada movimiento de área registra área, producto, cantidad con signo, stock resultante del área, actor, fecha y, según el tipo, referencia o nota/motivo.
- R-25: Los datos guardados antes de esta entrega se migran agregando stock y movimientos de área vacíos, sin perder lo existente.

### Balance

- R-26: Solo el `ENCARGADO_FARMACIA` inicia, completa, cierra o descarta un balance. Hay como máximo un balance abierto (`BAL-0001`, …).
- R-27: Al iniciar, el balance toma una planilla con todos los productos activos en ese momento. Los productos creados después quedan para el balance siguiente.
- R-28: El conteo de cada producto es un entero ≥ 0 y se puede guardar parcialmente.
- R-29: Para cerrar, todos los productos de la planilla deben estar contados. Al cerrar, cada diferencia entre lo contado y el stock actual genera un `AJUSTE` con motivo "Balance BAL-000N" y referencia al balance.
- R-30: El balance cerrado guarda, por producto: stock inicial, ingresos, egresos por pedido, otros ajustes, stock del sistema al cierre, contado y diferencia, para el período que va desde el cierre del balance anterior (o desde el inicio) hasta su cierre. El reporte no cambia aunque después se editen productos.
- R-31: Un balance abierto se puede descartar sin tocar el stock.

## Criterios de aceptación

| ID | Criterio | Verificación |
|---|---|---|
| AC-01 | El selector de roles ofrece Encargado de farmacia y abre el panel de farmacia. | Manual |
| AC-02 | El encargado da de alta, edita y desactiva productos; el inactivo no aparece para pedir. | Test de reglas + manual |
| AC-03 | Un ingreso de compra suma stock y deja un `INGRESO` por ítem con proveedor y remito. | Test de reglas |
| AC-04 | Un ajuste exige motivo y rechaza stock negativo. | Test de reglas |
| AC-05 | Los productos bajo mínimo se marcan como faltantes con la cantidad sugerida. | Test de reglas + manual |
| AC-06 | El documento de faltantes se genera, queda registrado, se imprime como PDF y se descarga como CSV con el formato de R-19. | Test del CSV + manual |
| AC-07 | Un veterinario arma un pedido con área destino y lo envía; lo ve en "Mis pedidos" y lo puede cancelar mientras está pendiente. | Test de reglas + manual |
| AC-08 | La farmacia prepara el pedido, entrega parcial, lo marca listo y retirado; el stock baja solo por lo entregado. | Test de reglas + manual |
| AC-09 | La farmacia rechaza un pedido pendiente o en preparación con motivo. | Test de reglas |
| AC-10 | Toda transición o movimiento registra actor, rol, fecha y área cuando aplica. | Test de reglas |
| AC-11 | Las vistas funcionan en mobile, tablet y desktop. | Manual en los tres tiers |
| AC-12 | Los datos sobreviven a recargar la página. | Manual |
| AC-13 | Al marcar retirado un pedido, el stock del área sube por lo entregado. | Test de reglas + E2E |
| AC-14 | El vet registra consumo y ajuste en el área; no puede consumir más de lo que hay. | Test de reglas + E2E |
| AC-15 | Desde un área, la pestaña Pedir envía el pedido con esa área sin volver a elegirla. | E2E |
| AC-16 | El encargado de farmacia ve el stock de cada área. | E2E |
| AC-18 | La farmacia inicia un balance, carga el conteo, guarda el avance y lo retoma. | Test de reglas + E2E |
| AC-19 | No se puede cerrar con productos sin contar ni iniciar otro con uno abierto. | Test de reglas |
| AC-20 | Al cerrar, el stock queda igual a lo contado y cada diferencia aparece como ajuste. | Test de reglas + E2E |
| AC-21 | El reporte muestra el resumen del período por producto y se imprime o exporta a CSV. | Test de CSV + E2E (sin diálogo de impresión) |
| AC-22 | Los datos guardados antes de esta entrega se migran con la lista de balances vacía. | Test del adaptador |
| AC-17 | Los datos de la entrega 1 siguen al actualizar (migración). | Test del adaptador |

## Contrato de API

No aplica (solo frontend). El puerto `PharmacyRepository` define las operaciones que un backend expondría después.

## Modelo de datos

No aplica en base. En `localStorage`, clave `databovis.farmacia.v1` con `{ products, movements, intakes, orders, shortageDocs, counters }`.

## Restricciones no funcionales

- Auditoría (RNF-02): actor en cada movimiento, ingreso, documento y transición de pedido. Con el login mock el actor es el usuario seleccionado.
- Idempotencia/offline (RNF-03): todo es local; la demo vet → farmacia se hace en el mismo navegador cambiando de rol.
- Responsive (RNF-01): mobile, tablet y desktop con `useViewportTier`.

## Referencias

- Estado local de referencia: `client/src/modules/guachera/hooks/useClinicalLocalStore.ts`.
- Roles mock: `client/src/hooks/useAuth.ts`, `client/src/types/ternero.ts`.
- Farmacia anterior eliminada del v1 (historial de git): `GuacheraFarmacia.tsx`, `GuacheraStock.tsx`, `types/farmacia.ts`.
