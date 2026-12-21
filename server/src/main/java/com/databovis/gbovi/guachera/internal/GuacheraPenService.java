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
		pens.findByNameKey(GuacheraPen.nameKey(request.name())).ifPresent(existing -> {
			throw new PenConflictException("Ya existe un corral llamado «" + existing.getName() + "».");
		});
		GuacheraPen pen = pens.save(new GuacheraPen(request.kind(), request.name(), by, LocalDateTime.now(clock)));
		return toResponse(pen, List.of());
	}

	/**
	 * Fix: several calves into one pen in one step. All or none: the room is checked first, and
	 * a calf that cannot go rolls the whole step back, its number leading the message.
	 */
	PenResponse assignMany(UUID penId, List<UUID> calfIds, String performedBy) {
		String by = performedBy.trim();
		access.requireVet(by);
		GuacheraPen pen = pens.findById(penId).orElseThrow(() -> new PenNotFoundException("No existe el corral."));
		List<UUID> ids = calfIds.stream().distinct().toList();
		// Everything is checked before the first write, so a rejected step changes nothing.
		for (UUID id : ids) {
			CalfSummary calf = calfOrThrow(id);
			String problem = problemWith(calf, pen);
			if (problem != null) {
				throw new PenConflictException(label(calf) + ": " + problem);
			}
		}
		long room = GuacheraPen.CAPACITY - members.countByPenId(penId);
		if (ids.size() > room) {
			throw new PenConflictException(room <= 0 ? "El corral ya tiene " + GuacheraPen.CAPACITY + " animales."
					: "El corral tiene lugar para " + room + (room == 1 ? " animal más." : " animales más."));
		}
		ids.forEach(id -> place(id, penId, by));
		members.flush();
		return toResponse(pen, members.findByPenIdOrderByJoinedAtAsc(penId).stream()
				.map(GuacheraPenMember::getCalfId).toList());
	}

	private static String label(CalfSummary calf) {
		return calf.caravana() != null && !calf.caravana().isBlank() ? calf.caravana() : calf.senasaId();
	}

	/** S2: puts a guachera calf in a pen, or moves it from the one it is in, and records the move. */
	PenResponse assign(UUID calfId, UUID penId, String performedBy) {
		String by = performedBy.trim();
		access.requireVet(by);
		GuacheraPen pen = pens.findById(penId).orElseThrow(() -> new PenNotFoundException("No existe el corral."));
		String problem = problemWith(calfOrThrow(calfId), pen);
		if (problem != null) {
			throw new PenConflictException(problem);
		}
		if (members.countByPenId(penId) >= GuacheraPen.CAPACITY) {
			throw new PenConflictException("El corral ya tiene " + GuacheraPen.CAPACITY + " animales.");
		}
		place(calfId, penId, by);
		members.flush();
		return toResponse(pen, members.findByPenIdOrderByJoinedAtAsc(penId).stream()
				.map(GuacheraPenMember::getCalfId).toList());
	}

	private CalfSummary calfOrThrow(UUID calfId) {
		return animals.findById(calfId)
				.orElseThrow(() -> new PenNotFoundException("No existe un ternero con id " + calfId + "."));
	}

	/** Why the calf cannot go into the pen, or null when it can (room is checked apart). */
	private String problemWith(CalfSummary calf, GuacheraPen pen) {
		if (calf.status() != CalfStatus.EN_GUACHERA) {
			return "El ternero no está en Guachera.";
		}
		if (!pen.getKind().accepts(calf.sex())) {
			return pen.getKind().wrongSexMessage();
		}
		if (members.findById(calf.id()).map(m -> m.getPenId().equals(pen.getId())).orElse(false)) {
			return "El ternero ya está en ese corral.";
		}
		return null;
	}

	/** Puts the calf in the pen, or moves it from its pen, and records the move. */
	private void place(UUID calfId, UUID penId, String by) {
		GuacheraPenMember member = members.findById(calfId).orElse(null);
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
