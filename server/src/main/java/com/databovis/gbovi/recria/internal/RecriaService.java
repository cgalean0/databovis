package com.databovis.gbovi.recria.internal;

import org.springframework.context.event.EventListener;
import com.databovis.gbovi.animals.CalfDied;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.recria.CalfLeftRecria;
import com.databovis.gbovi.recria.internal.RecriaDtos.RecriaCalfResponse;
import com.databovis.gbovi.recria.internal.RecriaDtos.WeighingRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.WeighingResponse;
import com.databovis.gbovi.recria.internal.RecriaExceptions.CalfNotFound;
import com.databovis.gbovi.recria.internal.RecriaExceptions.InvalidWeighingDateException;
import com.databovis.gbovi.recria.internal.RecriaExceptions.RecriaConflictException;
import com.databovis.gbovi.recria.ExitDestination;

/**
 * Recría use cases. State transitions stay in the animals core (reached through
 * {@link AnimalsPort}); this module owns the stage data: stays and weighings.
 */
@Service
@Transactional
class RecriaService {

	private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");

	private static final String WEIGH_FORBIDDEN = "Solo el personal de Recría puede registrar pesajes.";

	private final AnimalsPort animals;

	private final RecriaAccess access;

	private final PenService penService;

	private final RecriaStayRepository stays;

	private final WeighingRepository weighings;

	private final ApplicationEventPublisher events;

	private final Clock clock;

	RecriaService(AnimalsPort animals, RecriaAccess access, PenService penService, RecriaStayRepository stays, WeighingRepository weighings,
			ApplicationEventPublisher events, Clock clock) {
		this.animals = animals;
		this.access = access;
		this.penService = penService;
		this.stays = stays;
		this.weighings = weighings;
		this.events = events;
		this.clock = clock;
	}

	@Transactional(readOnly = true)
	List<CalfSummary> readyToAdmit() {
		return animals.list(CalfStatus.EGRESADO_TRANSICION, null);
	}

	CalfResponse admit(UUID id, UUID penId, String performedBy) {
		Pen pen = penService.requirePen(penId);
		LocalDateTime now = LocalDateTime.now(clock);
		CalfResponse calf = animals.admitToRecria(id, performedBy, now);
		stays.save(new RecriaStay(id, now, performedBy.trim(), pen.getId()));
		penService.recordFirstMove(id, pen.getId(), performedBy.trim(), now);
		return calf;
	}

	@Transactional(readOnly = true)
	List<RecriaCalfResponse> inRecria() {
		List<CalfSummary> calves = animals.list(CalfStatus.EN_RECRIA, null);
		List<UUID> ids = calves.stream().map(CalfSummary::id).toList();
		Map<UUID, RecriaStay> stayByCalf = stays.findByCalfIdIn(ids).stream()
				.collect(Collectors.toMap(RecriaStay::getCalfId, s -> s));
		Map<UUID, List<Weighing>> byCalf = new HashMap<>();
		weighings.findByCalfIdInOrderByCalfIdAscWeighedOnAsc(ids)
				.forEach(w -> byCalf.computeIfAbsent(w.getCalfId(), k -> new ArrayList<>()).add(w));
		Map<UUID, Integer> penNumbers = penService.numbersById();
		return calves.stream().map(calf -> toRecriaCalf(calf, stayByCalf.get(calf.id()), penNumbers,
				byCalf.getOrDefault(calf.id(), List.of()))).toList();
	}

	RecriaCalfResponse move(UUID id, UUID penId, String performedBy) {
		penService.moveCalf(id, penId, performedBy);
		return inRecria().stream().filter(c -> c.id().equals(id)).findFirst().orElseThrow(() -> new CalfNotFound(id));
	}

	WeighingResponse weigh(UUID id, WeighingRequest request) {
		String by = request.performedBy().trim();
		access.requireStaff(by, WEIGH_FORBIDDEN);
		CalfSummary calf = animals.findById(id).orElseThrow(() -> new CalfNotFound(id));
		if (calf.status() != CalfStatus.EN_RECRIA) {
			throw new RecriaConflictException("Solo un ternero en Recría puede pesarse.");
		}
		LocalDateTime now = LocalDateTime.now(clock);
		if (request.weighedOn().isAfter(now.toLocalDate())) {
			throw new InvalidWeighingDateException("La fecha del pesaje no puede ser futura.");
		}
		Weighing last = weighings.findFirstByCalfIdOrderByWeighedOnDesc(id).orElse(null);
		if (last != null && !request.weighedOn().isAfter(last.getWeighedOn())) {
			throw new RecriaConflictException(
					"El pesaje debe ser posterior al último (" + last.getWeighedOn().format(DATE) + ").");
		}
		Weighing saved = weighings.save(new Weighing(id, request.weighedOn(), request.weightKg(), by, now));
		BigDecimal gain = last == null ? null
				: DailyGain.between(last.getWeightKg(), last.getWeighedOn(), saved.getWeightKg(), saved.getWeighedOn());
		return toResponse(saved, gain);
	}

	@Transactional(readOnly = true)
	List<WeighingResponse> history(UUID id) {
		animals.findById(id).orElseThrow(() -> new CalfNotFound(id));
		List<WeighingResponse> result = new ArrayList<>();
		Weighing previous = null;
		for (Weighing current : weighings.findByCalfIdOrderByWeighedOnAsc(id)) {
			result.add(toResponse(current, gainOf(previous, current)));
			previous = current;
		}
		return result;
	}

	CalfResponse die(UUID id, DeathRequest request) {
		// The stay is closed by the CalfDied listener, for every route.
		return animals.die(id, request);
	}

	/** A death, through any route, ends the stay like an exit without destination (finding 021-01). */
	@EventListener
	void onCalfDied(CalfDied event) {
		stays.findByCalfId(event.calfId()).filter(stay -> stay.isOpen()).ifPresent(stay -> {
			stay.close(event.at(), event.performedBy(), null);
			stays.saveAndFlush(stay);
		});
	}

	CalfResponse exit(UUID id, ExitDestination destination, String performedBy) {
		LocalDateTime now = LocalDateTime.now(clock);
		CalfResponse calf = animals.exitRecria(id, performedBy, destination.label(), now);
		stays.findByCalfId(id).ifPresent(stay -> stay.close(now, performedBy.trim(), destination));
		events.publishEvent(new CalfLeftRecria(calf.id(), calf.senasaId(), destination, performedBy.trim(), now));
		return calf;
	}

	private RecriaCalfResponse toRecriaCalf(CalfSummary calf, RecriaStay stay, Map<UUID, Integer> penNumbers,
			List<Weighing> history) {
		Weighing last = history.isEmpty() ? null : history.get(history.size() - 1);
		Weighing before = history.size() < 2 ? null : history.get(history.size() - 2);
		LocalDate lastOn = last == null ? null : last.getWeighedOn();
		UUID penId = stay == null ? null : stay.getPenId();
		return new RecriaCalfResponse(calf.id(), calf.senasaId(), calf.caravana(), calf.sex(), calf.status(),
				calf.birthDateTime(), stay == null ? null : stay.getAdmittedAt(),
				last == null ? null : last.getWeightKg(), lastOn, gainOf(before, last), penId,
				penId == null ? null : penNumbers.get(penId));
	}

	private static BigDecimal gainOf(Weighing previous, Weighing current) {
		if (previous == null || current == null) {
			return null;
		}
		return DailyGain.between(previous.getWeightKg(), previous.getWeighedOn(), current.getWeightKg(),
				current.getWeighedOn());
	}

	private static WeighingResponse toResponse(Weighing w, BigDecimal gain) {
		return new WeighingResponse(w.getId(), w.getCalfId(), w.getWeighedOn(), w.getWeightKg(), gain,
				w.getRecordedBy(), w.getRecordedAt());
	}
}
