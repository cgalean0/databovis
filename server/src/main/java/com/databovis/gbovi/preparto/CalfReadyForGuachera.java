package com.databovis.gbovi.preparto;

import java.time.LocalDateTime;
import java.util.UUID;

/** Handoff event (D-04): preparto marked a calf ready to be admitted by guachera. */
public record CalfReadyForGuachera(UUID calfId, String senasaId, String performedBy, LocalDateTime at) {
}
