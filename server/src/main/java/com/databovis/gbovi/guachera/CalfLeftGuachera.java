package com.databovis.gbovi.guachera;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Handoff event (D-04): a calf exited guachera. Consumed by recría from E4.
 * {@code transferGroupId} is the group exit it belongs to (spec 024 S5), or null
 * when it exited alone.
 */
public record CalfLeftGuachera(UUID calfId, String senasaId, String performedBy, LocalDateTime at,
		UUID transferGroupId) {
}
