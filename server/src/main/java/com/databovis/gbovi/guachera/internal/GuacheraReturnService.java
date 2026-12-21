package com.databovis.gbovi.guachera.internal;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfReturnedToGuachera;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.guachera.internal.GuacheraPenExceptions.PenNotFoundException;

/**
 * Calves recría rejected (spec 024 S5): back in guachera with the reason, listed
 * for the guachera vet until it decides (puts the calf in a pen, or takes it off
 * the list). An exit or a death also takes it off.
 */
@Service
@Transactional
class GuacheraReturnService {

	record ReturnResponse(UUID calfId, String reason, String rejectedBy, LocalDateTime rejectedAt) {
	}

	private final GuacheraReturnRepository returns;

	private final AnimalsPort animals;

	private final GuacheraAccess access;

	GuacheraReturnService(GuacheraReturnRepository returns, AnimalsPort animals, GuacheraAccess access) {
		this.returns = returns;
		this.animals = animals;
		this.access = access;
	}

	@EventListener
	void onReturned(CalfReturnedToGuachera event) {
		returns.findById(event.calfId()).ifPresent(returns::delete);
		returns.flush();
		returns.save(new GuacheraReturn(event.calfId(), event.reason(), event.rejectedBy(), event.at()));
	}

	@Transactional(readOnly = true)
	List<ReturnResponse> pending() {
		return returns.findAllByOrderByRejectedAtDesc().stream()
				.filter(r -> animals.findById(r.getCalfId()).map(c -> c.status() == CalfStatus.EN_GUACHERA)
						.orElse(false))
				.map(r -> new ReturnResponse(r.getCalfId(), r.getReason(), r.getRejectedBy(), r.getRejectedAt()))
				.toList();
	}

	/** The vet took a decision on the calf: it leaves the list. */
	void resolve(UUID calfId, String performedBy) {
		access.requireVet(performedBy.trim());
		GuacheraReturn pending = returns.findById(calfId)
				.orElseThrow(() -> new PenNotFoundException("El ternero no está entre los devueltos por Recría."));
		returns.delete(pending);
	}

	/** Called when the calf goes to a pen, exits or dies. */
	void clear(UUID calfId) {
		returns.findById(calfId).ifPresent(returns::delete);
	}
}
