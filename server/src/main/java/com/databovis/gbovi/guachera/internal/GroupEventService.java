package com.databovis.gbovi.guachera.internal;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.animals.dtos.ExitRequest;
import com.databovis.gbovi.guachera.internal.GroupEventDtos.GroupEventRequest;
import com.databovis.gbovi.guachera.internal.GroupEventDtos.GroupEventResponse;
import com.databovis.gbovi.guachera.internal.GuacheraPenExceptions.GroupEventInvalidException;
import com.databovis.gbovi.guachera.internal.GuacheraPenExceptions.PenConflictException;
import com.databovis.gbovi.guachera.internal.GuacheraPenExceptions.PenNotFoundException;

/**
 * Group events (spec 024 S4): one event, one date, every selected calf. All or
 * nothing: if one calf breaks a rule, the transaction rolls back and the message
 * names that calf.
 */
@Service
@Transactional
class GroupEventService {

	private final GroupEventRepository events;

	private final AnimalsPort animals;

	private final GuacheraService guachera;

	private final GuacheraAccess access;

	private final Clock clock;

	GroupEventService(GroupEventRepository events, AnimalsPort animals, GuacheraService guachera,
			GuacheraAccess access, Clock clock) {
		this.events = events;
		this.animals = animals;
		this.guachera = guachera;
		this.access = access;
		this.clock = clock;
	}

	GroupEventResponse apply(GroupEventRequest request) {
		String by = request.performedBy().trim();
		access.requireVet(by);
		LocalDateTime now = LocalDateTime.now(clock);
		LocalDateTime at = request.appliedAt() != null ? request.appliedAt() : now;
		if (at.isAfter(now)) {
			throw new GroupEventInvalidException("La fecha no puede ser posterior a ahora.");
		}
		String treatment = request.treatment() == null ? "" : request.treatment().trim();
		if (request.type() == GroupEventType.TRATAMIENTO && treatment.isEmpty()) {
			throw new GroupEventInvalidException("Indicá qué se aplicó.");
		}
		List<UUID> ids = new ArrayList<>(new LinkedHashSet<>(request.calfIds()));
		List<CalfSummary> calves = ids.stream().map(this::calf).toList();
		for (CalfSummary calf : calves) {
			if (calf.status() != CalfStatus.EN_GUACHERA) {
				throw new PenConflictException(label(calf) + ": el ternero no está en Guachera.");
			}
			if (request.type() == GroupEventType.DESLECHAR
					&& events.existsForCalf(calf.id(), GroupEventType.DESLECHAR)) {
				throw new PenConflictException(label(calf) + ": el ternero ya está deslechado.");
			}
		}
		boolean underAge = Boolean.TRUE.equals(request.confirmUnderAge());
		if (request.type() == GroupEventType.EGRESAR) {
			// Check every calf first, so one that cannot exit stops the group before any exit.
			for (CalfSummary calf : calves) {
				(underAge ? animals.exitBlockerUnderAge(calf.id(), at) : animals.exitBlocker(calf.id(), at)).ifPresent(reason -> {
					throw new PenConflictException(label(calf) + ": " + reason);
				});
			}
		}
		if (request.type() == GroupEventType.TRATAMIENTO) {
			// L8: each calf gets the treatment on its own timeline, not a group entry.
			for (CalfSummary calf : calves) {
				animals.recordTreatment(calf.id(), treatment, at, by);
			}
		}
		GroupEvent saved = events.save(new GroupEvent(request.type(),
				request.type() == GroupEventType.TRATAMIENTO ? treatment : null, at, by, now, ids));
		if (request.type() == GroupEventType.EGRESAR) {
			// The group event is the transfer group recría receives (S5).
			for (CalfSummary calf : calves) {
				guachera.exit(calf.id(), new ExitRequest(at, by), saved.getId(), underAge);
			}
		}
		return GroupEventResponse.of(saved);
	}

	@Transactional(readOnly = true)
	List<GroupEventResponse> list() {
		return events.findAllByOrderByAppliedAtDescCreatedAtDesc().stream().map(GroupEventResponse::of).toList();
	}

	@Transactional(readOnly = true)
	List<GroupEventResponse> ofCalf(UUID calfId) {
		return events.findByCalf(calfId).stream().map(GroupEventResponse::of).toList();
	}

	private CalfSummary calf(UUID id) {
		return animals.findById(id).orElseThrow(() -> new PenNotFoundException("No existe un ternero con id " + id + "."));
	}

	private static String label(CalfSummary calf) {
		return calf.caravana() != null && !calf.caravana().isBlank() ? calf.caravana() : calf.senasaId();
	}
}
