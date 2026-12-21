package com.databovis.gbovi.recria.internal;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.recria.internal.RecriaDtos.DietChangeResponse;
import com.databovis.gbovi.recria.internal.RecriaDtos.DietRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.DietResponse;
import com.databovis.gbovi.recria.internal.RecriaDtos.DietSummary;
import com.databovis.gbovi.recria.internal.RecriaDtos.PenDietRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.PenMoveResponse;
import com.databovis.gbovi.recria.internal.RecriaDtos.PenResponse;
import com.databovis.gbovi.recria.internal.RecriaDtos.ReadingRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.ReadingResponse;
import com.databovis.gbovi.recria.internal.RecriaExceptions.CalfNotFound;
import com.databovis.gbovi.recria.internal.RecriaExceptions.DietNotFound;
import com.databovis.gbovi.recria.internal.RecriaExceptions.InvalidPenRequestException;
import com.databovis.gbovi.recria.internal.RecriaExceptions.PenNotFound;
import com.databovis.gbovi.recria.internal.RecriaExceptions.RecriaConflictException;

/** Pens, diets, feed-bunk readings and pen moves of recría (feature 021). */
@Service
@Transactional
class PenService {

	private static final String VET_ONLY = "Solo el veterinario de Recría puede hacer esto.";

	private static final String STAFF_ONLY = "Solo el personal de Recría puede registrar lecturas.";

	private final PenRepository pens;

	private final DietRepository diets;

	private final PenDietChangeRepository dietChanges;

	private final FeedReadingRepository readings;

	private final PenMoveRepository moves;

	private final RecriaStayRepository stays;

	private final AnimalsPort animals;

	private final RecriaAccess access;

	private final Clock clock;

	PenService(PenRepository pens, DietRepository diets, PenDietChangeRepository dietChanges,
			FeedReadingRepository readings, PenMoveRepository moves, RecriaStayRepository stays, AnimalsPort animals,
			RecriaAccess access, Clock clock) {
		this.pens = pens;
		this.diets = diets;
		this.dietChanges = dietChanges;
		this.readings = readings;
		this.moves = moves;
		this.stays = stays;
		this.animals = animals;
		this.access = access;
		this.clock = clock;
	}

	@Transactional(readOnly = true)
	List<PenResponse> listPens() {
		Map<UUID, Long> counts = new HashMap<>();
		stays.countOpenByPen().forEach(row -> counts.put((UUID) row[0], (Long) row[1]));
		Map<UUID, Diet> dietById = diets.findAll().stream().collect(Collectors.toMap(Diet::getId, Function.identity()));
		return pens.findAllByOrderByNumberAsc().stream()
				.map(pen -> toResponse(pen, counts.getOrDefault(pen.getId(), 0L), dietById.get(pen.getDietId())))
				.toList();
	}

	@Transactional(readOnly = true)
	List<DietResponse> listDiets() {
		return diets.findAllByOrderByNameAsc().stream().map(PenService::toResponse).toList();
	}

	DietResponse createDiet(DietRequest request) {
		String by = request.performedBy().trim();
		access.requireVet(by, VET_ONLY);
		Diet saved = diets.save(
				new Diet(request.name().trim(), request.kgPerAnimalPerDay(), by, LocalDateTime.now(clock)));
		return toResponse(saved);
	}

	PenResponse assignDiet(UUID penId, PenDietRequest request) {
		String by = request.performedBy().trim();
		access.requireVet(by, VET_ONLY);
		Pen pen = requirePen(penId);
		Diet diet = diets.findById(request.dietId()).orElseThrow(DietNotFound::new);
		Diet previous = pen.getDietId() == null ? null : diets.findById(pen.getDietId()).orElse(null);
		String reason = request.reason() == null || request.reason().isBlank() ? null : request.reason().trim();
		if (pen.getDietId() != null && reason == null) {
			throw new InvalidPenRequestException("Indicá el motivo del cambio.");
		}
		dietChanges.save(new PenDietChange(pen.getId(), previous == null ? null : previous.getName(),
				pen.getKgPerAnimalPerDay(), diet.getName(), request.kgPerAnimalPerDay(), reason, by,
				LocalDateTime.now(clock)));
		pen.assignDiet(diet.getId(), request.kgPerAnimalPerDay());
		return toResponse(pens.save(pen), stays.countByPenIdAndExitedAtIsNull(pen.getId()), diet);
	}

	@Transactional(readOnly = true)
	List<DietChangeResponse> dietChanges(UUID penId) {
		requirePen(penId);
		return dietChanges.findByPenIdOrderByChangedAtDescIdDesc(penId).stream()
				.map(c -> new DietChangeResponse(c.getId(), c.getPenId(), c.getFromDietName(), c.getFromKg(),
						c.getToDietName(), c.getToKg(), c.getReason(), c.getChangedBy(), c.getChangedAt()))
				.toList();
	}

	ReadingResponse addReading(UUID penId, ReadingRequest request) {
		String by = request.performedBy().trim();
		access.requireStaff(by, STAFF_ONLY);
		requirePen(penId);
		String note = request.note() == null || request.note().isBlank() ? null : request.note().trim();
		return toResponse(readings.save(new FeedReading(penId, request.score(), note, by, LocalDateTime.now(clock))));
	}

	@Transactional(readOnly = true)
	List<ReadingResponse> readings(UUID penId) {
		requirePen(penId);
		return readings.findByPenIdOrderByRecordedAtDescIdDesc(penId).stream().map(PenService::toResponse).toList();
	}

	/** R-03: moves a calf in recría to another pen and records the move. */
	UUID moveCalf(UUID calfId, UUID penId, String performedBy) {
		String by = performedBy.trim();
		access.requireVet(by, VET_ONLY);
		Pen target = requirePen(penId);
		CalfSummary calf = animals.findById(calfId).orElseThrow(() -> new CalfNotFound(calfId));
		RecriaStay stay = stays.findByCalfId(calfId).filter(RecriaStay::isOpen).orElse(null);
		if (calf.status() != CalfStatus.EN_RECRIA || stay == null) {
			throw new RecriaConflictException("Solo un ternero en Recría puede moverse de corral.");
		}
		if (target.getId().equals(stay.getPenId())) {
			throw new InvalidPenRequestException("El animal ya está en ese corral.");
		}
		moves.save(new PenMove(calfId, stay.getPenId(), target.getId(), by, LocalDateTime.now(clock)));
		stay.moveTo(target.getId());
		stays.save(stay);
		return target.getId();
	}

	@Transactional(readOnly = true)
	List<PenMoveResponse> movesOf(UUID calfId) {
		animals.findById(calfId).orElseThrow(() -> new CalfNotFound(calfId));
		Map<UUID, Integer> numbers = numbersById();
		return moves.findByCalfIdOrderByMovedAtDescIdDesc(calfId).stream()
				.map(m -> new PenMoveResponse(m.getId(), m.getCalfId(),
						m.getFromPenId() == null ? null : numbers.get(m.getFromPenId()), numbers.get(m.getToPenId()),
						m.getMovedBy(), m.getMovedAt()))
				.toList();
	}

	/** Pen that must exist for an admission; fails with 404 before the calf is touched. */
	Pen requirePen(UUID penId) {
		return pens.findById(penId).orElseThrow(PenNotFound::new);
	}

	/** The first move of a calf: from nowhere to its admission pen. */
	void recordFirstMove(UUID calfId, UUID penId, String by, LocalDateTime at) {
		moves.save(new PenMove(calfId, null, penId, by, at));
	}

	Map<UUID, Integer> numbersById() {
		return pens.findAll().stream().collect(Collectors.toMap(Pen::getId, Pen::getNumber));
	}

	private PenResponse toResponse(Pen pen, long animalsInPen, Diet diet) {
		BigDecimal kg = pen.getKgPerAnimalPerDay();
		BigDecimal ration = kg == null ? BigDecimal.ZERO : kg.multiply(BigDecimal.valueOf(animalsInPen));
		ReadingResponse last = readings.findFirstByPenIdOrderByRecordedAtDescIdDesc(pen.getId())
				.map(PenService::toResponse).orElse(null);
		return new PenResponse(pen.getId(), pen.getNumber(), pen.getName(), pen.getLocation(),
				diet == null ? null : new DietSummary(diet.getId(), diet.getName()), kg, animalsInPen, ration, last);
	}

	private static DietResponse toResponse(Diet diet) {
		return new DietResponse(diet.getId(), diet.getName(), diet.getKgPerAnimalPerDay());
	}

	private static ReadingResponse toResponse(FeedReading r) {
		return new ReadingResponse(r.getId(), r.getPenId(), r.getScore(), r.getNote(), r.getRecordedBy(),
				r.getRecordedAt());
	}
}
