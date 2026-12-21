package com.databovis.gbovi.alerts;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.time.ZoneId;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.support.MutableClock;
import com.jayway.jsonpath.JsonPath;

/** Sick-calf alerts raised by field staff and handled by the vet (feature 022, AC-01..AC-06). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
@Import(AlertsIntegrationTest.ClockTestConfig.class)
class AlertsIntegrationTest {

	private static final ZoneId ZONE = ZoneId.of("America/Argentina/Cordoba");

	private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 14, 9, 40);

	private static final String PEON = "guachera@campo.com";

	private static final String OPERARIO = "recria@campo.com";

	private static final String PARTERO = "partero@campo.com";

	private static final String VET_GUACHERA = "veterinario@campo.com";

	private static final String VET_RECRIA = "vet.recria@campo.com";

	@Autowired
	private MockMvc mvc;

	@Autowired
	private MutableClock clock;

	@Autowired
	private JdbcTemplate jdbc;

	@BeforeEach
	void resetClock() {
		clock.set(NOW);
	}

	// --- Request errors and the one-open-alert guarantee (verifier B1, B2) ----------

	@Test
	void invalidRequests_areBadRequest_withTheApiErrorShape() throws Exception {
		String calf = calfInRecria("0000000390");
		mvc.perform(post("/api/v1/alerts").contentType(APPLICATION_JSON)
				.content("{\"calfId\":\"" + calf + "\",\"symptoms\":[\"XYZ\"],\"performedBy\":\"" + OPERARIO + "\"}"))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("La solicitud no es válida."));
		mvc.perform(post("/api/v1/alerts").contentType(APPLICATION_JSON).content("{not json"))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("La solicitud no es válida."));
		mvc.perform(get("/api/v1/alerts").param("area", "FOO"))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Parámetro inválido: area."));
		mvc.perform(post("/api/v1/alerts/not-a-uuid/seen").contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + VET_RECRIA + "\"}"))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Parámetro inválido: id."));
		mvc.perform(post("/api/v1/alerts").contentType(APPLICATION_JSON)
				.content("{\"calfId\":\"" + calf + "\",\"symptoms\":[\"NO_COME\"],\"performedBy\":\"\"}"))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").isString());
		assertEquals(0, jdbc.queryForObject("select count(*) from calf_alert", Integer.class));
	}

	@Test
	void sA1_isGuaranteedByTheDatabase_notOnlyByTheCheck() throws Exception {
		String calf = calfInRecria("0000000391");
		create(calf, "[\"NO_COME\"]", null, OPERARIO).andExpect(status().isCreated());
		// A concurrent create that slipped past the existence check must still fail on insert.
		org.junit.jupiter.api.Assertions.assertThrows(org.springframework.dao.DataIntegrityViolationException.class,
				() -> jdbc.update("insert into calf_alert (id, area, calf_id, open_calf_id, status, reported_by, reported_at) "
						+ "values (?, 'RECRIA', ?, ?, 'ABIERTA', ?, ?)", java.util.UUID.randomUUID(), java.util.UUID.fromString(calf),
						java.util.UUID.fromString(calf), OPERARIO, NOW));
	}

	// --- Creation (R-01..R-03, AC-01, AC-02) ---------------------------------------

	@Test
	void ac01_operarioRaisesAlertInRecria_vetSeesCountAndList() throws Exception {
		String calf = calfInRecria("0000000301");
		ResultActions created = create(calf, "[\"NO_COME\",\"DIARREA\"]", "no toca el balanceado", OPERARIO);
		created.andExpect(status().isCreated()).andExpect(jsonPath("$.area").value("RECRIA"))
				.andExpect(jsonPath("$.calfId").value(calf)).andExpect(jsonPath("$.senasaId").value("0000000301"))
				.andExpect(jsonPath("$.caravana").value("1234567890"))
				.andExpect(jsonPath("$.symptoms[0]").value("NO_COME")).andExpect(jsonPath("$.symptoms[1]").value("DIARREA"))
				.andExpect(jsonPath("$.note").value("no toca el balanceado"))
				.andExpect(jsonPath("$.status").value("ABIERTA")).andExpect(jsonPath("$.reportedBy").value(OPERARIO))
				.andExpect(jsonPath("$.reportedAt").value("2026-12-14T09:40:00"))
				.andExpect(jsonPath("$.seenBy").doesNotExist()).andExpect(jsonPath("$.closedAt").doesNotExist());

		mvc.perform(get("/api/v1/alerts/count").param("area", "RECRIA")).andExpect(status().isOk())
				.andExpect(jsonPath("$.open").value(1));
		mvc.perform(get("/api/v1/alerts").param("area", "RECRIA").param("open", "true")).andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].calfId").value(calf));
		assertEquals(1, jdbc.queryForObject("select count(*) from calf_alert", Integer.class));
		assertEquals(2, jdbc.queryForObject("select count(*) from calf_alert_symptom", Integer.class));
	}

	@Test
	void ac02_peonRaisesAlertInGuachera_visibleOnlyInGuachera() throws Exception {
		String calf = calfInGuachera("0000000302");
		create(calf, "[\"FIEBRE\"]", null, PEON).andExpect(status().isCreated())
				.andExpect(jsonPath("$.area").value("GUACHERA")).andExpect(jsonPath("$.note").doesNotExist());

		mvc.perform(get("/api/v1/alerts/count").param("area", "GUACHERA")).andExpect(jsonPath("$.open").value(1));
		mvc.perform(get("/api/v1/alerts/count").param("area", "RECRIA")).andExpect(jsonPath("$.open").value(0));
		mvc.perform(get("/api/v1/alerts").param("area", "RECRIA").param("open", "true"))
				.andExpect(jsonPath("$", hasSize(0)));
		mvc.perform(get("/api/v1/alerts").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(1)));
	}

	@Test
	void ac03_calfOutsideTheArea_isConflict_andNothingIsSaved() throws Exception {
		String inRecria = calfInRecria("0000000303");
		String inGuachera = calfInGuachera("0000000304");
		create(inRecria, "[\"COJERA\"]", null, PEON).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("El ternero no está en tu área."));
		create(inGuachera, "[\"COJERA\"]", null, OPERARIO).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("El ternero no está en tu área."));
		assertEquals(0, jdbc.queryForObject("select count(*) from calf_alert", Integer.class));
	}

	@Test
	void ac03_otherUsers_areForbidden() throws Exception {
		String calf = calfInGuachera("0000000305");
		for (String who : new String[] { PARTERO, VET_GUACHERA, "nadie@campo.com" }) {
			create(calf, "[\"COJERA\"]", null, who).andExpect(status().isForbidden()).andExpect(
					jsonPath("$.message").value("Solo el personal de campo del área puede crear alertas."));
		}
		assertEquals(0, jdbc.queryForObject("select count(*) from calf_alert", Integer.class));
	}

	@Test
	void create_withUnknownCalf_isNotFound() throws Exception {
		create("00000000-0000-0000-0000-000000000001", "[\"COJERA\"]", null, PEON).andExpect(status().isNotFound())
				.andExpect(jsonPath("$.message").value("No existe el ternero."));
	}

	// --- Validation (R-02, AC-04) -----------------------------------------------------

	@Test
	void ac04_withoutSymptoms_isRejected() throws Exception {
		String calf = calfInGuachera("0000000306");
		create(calf, "[]", null, PEON).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Marcá al menos un síntoma."));
		mvc.perform(post("/api/v1/alerts").contentType(APPLICATION_JSON)
				.content("{\"calfId\":\"" + calf + "\",\"performedBy\":\"" + PEON + "\"}"))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("Marcá al menos un síntoma."));
	}

	@Test
	void ac04_otroWithoutNote_isRejected_butAcceptedWithNote() throws Exception {
		String calf = calfInGuachera("0000000307");
		create(calf, "[\"OTRO\"]", null, PEON).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Contá qué le ves al ternero."));
		create(calf, "[\"OTRO\"]", "   ", PEON).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Contá qué le ves al ternero."));
		create(calf, "[\"OTRO\"]", "le sale sangre de la nariz", PEON).andExpect(status().isCreated());
	}

	@Test
	void note_overFiveHundredCharacters_isRejected() throws Exception {
		String calf = calfInGuachera("0000000308");
		create(calf, "[\"COJERA\"]", "x".repeat(501), PEON).andExpect(status().isBadRequest());
	}

	@Test
	void duplicatedSymptoms_areStoredOnce() throws Exception {
		String calf = calfInGuachera("0000000309");
		create(calf, "[\"COJERA\",\"COJERA\"]", null, PEON).andExpect(status().isCreated())
				.andExpect(jsonPath("$.symptoms", hasSize(1)));
	}

	// --- One open alert per calf (S-A1) ----------------------------------------------------

	@Test
	void sA1_secondAlertWhileOpen_isConflict_butAllowedAfterClosing() throws Exception {
		String calf = calfInGuachera("0000000310");
		String id = idOf(create(calf, "[\"FIEBRE\"]", null, PEON).andExpect(status().isCreated()));
		create(calf, "[\"DIARREA\"]", null, PEON).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("Este ternero ya tiene una alerta abierta."));
		act(id, "seen", "{\"performedBy\":\"" + VET_GUACHERA + "\"}").andExpect(status().isOk());
		create(calf, "[\"DIARREA\"]", null, PEON).andExpect(status().isConflict());
		act(id, "close", "{\"note\":\"falsa alarma\",\"performedBy\":\"" + VET_GUACHERA + "\"}")
				.andExpect(status().isOk());
		create(calf, "[\"DIARREA\"]", null, PEON).andExpect(status().isCreated());
	}

	// --- Handling (R-05, AC-05, AC-06) ------------------------------------------------------

	@Test
	void ac05_vetMarksSeenThenCloses_peonSeesTheNote() throws Exception {
		String calf = calfInRecria("0000000311");
		String id = idOf(create(calf, "[\"RESPIRATORIO\"]", null, OPERARIO).andExpect(status().isCreated()));

		clock.set(NOW.plusMinutes(10));
		act(id, "seen", "{\"performedBy\":\"" + VET_RECRIA + "\"}").andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("VISTA")).andExpect(jsonPath("$.seenBy").value(VET_RECRIA))
				.andExpect(jsonPath("$.seenAt").value("2026-12-14T09:50:00"));
		mvc.perform(get("/api/v1/alerts/count").param("area", "RECRIA")).andExpect(jsonPath("$.open").value(1));

		clock.set(NOW.plusMinutes(30));
		act(id, "close", "{\"note\":\"tratado con Florfenicol\",\"performedBy\":\"" + VET_RECRIA + "\"}")
				.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CERRADA"))
				.andExpect(jsonPath("$.closedBy").value(VET_RECRIA))
				.andExpect(jsonPath("$.closedAt").value("2026-12-14T10:10:00"))
				.andExpect(jsonPath("$.closingNote").value("tratado con Florfenicol"))
				.andExpect(jsonPath("$.seenBy").value(VET_RECRIA));

		mvc.perform(get("/api/v1/alerts/count").param("area", "RECRIA")).andExpect(jsonPath("$.open").value(0));
		mvc.perform(get("/api/v1/alerts").param("reportedBy", OPERARIO)).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].status").value("CERRADA"))
				.andExpect(jsonPath("$[0].closingNote").value("tratado con Florfenicol"));
		assertEquals("CERRADA", jdbc.queryForObject("select status from calf_alert", String.class));
	}

	@Test
	void vetCanCloseDirectlyFromOpen() throws Exception {
		String id = idOf(create(calfInGuachera("0000000312"), "[\"FIEBRE\"]", null, PEON));
		act(id, "close", "{\"note\":\"falsa alarma\",\"performedBy\":\"" + VET_GUACHERA + "\"}")
				.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CERRADA"))
				.andExpect(jsonPath("$.seenBy").doesNotExist());
	}

	@Test
	void ac05_closeWithoutNote_isRejected_andStaysOpen() throws Exception {
		String id = idOf(create(calfInGuachera("0000000313"), "[\"FIEBRE\"]", null, PEON));
		act(id, "close", "{\"note\":\"  \",\"performedBy\":\"" + VET_GUACHERA + "\"}").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Escribí cómo se resolvió la alerta."));
		act(id, "close", "{\"performedBy\":\"" + VET_GUACHERA + "\"}").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Escribí cómo se resolvió la alerta."));
		mvc.perform(get("/api/v1/alerts")).andExpect(jsonPath("$[0].status").value("ABIERTA"));
	}

	@Test
	void ac05_closedAlert_cannotChangeAgain() throws Exception {
		String id = idOf(create(calfInGuachera("0000000314"), "[\"FIEBRE\"]", null, PEON));
		String body = "{\"note\":\"ok\",\"performedBy\":\"" + VET_GUACHERA + "\"}";
		act(id, "close", body).andExpect(status().isOk());
		act(id, "close", body).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("La alerta ya está cerrada."));
		act(id, "seen", "{\"performedBy\":\"" + VET_GUACHERA + "\"}").andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("La alerta ya está cerrada."));
	}

	@Test
	void ac06_vetOfAnotherArea_orStaff_areForbidden() throws Exception {
		String id = idOf(create(calfInGuachera("0000000315"), "[\"FIEBRE\"]", null, PEON));
		String msg = "Solo el veterinario a cargo del área puede atender la alerta.";
		act(id, "seen", "{\"performedBy\":\"" + VET_RECRIA + "\"}").andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message").value(msg));
		act(id, "close", "{\"note\":\"x\",\"performedBy\":\"" + VET_RECRIA + "\"}").andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message").value(msg));
		act(id, "seen", "{\"performedBy\":\"" + PEON + "\"}").andExpect(status().isForbidden());
		mvc.perform(get("/api/v1/alerts")).andExpect(jsonPath("$[0].status").value("ABIERTA"))
				.andExpect(jsonPath("$[0].seenBy").doesNotExist());
	}

	@Test
	void unknownAlert_isNotFound() throws Exception {
		act("00000000-0000-0000-0000-000000000009", "seen", "{\"performedBy\":\"" + VET_GUACHERA + "\"}")
				.andExpect(status().isNotFound()).andExpect(jsonPath("$.message").value("No existe la alerta."));
		act("00000000-0000-0000-0000-000000000009", "close",
				"{\"note\":\"x\",\"performedBy\":\"" + VET_GUACHERA + "\"}").andExpect(status().isNotFound());
	}

	// --- Listing (R-04, R-07) ------------------------------------------------------------------

	@Test
	void listing_isNewestFirst_andFiltersByOpenAndReporter() throws Exception {
		String c1 = calfInGuachera("0000000316");
		String c2 = calfInGuachera("0000000317");
		String c3 = calfInRecria("0000000318");
		String first = idOf(create(c1, "[\"FIEBRE\"]", null, PEON));
		clock.set(NOW.plusMinutes(5));
		String second = idOf(create(c2, "[\"COJERA\"]", null, PEON));
		clock.set(NOW.plusMinutes(10));
		String third = idOf(create(c3, "[\"DIARREA\"]", null, OPERARIO));
		act(first, "close", "{\"note\":\"ok\",\"performedBy\":\"" + VET_GUACHERA + "\"}").andExpect(status().isOk());

		mvc.perform(get("/api/v1/alerts")).andExpect(jsonPath("$", hasSize(3))).andExpect(jsonPath("$[0].id").value(third))
				.andExpect(jsonPath("$[1].id").value(second)).andExpect(jsonPath("$[2].id").value(first));
		mvc.perform(get("/api/v1/alerts").param("open", "true")).andExpect(jsonPath("$", hasSize(2)));
		mvc.perform(get("/api/v1/alerts").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[0].id").value(second));
		mvc.perform(get("/api/v1/alerts").param("area", "GUACHERA").param("open", "true"))
				.andExpect(jsonPath("$", hasSize(1)));
		mvc.perform(get("/api/v1/alerts").param("reportedBy", PEON)).andExpect(jsonPath("$", hasSize(2)));
		mvc.perform(get("/api/v1/alerts").param("reportedBy", OPERARIO)).andExpect(jsonPath("$", hasSize(1)));
		mvc.perform(get("/api/v1/alerts/count").param("area", "GUACHERA")).andExpect(jsonPath("$.open").value(1));
		mvc.perform(get("/api/v1/alerts/count")).andExpect(jsonPath("$.open").value(2));
	}

	// --- Helpers ---------------------------------------------------------------------------------

	private ResultActions create(String calfId, String symptoms, String note, String by) throws Exception {
		String noteJson = note == null ? "" : ",\"note\":\"" + note + "\"";
		return mvc.perform(post("/api/v1/alerts").contentType(APPLICATION_JSON).content("{\"calfId\":\"" + calfId
				+ "\",\"symptoms\":" + symptoms + noteJson + ",\"performedBy\":\"" + by + "\"}"));
	}

	private ResultActions act(String id, String action, String body) throws Exception {
		return mvc.perform(post("/api/v1/alerts/{id}/{action}", id, action).contentType(APPLICATION_JSON).content(body));
	}

	private String idOf(ResultActions result) throws Exception {
		return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id");
	}

	private String calfInGuachera(String senasaId) throws Exception {
		String id = register(senasaId);
		mvc.perform(post("/api/v1/guachera/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"" + senasaId
						+ "\",\"admissionWeightKg\":41.5,\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk());
		return id;
	}

	private String calfInRecria(String senasaId) throws Exception {
		String id = calfInGuachera(senasaId);
		clock.set(NOW.plusDays(57));
		mvc.perform(post("/api/v1/guachera/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"vet@campo.com\"}")).andExpect(status().isOk());
		String pens = mvc.perform(get("/api/v1/recria/pens")).andReturn().getResponse().getContentAsString();
		String penId = JsonPath.read(pens, "$[0].id");
		mvc.perform(post("/api/v1/recria/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"penId\":\"" + penId + "\",\"performedBy\":\"" + OPERARIO + "\"}"))
				.andExpect(status().isOk());
		clock.set(NOW);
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
