# Correcciones pendientes por feature

Antes de integrar, revisar primero los hallazgos que pueden perder datos. Cada ficha corresponde al commit indicado, no necesariamente al estado actual de `dev`. Marcar una casilla solo después de repetir la prueba y anotar el commit de la corrección.

| Feature | PR revisada | Prioridad |
| --- | --- | --- |
| [017 · Interfaz móvil](017-ui-mobile-polish.md) | [#19](https://github.com/cgalean0/databovis/pull/19) · `fb5acde` | Conservar el detalle de los tratamientos y recuperar las acciones clínicas. |
| [019 · Farmacia central](019-farmacia-central.md) | [#20](https://github.com/cgalean0/databovis/pull/20) · `b6ed57c` | Evitar que un balance pierda conteos y permitir ajustes desde cero. |
| [020 · Módulos por área](020-modulos-por-area.md) | [#21](https://github.com/cgalean0/databovis/pull/21) · `90f97be` | Conservar los registros de leche y el historial clínico; contar cada ternero una sola vez. |
| [021 · Corrales y dietas de Recría](021-recria-corrales-dietas.md) | [#22](https://github.com/cgalean0/databovis/pull/22) · `541d791` | Evitar que una baja por la ruta general siga sumando animales y ración al corral. |
| [022 · Alertas para peones](022-alertas-peones.md) | [#23](https://github.com/cgalean0/databovis/pull/23) · `bdafb7d` | Impedir la pérdida de la nota de cierre y abrir la ficha correcta desde una alerta. |
| [023 · Mejoras de interfaz](023-mejoras-ui-paso1.md) | [#24](https://github.com/cgalean0/databovis/pull/24) · `114a98e` | Evitar cifras falsas en el reporte mensual y permitir pesajes consecutivos en escritorio. |
| [024 · Guachera y corrales](024-guachera-corrales.md) | [#25](https://github.com/cgalean0/databovis/pull/25) · `2ebae57` | Preservar el calendario de dosis, guardar tratamientos y mantener la ocupación real de cada corral. |

## Integración — corte del 21/12/2026

- Las ramas son acumulativas: **017 → 019 → 020 → 021 → 022 → 023 → 024**. Cada una contiene los commits de la anterior. Revisar el diferencial contra `dev` tras cada integración, especialmente si se usa squash. No asumir que una rama posterior corrige los hallazgos previos.
- Las PR #19 a #24 se integraron en `dev` hasta `cff5965`. El destino de la #21 se corrigió antes del merge. Las siete PR tienen ficha; la #25 seguía abierta contra `dev` en la última consulta.
- Se acordó integrar primero y corregir después. Al terminar las integraciones, repetir los casos en `dev` antes de cerrar hallazgos.
