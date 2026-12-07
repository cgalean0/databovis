package com.databovis.gbovi.animals.internal.dtos;

import java.time.LocalDateTime;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Body of {@code POST /api/v1/calves/{id}/death} (AC-07, AC-08).
 *
 * <p>Date/hour and cause are both mandatory: a death without cause is a
 * {@code 400}. The range checks (not before birth nor after now) are business
 * rules and live in the service.
 */
public record DeathRequest(

		@NotNull(message = "La fecha y hora de muerte son obligatorias.")
		LocalDateTime at,

		@NotBlank(message = "La causa de muerte es obligatoria.")
		@Size(max = 200, message = "La causa no puede superar los 200 caracteres.")
		String cause,

		@NotBlank(message = "El usuario que registra es obligatorio.")
		@Email(message = "El usuario debe ser un email.")
		String performedBy) {
}
