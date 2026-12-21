package com.databovis.gbovi.guachera.internal;

import java.time.Clock;
import java.time.LocalDateTime;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import com.databovis.gbovi.shared.web.ApiError;

import jakarta.servlet.http.HttpServletRequest;

/** Failures of the guachera pens and group events (spec 024) and their translation to the shared {@link ApiError} body. */
final class GuacheraPenExceptions {

	private GuacheraPenExceptions() {
	}

	/** The author is not the guachera vet. Maps to 403. */
	static class NotGuacheraVetException extends RuntimeException {
		NotGuacheraVetException() {
			super("Solo el veterinario de Guachera puede manejar los corrales.");
		}
	}

	/** Unknown pen or calf. Maps to 404. */
	static class PenNotFoundException extends RuntimeException {
		PenNotFoundException(String message) {
			super(message);
		}
	}

	/** A group event is invalid before touching any calf: missing treatment, future date. Maps to 400. */
	static class GroupEventInvalidException extends RuntimeException {
		GroupEventInvalidException(String message) {
			super(message);
		}
	}

	/** A pen rule is broken: full pen, wrong sex, calf not in guachera. Maps to 409. */
	static class PenConflictException extends RuntimeException {
		PenConflictException(String message) {
			super(message);
		}
	}

	/**
	 * Error handling of the pen controller only. The controller extends it, so these
	 * handlers win over every advice (the animals advice also covers this package)
	 * and the existing guachera endpoints keep their current error handling.
	 */
	abstract static class Handler {

		private final Clock clock;

		Handler(Clock clock) {
			this.clock = clock;
		}

		@ExceptionHandler(NotGuacheraVetException.class)
		ResponseEntity<ApiError> forbidden(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.FORBIDDEN, ex.getMessage(), request);
		}

		@ExceptionHandler(PenNotFoundException.class)
		ResponseEntity<ApiError> notFound(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.NOT_FOUND, ex.getMessage(), request);
		}

		@ExceptionHandler(PenConflictException.class)
		ResponseEntity<ApiError> conflict(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.CONFLICT, ex.getMessage(), request);
		}

		@ExceptionHandler(GroupEventInvalidException.class)
		ResponseEntity<ApiError> invalid(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.BAD_REQUEST, ex.getMessage(), request);
		}

		/** Bean validation on the body: the first field message, as the other modules do. */
		@ExceptionHandler(MethodArgumentNotValidException.class)
		ResponseEntity<ApiError> invalidBody(MethodArgumentNotValidException ex, HttpServletRequest request) {
			String message = ex.getBindingResult().getFieldErrors().stream().findFirst()
					.map(e -> e.getDefaultMessage()).orElse("La solicitud no es válida.");
			return build(HttpStatus.BAD_REQUEST, message, request);
		}

		/** Malformed JSON or an unknown pen kind. */
		@ExceptionHandler(HttpMessageNotReadableException.class)
		ResponseEntity<ApiError> unreadable(HttpMessageNotReadableException ex, HttpServletRequest request) {
			return build(HttpStatus.BAD_REQUEST, "La solicitud no es válida.", request);
		}

		/** A path parameter of the wrong type (a non-UUID id). */
		@ExceptionHandler(MethodArgumentTypeMismatchException.class)
		ResponseEntity<ApiError> typeMismatch(MethodArgumentTypeMismatchException ex, HttpServletRequest request) {
			return build(HttpStatus.BAD_REQUEST, "Parámetro inválido: " + ex.getName() + ".", request);
		}

		private ResponseEntity<ApiError> build(HttpStatus status, String message, HttpServletRequest request) {
			return ResponseEntity.status(status)
					.body(new ApiError(message, status.value(), LocalDateTime.now(clock), request.getRequestURI()));
		}
	}
}
