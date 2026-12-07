package com.databovis.gbovi.animals.internal.enums;

/**
 * Suction reflex observed during the initial clinical evaluation.
 *
 * <p>Three values instead of the prototype boolean: {@link #DEBIL} is a state
 * a {@code true/false} field cannot express. Recorded only; the demo derives
 * no transition from it.
 */
public enum SuctionReflex {

	NORMAL,

	DEBIL,

	AUSENTE
}
