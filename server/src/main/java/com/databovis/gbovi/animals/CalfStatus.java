package com.databovis.gbovi.animals;

/**
 * Canonical lifecycle state of a calf.
 *
 * <p>{@link #MUERTO} and {@link #EGRESADO_TRANSICION} are terminal: no
 * transition is allowed from them. The allowed transitions are validated by
 * the service, not here, so this enum only exposes the state semantics other
 * features need.
 */
public enum CalfStatus {

	EN_PREPARTO,

	EN_GUACHERA,

	EGRESADO_TRANSICION,

	MUERTO;

	public boolean isTerminal() {
		return this == MUERTO || this == EGRESADO_TRANSICION;
	}
}
