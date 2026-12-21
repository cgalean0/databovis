package com.databovis.gbovi.guachera.internal;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Request and response bodies of the guachera pens (spec 024). */
final class GuacheraPenDtos {

	private GuacheraPenDtos() {
	}

	record PenRequest(

			@NotNull(message = "Elegí el tipo de corral.")
			PenKind kind,

			@NotBlank(message = "Poné un nombre al corral.")
			@Size(max = 60, message = "El nombre del corral no puede superar los 60 caracteres.")
			String name,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	/** Fix: several calves into one pen in a single step, all or none. */
	record AssignManyRequest(

			@NotEmpty(message = "Elegí al menos un animal.")
			@Size(max = 12, message = "Un corral lleva como máximo 12 animales.")
			List<@NotNull(message = "Elegí al menos un animal.") UUID> calfIds,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	record AssignPenRequest(

			@NotNull(message = "Elegí el corral.")
			UUID penId,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	/** A pen with its current animals, in the order they joined. */
	record PenResponse(UUID id, PenKind kind, String name, int capacity, int animals, List<UUID> calfIds,
			String createdBy, LocalDateTime createdAt) {
	}

	record PenMoveResponse(UUID id, UUID calfId, UUID fromPenId, String fromPenName, UUID toPenId,
			String toPenName, String movedBy, LocalDateTime movedAt) {
	}
}
