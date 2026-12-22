package com.databovis.gbovi.guachera;

import static org.hamcrest.Matchers.hasSize;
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
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.support.MutableClock;
import com.jayway.jsonpath.JsonPath;

/** Passive immunity transfer per calf: serum Brix by refractometry (feature 027, S1). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
@Import(GuacheraImmunityIntegrationTest.ClockTestConfig.class)
class GuacheraImmunityIntegrationTest {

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

	@Test
	void immunity_noneUntilTheVetRecordsOne() throws Exception {
		mvc.perform(get("/api/v1/guachera/immunity")).andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void immunity_recordListAndReplace() throws Exception {
		String calf = calfInGuachera("H");
		clock.set(NOW.plusHours(24));
		record(calf, "9.6", NOW.plusHours(20), VET).andExpect(status().isOk())
				.andExpect(jsonPath("$.calfId").value(calf))
				.andExpect(jsonPath("$.serumBrix").value(9.6))
				.andExpect(jsonPath("$.measuredAt").value("2026-12-15T05:40:00"))
				.andExpect(jsonPath("$.recordedBy").value(VET));
		mvc.perform(get("/api/v1/guachera/immunity")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].calfId").value(calf)).andExpect(jsonPath("$[0].serumBrix").value(9.6));
		record(calf, "8.5", NOW.plusHours(22), VET).andExpect(status().isOk());
		mvc.perform(get("/api/v1/guachera/immunity")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].serumBrix").value(8.5))
				.andExpect(jsonPath("$[0].measuredAt").value("2026-12-15T07:40:00"));
	}

	@Test
	void immunity_serumBrixOutOfRangeOrMissingIs400() throws Exception {
		String calf = calfInGuachera("H");
		record(calf, "20.1", NOW, VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("El Brix sérico debe estar entre 0 y 20."));
		record(calf, "-1", NOW, VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("El Brix sérico debe estar entre 0 y 20."));
		record(calf, "null", NOW, VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("El Brix sérico debe estar entre 0 y 20."));
		record(calf, "9.45", NOW, VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("El Brix sérico admite un decimal como máximo."));
		mvc.perform(get("/api/v1/guachera/immunity")).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void immunity_measurementTimeMustBeBetweenBirthAndNow() throws Exception {
		String calf = calfInGuachera("H");
		record(calf, "9.0", NOW.plusMinutes(1), VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("La medición no puede ser posterior a ahora."));
		record(calf, "9.0", NOW.minusHours(7), VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("La medición no puede ser anterior al nacimiento."));
		mvc.perform(put("/api/v1/guachera/immunity/{id}", calf).contentType(APPLICATION_JSON)
				.content("{\"serumBrix\":9.0,\"performedBy\":\"" + VET + "\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("La fecha y hora de la medición son obligatorias."));
		mvc.perform(get("/api/v1/guachera/immunity")).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void immunity_aCalfNotInGuacheraIs400() throws Exception {
		String calf = register("H");
		record(calf, "9.0", NOW, VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("El ternero no está en Guachera."));
	}

	@Test
	void immunity_onlyTheGuacheraVetWrites() throws Exception {
		String calf = calfInGuachera("H");
		record(calf, "9.0", NOW, PEON).andExpect(status().isForbidden());
		record(calf, "9.0", NOW, "partero@campo.com").andExpect(status().isForbidden());
		mvc.perform(get("/api/v1/guachera/immunity")).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void immunity_staysAfterTheCalfLeavesGuachera() throws Exception {
		// The dashboard reports the immunity of every calf that went through guachera.
		String calf = calfInGuachera("H");
		record(calf, "9.0", NOW, VET).andExpect(status().isOk());
		clock.set(NOW.plusDays(57));
		mvc.perform(post("/api/v1/guachera/calves/{id}/exit", calf).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + VET + "\"}")).andExpect(status().isOk());
		mvc.perform(get("/api/v1/guachera/immunity")).andExpect(jsonPath("$", hasSize(1)));
	}

	private ResultActions record(String calf, String serumBrix, LocalDateTime measuredAt, String by)
			throws Exception {
		return mvc.perform(put("/api/v1/guachera/immunity/{id}", calf).contentType(APPLICATION_JSON)
				.content("{\"serumBrix\":" + serumBrix + ",\"measuredAt\":\"" + measuredAt
						+ "\",\"performedBy\":\"" + by + "\"}"));
	}

	private String calfInGuachera(String sex) throws Exception {
		String senasaId = nextSenasaId();
		String id = register(senasaId, sex);
		mvc.perform(post("/api/v1/guachera/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"" + senasaId + "\",\"admissionWeightKg\":41.5,\"performedBy\":\"" + VET
						+ "\"}"))
				.andExpect(status().isOk());
		return id;
	}

	private String register(String sex) throws Exception {
		return register(nextSenasaId(), sex);
	}

	private String nextSenasaId() {
		nextSenasa++;
		return "%010d".formatted(7_100_000_000L + nextSenasa);
	}

	private String register(String senasaId, String sex) throws Exception {
		String response = mvc.perform(post("/api/v1/preparto/calves").contentType(APPLICATION_JSON)
				.content("""
						{"senasaId":"%s","caravana":"1234567890","birthDateTime":"%s","birthType":"A1","sex":"%s",
						 "weightKg":38.0,"motherCow":"0000000147","colostrumGiven":true,"colostrumTime":"07:00:00",
						 "colostrumBrix":22.5,"generalState":"ESTABLE","mucousColor":"ROSADO",
						 "suctionReflex":"NORMAL","stands":true,"notes":"","createdBy":"partero@campo.com"}
						""".formatted(senasaId, NOW.minusHours(6), sex)))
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
