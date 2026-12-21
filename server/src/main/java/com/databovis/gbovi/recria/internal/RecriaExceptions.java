package com.databovis.gbovi.recria.internal;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.UUID;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import com.databovis.gbovi.shared.web.ApiError;

import jakarta.servlet.http.HttpServletRequest;

/** Recría business failures and their translation to the shared {@link ApiError} body. */
final class RecriaExceptions {

	private RecriaExceptions() {
	}

	/** R-12: the author is not staff of recría. Maps to 403. */
	static class NotRecriaStaffException extends RuntimeException {
		NotRecriaStaffException() {
			this("Solo el personal de Recría puede registrar pesajes.");
		}

		NotRecriaStaffException(String message) {
			super(message);
		}
	}

	/** The calf id does not exist. Maps to 404. */
	static class CalfNotFound extends RuntimeException {
		CalfNotFound(UUID id) {
			super("No existe un ternero con id " + id + ".");
		}
	}

	/** The pen id does not exist. Maps to 404. */
	static class PenNotFound extends RuntimeException {
		PenNotFound() {
			super("No existe el corral.");
		}
	}

	/** The diet id does not exist. Maps to 404. */
	static class DietNotFound extends RuntimeException {
		DietNotFound() {
			super("No existe la dieta.");
		}
	}

	/** A request that breaks a pen or diet rule. Maps to 400. */
	static class InvalidPenRequestException extends RuntimeException {
		InvalidPenRequestException(String message) {
			super(message);
		}
	}

	/** The calf is not in a state that allows the operation, or the weighing breaks the order. Maps to 409. */
	static class RecriaConflictException extends RuntimeException {
		RecriaConflictException(String message) {
			super(message);
		}
	}

	/** A weighing date that cannot be accepted. Maps to 400. */
	static class InvalidWeighingDateException extends RuntimeException {
		InvalidWeighingDateException(String message) {
			super(message);
		}
	}

	/**
	 * Same {@code ApiError} contract as the animals advice, for the failures
	 * owned by this module. Ordered first so the inventory catch-all never wins.
	 */
	@RestControllerAdvice(basePackages = "com.databovis.gbovi.recria")
	@Order(Ordered.HIGHEST_PRECEDENCE)
	static class Handler {

		private final Clock clock;

		Handler(Clock clock) {
			this.clock = clock;
		}

		@ExceptionHandler(NotRecriaStaffException.class)
		ResponseEntity<ApiError> forbidden(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.FORBIDDEN, ex, request);
		}

		@ExceptionHandler({ CalfNotFound.class, PenNotFound.class, DietNotFound.class })
		ResponseEntity<ApiError> notFound(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.NOT_FOUND, ex, request);
		}

		@ExceptionHandler(RecriaConflictException.class)
		ResponseEntity<ApiError> conflict(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.CONFLICT, ex, request);
		}

		@ExceptionHandler({ InvalidWeighingDateException.class, InvalidPenRequestException.class })
		ResponseEntity<ApiError> badRequest(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.BAD_REQUEST, ex, request);
		}

		private ResponseEntity<ApiError> build(HttpStatus status, RuntimeException ex, HttpServletRequest request) {
			return ResponseEntity.status(status).body(
					new ApiError(ex.getMessage(), status.value(), LocalDateTime.now(clock), request.getRequestURI()));
		}
	}
}
