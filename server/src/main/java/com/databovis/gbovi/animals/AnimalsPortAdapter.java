package com.databovis.gbovi.animals;

import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Component;

import com.databovis.gbovi.animals.internal.service.CalfService;

/**
 * Default {@link AnimalsPort} implementation. It is the only place where the
 * public animals facade is allowed to reach into the feature internals, keeping
 * other features decoupled from the calf domain.
 */
@Component
public class AnimalsPortAdapter implements AnimalsPort {

	private final CalfService calfService;

	public AnimalsPortAdapter(CalfService calfService) {
		this.calfService = calfService;
	}

	@Override
	public Optional<CalfSummary> findById(UUID id) {
		return calfService.findSummary(id);
	}
}
