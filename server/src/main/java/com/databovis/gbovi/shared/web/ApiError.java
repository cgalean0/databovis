package com.databovis.gbovi.shared.web;

import java.time.LocalDateTime;

/**
 * Canonical error body of the API: {@code { message, status, timestamp, path }}.
 *
 * <p>Feature 001 fixes this shape for its own endpoints. The inventory feature
 * still answers with {@code ErrorResponse}, which has the same fields; unifying
 * both is out of scope for this feature.
 */
public record ApiError(

		String message,

		int status,

		LocalDateTime timestamp,

		String path) {
}
