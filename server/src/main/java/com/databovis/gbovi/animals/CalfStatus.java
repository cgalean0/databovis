package com.databovis.gbovi.animals;

import java.util.Collections;
import java.util.EnumSet;
import java.util.Set;

/**
 * Canonical lifecycle state of a calf.
 *
 * <p>{@link #MUERTO} and {@link #EGRESADO_RECRIA} are terminal: no
 * transition is allowed from them. {@link #EGRESADO_TRANSICION} is what a
 * guachera exit leaves behind and now means «ready for recría» (feature 020,
 * L20): recría admission moves it to {@link #EN_RECRIA}. The allowed transitions are validated by
 * the service, not here, so this enum only exposes the state semantics other
 * features need.
 */
public enum CalfStatus {

	EN_PREPARTO,

	EN_GUACHERA,

	EGRESADO_TRANSICION,

	EN_RECRIA,

	EGRESADO_RECRIA,

	MUERTO;

	private static final EnumSet<CalfStatus> TERMINAL = EnumSet.of(MUERTO, EGRESADO_RECRIA);

	public boolean isTerminal() {
		return TERMINAL.contains(this);
	}

	/**
	 * Terminal states, for queries that need «any status except terminal»
	 * without spelling the list again.
	 */
	public static Set<CalfStatus> terminalStatuses() {
		return Collections.unmodifiableSet(TERMINAL);
	}
}
