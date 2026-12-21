package com.databovis.gbovi.guachera;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.stream.Collectors;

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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.support.MutableClock;
import com.jayway.jsonpath.JsonPath;

/** Group events over guachera calves: tratamiento, deslechar, egresar (feature 024, S4). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
@Import(GuacheraGroupEventsIntegrationTest.ClockTestConfig.class)
class GuacheraGroupEventsIntegrationTest {

	private static final ZoneId ZONE = ZoneId.of("America/Argentina/Cordoba");

	private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 14, 9, 40);

	private static final String VET = "veterinario@campo.com";

	private static final String PEON = "guachera@campo.com";

	@Autowired
	private MockMvc mvc;

	@Autowired
	private MutableClock clock;

	private int nextSenasa = 0;

	@BeforeEach
	void resetClock() {
		clock.set(NOW);
	}

	// --- Tratamiento (L6, L8) --------------------------------------------------------

	@Test
	void s4_aGroupTreatment_isRecordedOnTheTimelineOfEachCalf_withTheSameNameAndDate() throws Exception {
		String a = calfInGuachera("M");
		String b = calfInGuachera("M");
		clock.set(NOW.plusDays(10));
		event("TRATAMIENTO", List.of(a, b), "Desparasitación", null).andExpect(status().isCreated())
				.andExpect(jsonPath("$.type").value("TRATAMIENTO")).andExpect(jsonPath("$.treatment").value("Desparasitación"))
				.andExpect(jsonPath("$.appliedAt").value("2026-12-24T09:40:00"))
				.andExpect(jsonPath("$.performedBy").value(VET)).andExpect(jsonPath("$.calfIds", hasSize(2)));
		for (String calf : List.of(a, b)) {
			mvc.perform(get("/api/v1/calves/{id}", calf)).andExpect(status().isOk())
					.andExpect(jsonPath("$.events[?(@.type=='TREATED')].detail").value("Desparasitación"))
					.andExpect(jsonPath("$.events[?(@.type=='TREATED')].at").value("2026-12-24T09:40:00"))
					.andExpect(jsonPath("$.events[?(@.type=='TREATED')].performedBy").value(VET));
			mvc.perform(get("/api/v1/guachera/calves/{id}/group-events", calf)).andExpect(jsonPath("$", hasSize(1)))
					.andExpect(jsonPath("$[0].treatment").value("Desparasitación"));
		}
	}

	@Test
	void s4_aTreatmentWithAGivenDate_usesItForTheWholeGroup() throws Exception {
		String a = calfInGuachera("H");
		clock.set(NOW.plusDays(3));
		event("TRATAMIENTO", List.of(a), "Vacuna Rotavirus", NOW.plusDays(2).toString())
				.andExpect(status().isCreated()).andExpect(jsonPath("$.appliedAt").value("2026-12-16T09:40:00"));
		mvc.perform(get("/api/v1/calves/{id}", a))
				.andExpect(jsonPath("$.events[?(@.type=='TREATED')].at").value("2026-12-16T09:40:00"));
	}

	@Test
	void s4_aTreatmentNeedsItsName_andNoFutureDate() throws Exception {
		String a = calfInGuachera("M");
		event("TRATAMIENTO", List.of(a), "  ", null).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Indicá qué se aplicó."));
		event("TRATAMIENTO", List.of(a), "Rotavirus", NOW.plusHours(1).toString()).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("La fecha no puede ser posterior a ahora."));
		mvc.perform(get("/api/v1/guachera/calves/{id}/group-events", a)).andExpect(jsonPath("$", hasSize(0)));
		mvc.perform(get("/api/v1/calves/{id}", a)).andExpect(jsonPath("$.events[?(@.type=='TREATED')]", hasSize(0)));
	}

	// --- Common rules ------------------------------------------------------------------

	@Test
	void s4_needsAtLeastOneAnimal_andOnlyTheVet() throws Exception {
		event("TRATAMIENTO", List.of(), "Rotavirus", null).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Elegí al menos un animal."));
		String a = calfInGuachera("M");
		mvc.perform(post("/api/v1/guachera/group-events").contentType(APPLICATION_JSON)
				.content(body("TRATAMIENTO", List.of(a), "Rotavirus", null, PEON))).andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message").value("Solo el veterinario de Guachera puede manejar los corrales."));
	}

	@Test
	void s4_aCalfOutsideGuachera_rejectsTheWholeGroup_namingIt() throws Exception {
		String a = calfInGuachera("M");
		String inPreparto = register(nextSenasaId(), "M", "9990001234");
		event("TRATAMIENTO", List.of(a, inPreparto), "Rotavirus", null).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("9990001234: el ternero no está en Guachera."));
		mvc.perform(get("/api/v1/guachera/calves/{id}/group-events", a)).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void s4_unknownTypeOrMalformedBody_isBadRequest() throws Exception {
		String a = calfInGuachera("M");
		event("CASTRAR", List.of(a), null, null).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("La solicitud no es válida."));
	}

	// --- Deslechar -----------------------------------------------------------------------

	@Test
	void s4_weaningAGroup_recordsIt_andAWeanedCalfCannotBeWeanedAgain() throws Exception {
		String a = calfInGuachera("M");
		String b = calfInGuachera("M");
		event("DESLECHAR", List.of(a, b), null, null).andExpect(status().isCreated())
				.andExpect(jsonPath("$.type").value("DESLECHAR")).andExpect(jsonPath("$.treatment").doesNotExist());
		mvc.perform(get("/api/v1/guachera/group-events")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].calfIds", hasSize(2)));
		event("DESLECHAR", List.of(b), null, null).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("1234567890: el ternero ya está deslechado."));
	}

	// --- Egresar ---------------------------------------------------------------------------

	@Test
	void s4_exitingAGroup_exitsEveryCalf_andTheyLeaveTheirPen() throws Exception {
		String a = calfInGuachera("M");
		String b = calfInGuachera("M");
		String pen = JsonPath.read(mvc.perform(post("/api/v1/guachera/pens").contentType(APPLICATION_JSON)
				.content("{\"kind\":\"MACHOS\",\"name\":\"Corral A\",\"performedBy\":\"" + VET + "\"}"))
				.andReturn().getResponse().getContentAsString(), "$.id");
		for (String calf : List.of(a, b)) {
			mvc.perform(post("/api/v1/guachera/calves/{id}/pen", calf).contentType(APPLICATION_JSON)
					.content("{\"penId\":\"" + pen + "\",\"performedBy\":\"" + VET + "\"}")).andExpect(status().isOk());
		}
		clock.set(NOW.plusDays(57));
		event("EGRESAR", List.of(a, b), null, null).andExpect(status().isCreated());
		mvc.perform(get("/api/v1/calves/{id}", a)).andExpect(jsonPath("$.status").value("EGRESADO_TRANSICION"));
		mvc.perform(get("/api/v1/calves/{id}", b)).andExpect(jsonPath("$.status").value("EGRESADO_TRANSICION"));
		mvc.perform(get("/api/v1/guachera/pens")).andExpect(jsonPath("$[0].animals").value(0));
		mvc.perform(get("/api/v1/recria/ready-to-admit")).andExpect(jsonPath("$", hasSize(2)));
	}

	@Test
	void s4_exitIsAllOrNothing_whenOneCalfIsTooYoung() throws Exception {
		String old = calfInGuachera("M");
		clock.set(NOW.plusDays(30));
		String young = register(nextSenasaId(), "M", "5550001111");
		admit(young);
		clock.set(NOW.plusDays(57));
		event("EGRESAR", List.of(old, young), null, null).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("5550001111: El ternero no cumple las 8 semanas para egresar."));
		mvc.perform(get("/api/v1/calves/{id}", old)).andExpect(jsonPath("$.status").value("EN_GUACHERA"));
		mvc.perform(get("/api/v1/guachera/group-events")).andExpect(jsonPath("$", hasSize(0)));
	}

	// --- Egreso antes de las 8 semanas, confirmado (feature 026 S10) ---------------------------

	@Test
	void s10_aConfirmedExit_letsCalvesUnderEightWeeksLeave_andTheTimelineSaysSo() throws Exception {
		String old = calfInGuachera("M");
		clock.set(NOW.plusDays(30));
		String young = register(nextSenasaId(), "M", "5550001111");
		admit(young);
		clock.set(NOW.plusDays(57));
		mvc.perform(post("/api/v1/guachera/group-events").contentType(APPLICATION_JSON)
				.content(body("EGRESAR", List.of(old, young), null, null, VET).replace("}", ",\"confirmUnderAge\":true}")))
				.andExpect(status().isCreated());
		for (String calf : List.of(old, young)) {
			mvc.perform(get("/api/v1/calves/{id}", calf)).andExpect(jsonPath("$.status").value("EGRESADO_TRANSICION"));
		}
		mvc.perform(get("/api/v1/calves/{id}", young))
				.andExpect(jsonPath("$.events[?(@.type=='EXITED')].detail")
						.value("Egreso a transición antes de las 8 semanas, confirmado por el veterinario"));
		mvc.perform(get("/api/v1/calves/{id}", old))
				.andExpect(jsonPath("$.events[?(@.type=='EXITED')].detail").value("Egreso a transición"));
		mvc.perform(get("/api/v1/recria/ready-to-admit")).andExpect(jsonPath("$", hasSize(2)));
	}

	@Test
	void s10_theConfirmationSkipsOnlyTheEightWeekRule() throws Exception {
		String young = calfInGuachera("M");
		clock.set(NOW.plusDays(5));
		String future = NOW.plusDays(6).toString();
		mvc.perform(post("/api/v1/guachera/group-events").contentType(APPLICATION_JSON)
				.content(body("EGRESAR", List.of(young), null, future, VET).replace("}", ",\"confirmUnderAge\":true}")))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("La fecha no puede ser posterior a ahora."));
		mvc.perform(get("/api/v1/calves/{id}", young)).andExpect(jsonPath("$.status").value("EN_GUACHERA"));
	}

	// --- helpers ---------------------------------------------------------------------------------

	private ResultActions event(String type, List<String> calfIds, String treatment, String appliedAt) throws Exception {
		return mvc.perform(post("/api/v1/guachera/group-events").contentType(APPLICATION_JSON)
				.content(body(type, calfIds, treatment, appliedAt, VET)));
	}

	private static String body(String type, List<String> calfIds, String treatment, String appliedAt, String by) {
		String ids = calfIds.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(","));
		return "{\"type\":\"" + type + "\",\"calfIds\":[" + ids + "]"
				+ (treatment == null ? "" : ",\"treatment\":\"" + treatment + "\"")
				+ (appliedAt == null ? "" : ",\"appliedAt\":\"" + appliedAt + "\"") + ",\"performedBy\":\"" + by
				+ "\"}";
	}

	private String calfInGuachera(String sex) throws Exception {
		String id = register(nextSenasaId(), sex, "1234567890");
		admit(id);
		return id;
	}

	private void admit(String id) throws Exception {
		String senasaId = JsonPath.read(mvc.perform(get("/api/v1/calves/{id}", id)).andReturn().getResponse()
				.getContentAsString(), "$.senasaId");
		mvc.perform(post("/api/v1/guachera/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"" + senasaId + "\",\"admissionWeightKg\":41.5,\"performedBy\":\"" + VET
						+ "\"}"))
				.andExpect(status().isOk());
	}

	private String nextSenasaId() {
		nextSenasa++;
		return "%010d".formatted(8_000_000_000L + nextSenasa);
	}

	private String register(String senasaId, String sex, String caravana) throws Exception {
		LocalDateTime born = LocalDateTime.now(clock).minusHours(6);
		String response = mvc.perform(post("/api/v1/preparto/calves").contentType(APPLICATION_JSON)
				.content("""
						{"senasaId":"%s","caravana":"%s","birthDateTime":"%s","birthType":"A1","sex":"%s",
						 "weightKg":38.0,"motherCow":"0000000147","colostrumGiven":true,"colostrumTime":"07:00:00",
						 "colostrumBrix":22.5,"generalState":"ESTABLE","mucousColor":"ROSADO",
						 "suctionReflex":"NORMAL","stands":true,"notes":"","createdBy":"partero@campo.com"}
						""".formatted(senasaId, caravana, born, sex)))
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
