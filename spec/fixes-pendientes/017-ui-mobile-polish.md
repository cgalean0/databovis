# 017 · Interfaz móvil

[Índice](README.md) · [PR #19](https://github.com/cgalean0/databovis/pull/19) · `feature/017-ui-mobile-polish` · `fb5acde` frente a `3021149`

Revisión de código. Vite compiló y pasaron los cuatro archivos de pruebas de Administración; no cubren estos flujos. Falta validación en navegador con datos de prueba. Las referencias a archivos corresponden a `client/src/modules/guachera/components/`.

## Acciones clínicas

- [x] **017-01 · Alta — Se pierde el detalle de un protocolo al editarlo.** Aplicar un protocolo con varios medicamentos, modificar una dosis y guardar. Al cambiar dosis, vía, frecuencia o nombre, el editor asigna `undefined` a `medicamentos`. Verificar al reabrir que se conservan las indicaciones individuales, incluidas las no editadas. [ClinicalEventModal.tsx:401–429](https://github.com/cgalean0/databovis/blob/fb5acde/client/src/modules/guachera/components/ClinicalEventModal.tsx#L401-L429).
  > Corregido en `3c3a3ab7` y `bc7fab9e`: se conservan los otros fármacos y el primero no se renombra; probado en navegador con el protocolo Neumonía (3 fármacos).
- [ ] **017-02 · Media — Falta el alta de vacunas.** En Veterinario → Animales → animal activo → Agregar Evento no aparece Vacuna. La pestaña permite editar registros, pero no iniciar el alta. Verificar que se pueda registrar la primera vacuna y verla en el historial. [AnimalExpandedDetail.tsx:450–456](https://github.com/cgalean0/databovis/blob/fb5acde/client/src/modules/guachera/components/AnimalExpandedDetail.tsx#L450-L456).
- [ ] **017-03 · Media — Desapareció «Sin Novedades».** En Últimos eventos ya no se puede registrar la evaluación rápida. La evaluación manual sigue disponible. Verificar que una acción rápida registre una sola evaluación normal. [AnimalExpandedDetail.tsx:630–641](https://github.com/cgalean0/databovis/blob/fb5acde/client/src/modules/guachera/components/AnimalExpandedDetail.tsx#L630-L641).

## Pantallas y controles

- [ ] **017-04 · Media — Navegación móvil con tabla de escritorio (AC-02).** Entre 768 y 1279 px, el historial usa la rama de tabla mientras el menú sigue contraído. Verificar la combinación en tablet y al cruzar ambos límites. [HistorialClinico.tsx:308](https://github.com/cgalean0/databovis/blob/fb5acde/client/src/modules/guachera/components/HistorialClinico.tsx#L308) y [DashboardLayout.tsx:24–47](https://github.com/cgalean0/databovis/blob/fb5acde/client/src/app/components/DashboardLayout.tsx#L24-L47).
- [ ] **017-05 · Por verificar — Área táctil (AC-07).** Agregar Evento y sus opciones no usan la clase de tamaño mínimo. Medir cada botón en móvil antes de dar por confirmado el defecto: el objetivo es al menos 44 × 44 px. [AnimalExpandedDetail.tsx:430–469](https://github.com/cgalean0/databovis/blob/fb5acde/client/src/modules/guachera/components/AnimalExpandedDetail.tsx#L430-L469).
