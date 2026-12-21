package com.databovis.gbovi.guachera.internal;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Bodies of the guachera group events (spec 024 S4). */
final class GroupEventDtos {

	private GroupEventDtos() {
	}

	record GroupEventRequest(

			@NotNull(message = "Elegí el evento.")
			GroupEventType type,

			@NotEmpty(message = "Elegí al menos un animal.")
			List<@NotNull UUID> calfIds,

			@Size(max = 120, message = "Lo aplicado no puede superar los 120 caracteres.")
			String treatment,

			/** Optional: now when absent. One date for the whole group. */
			LocalDateTime appliedAt,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy,

			/** EGRESAR only: the vet confirmed that calves under 8 weeks leave too (feature 026 S10). */
			Boolean confirmUnderAge) {
	}

	record GroupEventResponse(UUID id, GroupEventType type, String treatment, LocalDateTime appliedAt,
			String performedBy, List<UUID> calfIds) {

		static GroupEventResponse of(GroupEvent e) {
			return new GroupEventResponse(e.getId(), e.getType(), e.getTreatment(), e.getAppliedAt(),
					e.getPerformedBy(), List.copyOf(e.getCalfIds()));
		}
	}
}
