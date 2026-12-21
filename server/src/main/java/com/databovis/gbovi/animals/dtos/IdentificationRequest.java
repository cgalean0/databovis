package com.databovis.gbovi.animals.dtos;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Body of {@code POST /api/v1/calves/{id}/identification} (spec 024 S7): the
 * caravana and the botón (SENASA number) the calf carries from now on. The
 * service validates the format, the uniqueness and that something changed.
 */
public record IdentificationRequest(

		String caravana,

		String senasaId,

		@NotBlank(message = "El usuario que registra es obligatorio.")
		@Email(message = "El usuario debe ser un email.")
		String performedBy) {
}
