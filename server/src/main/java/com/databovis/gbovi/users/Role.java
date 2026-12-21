package com.databovis.gbovi.users;

import java.util.Optional;

/**
 * Staff roles (spec 020, D-06). Every role but the vet works in a single,
 * fixed area; the vet is in charge of one or more productive areas.
 */
public enum Role {

	PARTERO(Area.PREPARTO),
	PEON_GUACHERA(Area.GUACHERA),
	OPERARIO_RECRIA(Area.RECRIA),
	VETERINARIO(null),
	ADMIN(Area.ADMINISTRACION),
	ENCARGADO_FARMACIA(Area.FARMACIA);

	private final Area homeArea;

	Role(Area homeArea) {
		this.homeArea = homeArea;
	}

	/** The single area of a non-vet role; empty for the vet. */
	public Optional<Area> homeArea() {
		return Optional.ofNullable(homeArea);
	}
}
