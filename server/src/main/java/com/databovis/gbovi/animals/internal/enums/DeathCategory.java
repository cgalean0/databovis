package com.databovis.gbovi.animals.internal.enums;

/**
 * Structured death-cause category recorded when a calf dies (RF-03, feature 007).
 *
 * <p>Modeling the category as an enum forces callers to pick a known cause at
 * registration time instead of classifying free text afterwards. When the
 * category is {@link #OTRA}, the caller must provide an explanatory detail.
 */
public enum DeathCategory {

	MUERTE_NATURAL("Muerte natural"),

	DIARREA("Diarrea"),

	NEUMONIA_RESPIRATORIA("Neumonía / respiratoria"),

	DEBILIDAD_AL_NACER("Debilidad al nacer"),

	ACCIDENTE_LESION("Accidente / lesión"),

	OTRA("Otra");

	private final String label;

	DeathCategory(String label) {
		this.label = label;
	}

	public String label() {
		return label;
	}
}
