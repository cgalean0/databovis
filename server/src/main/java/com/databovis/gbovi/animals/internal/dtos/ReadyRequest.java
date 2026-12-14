package com.databovis.gbovi.animals.internal.dtos;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Body of {@code POST /api/v1/calves/{id}/ready}.
 *
 * <p>The partero marks a Pre-parto calf as ready for transfer before its 12
 * hour window elapses. It is internal to the animals feature and reuses the
 * same {@code performedBy} validation as the admission.
 */
public record ReadyRequest(

		@NotBlank(message = "El usuario que registra es obligatorio.")
		@Email(message = "El usuario debe ser un email.")
		String performedBy) {
}
