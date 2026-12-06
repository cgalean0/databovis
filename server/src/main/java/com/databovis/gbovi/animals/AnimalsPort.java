package com.databovis.gbovi.animals;

import java.util.Optional;
import java.util.UUID;

/**
 * Public animals facade (D-006).
 *
 * <p>Other features depend on this contract only, never on the {@code
 * animals.internal} packages. Reads are returned as {@link CalfSummary} so the
 * public surface stays small; the adapter is the single place allowed to reach
 * into the feature internals.
 */
public interface AnimalsPort {

	/**
	 * Reads a calf by id. Empty when it does not exist; the caller decides how
	 * to surface the absence instead of receiving an internal exception type.
	 */
	Optional<CalfSummary> findById(UUID id);
}
