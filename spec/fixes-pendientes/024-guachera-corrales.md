# 024 · Guachera y corrales

[Índice](README.md) · [PR #25](https://github.com/cgalean0/databovis/pull/25) · `feature/024-guachera-corrales` · `2ebae57` frente a `dev` en `cff5965`

La entrega permite gestionar corrales de hasta 12 animales, aplicar eventos en grupo y aceptar o rechazar traslados en Recría. Incluye reemplazo de identificadores, tratamientos y dosis en el servidor, cálculo de leche por toma y registro de temperatura. [Alcance S1–S9](https://github.com/cgalean0/databovis/blob/2ebae57/odd/tasks/guachera-corrales.md).

## Tratamientos

- [x] **024-01 · Alta — Editar observaciones altera las dosis pendientes.** Crear un tratamiento de prueba con tres horarios y marcar solamente la segunda dosis como dada. Actualizar las observaciones, manteniendo el ID del medicamento, la frecuencia y la duración.
  > Corregido en `d86e9893`: con el caso de la ficha, editar observaciones deja las tres dosis igual.

  | Horario | Antes de editar | Después de editar |
  | --- | --- | --- |
  | 00:40 | 1.ª pendiente | Desaparece |
  | 08:40 | 2.ª dada | 2.ª dada y 3.ª pendiente |
  | 16:40 | 3.ª pendiente | 4.ª pendiente |

  El servidor reconstruye el calendario omitiendo tantas posiciones iniciales como dosis dadas, sin comprobar cuáles fueron. [TreatmentService.java:271–285](https://github.com/cgalean0/databovis/blob/2ebae57/server/src/main/java/com/databovis/gbovi/treatments/internal/TreatmentService.java#L271-L285).

  **Criterio de cierre:** editar únicamente observaciones no cambia horarios, numeración ni estado de ninguna dosis, incluso si se registraron fuera de orden.

- [x] **024-02 · Alta — La ficha de Guachera envía el nombre del veterinario en lugar de su correo.** El alta manual y el protocolo usan el nombre visible como responsable. El adaptador lo envía como `performedBy` y el servidor consulta el directorio por correo. Con el nombre del veterinario de prueba, `POST /api/v1/treatments` devolvió 403: «Solo un veterinario puede registrar tratamientos.».
  > Corregido en `cd8c4a62`; repetido en navegador: el alta por protocolo envía `veterinario@campo.com` y responde 201. El rechazo de otros roles sigue cubierto por las pruebas del servidor.

  **Criterio de cierre:** comprobar el alta manual y por protocolo desde la ficha, verificar el autor guardado y conservar el rechazo de roles no autorizados. Revisar por separado la importación de registros antiguos con nombres. [Panel](https://github.com/cgalean0/databovis/blob/2ebae57/client/src/modules/guachera/views/GuacheraVetPanel.tsx#L150-L154) · [Formulario](https://github.com/cgalean0/databovis/blob/2ebae57/client/src/modules/guachera/components/ClinicalEventModal.tsx#L388-L403) · [Petición](https://github.com/cgalean0/databovis/blob/2ebae57/client/src/api/treatments.ts#L266-L282) · [Validación](https://github.com/cgalean0/databovis/blob/2ebae57/server/src/main/java/com/databovis/gbovi/treatments/internal/TreatmentAccess.java#L19-L25).

## Ocupación y alimentación

- [x] **024-03 · Alta — Las rutas generales de baja y egreso dejan al animal en el corral y conservan el atraso de alimentación.** Asignar un animal a un corral y registrar un atraso. En casos separados, usar `POST /api/v1/calves/{id}/death` o `POST /api/v1/calves/{id}/exit`. Tras cada operación, el conteo y el listado de atrasos conservaron una entrada en lugar de cero.
  > Corregido en `02bb17a4`: las cuatro combinaciones (baja/egreso × ruta general/específica) liberan la plaza y el atraso; el historial de movimientos queda.

  El cliente usa la ruta general para la **baja** y la específica de Guachera para el **egreso**. Las dos rutas específicas sí liberan el lugar. [Registro de baja](https://github.com/cgalean0/databovis/blob/2ebae57/client/src/api/calves.ts#L163-L185) · [Servicio de Guachera](https://github.com/cgalean0/databovis/blob/2ebae57/server/src/main/java/com/databovis/gbovi/guachera/internal/GuacheraService.java#L55-L69) · [Liberación](https://github.com/cgalean0/databovis/blob/2ebae57/server/src/main/java/com/databovis/gbovi/guachera/internal/GuacheraPenService.java#L119-L124).

  **Criterio de cierre:** toda salida aceptada libera la plaza y elimina el atraso sin borrar el historial. Repetir las cuatro combinaciones y comprobar también [021-01 en Recría](021-recria-corrales-dietas.md).

- [ ] **024-04 · Media — Dos asignaciones simultáneas superan el límite de 12.** Preparar un corral con 11 animales y asignar dos terneros distintos a la vez. En la prueba se sincronizaron ambas solicitudes después de comprobar el cupo. Las dos devolvieron 200 y el listado mostró `capacity: 12`, `animals: 13`. [Control de cupo y guardado](https://github.com/cgalean0/databovis/blob/2ebae57/server/src/main/java/com/databovis/gbovi/guachera/internal/GuacheraPenService.java#L86-L105).

  **Criterio de cierre:** solo una solicitud debe ocupar la última plaza. Rechazar la segunda sin registrar un movimiento y mantener el conteo en 12.

## Verificación

- Rama original: 216 pruebas de servidor aprobadas con H2. Pasaron los 10 archivos de pruebas modificados del cliente y 32 de 33 del conjunto completo. Persiste [MOV-01](019-farmacia-central.md). Vite compiló con advertencia de tamaño.
- Pruebas adicionales: copia temporal con MockMvc y H2, sin cambios en la rama. Se comprobó también el valor enviado por el adaptador del cliente en Node. Las pruebas de baja y egreso se repitieron aisladas de la prueba concurrente para evitar reutilizar identificadores.
- Pendiente: navegador, importación histórica con nombres y migraciones V9–V13 sobre PostgreSQL. No se iniciaron servicios ni contenedores.
