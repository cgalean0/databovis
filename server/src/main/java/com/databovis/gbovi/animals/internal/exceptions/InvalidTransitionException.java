package com.databovis.gbovi.animals.internal.exceptions;

/**
 * The requested transition is not allowed from the current state (D-001). The
 * API layer maps it to {@code 409} (AC-10).
 */
public class InvalidTransitionException extends RuntimeException {

	public InvalidTransitionException(String message) {
		super(message);
	}
}
