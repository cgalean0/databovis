package com.databovis.gbovi.guachera.internal;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.guachera.internal.GuacheraMilkDtos.DelayResponse;
import com.databovis.gbovi.guachera.internal.GuacheraMilkDtos.MilkRecordRequest;
import com.databovis.gbovi.guachera.internal.GuacheraMilkDtos.MilkRecordResponse;
import com.databovis.gbovi.guachera.internal.GuacheraPenExceptions.GroupEventInvalidException;

/**
 * Feeding delays per calf and the daily milk records (spec 024 S9). Everything is
 * validated before anything is written.
 */
@Service
@Transactional
class GuacheraFeedingService {

	private static final BigDecimal MAX_TEMPERATURE = BigDecimal.valueOf(80);

	private static final BigDecimal MAX_BRIX = BigDecimal.valueOf(40);

	private final GuacheraFeedingDelayRepository delays;

	private final GuacheraMilkRecordRepository records;

	private final AnimalsPort animals;

	private final GuacheraAccess access;

	private final Clock clock;

	GuacheraFeedingService(GuacheraFeedingDelayRepository delays, GuacheraMilkRecordRepository records,
			AnimalsPort animals, GuacheraAccess access, Clock clock) {
		this.delays = delays;
		this.records = records;
		this.animals = animals;
		this.access = access;
		this.clock = clock;
	}

	@Transactional(readOnly = true)
	List<DelayResponse> listDelays() {
		return delays.findAllByOrderBySetAtAsc().stream().map(d -> new DelayResponse(d.getCalfId(), d.getWeeks()))
				.toList();
	}

	/** Sets the delay of a guachera calf; 0 weeks removes it. */
	DelayResponse setDelay(UUID calfId, Integer weeks, String performedBy) {
		String by = performedBy.trim();
		access.requireVet(by);
		if (weeks == null || weeks < 0 || weeks > 3) {
			throw new GroupEventInvalidException("El atraso debe ser de 0 a 3 semanas.");
		}
		boolean inGuachera = animals.findById(calfId).map(c -> c.status() == CalfStatus.EN_GUACHERA).orElse(false);
		if (!inGuachera) {
			throw new GroupEventInvalidException("El ternero no está en Guachera.");
		}
		GuacheraFeedingDelay current = delays.findById(calfId).orElse(null);
		if (weeks == 0) {
			if (current != null) {
				delays.delete(current);
			}
			return new DelayResponse(calfId, 0);
		}
		LocalDateTime now = LocalDateTime.now(clock);
		if (current == null) {
			delays.save(new GuacheraFeedingDelay(calfId, weeks, by, now));
		} else {
			current.change(weeks, by, now);
		}
		return new DelayResponse(calfId, weeks);
	}

	/** Called when the calf exits or dies. */
	void clearDelay(UUID calfId) {
		delays.findById(calfId).ifPresent(delays::delete);
	}

	@Transactional(readOnly = true)
	List<MilkRecordResponse> listMilkRecords(LocalDate date) {
		return records.findByDateOrderByTomaAsc(date).stream().map(GuacheraFeedingService::toResponse).toList();
	}

	/** Upsert: one record per date and toma. */
	MilkRecordResponse recordMilk(LocalDate date, Toma toma, MilkRecordRequest request) {
		String by = request.performedBy().trim();
		access.requireVet(by);
		if (date.isAfter(LocalDate.now(clock))) {
			throw new GroupEventInvalidException("La fecha no puede ser posterior a hoy.");
		}
		if (outside(request.temperature(), MAX_TEMPERATURE)) {
			throw new GroupEventInvalidException("La temperatura debe estar entre 0 y 80 °C.");
		}
		if (outside(request.brix(), MAX_BRIX)) {
			throw new GroupEventInvalidException("El Brix debe estar entre 0 y 40.");
		}
		LocalTime time = request.time();
		if (time == null) {
			throw new GroupEventInvalidException("Indicá la hora.");
		}
		LocalDateTime now = LocalDateTime.now(clock);
		GuacheraMilkRecord record = records.findByDateAndToma(date, toma).orElse(null);
		if (record == null) {
			record = records.save(new GuacheraMilkRecord(date, toma, request.temperature(), time, request.brix(), by, now));
		} else {
			record.record(request.temperature(), time, request.brix(), by, now);
		}
		records.flush();
		return toResponse(record);
	}

	private static boolean outside(BigDecimal value, BigDecimal max) {
		return value == null || value.signum() < 0 || value.compareTo(max) > 0;
	}

	private static MilkRecordResponse toResponse(GuacheraMilkRecord r) {
		return new MilkRecordResponse(r.getDate(), r.getToma(), r.getTemperature(), r.getTime(), r.getBrix(),
				r.getRecordedBy(), r.getRecordedAt());
	}
}
