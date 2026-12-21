package com.databovis.gbovi.users;

/**
 * The establishment's areas (spec 020). Productive areas raise animals and have
 * a vet in charge; support areas are run by a manager without a vet (R-03).
 */
public enum Area {

	PREPARTO("Preparto", true),
	GUACHERA("Guachera", true),
	RECRIA("Recría", true),
	FARMACIA("Farmacia", false),
	ADMINISTRACION("Administración", false);

	private final String label;

	private final boolean productive;

	Area(String label, boolean productive) {
		this.label = label;
		this.productive = productive;
	}

	public String label() {
		return label;
	}

	public boolean productive() {
		return productive;
	}
}
