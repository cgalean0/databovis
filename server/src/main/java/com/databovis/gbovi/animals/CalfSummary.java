package com.databovis.gbovi.animals;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Minimal read projection of a calf for other features (D-006).
 *
 * <p>Only the fields another feature needs to relate to a calf: identity,
 * current state and the two instants that fix its lifecycle. No clinical
 * record, no timeline; that stays behind the feature boundary.
 */
public record CalfSummary(

		UUID id,

		String senasaId,

		CalfStatus status,

		LocalDateTime birthDateTime,

		LocalDateTime admittedAt) {
}
