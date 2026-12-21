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

	private final GuacheraPenService pens;

	GuacheraService(AnimalsPort animals, ApplicationEventPublisher events, Clock clock, GuacheraPenService pens) {
		this.animals = animals;
		this.events = events;
		this.clock = clock;
		this.pens = pens;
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
		CalfResponse calf = animals.die(id, request);
		pens.release(id);
		return calf;
	}

	CalfResponse exit(UUID id, ExitRequest request) {
		return exit(id, request, null);
	}

	/** Exit as part of a group transfer (spec 024 S5): recría receives the group together. */
	CalfResponse exit(UUID id, ExitRequest request, UUID transferGroupId) {
		CalfResponse calf = animals.exit(id, request);
		pens.release(id);
		events.publishEvent(new CalfLeftGuachera(calf.id(), calf.senasaId(), request.performedBy(),
				request.at() != null ? request.at() : LocalDateTime.now(clock), transferGroupId));
		return calf;
	}
}
