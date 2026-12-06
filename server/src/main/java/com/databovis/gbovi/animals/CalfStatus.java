package com.databovis.gbovi.animals;

import java.util.Collections;
import java.util.EnumSet;
import java.util.Set;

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

	private static final EnumSet<CalfStatus> TERMINAL = EnumSet.of(MUERTO, EGRESADO_TRANSICION);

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
