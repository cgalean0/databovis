package com.databovis.gbovi.animals.internal.dtos;

import java.time.LocalDateTime;

import com.databovis.gbovi.animals.internal.model.CalfEventType;

/**
 * One entry of a calf's timeline (AC-12).
 *
 * <p>Read-only projection of {@link com.databovis.gbovi.animals.internal.model.CalfEvent}:
 * the id and the back-reference to the calf are not part of the contract.
 */
public record CalfEventResponse(

		CalfEventType type,

		LocalDateTime at,

		String performedBy,

		String detail) {
}
