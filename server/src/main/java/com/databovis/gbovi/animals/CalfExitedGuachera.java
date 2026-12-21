package com.databovis.gbovi.animals;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * A calf exited guachera to transition, through any route (finding 024-03).
 * Published inside the same transaction, so guachera frees its pen slot and
 * feeding delay together with the exit.
 */
public record CalfExitedGuachera(UUID calfId, LocalDateTime at, String performedBy) {
}
