package com.databovis.gbovi.animals.internal.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.animals.dtos.AdmissionRequest;
import com.databovis.gbovi.animals.dtos.CalfEventResponse;
import com.databovis.gbovi.animals.dtos.CalfRequest;
import com.databovis.gbovi.animals.dtos.CalfUpdateRequest;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.animals.dtos.ExitRequest;
import com.databovis.gbovi.animals.dtos.IdentificationRequest;
import com.databovis.gbovi.animals.dtos.ReadyRequest;

/**
 * Calf use cases. Owns the state machine of D-001 and the time rules of D-002;
 * the controller only translates HTTP to these calls.
 */
public interface CalfService {

	CalfResponse register(CalfRequest request);

	CalfResponse update(UUID id, CalfUpdateRequest request);

	CalfResponse getById(UUID id);

	List<CalfSummary> list(CalfStatus status, String q);

	List<CalfSummary> readyForTransfer();

	List<CalfEventResponse> events(UUID id);

	CalfResponse admit(UUID id, AdmissionRequest request);

	CalfResponse markReady(UUID id, ReadyRequest request);

	CalfResponse die(UUID id, DeathRequest request);

	CalfResponse exit(UUID id, ExitRequest request);

	/** Exit before the 8 weeks, confirmed by the vet (feature 026 S10). */
	CalfResponse exitUnderAge(UUID id, ExitRequest request);

	CalfResponse changeIdentification(UUID id, IdentificationRequest request);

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

	/** {@link #exitBlocker} without the 8-week rule (feature 026 S10). */
	Optional<String> exitBlockerUnderAge(UUID id, LocalDateTime at);

	CalfResponse admitToRecria(UUID id, String performedBy, LocalDateTime at);

	CalfResponse exitRecria(UUID id, String performedBy, String destinationLabel, LocalDateTime at);

	/**
	 * Read projection for the public port; empty when the calf does not exist.
	 */
	Optional<CalfSummary> findSummary(UUID id);
}
