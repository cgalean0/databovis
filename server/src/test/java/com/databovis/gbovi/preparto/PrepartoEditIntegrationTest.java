package com.databovis.gbovi.preparto;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.support.MutableClock;
import com.jayway.jsonpath.JsonPath;

/**
 * Feature 025: the partero edits the whole record of a calf still in preparto.
 * Recorded treatments stay (RNF-02); an edit only adds new ones, and every edit
 * goes on the timeline with its author.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
@Import(PrepartoEditIntegrationTest.ClockTestConfig.class)
class PrepartoEditIntegrationTest {

	private static final ZoneId ZONE = ZoneId.of("America/Argentina/Cordoba");

	private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 21, 10, 0);

	private static final String PARTERO = "partero@campo.com";

	@Autowired
	private MockMvc mvc;

	@Autowired
	private MutableClock clock;

	@BeforeEach
	void resetClock() {
		clock.set(NOW);
	}

	@Test
	void edit_changesTheRecordKeepsTreatmentsAddsNewOnesAndLogsTheAuthor() throws Exception {
		String id = register("0000000001");

		mvc.perform(put("/api/v1/preparto/calves/" + id).contentType(APPLICATION_JSON)
				.content(edit("0000000001", "5667", 41.5, "DEPRIMIDO",
						"[{\"drug\":\"DEXA\",\"dose\":\"2 ml\",\"appliedAt\":\"09:30:00\"}]")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.caravana").value("5667"))
				.andExpect(jsonPath("$.weightKg").value(41.5))
				.andExpect(jsonPath("$.generalState").value("DEPRIMIDO"))
				.andExpect(jsonPath("$.status").value("EN_PREPARTO"))
				.andExpect(jsonPath("$.treatments", hasSize(2)))
				.andExpect(jsonPath("$.treatments[0].drug").value("ATB"))
				.andExpect(jsonPath("$.treatments[1].drug").value("DEXA"))
				.andExpect(jsonPath("$.treatments[1].dose").value("2 ml"))
				.andExpect(jsonPath("$.events", hasSize(2)))
				.andExpect(jsonPath("$.events[1].type").value("UPDATED"))
				.andExpect(jsonPath("$.events[1].performedBy").value(PARTERO))
				.andExpect(jsonPath("$.events[1].detail").value(containsString("+ DEXA 2 ml")));

		mvc.perform(get("/api/v1/calves/" + id))
				.andExpect(jsonPath("$.caravana").value("5667"))
				.andExpect(jsonPath("$.treatments", hasSize(2)));
	}

	@Test
	void edit_toABotonAnotherCalfUses_returns409AndChangesNothing() throws Exception {
		String id = register("0000000001");
		register("0000000002");

		mvc.perform(put("/api/v1/preparto/calves/" + id).contentType(APPLICATION_JSON)
				.content(edit("0000000002", "1234567890", 38.0, "ESTABLE", "[]")))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value(containsString("0000000002")));

		mvc.perform(get("/api/v1/calves/" + id)).andExpect(jsonPath("$.senasaId").value("0000000001"));
	}

	@Test
	void edit_afterGuacheraAdmittedTheCalf_returns409() throws Exception {
		String id = register("0000000001");
		mvc.perform(post("/api/v1/calves/" + id + "/admission").contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000001\",\"admissionWeightKg\":39.0,\"performedBy\":\"veterinario@campo.com\"}"))
				.andExpect(status().isOk());

		mvc.perform(put("/api/v1/preparto/calves/" + id).contentType(APPLICATION_JSON)
				.content(edit("0000000001", "1234567890", 40.0, "ESTABLE", "[]")))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("Solo un ternero en Pre-parto puede editarse."));
	}

	@Test
	void death_throughPreparto_afterGuacheraAdmittedTheCalf_returns409AndTheCalfStaysAlive() throws Exception {
		// Once the calf left preparto the partero can do nothing with it, even from a stale list.
		String id = register("0000000001");
		mvc.perform(post("/api/v1/calves/" + id + "/admission").contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000001\",\"admissionWeightKg\":39.0,\"performedBy\":\"veterinario@campo.com\"}"))
				.andExpect(status().isOk());

		mvc.perform(post("/api/v1/preparto/calves/" + id + "/death").contentType(APPLICATION_JSON)
				.content("{\"at\":\"%s\",\"category\":\"DIARREA\",\"detail\":\"x\",\"performedBy\":\"%s\"}"
						.formatted(NOW, PARTERO)))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("El ternero ya no está en Pre-parto."));

		mvc.perform(get("/api/v1/calves/" + id)).andExpect(jsonPath("$.status").value("EN_GUACHERA"));
	}

	@Test
	void edit_withoutAuthor_returns400() throws Exception {
		String id = register("0000000001");

		mvc.perform(put("/api/v1/preparto/calves/" + id).contentType(APPLICATION_JSON)
				.content(edit("0000000001", "1234567890", 40.0, "ESTABLE", "[]").replace(PARTERO, "")))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(containsString("performedBy")));
	}

	@Test
	void edit_withNothingChanged_returns200WithoutANewEvent() throws Exception {
		String id = register("0000000001");

		mvc.perform(put("/api/v1/preparto/calves/" + id).contentType(APPLICATION_JSON)
				.content(edit("0000000001", "1234567890", 38.0, "ESTABLE", "[]")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.events", hasSize(1)));
	}

	@Test
	void register_withColostrumDonor_storesAndReturnsIt() throws Exception {
		String id = JsonPath.read(mvc.perform(post("/api/v1/preparto/calves").contentType(APPLICATION_JSON)
				.content(registration("0000000001").replace("\"colostrumBrix\":22.5,",
						"\"colostrumBrix\":22.5,\"colostrumDonorCow\":\"0000000222\",")))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.colostrumDonorCow").value("0000000222"))
				.andReturn().getResponse().getContentAsString(), "$.id");

		mvc.perform(get("/api/v1/calves/" + id)).andExpect(jsonPath("$.colostrumDonorCow").value("0000000222"));
	}

	@Test
	void register_withoutColostrumDonor_stillWorksAndReturnsNull() throws Exception {
		String id = register("0000000001");

		mvc.perform(get("/api/v1/calves/" + id))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.colostrumDonorCow").value(nullValue()));
	}

	@Test
	void register_withColostrumDonorOutOfFormat_returns400() throws Exception {
		mvc.perform(post("/api/v1/preparto/calves").contentType(APPLICATION_JSON)
				.content(registration("0000000001").replace("\"colostrumBrix\":22.5,",
						"\"colostrumBrix\":22.5,\"colostrumDonorCow\":\"VCA-1\",")))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(containsString("donante")));
	}

	@Test
	void edit_setsTheColostrumDonorAndLogsTheChange() throws Exception {
		String id = register("0000000001");

		mvc.perform(put("/api/v1/preparto/calves/" + id).contentType(APPLICATION_JSON)
				.content(edit("0000000001", "1234567890", 38.0, "ESTABLE", "[]").replace("\"colostrumBrix\":22.5,",
						"\"colostrumBrix\":22.5,\"colostrumDonorCow\":\"0000000222\",")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.colostrumDonorCow").value("0000000222"))
				.andExpect(jsonPath("$.events", hasSize(2)))
				.andExpect(jsonPath("$.events[1].detail").value(containsString("Donante calostro")));
	}

	private String register(String senasaId) throws Exception {
		String response = mvc.perform(post("/api/v1/preparto/calves").contentType(APPLICATION_JSON)
				.content(registration(senasaId)))
				.andExpect(status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();
		return JsonPath.read(response, "$.id");
	}

	private String registration(String senasaId) {
		return """
				{"senasaId":"%s","caravana":"1234567890","birthDateTime":"%s","birthType":"A1","sex":"M",
				 "weightKg":38.0,"motherCow":"0000000147","colostrumGiven":true,"colostrumTime":"07:00:00",
				 "colostrumBrix":22.5,"generalState":"ESTABLE","mucousColor":"ROSADO",
				 "suctionReflex":"NORMAL","stands":true,"notes":"",
				 "treatments":[{"drug":"ATB","dose":"5 ml","appliedAt":"06:00:00"}],"createdBy":"%s"}
				""".formatted(senasaId, NOW.minusHours(5), PARTERO);
	}

	/** The same registration fields, with the author of the edit and only the treatments to add. */
	private String edit(String senasaId, String caravana, double weight, String generalState, String newTreatments) {
		return """
				{"senasaId":"%s","caravana":"%s","birthDateTime":"%s","birthType":"A1","sex":"M",
				 "weightKg":%s,"motherCow":"0000000147","colostrumGiven":true,"colostrumTime":"07:00:00",
				 "colostrumBrix":22.5,"generalState":"%s","mucousColor":"ROSADO",
				 "suctionReflex":"NORMAL","stands":true,"notes":"",
				 "newTreatments":%s,"performedBy":"%s"}
				""".formatted(senasaId, caravana, NOW.minusHours(5), weight, generalState, newTreatments, PARTERO);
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
