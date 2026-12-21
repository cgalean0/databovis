package com.databovis.gbovi.animals;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * A calf was registered as dead, through any route (findings 021-01, 024-03).
 * Published inside the same transaction, so the area that held the calf frees
 * its pen slot, feeding delay or stay together with the death.
 */
public record CalfDied(UUID calfId, LocalDateTime at, String performedBy) {
}
