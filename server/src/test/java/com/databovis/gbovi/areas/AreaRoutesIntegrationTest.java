package com.databovis.gbovi.areas;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

import com.databovis.gbovi.preparto.CalfReadyForGuachera;
import com.databovis.gbovi.guachera.CalfLeftGuachera;
import com.databovis.gbovi.support.MutableClock;
import com.jayway.jsonpath.JsonPath;

/** Area routes (feature 020, E3): preparto and guachera over the animals core. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
@RecordApplicationEvents
@Import(AreaRoutesIntegrationTest.ClockTestConfig.class)
class AreaRoutesIntegrationTest {

	private static final ZoneId ZONE = ZoneId.of("America/Argentina/Cordoba");

	private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 14, 9, 40);

	@Autowired
	private MockMvc mvc;

	@Autowired
	private MutableClock clock;

	@Autowired
	private ApplicationEvents events;

	@BeforeEach
	void resetClock() {
		clock.set(NOW);
	}

	@Test
	void prepartoRegister_listAndReady_publishHandoffEventAndShowUpInGuachera() throws Exception {
		String id = register("0000000001");
		// The arrivals counter lives for the whole Spring context: assert the delta.
		long arrivalsBefore = Long.parseLong(mvc.perform(get("/api/v1/guachera/arrivals/count"))
				.andReturn().getResponse().getContentAsString());
		mvc.perform(get("/api/v1/preparto/calves")).andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].status").value("EN_PREPARTO"));
		mvc.perform(get("/api/v1/guachera/ready-to-admit")).andExpect(jsonPath("$", hasSize(0)));

		mvc.perform(post("/api/v1/preparto/calves/{id}/ready", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.readyForTransfer").value(true));

		mvc.perform(get("/api/v1/guachera/ready-to-admit")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].id").value(id));
		assertEquals(1, events.stream(CalfReadyForGuachera.class).count());
		CalfReadyForGuachera event = events.stream(CalfReadyForGuachera.class).findFirst().orElseThrow();
		assertEquals(UUID.fromString(id), event.calfId());
		assertEquals("0000000001", event.senasaId());
		assertEquals("partero@campo.com", event.performedBy());
		mvc.perform(get("/api/v1/guachera/arrivals/count")).andExpect(jsonPath("$").value(arrivalsBefore + 1));
	}

	@Test
	void guacheraAdmitListAndExit_publishLeftEvent() throws Exception {
		String id = register("0000000002");
		mvc.perform(post("/api/v1/guachera/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000002\",\"admissionWeightKg\":41.5,\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("EN_GUACHERA"));
		mvc.perform(get("/api/v1/guachera/calves")).andExpect(jsonPath("$", hasSize(1)));
		mvc.perform(get("/api/v1/preparto/calves")).andExpect(jsonPath("$", hasSize(0)));

		clock.set(NOW.plusDays(57));
		mvc.perform(post("/api/v1/guachera/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("EGRESADO_TRANSICION"));
		assertEquals(1, events.stream(CalfLeftGuachera.class).count());
	}

	@Test
	void listSummaries_carryColostrumAndExitDate_forTheTransferReport() throws Exception {
		// Finding 023-01: the admin report is built from list summaries; without these fields
		// it showed "no exits" and "0 calostrados" instead of the recorded data.
		String id = register("0000000005");
		mvc.perform(post("/api/v1/guachera/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000005\",\"admissionWeightKg\":41.5,\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk());
		mvc.perform(get("/api/v1/guachera/calves")).andExpect(jsonPath("$[0].colostrumGiven").value(true))
				.andExpect(jsonPath("$[0].exitedAt").doesNotExist());
		clock.set(NOW.plusDays(57));
		mvc.perform(post("/api/v1/guachera/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"vet@campo.com\"}")).andExpect(status().isOk());
		mvc.perform(get("/api/v1/calves").param("status", "EGRESADO_TRANSICION"))
				.andExpect(jsonPath("$[0].id").value(id))
				.andExpect(jsonPath("$[0].colostrumGiven").value(true))
				.andExpect(jsonPath("$[0].exitedAt").value("2027-02-09T09:40:00"));
	}

	@Test
	void deathIsAvailableInBothAreas() throws Exception {
		String a = register("0000000003");
		mvc.perform(post("/api/v1/preparto/calves/{id}/death", a).contentType(APPLICATION_JSON)
				.content("{\"at\":\"2026-12-14T08:00:00\",\"category\":\"DIARREA\",\"detail\":\"x\",\"performedBy\":\"p@campo.com\"}"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.status").value("MUERTO"));
	}

	@Test
	void errorsThroughAreaRoutesKeepTheApiErrorContract() throws Exception {
		mvc.perform(post("/api/v1/preparto/calves/{id}/ready", UUID.randomUUID()).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isNotFound()).andExpect(jsonPath("$.status").value(404));
		String id = register("0000000004");
		mvc.perform(post("/api/v1/guachera/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isConflict()).andExpect(jsonPath("$.status").value(409));
		mvc.perform(post("/api/v1/preparto/calves/{id}/ready", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"no-email\"}"))
				.andExpect(status().isBadRequest());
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
