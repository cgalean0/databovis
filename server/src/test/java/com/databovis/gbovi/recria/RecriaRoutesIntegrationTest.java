package com.databovis.gbovi.recria;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.support.MutableClock;
import com.jayway.jsonpath.JsonPath;

/** Recría routes (feature 020, E4): admission, weighings, death and exit over the animals core. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
@RecordApplicationEvents
@Import(RecriaRoutesIntegrationTest.ClockTestConfig.class)
class RecriaRoutesIntegrationTest {

	private static final ZoneId ZONE = ZoneId.of("America/Argentina/Cordoba");

	private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 14, 9, 40);

	private static final LocalDateTime AFTER_GUACHERA = NOW.plusDays(57);

	private static final LocalDate TODAY = AFTER_GUACHERA.toLocalDate();

	private static final String OPERARIO = "recria@campo.com";

	@Autowired
	private MockMvc mvc;

	@Autowired
	private MutableClock clock;

	@Autowired
	private ApplicationEvents events;

	@Autowired
	private org.springframework.jdbc.core.JdbcTemplate jdbc;

	@BeforeEach
	void resetClock() {
		clock.set(NOW);
	}

	// --- Entry (AC-05, L20) -------------------------------------------------

	@Test
	void ac05_calfThatExitedGuachera_isReadyToAdmitInRecria_andAdmissionMovesItToEnRecria() throws Exception {
		String id = calfExitedFromGuachera("0000000101");

		mvc.perform(get("/api/v1/recria/ready-to-admit")).andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].id").value(id))
				.andExpect(jsonPath("$[0].status").value("EGRESADO_TRANSICION"));

		mvc.perform(post("/api/v1/recria/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content(admissionBody()))
				.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("EN_RECRIA"));

		mvc.perform(get("/api/v1/recria/ready-to-admit")).andExpect(jsonPath("$", hasSize(0)));
		mvc.perform(get("/api/v1/recria/calves")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].id").value(id)).andExpect(jsonPath("$[0].status").value("EN_RECRIA"))
				.andExpect(jsonPath("$[0].admittedAt").exists())
				.andExpect(jsonPath("$[0].lastWeightKg").doesNotExist())
				.andExpect(jsonPath("$[0].dailyGainKg").doesNotExist());
	}

	@Test
	void secondAdmission_isConflict() throws Exception {
		String id = admittedToRecria("0000000102");
		mvc.perform(post("/api/v1/recria/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content(admissionBody()))
				.andExpect(status().isConflict()).andExpect(jsonPath("$.status").value(409))
				.andExpect(jsonPath("$.message").value(containsString("Recría")));
	}

	@Test
	void admission_ofCalfStillInGuachera_orUnknown_isRejected() throws Exception {
		String id = register("0000000103");
		mvc.perform(post("/api/v1/guachera/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000103\",\"admissionWeightKg\":41.5,\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk());
		mvc.perform(post("/api/v1/recria/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content(admissionBody())).andExpect(status().isConflict());
		mvc.perform(post("/api/v1/recria/calves/{id}/admission", UUID.randomUUID()).contentType(APPLICATION_JSON)
				.content(admissionBody())).andExpect(status().isNotFound());
		mvc.perform(post("/api/v1/recria/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"no-email\"}")).andExpect(status().isBadRequest());
	}

	@Test
	void admissionAndExit_areRecordedOnTheCalfTimelineWithAuthor() throws Exception {
		String id = admittedToRecria("0000000104");
		mvc.perform(post("/api/v1/recria/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"destination\":\"FEEDLOT\",\"performedBy\":\"vet.recria@campo.com\"}"))
				.andExpect(status().isOk());
		mvc.perform(get("/api/v1/calves/{id}/events", id))
				.andExpect(jsonPath("$[?(@.type=='RECRIA_ADMITTED')].performedBy").value(OPERARIO))
				.andExpect(jsonPath("$[?(@.type=='RECRIA_EXITED')].performedBy").value("vet.recria@campo.com"))
				.andExpect(jsonPath("$[?(@.type=='RECRIA_EXITED')].detail").value(org.hamcrest.Matchers.hasItem(containsString("Feedlot"))));
	}

	// --- Weighings (AC-07, R-12) ---------------------------------------------

	@Test
	void ac07_weighings_computeDailyGainAgainstThePreviousOne() throws Exception {
		String id = admittedToRecria("0000000105");

		weigh(id, TODAY.minusDays(10), "80.0", OPERARIO).andExpect(status().isCreated())
				.andExpect(jsonPath("$.weightKg").value(80.0)).andExpect(jsonPath("$.dailyGainKg").doesNotExist())
				.andExpect(jsonPath("$.recordedBy").value(OPERARIO));
		weigh(id, TODAY, "95.0", "vet.recria@campo.com").andExpect(status().isCreated())
				.andExpect(jsonPath("$.dailyGainKg").value(1.5));

		mvc.perform(get("/api/v1/recria/calves/{id}/weighings", id)).andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[0].weighedOn").value(TODAY.minusDays(10).toString()))
				.andExpect(jsonPath("$[0].dailyGainKg").doesNotExist())
				.andExpect(jsonPath("$[1].weightKg").value(95.0)).andExpect(jsonPath("$[1].dailyGainKg").value(1.5));

		mvc.perform(get("/api/v1/recria/calves")).andExpect(jsonPath("$[0].lastWeightKg").value(95.0))
				.andExpect(jsonPath("$[0].lastWeighedOn").value(TODAY.toString()))
				.andExpect(jsonPath("$[0].dailyGainKg").value(1.5));
	}

	@Test
	void weight_mustBePositive() throws Exception {
		String id = admittedToRecria("0000000106");
		weigh(id, TODAY, "0", OPERARIO).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(containsString("El peso debe ser mayor a 0.")));
		weigh(id, TODAY, "-5.5", OPERARIO).andExpect(status().isBadRequest());
	}

	@Test
	void weighedOn_cannotBeInTheFuture() throws Exception {
		String id = admittedToRecria("0000000107");
		weigh(id, TODAY.plusDays(1), "80.0", OPERARIO).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(containsString("futura")));
	}

	@Test
	void ac08_weighedOn_mustBeStrictlyAfterTheLastWeighing() throws Exception {
		String id = admittedToRecria("0000000108");
		weigh(id, TODAY.minusDays(3), "80.0", OPERARIO).andExpect(status().isCreated());
		String lastDate = TODAY.minusDays(3).format(java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy"));
		weigh(id, TODAY.minusDays(3), "81.0", OPERARIO).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("El pesaje debe ser posterior al último (" + lastDate + ")."));
		weigh(id, TODAY.minusDays(5), "70.0", OPERARIO).andExpect(status().isConflict());
		mvc.perform(get("/api/v1/recria/calves/{id}/weighings", id)).andExpect(jsonPath("$", hasSize(1)));
	}

	@Test
	void weighing_requiresTheCalfToBeEnRecria() throws Exception {
		String ready = calfExitedFromGuachera("0000000109");
		weigh(ready, TODAY, "80.0", OPERARIO).andExpect(status().isConflict());
		weigh(UUID.randomUUID().toString(), TODAY, "80.0", OPERARIO).andExpect(status().isNotFound());
	}

	@Test
	void r12_onlyRecriaStaffCanWeigh() throws Exception {
		String id = admittedToRecria("0000000110");
		weigh(id, TODAY.minusDays(4), "80.0", "guachera@campo.com").andExpect(status().isForbidden())
				.andExpect(jsonPath("$.status").value(403))
				.andExpect(jsonPath("$.message").value("Solo el personal de Recría puede registrar pesajes."));
		weigh(id, TODAY.minusDays(4), "80.0", "desconocido@campo.com").andExpect(status().isForbidden());
		weigh(id, TODAY.minusDays(4), "80.0", OPERARIO).andExpect(status().isCreated());
		weigh(id, TODAY.minusDays(2), "82.0", "vet.recria@campo.com").andExpect(status().isCreated());
		mvc.perform(get("/api/v1/recria/calves/{id}/weighings", id)).andExpect(jsonPath("$", hasSize(2)));
	}

	// --- Death and exit (AC-06) ----------------------------------------------

	@Test
	void death_inRecria_isTerminal() throws Exception {
		String id = admittedToRecria("0000000111");
		mvc.perform(post("/api/v1/recria/calves/{id}/death", id).contentType(APPLICATION_JSON)
				.content("{\"at\":\"" + AFTER_GUACHERA.minusHours(2) + "\",\"category\":\"DIARREA\","
						+ "\"detail\":\"x\",\"performedBy\":\"vet.recria@campo.com\"}"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("MUERTO"));
		mvc.perform(get("/api/v1/recria/calves")).andExpect(jsonPath("$", hasSize(0)));
		// A death closes the recría stay, like an exit but without destination.
		java.util.Map<String, Object> stay = jdbc.queryForMap(
				"select exited_by, destination, exited_at from recria_stay where calf_id = ?", java.util.UUID.fromString(id));
		org.junit.jupiter.api.Assertions.assertEquals("vet.recria@campo.com", stay.get("EXITED_BY"));
		org.junit.jupiter.api.Assertions.assertNull(stay.get("DESTINATION"));
		org.junit.jupiter.api.Assertions.assertNotNull(stay.get("EXITED_AT"));
		weigh(id, TODAY, "80.0", OPERARIO).andExpect(status().isConflict());
		mvc.perform(post("/api/v1/recria/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"destination\":\"SERVICIO\",\"performedBy\":\"" + OPERARIO + "\"}"))
				.andExpect(status().isConflict());
	}

	@Test
	void ac06_exit_movesToEgresadoRecria_publishesEvent_andIsTerminal() throws Exception {
		String id = admittedToRecria("0000000112");
		mvc.perform(post("/api/v1/recria/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"destination\":\"SERVICIO\",\"performedBy\":\"vet.recria@campo.com\"}"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("EGRESADO_RECRIA"));

		assertEquals(1, events.stream(CalfLeftRecria.class).count());
		CalfLeftRecria event = events.stream(CalfLeftRecria.class).findFirst().orElseThrow();
		assertEquals(UUID.fromString(id), event.calfId());
		assertEquals("0000000112", event.senasaId());
		assertEquals(ExitDestination.SERVICIO, event.destination());
		assertEquals("vet.recria@campo.com", event.performedBy());
		assertEquals(AFTER_GUACHERA, event.at());

		mvc.perform(get("/api/v1/recria/calves")).andExpect(jsonPath("$", hasSize(0)));
		mvc.perform(post("/api/v1/recria/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"destination\":\"FEEDLOT\",\"performedBy\":\"" + OPERARIO + "\"}"))
				.andExpect(status().isConflict());
		mvc.perform(post("/api/v1/recria/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content(admissionBody())).andExpect(status().isConflict());
		weigh(id, TODAY, "80.0", OPERARIO).andExpect(status().isConflict());
		assertEquals(1, events.stream(CalfLeftRecria.class).count());
	}

	@Test
	void exit_withUnknownOrMissingDestination_isBadRequest_andDoesNotChangeTheCalf() throws Exception {
		String id = admittedToRecria("0000000113");
		mvc.perform(post("/api/v1/recria/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"destination\":\"MATADERO\",\"performedBy\":\"" + OPERARIO + "\"}"))
				.andExpect(status().isBadRequest());
		mvc.perform(post("/api/v1/recria/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content(admissionBody())).andExpect(status().isBadRequest());
		mvc.perform(get("/api/v1/recria/calves")).andExpect(jsonPath("$", hasSize(1)));
		assertEquals(0, events.stream(CalfLeftRecria.class).count());
	}

	@Test
	void exit_ofCalfNotInRecria_isConflict() throws Exception {
		String ready = calfExitedFromGuachera("0000000114");
		mvc.perform(post("/api/v1/recria/calves/{id}/exit", ready).contentType(APPLICATION_JSON)
				.content("{\"destination\":\"SERVICIO\",\"performedBy\":\"" + OPERARIO + "\"}"))
				.andExpect(status().isConflict());
	}

	// --- Events (D-04) ---------------------------------------------------------

	@Test
	void guacheraExit_isCountedByRecriaArrivals_asADelta() throws Exception {
		long before = arrivals();
		calfExitedFromGuachera("0000000115");
		assertEquals(before + 1, arrivals());
	}

	@Test
	void existingCalvesExit_keepsLeavingTheCalfReadyForRecria() throws Exception {
		// D-03 / L20: /api/v1/calves/{id}/exit still produces EGRESADO_TRANSICION.
		String id = register("0000000116");
		mvc.perform(post("/api/v1/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000116\",\"admissionWeightKg\":41.5,\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk());
		clock.set(AFTER_GUACHERA);
		mvc.perform(post("/api/v1/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("EGRESADO_TRANSICION"));
		mvc.perform(get("/api/v1/recria/ready-to-admit")).andExpect(jsonPath("$", hasSize(1)));
	}

	// --- helpers -----------------------------------------------------------------

	private String admissionBody() throws Exception {
		String pens = mvc.perform(get("/api/v1/recria/pens")).andReturn().getResponse().getContentAsString();
		String penId = JsonPath.read(pens, "$[2].id");
		return "{\"penId\":\"" + penId + "\",\"performedBy\":\"" + OPERARIO + "\"}";
	}

	private long arrivals() throws Exception {
		return Long.parseLong(mvc.perform(get("/api/v1/recria/arrivals/count")).andExpect(status().isOk())
				.andReturn().getResponse().getContentAsString());
	}

	private org.springframework.test.web.servlet.ResultActions weigh(String id, LocalDate on, String kg, String by)
			throws Exception {
		return mvc.perform(post("/api/v1/recria/calves/{id}/weighings", id).contentType(APPLICATION_JSON)
				.content("{\"weighedOn\":\"%s\",\"weightKg\":%s,\"performedBy\":\"%s\"}".formatted(on, kg, by)));
	}

	private String admittedToRecria(String senasaId) throws Exception {
		String id = calfExitedFromGuachera(senasaId);
		mvc.perform(post("/api/v1/recria/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content(admissionBody())).andExpect(status().isOk());
		return id;
	}

	/** Registers, admits to guachera and exits it after the 56 days; leaves the clock at AFTER_GUACHERA. */
	private String calfExitedFromGuachera(String senasaId) throws Exception {
		clock.set(NOW);
		String id = register(senasaId);
		mvc.perform(post("/api/v1/guachera/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"" + senasaId
						+ "\",\"admissionWeightKg\":41.5,\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk());
		clock.set(AFTER_GUACHERA);
		mvc.perform(post("/api/v1/guachera/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("EGRESADO_TRANSICION"));
		return id;
	}

	private String register(String senasaId) throws Exception {
		String response = mvc.perform(post("/api/v1/preparto/calves").contentType(APPLICATION_JSON)
				.content("""
						{"senasaId":"%s","caravana":"1234567890","birthDateTime":"%s","birthType":"A1","sex":"M",
						 "weightKg":38.0,"motherCow":"0000000147","colostrumGiven":true,"colostrumTime":"07:00:00",
						 "colostrumBrix":22.5,"generalState":"ESTABLE","mucousColor":"ROSADO",
						 "suctionReflex":"NORMAL","stands":true,"notes":"","createdBy":"partero@campo.com"}
						""".formatted(senasaId, NOW.minusHours(6))))
				.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		return JsonPath.read(response, "$.id");
	}

	@TestConfiguration
	static class ClockTestConfig {

		@Bean
		@Primary
		MutableClock testClock() {
			return new MutableClock(ZONE, NOW);
		}
	}
}
