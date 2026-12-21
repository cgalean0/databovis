package com.databovis.gbovi.preparto.internal;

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
import com.databovis.gbovi.animals.dtos.CalfRequest;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.dtos.CalfUpdateRequest;
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.animals.dtos.ReadyRequest;
import com.databovis.gbovi.preparto.CalfReadyForGuachera;
import com.databovis.gbovi.preparto.internal.PrepartoExceptions.NotInPrepartoException;

/** Pre-parto use cases over the calf core; business rules stay in animals. */
@Service
@Transactional
class PrepartoService {

	private final AnimalsPort animals;

	private final ApplicationEventPublisher events;

	private final Clock clock;

	PrepartoService(AnimalsPort animals, ApplicationEventPublisher events, Clock clock) {
		this.animals = animals;
		this.events = events;
		this.clock = clock;
	}

	CalfResponse register(CalfRequest request) {
		return animals.register(request);
	}

	CalfResponse update(UUID id, CalfUpdateRequest request) {
		return animals.update(id, request);
	}

	@Transactional(readOnly = true)
	List<CalfSummary> inPreparto() {
		return animals.list(CalfStatus.EN_PREPARTO, null);
	}

	CalfResponse markReady(UUID id, ReadyRequest request) {
		CalfResponse calf = animals.markReady(id, request);
		events.publishEvent(new CalfReadyForGuachera(calf.id(), calf.senasaId(), request.performedBy().trim(),
				LocalDateTime.now(clock)));
		return calf;
	}

	/**
	 * The shared death rule also accepts calves in guachera or recría; through
	 * this route only a calf still in preparto may die, so a partero with a
	 * stale list cannot act on a calf that already left (feature 025). An
	 * unknown id falls through to the core, which answers 404.
	 */
	CalfResponse die(UUID id, DeathRequest request) {
		animals.findById(id).ifPresent(calf -> {
			if (calf.status() != CalfStatus.EN_PREPARTO) {
				throw new NotInPrepartoException();
			}
		});
		return animals.die(id, request);
	}
}
