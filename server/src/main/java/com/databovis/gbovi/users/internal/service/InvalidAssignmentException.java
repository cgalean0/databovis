package com.databovis.gbovi.users.internal.service;

/** A staff assignment that breaks R-01..R-03 of spec 020. */
public class InvalidAssignmentException extends RuntimeException {

	public InvalidAssignmentException(String message) {
		super(message);
	}
}
