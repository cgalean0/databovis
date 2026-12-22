package com.databovis.gbovi.guachera.internal;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.guachera.internal.GuacheraImmunityDtos.ImmunityRequest;
import com.databovis.gbovi.guachera.internal.GuacheraImmunityDtos.ImmunityResponse;
import com.databovis.gbovi.guachera.internal.GuacheraPenExceptions.GroupEventInvalidException;

/**
 * Passive immunity transfer per calf (feature 027): the guachera vet records the
 * serum Brix. The colostrum Brix is not repeated here, it is the one the partero
 * recorded at birth. The level (excellent, good, fair, poor) is derived by the client.
 */
@Service
@Transactional
class GuacheraImmunityService {

	private static final BigDecimal MAX_SERUM_BRIX = BigDecimal.valueOf(20);

	private final GuacheraImmunityRepository records;

	private final AnimalsPort animals;

	private final GuacheraAccess access;

	private final Clock clock;

	GuacheraImmunityService(GuacheraImmunityRepository records, AnimalsPort animals, GuacheraAccess access,
			Clock clock) {
		this.records = records;
		this.animals = animals;
		this.access = access;
		this.clock = clock;
	}

	@Transactional(readOnly = true)
	List<ImmunityResponse> list() {
		return records.findAllByOrderByMeasuredAtAsc().stream().map(GuacheraImmunityService::toResponse).toList();
	}

	/** Upsert: one record per calf, recording again replaces it. */
	ImmunityResponse record(UUID calfId, ImmunityRequest request) {
		String by = request.performedBy().trim();
		access.requireVet(by);
		BigDecimal brix = request.serumBrix();
		if (brix == null || brix.signum() < 0 || brix.compareTo(MAX_SERUM_BRIX) > 0) {
			throw new GroupEventInvalidException("El Brix sérico debe estar entre 0 y 20.");
		}
		if (brix.stripTrailingZeros().scale() > 1) {
			throw new GroupEventInvalidException("El Brix sérico admite un decimal como máximo.");
		}
		LocalDateTime measuredAt = request.measuredAt();
		if (measuredAt == null) {
			throw new GroupEventInvalidException("La fecha y hora de la medición son obligatorias.");
		}
		CalfSummary calf = animals.findById(calfId).filter(c -> c.status() == CalfStatus.EN_GUACHERA)
				.orElseThrow(() -> new GroupEventInvalidException("El ternero no está en Guachera."));
		LocalDateTime now = LocalDateTime.now(clock);
		if (measuredAt.isAfter(now)) {
			throw new GroupEventInvalidException("La medición no puede ser posterior a ahora.");
		}
		if (measuredAt.isBefore(calf.birthDateTime())) {
			throw new GroupEventInvalidException("La medición no puede ser anterior al nacimiento.");
		}
		GuacheraImmunityRecord current = records.findById(calfId).orElse(null);
		if (current == null) {
			current = records.save(new GuacheraImmunityRecord(calfId, brix, measuredAt, by, now));
		} else {
			current.change(brix, measuredAt, by, now);
		}
		return toResponse(current);
	}

	private static ImmunityResponse toResponse(GuacheraImmunityRecord r) {
		return new ImmunityResponse(r.getCalfId(), r.getSerumBrix(), r.getMeasuredAt(), r.getRecordedBy(),
				r.getRecordedAt());
	}
}
