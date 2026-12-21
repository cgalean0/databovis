package com.databovis.gbovi.recria;

import java.time.LocalDateTime;
import java.util.UUID;

/** Handoff event (D-04): a calf exited recría towards {@code destination}. No consumer yet. */
public record CalfLeftRecria(UUID calfId, String senasaId, ExitDestination destination, String performedBy,
		LocalDateTime at) {
}
