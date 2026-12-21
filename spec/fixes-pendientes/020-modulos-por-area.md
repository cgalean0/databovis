# 020 · Módulos por área

[Índice](README.md) · [PR #21](https://github.com/cgalean0/databovis/pull/21) · `feature/020-modulos-por-area` · `90f97be`

**Integrada en `dev`** en `d957b06` tras corregir el destino original (`master`). La revisión compara con `b6ed57c` (Farmacia) para aislar los 19 commits de esta entrega. El cambio incorpora un directorio de usuarios, paneles según el área asignada y el circuito de Recría: ingreso, pesajes, ganancia diaria, sanidad, pedidos y egreso.

## Hallazgos

- [x] **020-01 · Alta — Cambiar de área descarta los registros de leche de la sesión.**
  > Resuelto por la 024 (leche, temperatura y atrasos en el servidor); repetido en navegador: Guachera → Preparto → Guachera conserva la temperatura y el atraso.
  1. Seleccionar un veterinario de Guachera y Recría. Registrar leche en Guachera y comprobar que aparece.
  2. Pasar a Recría y volver a Guachera sin recargar la página.
  3. El panel se vuelve a crear y la lista se inicializa vacía. También se reinician las capacidades y los atrasos locales. Verificar que los datos operativos del área se conserven al regresar, sin compartirlos con otra área.

  Evidencia: [cambio de panel](https://github.com/cgalean0/databovis/blob/90f97be/client/src/app/views/VetShell.tsx#L32-L46) y [estado local de Guachera](https://github.com/cgalean0/databovis/blob/90f97be/client/src/modules/guachera/hooks/useGuacheraState.ts#L53-L59).

- [ ] **020-02 · Media — Administración cuenta dos veces los terneros activos de Guachera.**
  1. Con un solo ternero en `EN_GUACHERA` y ningún otro animal, abrir Administración. Comparar el total con los identificadores únicos.
  2. Preparto y Guachera incluyen ese mismo registro. Al concatenar ambas listas, el total recibe dos entradas. Si el ternero está deslechado, también puede aparecer dos veces entre los candidatos a exportación.
  3. Verificar que cada ID aporte una sola vez al total y al listado de exportación, sin excluir a los animales exclusivos de cada área.

  Evidencia: consultas de [Preparto](https://github.com/cgalean0/databovis/blob/90f97be/client/src/modules/preparto/hooks/usePrePartoArea.ts#L21-L27) y [Guachera](https://github.com/cgalean0/databovis/blob/90f97be/client/src/modules/guachera/hooks/useGuacheraArea.ts#L24-L30), [unión de listas](https://github.com/cgalean0/databovis/blob/90f97be/client/src/modules/admin/views/AdminEntry.tsx#L23-L28) y [cálculo del total](https://github.com/cgalean0/databovis/blob/90f97be/client/src/modules/admin/views/AdminDashboard.tsx#L381-L392).

- [ ] **020-03 · Media — El ingreso a Recría oculta el historial de Guachera.**
  1. Egresar un ternero de Guachera y localizar su ficha en Animales mientras está en `EGRESADO_TRANSICION`.
  2. Admitirlo en Recría. Volver a Guachera → Animales y buscar el mismo ID.
  3. La consulta solo incluye animales activos de Guachera y en transición. Al pasar a `EN_RECRIA` o `EGRESADO_RECRIA` desaparece el acceso a la ficha anterior. Esto no implica que se hayan borrado los eventos. Verificar que el historial siga disponible sin volver a contar al animal como activo.

  Evidencia: [estados consultados](https://github.com/cgalean0/databovis/blob/90f97be/client/src/modules/guachera/hooks/useGuacheraArea.ts#L23-L31) y [lista que recibe el historial](https://github.com/cgalean0/databovis/blob/90f97be/client/src/modules/guachera/views/GuacheraVetPanel.tsx#L123-L135).

## Verificación

Hallazgos por revisión de código. Los pasos anteriores quedan pendientes de comprobación en navegador; no se levantaron servicios.

| Comprobación | Resultado |
| --- | --- |
| Backend con Maven y H2 en memoria | 102 pruebas aprobadas. Flyway desactivado; migraciones V5 y V6 sin ejecutar en PostgreSQL. |
| Cliente con Node 24 | Pasaron los 7 archivos seleccionados y 17 de 18 en total. Persiste [MOV-01](019-farmacia-central.md), anterior a esta entrega. |
| Compilación con Vite | Correcta, con advertencia por tamaño del paquete. |
