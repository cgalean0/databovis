package com.databovis.gbovi.alerts.internal;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.alerts.internal.AlertDtos.AlertResponse;
import com.databovis.gbovi.alerts.internal.AlertDtos.CloseRequest;
import com.databovis.gbovi.alerts.internal.AlertDtos.CreateRequest;
import com.databovis.gbovi.alerts.internal.AlertDtos.OpenCount;
import com.databovis.gbovi.alerts.internal.AlertExceptions.AlertConflictException;
import com.databovis.gbovi.alerts.internal.AlertExceptions.AlertNotFoundException;
import com.databovis.gbovi.alerts.internal.AlertExceptions.InvalidAlertException;
import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.users.Area;

/** Sick-calf alerts: raising by field staff (R-01..R-03) and handling by the vet (R-04..R-07). */
@Service
class AlertService {

	private final AlertRepository alerts;

	private final AnimalsPort animals;

	private final AlertAccess access;

	private final Clock clock;

	AlertService(AlertRepository alerts, AnimalsPort animals, AlertAccess access, Clock clock) {
		this.alerts = alerts;
		this.animals = animals;
		this.access = access;
		this.clock = clock;
	}

	@Transactional
	AlertResponse create(CreateRequest request) {
		Area area = access.requireFieldStaffArea(request.performedBy());
		if (request.symptoms() == null || request.symptoms().isEmpty() || request.symptoms().contains(null)) {
			throw new InvalidAlertException("Marcá al menos un síntoma.");
		}
		var symptoms = EnumSet.copyOf(request.symptoms());
		String note = blankToNull(request.note());
		if (symptoms.contains(Symptom.OTRO) && note == null) {
			throw new InvalidAlertException("Contá qué le ves al ternero.");
		}
		CalfSummary calf = animals.findById(request.calfId())
				.orElseThrow(() -> new AlertNotFoundException("No existe el ternero."));
		if (calf.status() != statusOf(area)) {
			throw new AlertConflictException("El ternero no está en tu área.");
		}
		if (alerts.existsByCalfIdAndStatusNot(calf.id(), AlertStatus.CERRADA)) {
			throw new AlertConflictException("Este ternero ya tiene una alerta abierta.");
		}
		try {
			return toResponse(alerts.saveAndFlush(new CalfAlert(area, calf.id(), calf.caravana(), calf.senasaId(), symptoms,
					note, request.performedBy(), LocalDateTime.now(clock))));
		}
		catch (DataIntegrityViolationException raced) {
			// Another create for the same calf won the race (unique open_calf_id).
			throw new AlertConflictException("Este ternero ya tiene una alerta abierta.");
		}
	}

	@Transactional(readOnly = true)
	List<AlertResponse> list(Area area, boolean open, String reportedBy) {
		List<Specification<CalfAlert>> filters = new ArrayList<>();
		if (area != null) {
			filters.add((root, query, cb) -> cb.equal(root.get("area"), area));
		}
		if (open) {
			filters.add((root, query, cb) -> cb.notEqual(root.get("status"), AlertStatus.CERRADA));
		}
		if (reportedBy != null && !reportedBy.isBlank()) {
			filters.add((root, query, cb) -> cb.equal(root.get("reportedBy"), reportedBy.trim()));
		}
		Specification<CalfAlert> spec = (root, query, cb) -> cb.conjunction();
		for (Specification<CalfAlert> filter : filters) {
			spec = spec.and(filter);
		}
		return alerts.findAll(spec, Sort.by(Sort.Direction.DESC, "reportedAt")).stream().map(this::toResponse)
				.toList();
	}

	@Transactional(readOnly = true)
	OpenCount count(Area area) {
		return new OpenCount(area == null ? alerts.countByStatusNot(AlertStatus.CERRADA)
				: alerts.countByAreaAndStatusNot(area, AlertStatus.CERRADA));
	}

	@Transactional
	AlertResponse markSeen(UUID id, String by) {
		CalfAlert alert = find(id);
		access.requireVetOf(alert.getArea(), by);
		requireNotClosed(alert);
		// Conditional update: a close committed after the read above wins (finding 022-01).
		if (alerts.markSeenIfOpen(id, by, LocalDateTime.now(clock)) == 0) {
			requireNotClosed(find(id));
		}
		return toResponse(find(id));
	}

	@Transactional
	AlertResponse close(UUID id, CloseRequest request) {
		CalfAlert alert = find(id);
		access.requireVetOf(alert.getArea(), request.performedBy());
		requireNotClosed(alert);
		String closingNote = blankToNull(request.note());
		if (closingNote == null) {
			throw new InvalidAlertException("Escribí cómo se resolvió la alerta.");
		}
		// Conditional update: of two concurrent closes only the first is kept (finding 022-01).
		if (alerts.closeIfNotClosed(id, request.performedBy(), LocalDateTime.now(clock), closingNote) == 0) {
			throw new AlertConflictException("La alerta ya está cerrada.");
		}
		return toResponse(find(id));
	}

	private CalfAlert find(UUID id) {
		return alerts.findById(id).orElseThrow(() -> new AlertNotFoundException("No existe la alerta."));
	}

	private void requireNotClosed(CalfAlert alert) {
		if (alert.getStatus() == AlertStatus.CERRADA) {
			throw new AlertConflictException("La alerta ya está cerrada.");
		}
	}

	private CalfStatus statusOf(Area area) {
		return area == Area.GUACHERA ? CalfStatus.EN_GUACHERA : CalfStatus.EN_RECRIA;
	}

	private String blankToNull(String value) {
		return value == null || value.isBlank() ? null : value.trim();
	}

	private AlertResponse toResponse(CalfAlert a) {
		return new AlertResponse(a.getId(), a.getArea(), a.getCalfId(), a.getCaravana(), a.getSenasaId(),
				List.copyOf(a.getSymptoms().stream().sorted().toList()), a.getNote(), a.getStatus(), a.getReportedBy(),
				a.getReportedAt(), a.getSeenBy(), a.getSeenAt(), a.getClosedBy(), a.getClosedAt(),
				a.getClosingNote());
	}
}
