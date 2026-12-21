package com.databovis.gbovi.animals.internal.exceptions;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.stream.Collectors;

import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import com.databovis.gbovi.shared.web.ApiError;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Translates the animals exceptions to the {@code ApiError} contract.
 *
 * <p>It is scoped to the animals package and to the area modules that expose
 * the core through {@code AnimalsPort} (preparto, guachera, recría) and ordered first, so it wins over the
 * inventory advice, whose catch-all would turn these cases into other codes.
 * There is no handler for a generic {@link Exception}: an unexpected failure is
 * not a client error and must not be disguised as one.
 *
 * <p>The timestamp comes from the injected {@link Clock}, so the body is
 * reproducible in tests.
 */
@RestControllerAdvice(basePackages = { "com.databovis.gbovi.animals", "com.databovis.gbovi.preparto",
		"com.databovis.gbovi.guachera", "com.databovis.gbovi.recria" })
@Order(Ordered.HIGHEST_PRECEDENCE)
public class AnimalsExceptionHandler {

	private final Clock clock;

	public AnimalsExceptionHandler(Clock clock) {
		this.clock = clock;
	}

	@ExceptionHandler(CalfNotFoundException.class)
	ResponseEntity<ApiError> handleNotFound(CalfNotFoundException ex, HttpServletRequest request) {
		return build(HttpStatus.NOT_FOUND, ex.getMessage(), request);
	}

	@ExceptionHandler({ DuplicateSenasaException.class, InvalidTransitionException.class })
	ResponseEntity<ApiError> handleConflict(RuntimeException ex, HttpServletRequest request) {
		return build(HttpStatus.CONFLICT, ex.getMessage(), request);
	}

	@ExceptionHandler(SenasaMismatchException.class)
	ResponseEntity<ApiError> handleSenasaMismatch(SenasaMismatchException ex, HttpServletRequest request) {
		return build(HttpStatus.UNPROCESSABLE_CONTENT, ex.getMessage(), request);
	}

	@ExceptionHandler({ InvalidDateException.class, InvalidIdentificationException.class })
	ResponseEntity<ApiError> handleInvalidDate(RuntimeException ex, HttpServletRequest request) {
		return build(HttpStatus.BAD_REQUEST, ex.getMessage(), request);
	}

	/**
	 * Bean validation failures. The fields are sorted so the message is stable
	 * across runs and can be asserted in a test.
	 */
	@ExceptionHandler(MethodArgumentNotValidException.class)
	ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException ex, HttpServletRequest request) {
		String message = ex.getBindingResult()
				.getFieldErrors()
				.stream()
				.sorted(Comparator.comparing(FieldError::getField))
				.map(error -> error.getField() + ": " + error.getDefaultMessage())
				.distinct()
				.collect(Collectors.joining("; "));
		return build(HttpStatus.BAD_REQUEST,
				message.isBlank() ? "La petición no es válida." : message, request);
	}

	/**
	 * Unreadable body: malformed JSON or a value that does not match any enum
	 * constant, which is a bad input ({@code 400}) and not a missing resource.
	 */
	@ExceptionHandler(HttpMessageNotReadableException.class)
	ResponseEntity<ApiError> handleUnreadable(HttpMessageNotReadableException ex, HttpServletRequest request) {
		return build(HttpStatus.BAD_REQUEST,
				"El cuerpo de la petición no es válido: revisá el formato de los campos y los valores de los enums.",
				request);
	}

	/**
	 * A path variable or query parameter that cannot be converted: an unknown
	 * status, a malformed id. Without this handler they would reach the
	 * inventory catch-all and surface as {@code 500}.
	 */
	@ExceptionHandler(MethodArgumentTypeMismatchException.class)
	ResponseEntity<ApiError> handleTypeMismatch(MethodArgumentTypeMismatchException ex, HttpServletRequest request) {
		return build(HttpStatus.BAD_REQUEST,
				"El parámetro " + ex.getName() + " no es válido.", request);
	}

	private ResponseEntity<ApiError> build(HttpStatus status, String message, HttpServletRequest request) {
		ApiError error = new ApiError(message, status.value(), LocalDateTime.now(clock), request.getRequestURI());
		return ResponseEntity.status(status).body(error);
	}
}
