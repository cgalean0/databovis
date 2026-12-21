package com.databovis.gbovi.animals.internal.exceptions;

/** A new caravana/botón that cannot be applied (spec 024 S7). Maps to 400. */
public class InvalidIdentificationException extends RuntimeException {

	public InvalidIdentificationException(String message) {
		super(message);
	}
}
