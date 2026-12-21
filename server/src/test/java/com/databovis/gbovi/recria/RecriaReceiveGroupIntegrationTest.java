package com.databovis.gbovi.recria;

import static org.hamcrest.Matchers.containsString;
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

/**
 * Recría receives a group that exited guachera: accepts all of it or rejects some
 * animals with a reason; rejected animals go back to guachera (feature 024, S5).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
@Import(RecriaReceiveGroupIntegrationTest.ClockTestConfig.class)
class RecriaReceiveGroupIntegrationTest {

	private static final ZoneId ZONE = ZoneId.of("America/Argentina/Cordoba");

	private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 14, 9, 40);

	private static final String GUACHERA_VET = "veterinario@campo.com";

	private static final String OPERARIO = "recria@campo.com";

	@Autowired
	private MockMvc mvc;

	@Autowired
	private MutableClock clock;

	private int nextSenasa = 0;

	@BeforeEach
	void resetClock() {
		clock.set(NOW);
	}

	@Test
	void s5_aGroupThatExitsGuachera_reachesRecriaAsOneGroup() throws Exception {
		String a = calfInGuachera("1110000001");
		String b = calfInGuachera("1110000002");
		String group = exitGroup(a, b);
		mvc.perform(get("/api/v1/recria/arrivals")).andExpect(status().isOk())
				.andExpect(jsonPath("$[?(@.groupId=='" + group + "')].calves[*].id", hasSize(2)))
				.andExpect(jsonPath("$[?(@.groupId=='" + group + "')].sentBy").value(GUACHERA_VET));
	}

	@Test
	void s5_aCalfThatExitsAlone_arrivesWithoutGroup() throws Exception {
		String a = calfInGuachera("1110000003");
		clock.set(NOW.plusDays(57));
		mvc.perform(post("/api/v1/guachera/calves/{id}/exit", a).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + GUACHERA_VET + "\"}")).andExpect(status().isOk());
		mvc.perform(get("/api/v1/recria/arrivals"))
				.andExpect(jsonPath("$[?(@.groupId == null)].calves[?(@.id=='" + a + "')]", hasSize(1)));
	}

	@Test
	void s5_acceptingTheWholeGroup_admitsEveryCalfIntoThePen() throws Exception {
		String a = calfInGuachera("1110000004");
		String b = calfInGuachera("1110000005");
		exitGroup(a, b);
		receive(pen(), List.of(a, b), "").andExpect(status().isOk()).andExpect(jsonPath("$.admitted").value(2))
				.andExpect(jsonPath("$.rejected").value(0));
		mvc.perform(get("/api/v1/calves/{id}", a)).andExpect(jsonPath("$.status").value("EN_RECRIA"));
		mvc.perform(get("/api/v1/calves/{id}", b)).andExpect(jsonPath("$.status").value("EN_RECRIA"));
		mvc.perform(get("/api/v1/recria/arrivals")).andExpect(jsonPath("$[*].calves[?(@.id=='" + a + "')]", hasSize(0)));
	}

	@Test
	void s5_aRejectedCalf_goesBackToGuachera_withItsReason_forTheGuacheraVet() throws Exception {
		String a = calfInGuachera("1110000006");
		String b = calfInGuachera("1110000007");
		exitGroup(a, b);
		receive(pen(), List.of(a), rejected(b, "Diarrea, no está para el traslado")).andExpect(status().isOk())
				.andExpect(jsonPath("$.admitted").value(1)).andExpect(jsonPath("$.rejected").value(1));
		mvc.perform(get("/api/v1/calves/{id}", a)).andExpect(jsonPath("$.status").value("EN_RECRIA"));
		mvc.perform(get("/api/v1/calves/{id}", b)).andExpect(jsonPath("$.status").value("EN_GUACHERA"))
				.andExpect(jsonPath("$.events[?(@.type=='RETURNED')].detail")
						.value("Rechazado por Recría: Diarrea, no está para el traslado"))
				.andExpect(jsonPath("$.events[?(@.type=='RETURNED')].performedBy").value(OPERARIO));
		mvc.perform(get("/api/v1/guachera/returns")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].calfId").value(b))
				.andExpect(jsonPath("$[0].reason").value("Diarrea, no está para el traslado"))
				.andExpect(jsonPath("$[0].rejectedBy").value(OPERARIO));
	}

	@Test
	void s5_theGuacheraVetDecides_aPenOrTakingItOffTheList() throws Exception {
		String a = calfInGuachera("1110000008");
		String b = calfInGuachera("1110000009");
		exitGroup(a, b);
		receive(null, List.of(), rejected(a, "Bajo peso") + "," + rejected(b, "Tos")).andExpect(status().isOk());
		mvc.perform(get("/api/v1/guachera/returns")).andExpect(jsonPath("$", hasSize(2)));
		String guacheraPen = JsonPath.read(mvc.perform(post("/api/v1/guachera/pens").contentType(APPLICATION_JSON)
				.content("{\"kind\":\"MACHOS\",\"name\":\"Vuelta\",\"performedBy\":\"" + GUACHERA_VET + "\"}"))
				.andReturn().getResponse().getContentAsString(), "$.id");
		mvc.perform(post("/api/v1/guachera/calves/{id}/pen", a).contentType(APPLICATION_JSON)
				.content("{\"penId\":\"" + guacheraPen + "\",\"performedBy\":\"" + GUACHERA_VET + "\"}"))
				.andExpect(status().isOk());
		mvc.perform(post("/api/v1/guachera/returns/{id}/resolve", b).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + GUACHERA_VET + "\"}")).andExpect(status().isNoContent());
		mvc.perform(get("/api/v1/guachera/returns")).andExpect(jsonPath("$", hasSize(0)));
		// A returned calf can exit again.
		String again = exitGroup(b);
		mvc.perform(get("/api/v1/recria/arrivals"))
				.andExpect(jsonPath("$[?(@.groupId=='" + again + "')].calves[*].id", hasSize(1)));
	}

	@Test
	void s5_everyRejectionNeedsAReason_andAcceptedCalvesNeedAPen() throws Exception {
		String a = calfInGuachera("1110000010");
		String b = calfInGuachera("1110000011");
		exitGroup(a, b);
		receive(pen(), List.of(a), rejected(b, " ")).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Indicá el motivo del rechazo de 1110000011."));
		receive(null, List.of(a, b), "").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Elegí el corral del animal."));
		receive(pen(), List.of(), "").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Elegí al menos un animal."));
		mvc.perform(get("/api/v1/calves/{id}", a)).andExpect(jsonPath("$.status").value("EGRESADO_TRANSICION"));
	}

	@Test
	void s5_onlyCalvesReadyForRecria_andOnlyRecriaStaff() throws Exception {
		String inGuachera = calfInGuachera("1110000012");
		receive(pen(), List.of(inGuachera), "").andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("1110000012: el ternero no está listo para ingresar a Recría."));
		String a = calfInGuachera("1110000013");
		exitGroup(a);
		mvc.perform(post("/api/v1/recria/arrivals/receive").contentType(APPLICATION_JSON)
				.content(body(pen(), List.of(a), "", GUACHERA_VET))).andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message", containsString("Recría")));
	}

	// --- helpers -----------------------------------------------------------------------

	private ResultActions receive(String penId, List<String> accepted, String rejectedJson) throws Exception {
		return mvc.perform(post("/api/v1/recria/arrivals/receive").contentType(APPLICATION_JSON)
				.content(body(penId, accepted, rejectedJson, OPERARIO)));
	}

	private static String body(String penId, List<String> accepted, String rejectedJson, String by) {
		String ids = accepted.stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(","));
		return "{" + (penId == null ? "" : "\"penId\":\"" + penId + "\",") + "\"accepted\":[" + ids + "],\"rejected\":["
				+ rejectedJson + "],\"performedBy\":\"" + by + "\"}";
	}

	private static String rejected(String calfId, String reason) {
		return "{\"calfId\":\"" + calfId + "\",\"reason\":\"" + reason + "\"}";
	}

	private String pen() throws Exception {
		return JsonPath.read(mvc.perform(get("/api/v1/recria/pens")).andReturn().getResponse().getContentAsString(),
				"$[0].id");
	}

	private String exitGroup(String... calfIds) throws Exception {
		clock.set(NOW.plusDays(57));
		String ids = List.of(calfIds).stream().map(id -> "\"" + id + "\"").collect(Collectors.joining(","));
		String response = mvc.perform(post("/api/v1/guachera/group-events").contentType(APPLICATION_JSON)
				.content("{\"type\":\"EGRESAR\",\"calfIds\":[" + ids + "],\"performedBy\":\"" + GUACHERA_VET + "\"}"))
				.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		return JsonPath.read(response, "$.id");
	}

	private String calfInGuachera(String caravana) throws Exception {
		nextSenasa++;
		String senasaId = "%010d".formatted(6_000_000_000L + nextSenasa);
		String response = mvc.perform(post("/api/v1/preparto/calves").contentType(APPLICATION_JSON)
				.content("""
						{"senasaId":"%s","caravana":"%s","birthDateTime":"%s","birthType":"A1","sex":"M",
						 "weightKg":38.0,"motherCow":"0000000147","colostrumGiven":true,"colostrumTime":"07:00:00",
						 "colostrumBrix":22.5,"generalState":"ESTABLE","mucousColor":"ROSADO",
						 "suctionReflex":"NORMAL","stands":true,"notes":"","createdBy":"partero@campo.com"}
						""".formatted(senasaId, caravana, NOW.minusHours(6))))
				.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
		String id = JsonPath.read(response, "$.id");
		mvc.perform(post("/api/v1/guachera/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"" + senasaId + "\",\"admissionWeightKg\":41.5,\"performedBy\":\""
						+ GUACHERA_VET + "\"}"))
				.andExpect(status().isOk());
		return id;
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
