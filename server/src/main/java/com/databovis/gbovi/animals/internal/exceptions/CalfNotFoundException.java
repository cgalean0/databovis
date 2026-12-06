package com.databovis.gbovi.animals.internal.exceptions;

import java.util.UUID;

/**
 * The calf id does not exist. The API layer maps it to {@code 404}.
 */
public class CalfNotFoundException extends RuntimeException {

	public CalfNotFoundException(UUID id) {
		super("No existe un ternero con id " + id + ".");
	}
}
