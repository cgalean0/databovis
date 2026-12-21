package com.databovis.gbovi.preparto.internal;

import java.time.Clock;
import java.time.LocalDateTime;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.databovis.gbovi.shared.web.ApiError;

import jakarta.servlet.http.HttpServletRequest;

/** Errors of the pre-parto routes that the calf core does not raise itself. */
final class PrepartoExceptions {

	private PrepartoExceptions() {
	}

	/** The calf already left preparto: the partero can no longer act on it. Maps to 409. */
	static class NotInPrepartoException extends RuntimeException {
		NotInPrepartoException() {
			super("El ternero ya no está en Pre-parto.");
		}
	}

	@RestControllerAdvice(basePackages = "com.databovis.gbovi.preparto")
	@Order(Ordered.HIGHEST_PRECEDENCE)
	static class Handler {

		private final Clock clock;

		Handler(Clock clock) {
			this.clock = clock;
		}

		@ExceptionHandler(NotInPrepartoException.class)
		ResponseEntity<ApiError> conflict(RuntimeException ex, HttpServletRequest request) {
			return ResponseEntity.status(HttpStatus.CONFLICT).body(new ApiError(ex.getMessage(),
					HttpStatus.CONFLICT.value(), LocalDateTime.now(clock), request.getRequestURI()));
		}
	}
}
