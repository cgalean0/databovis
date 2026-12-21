package com.databovis.gbovi.animals.internal.model;

/**
 * Types of append-only events recorded on a calf's timeline.
 *
 * <p>Each clinical or stock-relevant mutation produces exactly one event with
 * time and author (RNF-02). Events are never updated or deleted.
 */
public enum CalfEventType {

	CREATED,

	ADMITTED,

	READY_MARKED,

	DIED,

	EXITED,

	RECRIA_ADMITTED,

	RECRIA_EXITED,

	/** A treatment applied in guachera (spec 024 S4): the detail is what was applied. */
	TREATED,

	/** Recría rejected the calf and it went back to guachera (spec 024 S5): the detail has the reason. */
	RETURNED,

	/** The caravana or botón were replaced (spec 024 S7): the detail has old → new. */
	ID_CHANGED,

	/** The partero corrected the record in preparto (feature 025): the detail lists what changed. */
	UPDATED
}
