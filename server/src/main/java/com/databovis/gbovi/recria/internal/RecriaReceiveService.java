package com.databovis.gbovi.recria.internal;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.recria.internal.RecriaExceptions.CalfNotFound;
import com.databovis.gbovi.recria.internal.RecriaExceptions.InvalidPenRequestException;
import com.databovis.gbovi.recria.internal.RecriaExceptions.RecriaConflictException;

/**
 * Recría receives what guachera sent (spec 024 S5): grouped by transfer group,
 * it accepts calves into one pen and rejects others with a reason; rejected
 * calves go back to guachera. All or nothing: any invalid calf stops the whole
 * reception before a calf moves.
 */
@Service
@Transactional
class RecriaReceiveService {

	static final String RECEIVE_FORBIDDEN = "Solo el personal de Recría puede recibir animales.";

	record ArrivalGroup(UUID groupId, String sentBy, LocalDateTime sentAt, List<CalfSummary> calves) {
	}

	record Rejection(UUID calfId, String reason) {
	}

	record ReceiveResult(int admitted, int rejected) {
	}

	private final AnimalsPort animals;

	private final RecriaArrivalRepository arrivals;

	private final RecriaService recria;

	private final RecriaAccess access;

	RecriaReceiveService(AnimalsPort animals, RecriaArrivalRepository arrivals, RecriaService recria,
			RecriaAccess access) {
		this.animals = animals;
		this.arrivals = arrivals;
		this.recria = recria;
		this.access = access;
	}

	/** Calves ready for recría, by the transfer group they came in; those that came alone go together. */
	@Transactional(readOnly = true)
	List<ArrivalGroup> groups() {
		List<CalfSummary> ready = animals.list(CalfStatus.EGRESADO_TRANSICION, null);
		Map<UUID, RecriaArrival> byCalf = arrivals.findAllById(ready.stream().map(CalfSummary::id).toList()).stream()
				.collect(Collectors.toMap(RecriaArrival::getCalfId, Function.identity()));
		Map<Optional<UUID>, List<CalfSummary>> grouped = new LinkedHashMap<>();
		for (CalfSummary calf : ready) {
			RecriaArrival arrival = byCalf.get(calf.id());
			grouped.computeIfAbsent(Optional.ofNullable(arrival == null ? null : arrival.getTransferGroupId()),
					k -> new ArrayList<>()).add(calf);
		}
		return grouped.entrySet().stream().map(entry -> {
			RecriaArrival first = entry.getValue().stream().map(c -> byCalf.get(c.id())).filter(Objects::nonNull)
					.findFirst().orElse(null);
			return new ArrivalGroup(entry.getKey().orElse(null), first == null ? null : first.getSentBy(),
					first == null ? null : first.getSentAt(), entry.getValue());
		}).sorted(Comparator.comparing(ArrivalGroup::sentAt, Comparator.nullsLast(Comparator.reverseOrder())))
				.toList();
	}

	ReceiveResult receive(UUID penId, List<UUID> accepted, List<Rejection> rejected, String performedBy) {
		String by = performedBy.trim();
		access.requireStaff(by, RECEIVE_FORBIDDEN);
		List<UUID> acceptedIds = accepted == null ? List.of() : accepted.stream().distinct().toList();
		List<Rejection> rejections = rejected == null ? List.of() : rejected;
		if (acceptedIds.isEmpty() && rejections.isEmpty()) {
			throw new InvalidPenRequestException("Elegí al menos un animal.");
		}
		for (Rejection r : rejections) {
			if (r.reason() == null || r.reason().isBlank()) {
				throw new InvalidPenRequestException("Indicá el motivo del rechazo de " + label(calf(r.calfId())) + ".");
			}
		}
		if (!acceptedIds.isEmpty() && penId == null) {
			throw new InvalidPenRequestException("Elegí el corral del animal.");
		}
		List<UUID> all = new ArrayList<>(acceptedIds);
		rejections.forEach(r -> all.add(r.calfId()));
		for (UUID id : all) {
			CalfSummary calf = calf(id);
			if (calf.status() != CalfStatus.EGRESADO_TRANSICION) {
				throw new RecriaConflictException(label(calf) + ": el ternero no está listo para ingresar a Recría.");
			}
		}
		for (UUID id : acceptedIds) {
			recria.admit(id, penId, by);
		}
		for (Rejection r : rejections) {
			animals.returnToGuachera(r.calfId(), r.reason().trim(), by);
		}
		arrivals.deleteAllById(all);
		return new ReceiveResult(acceptedIds.size(), rejections.size());
	}

	private CalfSummary calf(UUID id) {
		return animals.findById(id).orElseThrow(() -> new CalfNotFound(id));
	}

	private static String label(CalfSummary calf) {
		return calf.caravana() != null && !calf.caravana().isBlank() ? calf.caravana() : calf.senasaId();
	}
}
