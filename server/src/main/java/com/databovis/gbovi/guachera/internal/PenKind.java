package com.databovis.gbovi.guachera.internal;

/** What a guachera pen holds (spec 024 S1): males, or females in transition. */
enum PenKind {

	MACHOS("M", "En un corral de machos solo van machos."),

	TRANSICION("H", "En un corral de transición solo van hembras.");

	private final String sex;

	private final String wrongSexMessage;

	PenKind(String sex, String wrongSexMessage) {
		this.sex = sex;
		this.wrongSexMessage = wrongSexMessage;
	}

	boolean accepts(String calfSex) {
		return sex.equals(calfSex);
	}

	String wrongSexMessage() {
		return wrongSexMessage;
	}
}
