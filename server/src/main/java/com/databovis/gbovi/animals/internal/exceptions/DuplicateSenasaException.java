package com.databovis.gbovi.animals.internal.exceptions;

/**
 * The SENASA id already belongs to a non-terminal calf. The API layer maps it
 * to {@code 409} (AC-03).
 */
public class DuplicateSenasaException extends RuntimeException {

	public DuplicateSenasaException(String senasaId) {
		super("Ya existe un ternero activo con SENASA " + senasaId + ".");
	}
}
