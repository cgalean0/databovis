package com.databovis.gbovi.alerts.internal;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import com.databovis.gbovi.users.Area;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Request and response bodies of the alerts routes. */
final class AlertDtos {

	private AlertDtos() {
	}

	/** Body of {@code POST /api/v1/alerts}; symptoms and note are checked by the service for exact messages. */
	record CreateRequest(
			@NotNull(message = "Elegí el ternero.")
			UUID calfId,

			List<Symptom> symptoms,

			@Size(max = 500, message = "La observación admite 500 caracteres como máximo.")
			String note,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	/** Body of {@code POST /api/v1/alerts/{id}/seen}. */
	record SeenRequest(
			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	/** Body of {@code POST /api/v1/alerts/{id}/close}. */
	record CloseRequest(
			@Size(max = 2000, message = "La nota admite 2000 caracteres como máximo.")
			String note,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	record AlertResponse(UUID id, Area area, UUID calfId, String caravana, String senasaId, List<Symptom> symptoms,
			String note, AlertStatus status, String reportedBy, LocalDateTime reportedAt, String seenBy,
			LocalDateTime seenAt, String closedBy, LocalDateTime closedAt, String closingNote) {
	}

	record OpenCount(long open) {
	}
}
