package com.databovis.gbovi.animals.internal.service;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.animals.internal.dtos.AdmissionRequest;
import com.databovis.gbovi.animals.internal.dtos.CalfEventResponse;
import com.databovis.gbovi.animals.internal.dtos.CalfRequest;
import com.databovis.gbovi.animals.internal.dtos.CalfResponse;
import com.databovis.gbovi.animals.internal.dtos.DeathRequest;
import com.databovis.gbovi.animals.internal.dtos.ExitRequest;
import com.databovis.gbovi.animals.internal.dtos.ReadyRequest;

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
	 * Read projection for the public port; empty when the calf does not exist.
	 */
	Optional<CalfSummary> findSummary(UUID id);
}
