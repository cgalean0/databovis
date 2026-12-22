package com.databovis.gbovi.animals;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Minimal read projection of a calf for other features (D-006).
 *
 * <p>Only the fields another feature needs to relate to a calf: identity,
 * current state, the two instants that fix its lifecycle and whether the
 * partero already marked it ready for transfer. No clinical record, no
 * timeline; that stays behind the feature boundary.
 */
public record CalfSummary(

		UUID id,

		String senasaId,

		CalfStatus status,

		String caravana,

		String sex,

		BigDecimal weightKg,

		LocalDateTime birthDateTime,

		LocalDateTime admittedAt,

		boolean readyByPartero,

		/** Needed by list views such as the admin transfer report (finding 023-01). */
		boolean colostrumGiven,

		/** When the calf exited guachera; null while it has not. */
		LocalDateTime exitedAt,

		/** Colostrum Brix recorded at birth; guachera shows it next to the serum Brix (feature 027). */
		BigDecimal colostrumBrix) {
}
