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
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.animals.dtos.ExitRequest;
import com.databovis.gbovi.animals.dtos.ReadyRequest;

/**
 * Calf use cases. Owns the state machine of D-001 and the time rules of D-002;
 * the controller only translates HTTP to these calls.
 */
public interface CalfService {

	CalfResponse register(CalfRequest request);

	CalfResponse getById(UUID id);

	List<CalfSummary> list(CalfStatus status, String q);

	List<CalfSummary> readyForTransfer();

	List<CalfEventResponse> events(UUID id);

	CalfResponse admit(UUID id, AdmissionRequest request);

	CalfResponse markReady(UUID id, ReadyRequest request);

	CalfResponse die(UUID id, DeathRequest request);

	CalfResponse exit(UUID id, ExitRequest request);

	/**
	 * Why the calf could not exit guachera at {@code at} (now when null), with the
	 * same message {@link #exit} would fail with; empty when it can exit.
	 */
	Optional<String> exitBlocker(UUID id, LocalDateTime at);

	CalfResponse admitToRecria(UUID id, String performedBy);

	CalfResponse exitRecria(UUID id, String performedBy, String destinationLabel);

	/**
	 * Read projection for the public port; empty when the calf does not exist.
	 */
	Optional<CalfSummary> findSummary(UUID id);
}
