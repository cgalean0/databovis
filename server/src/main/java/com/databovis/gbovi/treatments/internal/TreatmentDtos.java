package com.databovis.gbovi.treatments.internal;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import com.databovis.gbovi.users.Area;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Bodies and responses of the treatments endpoints (spec 024 S8 API contract). */
final class TreatmentDtos {

	private static final String TOO_LONG = "Hay un texto demasiado largo.";

	private TreatmentDtos() {
	}

	/** A drug of a request; {@code id} is only meaningful on PUT (an existing drug keeps its given doses). */
	record DrugRequest(UUID id, @Size(max = 255, message = TOO_LONG) String drug,
			@Size(max = 120, message = TOO_LONG) String dose, @Size(max = 120, message = TOO_LONG) String route,
			@Size(max = 120, message = TOO_LONG) String frequency, Integer durationDays) {
	}

	record CreateRequest(

			@NotNull(message = "Indicá el ternero.") UUID calfId,

			@NotNull(message = "Indicá el área.") Area area,

			@Size(max = 255, message = TOO_LONG) String pathology,

			@Size(max = 500, message = TOO_LONG) String reason,

			@Size(max = 60, message = TOO_LONG) String priority,

			@Size(max = 120, message = TOO_LONG) String protocolId,

			@NotNull(message = "Indicá cuándo empezó el tratamiento.") LocalDateTime startedAt,

			@Size(max = 2000, message = TOO_LONG) String notes,

			@Valid List<DrugRequest> drugs,

			@NotBlank(message = "Indicá quién lo registra.") String performedBy,

			@Size(max = 120, message = TOO_LONG) String legacyId) {
	}

	record UpdateRequest(

			@Size(max = 255, message = TOO_LONG) String pathology,

			@Size(max = 500, message = TOO_LONG) String reason,

			@Size(max = 60, message = TOO_LONG) String priority,

			LocalDate endedOn,

			@Size(max = 120, message = TOO_LONG) String result,

			@Size(max = 2000, message = TOO_LONG) String notes,

			@Valid List<DrugRequest> drugs,

			@NotBlank(message = "Indicá quién lo registra.") String performedBy) {
	}

	record GivenRequest(@NotBlank(message = "Indicá quién lo registra.") String performedBy) {
	}

	/** A treatment to import: the POST body plus the outcome it already has. */
	record ImportItem(

			@NotNull(message = "Indicá el ternero.") UUID calfId,

			@NotNull(message = "Indicá el área.") Area area,

			@Size(max = 255, message = TOO_LONG) String pathology,

			@Size(max = 500, message = TOO_LONG) String reason,

			@Size(max = 60, message = TOO_LONG) String priority,

			@Size(max = 120, message = TOO_LONG) String protocolId,

			@NotNull(message = "Indicá cuándo empezó el tratamiento.") LocalDateTime startedAt,

			@Size(max = 2000, message = TOO_LONG) String notes,

			@Valid List<DrugRequest> drugs,

			@NotBlank(message = "Indicá quién lo registra.") String performedBy,

			@Size(max = 120, message = TOO_LONG) String legacyId,

			@Size(max = 120, message = TOO_LONG) String result,

			LocalDate endedOn) {
	}

	record ImportRequest(@NotNull(message = "Indicá los tratamientos.") @Valid List<@NotNull ImportItem> treatments) {
	}

	record ImportResponse(int imported, int skipped) {
	}

	record DoseResponse(UUID id, int number, LocalDateTime dueAt, LocalDateTime givenAt, String givenBy) {

		static DoseResponse of(TreatmentDose dose) {
			return new DoseResponse(dose.getId(), dose.getNumber(), dose.getDueAt(), dose.getGivenAt(),
					dose.getGivenBy());
		}
	}

	record DrugResponse(UUID id, String drug, String dose, String route, String frequency, int durationDays,
			List<DoseResponse> doses) {

		static DrugResponse of(TreatmentDrug drug) {
			return new DrugResponse(drug.getId(), drug.getDrug(), drug.getDose(), drug.getRoute(), drug.getFrequency(),
					drug.getDurationDays(), drug.getDoses().stream().map(DoseResponse::of).toList());
		}
	}

	record TreatmentResponse(UUID id, UUID calfId, Area area, String pathology, String reason, String priority,
			String protocolId, LocalDateTime startedAt, LocalDate endedOn, String result, String notes,
			String createdBy, String legacyId, List<DrugResponse> drugs) {

		static TreatmentResponse of(Treatment t) {
			return new TreatmentResponse(t.getId(), t.getCalfId(), t.getArea(), t.getPathology(), t.getReason(),
					t.getPriority(), t.getProtocolId(), t.getStartedAt(), t.getEndedOn(), t.getResult(), t.getNotes(),
					t.getCreatedBy(), t.getLegacyId(), t.getDrugs().stream().map(DrugResponse::of).toList());
		}
	}

	/** One line of the daily to-do. */
	record TodayItem(UUID doseId, UUID treatmentId, UUID calfId, String caravana, String senasaId, String pathology,
			String reason, String drug, String dose, String route, int number, int total, LocalDateTime dueAt,
			boolean overdue) {
	}
}
