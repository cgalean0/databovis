package com.databovis.gbovi.guachera.internal;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.animals.dtos.AdmissionRequest;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.animals.dtos.ExitRequest;
import com.databovis.gbovi.guachera.CalfLeftGuachera;

/** Guachera use cases over the calf core; business rules stay in animals. */
@Service
@Transactional
class GuacheraService {

	private final AnimalsPort animals;

	private final ApplicationEventPublisher events;

	private final Clock clock;

	GuacheraService(AnimalsPort animals, ApplicationEventPublisher events, Clock clock) {
		this.animals = animals;
		this.events = events;
		this.clock = clock;
	}

	@Transactional(readOnly = true)
	List<CalfSummary> readyToAdmit() {
		return animals.readyForTransfer();
	}

	@Transactional(readOnly = true)
	List<CalfSummary> inGuachera() {
		return animals.list(CalfStatus.EN_GUACHERA, null);
	}

	CalfResponse admit(UUID id, AdmissionRequest request) {
		return animals.admit(id, request);
	}

	CalfResponse die(UUID id, DeathRequest request) {
		// The pen slot and feeding delay are freed by the CalfDied listener, for every route.
		return animals.die(id, request);
	}

	CalfResponse exit(UUID id, ExitRequest request) {
		return exit(id, request, null);
	}

	/** Exit as part of a group transfer (spec 024 S5): recría receives the group together. */
	CalfResponse exit(UUID id, ExitRequest request, UUID transferGroupId) {
		return exit(id, request, transferGroupId, false);
	}

	/** {@code underAgeConfirmed}: the vet confirmed exiting before the 8 weeks (feature 026 S10). */
	CalfResponse exit(UUID id, ExitRequest request, UUID transferGroupId, boolean underAgeConfirmed) {
		// The pen slot and feeding delay are freed by the CalfExitedGuachera listener, for every route.
		CalfResponse calf = underAgeConfirmed ? animals.exitUnderAge(id, request) : animals.exit(id, request);
		events.publishEvent(new CalfLeftGuachera(calf.id(), calf.senasaId(), request.performedBy(),
				request.at() != null ? request.at() : LocalDateTime.now(clock), transferGroupId));
		return calf;
	}
}
