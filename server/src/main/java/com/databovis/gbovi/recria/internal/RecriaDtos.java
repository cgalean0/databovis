package com.databovis.gbovi.recria.internal;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.recria.ExitDestination;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/** Request and response shapes of the recría routes. */
final class RecriaDtos {

	private RecriaDtos() {
	}

	/** Body of {@code POST /api/v1/recria/calves/{id}/admission}. */
	/** Spec 024 S5: what recría accepts (into one pen) and rejects (each with a reason) of what guachera sent. */
	record ReceiveRequest(
			UUID penId,

			List<@NotNull UUID> accepted,

			@Valid
			List<RejectionItem> rejected,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	record RejectionItem(
			@NotNull(message = "Elegí el animal rechazado.")
			UUID calfId,

			@Size(max = 500, message = "El motivo no puede superar los 500 caracteres.")
			String reason) {
	}

	record AdmissionRequest(
			@NotNull(message = "Elegí el corral del animal.")
			UUID penId,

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
			BigDecimal dailyGainKg, UUID penId, Integer penNumber) {
	}

	/** Body of {@code POST /api/v1/recria/diets}. */
	record DietRequest(
			@NotBlank(message = "El nombre de la dieta es obligatorio.")
			@Size(max = 120, message = "El nombre de la dieta admite 120 caracteres como máximo.")
			String name,

			@NotNull(message = "Los kg por animal por día deben ser mayores a 0.")
			@Positive(message = "Los kg por animal por día deben ser mayores a 0.")
			@Digits(integer = 4, fraction = 2, message = "Los kg por animal por día admiten dos decimales como máximo.")
			BigDecimal kgPerAnimalPerDay,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	/** Body of {@code PUT /api/v1/recria/pens/{penId}/diet}. */
	record PenDietRequest(
			@NotNull(message = "La dieta es obligatoria.")
			UUID dietId,

			@NotNull(message = "Los kg por animal por día deben ser mayores a 0.")
			@Positive(message = "Los kg por animal por día deben ser mayores a 0.")
			@Digits(integer = 4, fraction = 2, message = "Los kg por animal por día admiten dos decimales como máximo.")
			BigDecimal kgPerAnimalPerDay,

			@Size(max = 500, message = "El motivo admite 500 caracteres como máximo.")
			String reason,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	/** Body of {@code POST /api/v1/recria/pens/{penId}/readings}. */
	record ReadingRequest(
			@NotNull(message = "La lectura debe ser un número del 1 al 5.")
			@Min(value = 1, message = "La lectura debe ser un número del 1 al 5.")
			@Max(value = 5, message = "La lectura debe ser un número del 1 al 5.")
			Integer score,

			@Size(max = 500, message = "La observación admite 500 caracteres como máximo.")
			String note,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	/** Body of {@code POST /api/v1/recria/calves/{id}/pen}. */
	record MoveRequest(
			@NotNull(message = "Elegí el corral del animal.")
			UUID penId,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	record DietSummary(UUID id, String name) {
	}

	record PenResponse(UUID id, int number, String name, String location, DietSummary diet,
			BigDecimal kgPerAnimalPerDay, long animals, BigDecimal dailyRationKg, ReadingResponse lastReading) {
	}

	record DietResponse(UUID id, String name, BigDecimal kgPerAnimalPerDay) {
	}

	record DietChangeResponse(UUID id, UUID penId, String fromDietName, BigDecimal fromKg, String toDietName,
			BigDecimal toKg, String reason, String changedBy, LocalDateTime changedAt) {
	}

	record ReadingResponse(UUID id, UUID penId, int score, String note, String recordedBy,
			LocalDateTime recordedAt) {
	}

	record PenMoveResponse(UUID id, UUID calfId, Integer fromPenNumber, int toPenNumber, String movedBy,
			LocalDateTime movedAt) {
	}
}
