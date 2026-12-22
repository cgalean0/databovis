package com.databovis.gbovi.animals;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;

import com.databovis.gbovi.animals.dtos.AdmissionRequest;
import com.databovis.gbovi.animals.dtos.CalfRequest;
import com.databovis.gbovi.animals.dtos.CalfUpdateRequest;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.animals.dtos.ExitRequest;
import com.databovis.gbovi.animals.dtos.ReadyRequest;
import com.databovis.gbovi.animals.internal.service.CalfService;

/**
 * Default {@link AnimalsPort} implementation. It is the only place where the
 * public animals facade is allowed to reach into the feature internals, keeping
 * other features decoupled from the calf domain.
 */
@Component
public class AnimalsPortAdapter implements AnimalsPort {

	private final CalfService calfService;

	private final ApplicationEventPublisher events;

	private final Clock clock;

	public AnimalsPortAdapter(CalfService calfService, ApplicationEventPublisher events, Clock clock) {
		this.calfService = calfService;
		this.events = events;
		this.clock = clock;
	}

	@Override
	public CalfResponse returnToGuachera(UUID id, String reason, String performedBy) {
		CalfResponse calf = calfService.returnToGuachera(id, reason, performedBy);
		events.publishEvent(new CalfReturnedToGuachera(calf.id(), reason.trim(), performedBy.trim(),
				LocalDateTime.now(clock)));
		return calf;
	}

	@Override
	public Optional<CalfSummary> findById(UUID id) {
		return calfService.findSummary(id);
	}

	@Override
	public CalfResponse register(CalfRequest request) {
		return calfService.register(request);
	}

	@Override
	public CalfResponse update(UUID id, CalfUpdateRequest request) {
		return calfService.update(id, request);
	}

	@Override
	public List<CalfSummary> list(CalfStatus status, String q) {
		return calfService.list(status, q);
	}

	@Override
	public List<CalfSummary> readyForTransfer() {
		return calfService.readyForTransfer();
	}

	@Override
	public CalfResponse markReady(UUID id, ReadyRequest request) {
		return calfService.markReady(id, request);
	}

	@Override
	public CalfResponse admit(UUID id, AdmissionRequest request) {
		return calfService.admit(id, request);
	}

	@Override
	public CalfResponse die(UUID id, DeathRequest request) {
		return calfService.die(id, request);
	}

	@Override
	public CalfResponse exit(UUID id, ExitRequest request) {
		return calfService.exit(id, request);
	}

	@Override
	public void recordTreatment(UUID id, String treatment, LocalDateTime at, String performedBy) {
		calfService.recordTreatment(id, treatment, at, performedBy);
	}

	@Override
	public Optional<String> exitBlocker(UUID id, LocalDateTime at) {
		return calfService.exitBlocker(id, at);
	}

	@Override
	public CalfResponse exitUnderAge(UUID id, ExitRequest request) {
		return calfService.exitUnderAge(id, request);
	}

	@Override
	public Optional<String> exitBlockerUnderAge(UUID id, LocalDateTime at) {
		return calfService.exitBlockerUnderAge(id, at);
	}

	@Override
	public CalfResponse admitToRecria(UUID id, String performedBy, LocalDateTime at) {
		return calfService.admitToRecria(id, performedBy, at);
	}

	@Override
	public CalfResponse exitRecria(UUID id, String performedBy, String destinationLabel, LocalDateTime at) {
		return calfService.exitRecria(id, performedBy, destinationLabel, at);
	}
}
