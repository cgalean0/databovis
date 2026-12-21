package com.databovis.gbovi.treatments.internal;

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

/** Failures of the treatments module (spec 024 S8) and their translation to the shared {@link ApiError} body. */
final class TreatmentExceptions {

	private TreatmentExceptions() {
	}

	/** The author is not a vet. Maps to 403. */
	static class NotAVetException extends RuntimeException {
		NotAVetException() {
			super("Solo un veterinario puede registrar tratamientos.");
		}
	}

	/** Unknown calf, treatment, drug or dose. Maps to 404. */
	static class TreatmentNotFoundException extends RuntimeException {
		TreatmentNotFoundException(String message) {
			super(message);
		}
	}

	/** The request breaks a rule before anything is written. Maps to 400. */
	static class TreatmentInvalidException extends RuntimeException {
		TreatmentInvalidException(String message) {
			super(message);
		}
	}

	/** The dose was already given. Maps to 409. */
	static class DoseAlreadyGivenException extends RuntimeException {
		DoseAlreadyGivenException() {
			super("La dosis ya fue dada.");
		}
	}

	/**
	 * Error handling of the treatments controller only. The controller extends it,
	 * so these handlers win over every advice and the messages come out exactly
	 * as the spec quotes them.
	 */
	abstract static class Handler {

		private final Clock clock;

		Handler(Clock clock) {
			this.clock = clock;
		}

		@ExceptionHandler(NotAVetException.class)
		ResponseEntity<ApiError> forbidden(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.FORBIDDEN, ex.getMessage(), request);
		}

		@ExceptionHandler(TreatmentNotFoundException.class)
		ResponseEntity<ApiError> notFound(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.NOT_FOUND, ex.getMessage(), request);
		}

		@ExceptionHandler(DoseAlreadyGivenException.class)
		ResponseEntity<ApiError> conflict(RuntimeException ex, HttpServletRequest request) {
			return build(HttpStatus.CONFLICT, ex.getMessage(), request);
		}

		@ExceptionHandler(TreatmentInvalidException.class)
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

		/** Malformed JSON, an unknown area or a wrong date. */
		@ExceptionHandler(HttpMessageNotReadableException.class)
		ResponseEntity<ApiError> unreadable(HttpMessageNotReadableException ex, HttpServletRequest request) {
			return build(HttpStatus.BAD_REQUEST, "La solicitud no es válida.", request);
		}

		/** A parameter of the wrong type (a non-UUID id, an unknown area). */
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
