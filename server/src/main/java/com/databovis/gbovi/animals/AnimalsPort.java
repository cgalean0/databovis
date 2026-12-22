package com.databovis.gbovi.animals;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.databovis.gbovi.animals.dtos.AdmissionRequest;
import com.databovis.gbovi.animals.dtos.CalfRequest;
import com.databovis.gbovi.animals.dtos.CalfUpdateRequest;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.animals.dtos.ExitRequest;
import com.databovis.gbovi.animals.dtos.ReadyRequest;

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

	/** Registers a calf in Pre-parto (core rules: SENASA uniqueness, clinical record). */
	CalfResponse register(CalfRequest request);

	/** Corrects the record of a calf still in preparto (feature 025); recorded treatments are kept. */
	CalfResponse update(UUID id, CalfUpdateRequest request);

	/** Calves filtered by state and partial SENASA, oldest birth first. */
	List<CalfSummary> list(CalfStatus status, String q);

	/** Pre-parto calves the partero marked ready, oldest birth first. */
	List<CalfSummary> readyForTransfer();

	/** Marks a Pre-parto calf ready (idempotent). */
	CalfResponse markReady(UUID id, ReadyRequest request);

	/** Admits a Pre-parto calf into Guachera. */
	CalfResponse admit(UUID id, AdmissionRequest request);

	/** Registers a death from Pre-parto or Guachera. */
	CalfResponse die(UUID id, DeathRequest request);

	/** Exits a Guachera calf once the 56 day window elapsed. */
	CalfResponse exit(UUID id, ExitRequest request);

	/**
	 * Exit before the 8 weeks, which the vet confirmed after a warning (feature
	 * 026 S10). Every other exit rule still applies, and the timeline says it was early.
	 */
	CalfResponse exitUnderAge(UUID id, ExitRequest request);

	/**
	 * Sends back to guachera a calf that exited it and that recría rejected (spec
	 * 024 S5): EGRESADO_TRANSICION becomes EN_GUACHERA again, the admission date
	 * stays, and the reason goes on the timeline. Publishes {@link CalfReturnedToGuachera}.
	 */
	CalfResponse returnToGuachera(UUID id, String reason, String performedBy);

	/**
	 * Records on the calf's timeline a treatment applied at {@code at} (spec 024
	 * S4): the event detail is what was applied, for example "Desparasitación".
	 */
	void recordTreatment(UUID id, String treatment, LocalDateTime at, String performedBy);

	/**
	 * Why the calf could not exit guachera at {@code at} (now when null), with the
	 * same message {@link #exit} would fail with; empty when it can exit.
	 */
	Optional<String> exitBlocker(UUID id, LocalDateTime at);

	/** Like {@link #exitBlocker}, without the 8-week rule (feature 026 S10). */
	Optional<String> exitBlockerUnderAge(UUID id, LocalDateTime at);

	/**
	 * Admits a calf that exited Guachera ({@code EGRESADO_TRANSICION}) into
	 * Recría at {@code at}; any other state is a conflict. {@code at} cannot be
	 * in the future nor before the Guachera exit.
	 */
	CalfResponse admitToRecria(UUID id, String performedBy, LocalDateTime at);

	/**
	 * Exits a Recría calf. {@code destinationLabel} is the human readable
	 * destination recorded on the timeline; the destination itself belongs to
	 * the recría module. {@code at} cannot be in the future nor before the
	 * Recría admission.
	 */
	CalfResponse exitRecria(UUID id, String performedBy, String destinationLabel, LocalDateTime at);
}
