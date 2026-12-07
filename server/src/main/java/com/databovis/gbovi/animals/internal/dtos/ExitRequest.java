package com.databovis.gbovi.animals.internal.dtos;

import java.time.LocalDateTime;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Body of {@code POST /api/v1/calves/{id}/exit}.
 *
 * <p>{@code at} is optional: when absent the service uses the {@code Clock} now.
 * The 56-day rule and the "not after now" check are business rules in the
 * service (D-001).
 */
public record ExitRequest(

		LocalDateTime at,

		@NotBlank(message = "El usuario que registra es obligatorio.")
		@Email(message = "El usuario debe ser un email.")
		String performedBy) {
}
