package com.databovis.gbovi.animals.internal.exceptions;

/**
 * A transition carries a date outside its allowed range (before birth, before
 * admission or after now). The API layer maps it to {@code 400}; it is a bad
 * input, not a wrong state.
 */
public class InvalidDateException extends RuntimeException {

	public InvalidDateException(String message) {
		super(message);
	}
}
