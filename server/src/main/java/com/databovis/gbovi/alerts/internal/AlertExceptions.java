package com.databovis.gbovi.alerts.internal;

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

/** Alert business failures and their translation to the shared {@link ApiError} body. */
final class AlertExceptions {

	private AlertExceptions() {
	}

	/** The author may not perform the operation. Maps to 403. */
	static class AlertForbiddenException extends RuntimeException {
		AlertForbiddenException(String message) {
			super(message);
		}
	}

	/** The calf or the alert does not exist. Maps to 404. */
	static class AlertNotFoundException extends RuntimeException {
		AlertNotFoundException(String message) {
			super(message);
		}
	}

	/** The request breaks a content rule. Maps to 400. */
	static class InvalidAlertException extends RuntimeException {
		InvalidAlertException(String message) {
			super(message);
		}
	}

	/** The calf or alert state does not allow the operation. Maps to 409. */
	static class AlertConflictException extends RuntimeException {
		AlertConflictException(String message) {
			super(message);
		}
	}

	/** Same {@code ApiError} contract as the other modules; ordered first so the catch-alls never win. */
	@RestControllerAdvice(basePackages = "com.databovis.gbovi.alerts")
	@Order(Ordered.HIGHEST_PRECEDENCE)
	static class Handler {

		private final Clock clock;

		Handler(Clock clock) {
			this.clock = clock;
		}

		@ExceptionHandler(AlertForbiddenException.class)
		ResponseEntity<ApiError> forbidden(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.FORBIDDEN, ex, request);
		}

		@ExceptionHandler(AlertNotFoundException.class)
		ResponseEntity<ApiError> notFound(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.NOT_FOUND, ex, request);
		}

		@ExceptionHandler(AlertConflictException.class)
		ResponseEntity<ApiError> conflict(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.CONFLICT, ex, request);
		}

		@ExceptionHandler(InvalidAlertException.class)
		ResponseEntity<ApiError> badRequest(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.BAD_REQUEST, ex, request);
		}

		private ResponseEntity<ApiError> build(HttpStatus status, RuntimeException ex, HttpServletRequest request) {
			return ResponseEntity.status(status).body(
					new ApiError(ex.getMessage(), status.value(), LocalDateTime.now(clock), request.getRequestURI()));
		}
	}
}
