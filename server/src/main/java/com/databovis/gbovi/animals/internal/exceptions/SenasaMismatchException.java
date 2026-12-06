package com.databovis.gbovi.animals.internal.exceptions;

/**
 * The SENASA sent in the admission body does not match the calf. The API layer
 * maps it to {@code 422} (AC-06).
 */
public class SenasaMismatchException extends RuntimeException {

	public SenasaMismatchException(String expected, String received) {
		super("El SENASA enviado (" + received + ") no coincide con el del ternero (" + expected + ").");
	}
}
