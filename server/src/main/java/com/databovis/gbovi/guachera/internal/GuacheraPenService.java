package com.databovis.gbovi.guachera.internal;

import org.springframework.context.event.EventListener;
import com.databovis.gbovi.animals.CalfDied;
import com.databovis.gbovi.animals.CalfExitedGuachera;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.guachera.internal.GuacheraPenDtos.PenMoveResponse;
import com.databovis.gbovi.guachera.internal.GuacheraPenDtos.PenRequest;
import com.databovis.gbovi.guachera.internal.GuacheraPenDtos.PenResponse;
import com.databovis.gbovi.guachera.internal.GuacheraPenExceptions.PenConflictException;
import com.databovis.gbovi.guachera.internal.GuacheraPenExceptions.PenNotFoundException;

/** Guachera pens created by the vet, their animals and pen moves (spec 024 S1-S2). */
@Service
@Transactional
class GuacheraPenService {

	private final GuacheraPenRepository pens;

	private final GuacheraPenMemberRepository members;

	private final GuacheraPenMoveRepository moves;

	private final AnimalsPort animals;

	private final GuacheraAccess access;

	private final Clock clock;

	private final GuacheraReturnService returns;

	private final GuacheraFeedingService feeding;

	GuacheraPenService(GuacheraPenRepository pens, GuacheraPenMemberRepository members,
			GuacheraPenMoveRepository moves, AnimalsPort animals, GuacheraAccess access, Clock clock,
			GuacheraReturnService returns, GuacheraFeedingService feeding) {
		this.returns = returns;
		this.feeding = feeding;
		this.pens = pens;
		this.members = members;
		this.moves = moves;
		this.animals = animals;
		this.access = access;
		this.clock = clock;
	}

	@Transactional(readOnly = true)
	List<PenResponse> list() {
		Map<UUID, List<UUID>> byPen = members.findAll().stream()
				.sorted((a, b) -> a.getJoinedAt().compareTo(b.getJoinedAt()))
				.collect(Collectors.groupingBy(GuacheraPenMember::getPenId,
						Collectors.mapping(GuacheraPenMember::getCalfId, Collectors.toList())));
		return pens.findAllByOrderByCreatedAtAscNameAsc().stream()
				.map(pen -> toResponse(pen, byPen.getOrDefault(pen.getId(), List.of()))).toList();
	}

	PenResponse create(PenRequest request) {
		String by = request.performedBy().trim();
		access.requireVet(by);
		GuacheraPen pen = pens.save(new GuacheraPen(request.kind(), request.name().trim(), by, LocalDateTime.now(clock)));
		return toResponse(pen, List.of());
	}

	/** S2: puts a guachera calf in a pen, or moves it from the one it is in, and records the move. */
	PenResponse assign(UUID calfId, UUID penId, String performedBy) {
		String by = performedBy.trim();
		access.requireVet(by);
		GuacheraPen pen = pens.findById(penId).orElseThrow(() -> new PenNotFoundException("No existe el corral."));
		CalfSummary calf = animals.findById(calfId)
				.orElseThrow(() -> new PenNotFoundException("No existe un ternero con id " + calfId + "."));
		if (calf.status() != CalfStatus.EN_GUACHERA) {
			throw new PenConflictException("El ternero no está en Guachera.");
		}
		if (!pen.getKind().accepts(calf.sex())) {
			throw new PenConflictException(pen.getKind().wrongSexMessage());
		}
		GuacheraPenMember member = members.findById(calfId).orElse(null);
		if (member != null && member.getPenId().equals(penId)) {
			throw new PenConflictException("El ternero ya está en ese corral.");
		}
		if (members.countByPenId(penId) >= GuacheraPen.CAPACITY) {
			throw new PenConflictException("El corral ya tiene " + GuacheraPen.CAPACITY + " animales.");
		}
		LocalDateTime now = LocalDateTime.now(clock);
		UUID from = member == null ? null : member.getPenId();
		if (member == null) {
			members.save(new GuacheraPenMember(calfId, penId, by, now));
		} else {
			member.moveTo(penId, by, now);
		}
		moves.save(new GuacheraPenMove(calfId, from, penId, by, now));
		// S5: putting a returned calf in a pen is the vet's decision on it.
		returns.clear(calfId);
		members.flush();
		return toResponse(pen, members.findByPenIdOrderByJoinedAtAsc(penId).stream()
				.map(GuacheraPenMember::getCalfId).toList());
	}

	@Transactional(readOnly = true)
	List<PenMoveResponse> moves(UUID calfId) {
		Map<UUID, String> names = pens.findAll().stream()
				.collect(Collectors.toMap(GuacheraPen::getId, GuacheraPen::getName, (a, b) -> a));
		return moves.findByCalfIdOrderByMovedAtDescIdDesc(calfId).stream()
				.map(m -> new PenMoveResponse(m.getId(), m.getCalfId(), m.getFromPenId(),
						m.getFromPenId() == null ? null : names.get(m.getFromPenId()), m.getToPenId(),
						names.get(m.getToPenId()), m.getMovedBy(), m.getMovedAt()))
				.toList();
	}

	@EventListener
	void onCalfDied(CalfDied event) {
		release(event.calfId());
	}

	@EventListener
	void onCalfExitedGuachera(CalfExitedGuachera event) {
		release(event.calfId());
	}

	/** S2: a calf that leaves guachera (exit or death, any route) leaves its pen; the move log stays. */
	void release(UUID calfId) {
		members.findById(calfId).ifPresent(members::delete);
		returns.clear(calfId);
		feeding.clearDelay(calfId);
	}

	private static PenResponse toResponse(GuacheraPen pen, List<UUID> calfIds) {
		return new PenResponse(pen.getId(), pen.getKind(), pen.getName(), GuacheraPen.CAPACITY, calfIds.size(),
				calfIds, pen.getCreatedBy(), pen.getCreatedAt());
	}
}
