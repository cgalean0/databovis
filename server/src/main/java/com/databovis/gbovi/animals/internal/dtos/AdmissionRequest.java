package com.databovis.gbovi.animals.internal.dtos;

import java.math.BigDecimal;
import java.util.Locale;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;

/**
 * Body of {@code POST /api/v1/calves/{id}/admission} (AC-05, AC-06).
 *
 * <p>{@code senasaId} is re-sent by the client and must match the calf applied
 * to; a mismatch is a {@code 422}, decided by the service. It is normalized the
 * same way as the registration so the comparison is by identity, not spelling.
 */
public record AdmissionRequest(

		@NotBlank(message = "El SENASA es obligatorio.")
		@Pattern(regexp = CalfRequest.SENASA_PATTERN, message = "El SENASA no cumple el formato de RF-01.")
		String senasaId,

		@Positive(message = "El peso de ingreso debe ser positivo.")
		@Digits(integer = 4, fraction = 1, message = "El peso admite un decimal como máximo.")
		BigDecimal admissionWeightKg,

		@NotBlank(message = "El usuario que registra es obligatorio.")
		@Email(message = "El usuario debe ser un email.")
		String performedBy) {

	public AdmissionRequest {
		senasaId = senasaId == null ? null : senasaId.trim().toUpperCase(Locale.ROOT);
	}
}
