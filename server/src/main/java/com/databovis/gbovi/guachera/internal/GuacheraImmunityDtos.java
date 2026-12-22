package com.databovis.gbovi.guachera.internal;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/** Request and response bodies of the immunity records (feature 027). */
final class GuacheraImmunityDtos {

	private GuacheraImmunityDtos() {
	}

	/** Range and presence of the values are checked by the service, so the messages come out in a fixed order. */
	record ImmunityRequest(BigDecimal serumBrix, LocalDateTime measuredAt,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	record ImmunityResponse(UUID calfId, BigDecimal serumBrix, LocalDateTime measuredAt, String recordedBy,
			LocalDateTime recordedAt) {
	}
}
