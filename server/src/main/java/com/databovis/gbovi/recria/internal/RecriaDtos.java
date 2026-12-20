package com.databovis.gbovi.recria.internal;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.recria.ExitDestination;

import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

/** Request and response shapes of the recría routes. */
final class RecriaDtos {

	private RecriaDtos() {
	}

	/** Body of {@code POST /api/v1/recria/calves/{id}/admission}. */
	record AdmissionRequest(
			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	/** Body of {@code POST /api/v1/recria/calves/{id}/weighings}. */
	record WeighingRequest(
			@NotNull(message = "La fecha del pesaje es obligatoria.")
			LocalDate weighedOn,

			@NotNull(message = "El peso es obligatorio.")
			@Positive(message = "El peso debe ser mayor a 0.")
			@Digits(integer = 4, fraction = 1, message = "El peso admite un decimal como máximo.")
			BigDecimal weightKg,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	/** Body of {@code POST /api/v1/recria/calves/{id}/exit}. */
	record ExitRequest(
			@NotNull(message = "El destino de egreso es obligatorio.")
			ExitDestination destination,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	record WeighingResponse(UUID id, UUID calfId, LocalDate weighedOn, BigDecimal weightKg, BigDecimal dailyGainKg,
			String recordedBy, LocalDateTime recordedAt) {
	}

	/** A calf in recría with its latest weighing and gain (R-13). */
	record RecriaCalfResponse(UUID id, String senasaId, String caravana, String sex, CalfStatus status,
			LocalDateTime birthDateTime, LocalDateTime admittedAt, BigDecimal lastWeightKg, LocalDate lastWeighedOn,
			BigDecimal dailyGainKg) {
	}
}
