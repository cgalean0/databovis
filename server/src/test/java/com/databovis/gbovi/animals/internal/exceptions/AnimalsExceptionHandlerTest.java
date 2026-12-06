package com.databovis.gbovi.animals.internal.exceptions;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.internal.dtos.CalfRequest;

import jakarta.validation.Valid;

/**
 * Contract of {@link AnimalsExceptionHandler}: each exception maps to its HTTP
 * status and every body follows {@code { message, status, timestamp, path }}
 * with the timestamp taken from the {@link Clock}.
 *
 * <p>Standalone MockMvc: the advice is exercised without booting the context,
 * and the handler is attached through {@code setControllerAdvice}, which also
 * proves the package restriction keeps it in effect for animals controllers.
 */
class AnimalsExceptionHandlerTest {

	private static final ZoneId ZONE = ZoneId.of("America/Argentina/Cordoba");

	private static final LocalDateTime FIXED_NOW = LocalDateTime.of(2026, 12, 14, 9, 40);

	private MockMvc mvc;

	@BeforeEach
	void setUp() {
		Clock clock = Clock.fixed(FIXED_NOW.atZone(ZONE).toInstant(), ZONE);
		mvc = MockMvcBuilders.standaloneSetup(new FailingController())
				.setControllerAdvice(new AnimalsExceptionHandler(clock))
				.build();
	}

	@Test
	void notFound_is404WithApiErrorBody() throws Exception {
		mvc.perform(get("/test/not-found"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.status").value(404))
				.andExpect(jsonPath("$.message").value("No existe un ternero con id " + FixedIds.ID + "."))
				.andExpect(jsonPath("$.timestamp").value("2026-12-14T09:40:00"))
				.andExpect(jsonPath("$.path").value("/test/not-found"));
	}

	@Test
	void duplicateSenasa_is409() throws Exception {
		mvc.perform(get("/test/duplicate"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.status").value(409))
				.andExpect(jsonPath("$.message").value("Ya existe un ternero activo con SENASA AR001A0001."));
	}

	@Test
	void invalidTransition_is409() throws Exception {
		mvc.perform(get("/test/invalid-transition"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.status").value(409))
				.andExpect(jsonPath("$.message").value("Sólo un ternero en Pre-parto puede ingresar a Guachera."));
	}

	@Test
	void senasaMismatch_is422() throws Exception {
		mvc.perform(get("/test/mismatch"))
				.andExpect(status().isUnprocessableContent())
				.andExpect(jsonPath("$.status").value(422))
				.andExpect(jsonPath("$.message").value(
						"El SENASA enviado (AR001A0002) no coincide con el del ternero (AR001A0001)."));
	}

	@Test
	void invalidDate_is400() throws Exception {
		mvc.perform(get("/test/invalid-date"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.message").value("La fecha de muerte no puede ser posterior al ahora."));
	}

	@Test
	void beanValidation_is400WithSortedFieldMessages() throws Exception {
		// The primitive flags are sent explicitly because this standalone setup
		// builds its own ObjectMapper, without the application's
		// fail-on-null-for-primitives=false. Omitted flags are covered by the
		// integration tests, which use the application mapper.
		mvc.perform(post("/test/validate")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"senasaId":"AR001A0001","colostrumGiven":false,"stands":false,
						"breathingDifficulty":false,"weakness":false,"malformations":false,
						"dystocicBirth":false}"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.message").value(startsWith("birthDateTime: ")))
				.andExpect(jsonPath("$.message").value(containsString("; sex: ")));
	}

	@Test
	void unknownEnum_is400Not404() throws Exception {
		mvc.perform(post("/test/validate")
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"senasaId\":\"AR001A0001\",\"birthType\":\"ZZ\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.message").value(containsString("no es válido")));
	}

	@Test
	void unknownQueryEnum_is400() throws Exception {
		mvc.perform(get("/test/list").param("status", "BASURA"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.message").value("El parámetro status no es válido."));
	}

	/**
	 * Fixed id so the not-found message is deterministic.
	 */
	static final class FixedIds {

		static final UUID ID = UUID.fromString("00000000-0000-0000-0000-000000000001");

		private FixedIds() {
		}
	}

	@RestController
	static class FailingController {

		@GetMapping("/test/not-found")
		void notFound() {
			throw new CalfNotFoundException(FixedIds.ID);
		}

		@GetMapping("/test/duplicate")
		void duplicate() {
			throw new DuplicateSenasaException("AR001A0001");
		}

		@GetMapping("/test/invalid-transition")
		void invalidTransition() {
			throw new InvalidTransitionException("Sólo un ternero en Pre-parto puede ingresar a Guachera.");
		}

		@GetMapping("/test/mismatch")
		void mismatch() {
			throw new SenasaMismatchException("AR001A0001", "AR001A0002");
		}

		@GetMapping("/test/invalid-date")
		void invalidDate() {
			throw new InvalidDateException("La fecha de muerte no puede ser posterior al ahora.");
		}

		@PostMapping("/test/validate")
		void validate(@Valid @RequestBody CalfRequest request) {
		}

		@GetMapping("/test/list")
		void list(@RequestParam CalfStatus status) {
		}
	}
}
