package com.databovis.gbovi.animals;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * A calf that exited guachera was rejected by the receiving area and is back in
 * guachera (spec 024 S5). Guachera lists it, with the reason, for its vet.
 */
public record CalfReturnedToGuachera(UUID calfId, String reason, String rejectedBy, LocalDateTime at) {
}
