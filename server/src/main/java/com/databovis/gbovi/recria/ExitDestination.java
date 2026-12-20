package com.databovis.gbovi.recria;

/** Where a calf goes when it leaves Recría (R-15). */
public enum ExitDestination {

	SERVICIO("Servicio / vaquillona"),
	FEEDLOT("Feedlot");

	private final String label;

	ExitDestination(String label) {
		this.label = label;
	}

	public String label() {
		return label;
	}
}
