package com.databovis.gbovi.guachera;

import java.time.LocalDateTime;
import java.util.UUID;

/** Handoff event (D-04): a calf exited guachera. Consumed by recría from E4. */
public record CalfLeftGuachera(UUID calfId, String senasaId, String performedBy, LocalDateTime at) {
}
