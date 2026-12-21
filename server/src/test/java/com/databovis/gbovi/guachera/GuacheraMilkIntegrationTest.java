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

/** Feeding delays per calf and the daily milk records (feature 024, S9). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
@Import(GuacheraMilkIntegrationTest.ClockTestConfig.class)
class GuacheraMilkIntegrationTest {

	private static final ZoneId ZONE = ZoneId.of("America/Argentina/Cordoba");

	private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 14, 9, 40);

	private static final String VET = "veterinario@campo.com";

	private static final String PEON = "guachera@campo.com";

	private static final String TODAY = "2026-12-14";

	@Autowired
	private MockMvc mvc;

	@Autowired
	private MutableClock clock;

	private int nextSenasa = 0;

	@BeforeEach
	void resetClock() {
		clock.set(NOW);
	}

	// --- feeding delays ----------------------------------------------------------

	@Test
	void delays_noneUntilTheVetSetsOne() throws Exception {
		mvc.perform(get("/api/v1/guachera/feeding-delays")).andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void delays_setListAndReplace() throws Exception {
		String calf = calfInGuachera("H");
		setDelay(calf, 2, VET).andExpect(status().isOk()).andExpect(jsonPath("$.calfId").value(calf))
				.andExpect(jsonPath("$.weeks").value(2));
		mvc.perform(get("/api/v1/guachera/feeding-delays")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].calfId").value(calf)).andExpect(jsonPath("$[0].weeks").value(2));
		setDelay(calf, 3, VET).andExpect(status().isOk()).andExpect(jsonPath("$.weeks").value(3));
		mvc.perform(get("/api/v1/guachera/feeding-delays")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].weeks").value(3));
	}

	@Test
	void delays_zeroWeeksRemovesIt() throws Exception {
		String calf = calfInGuachera("H");
		setDelay(calf, 1, VET).andExpect(status().isOk());
		setDelay(calf, 0, VET).andExpect(status().isOk()).andExpect(jsonPath("$.calfId").value(calf))
				.andExpect(jsonPath("$.weeks").value(0));
		mvc.perform(get("/api/v1/guachera/feeding-delays")).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void delays_outOfRangeIs400() throws Exception {
		String calf = calfInGuachera("H");
		setDelay(calf, 4, VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("El atraso debe ser de 0 a 3 semanas."));
		setDelay(calf, -1, VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("El atraso debe ser de 0 a 3 semanas."));
		mvc.perform(put("/api/v1/guachera/feeding-delays/{id}", calf).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + VET + "\"}")).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("El atraso debe ser de 0 a 3 semanas."));
		mvc.perform(get("/api/v1/guachera/feeding-delays")).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void delays_aCalfNotInGuacheraIs400() throws Exception {
		String calf = register("H");
		setDelay(calf, 1, VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("El ternero no está en Guachera."));
		mvc.perform(get("/api/v1/guachera/feeding-delays")).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void delays_onlyTheGuacheraVetWrites() throws Exception {
		String calf = calfInGuachera("H");
		setDelay(calf, 1, PEON).andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message").value("Solo el veterinario de Guachera puede manejar los corrales."));
		mvc.perform(get("/api/v1/guachera/feeding-delays")).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void delays_clearedWhenTheCalfExits() throws Exception {
		String calf = calfInGuachera("H");
		setDelay(calf, 2, VET).andExpect(status().isOk());
		clock.set(NOW.plusDays(57));
		mvc.perform(post("/api/v1/guachera/calves/{id}/exit", calf).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + VET + "\"}")).andExpect(status().isOk());
		mvc.perform(get("/api/v1/guachera/feeding-delays")).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void delays_clearedWhenTheCalfDies() throws Exception {
		String calf = calfInGuachera("M");
		setDelay(calf, 1, VET).andExpect(status().isOk());
		mvc.perform(post("/api/v1/guachera/calves/{id}/death", calf).contentType(APPLICATION_JSON)
				.content("{\"at\":\"" + NOW + "\",\"category\":\"DIARREA\",\"performedBy\":\"" + VET + "\"}"))
				.andExpect(status().isOk());
		mvc.perform(get("/api/v1/guachera/feeding-delays")).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void delays_clearedWhenTheCalfLeavesThroughTheGeneralRoutes() throws Exception {
		// Finding 024-03: the general death and exit routes also clear the feeding delay.
		String dead = calfInGuachera("M");
		String exited = calfInGuachera("H");
		setDelay(dead, 1, VET).andExpect(status().isOk());
		setDelay(exited, 2, VET).andExpect(status().isOk());
		mvc.perform(post("/api/v1/calves/{id}/death", dead).contentType(APPLICATION_JSON)
				.content("{\"at\":\"" + NOW + "\",\"category\":\"DIARREA\",\"performedBy\":\"" + VET + "\"}"))
				.andExpect(status().isOk());
		mvc.perform(get("/api/v1/guachera/feeding-delays")).andExpect(jsonPath("$", hasSize(1)));
		clock.set(NOW.plusDays(57));
		mvc.perform(post("/api/v1/calves/{id}/exit", exited).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + VET + "\"}")).andExpect(status().isOk());
		mvc.perform(get("/api/v1/guachera/feeding-delays")).andExpect(jsonPath("$", hasSize(0)));
	}

	// --- milk records ------------------------------------------------------------

	@Test
	void milk_noRecordsForADayUntilTheVetSavesOne() throws Exception {
		mvc.perform(get("/api/v1/guachera/milk-records").param("date", TODAY)).andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void milk_putSavesTheRecordOfATomaAndGetReturnsBoth() throws Exception {
		putMilk(TODAY, "MANANA", "38.5", "\"06:30\"", "12.5", VET).andExpect(status().isOk())
				.andExpect(jsonPath("$.date").value(TODAY)).andExpect(jsonPath("$.toma").value("MANANA"))
				.andExpect(jsonPath("$.temperature").value(38.5)).andExpect(jsonPath("$.time").value("06:30"))
				.andExpect(jsonPath("$.brix").value(12.5)).andExpect(jsonPath("$.recordedBy").value(VET))
				.andExpect(jsonPath("$.recordedAt").value("2026-12-14T09:40:00"));
		putMilk(TODAY, "TARDE", "40", "\"16:05\"", "13", VET).andExpect(status().isOk());
		mvc.perform(get("/api/v1/guachera/milk-records").param("date", TODAY)).andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[?(@.toma=='MANANA')].time").value("06:30"))
				.andExpect(jsonPath("$[?(@.toma=='TARDE')].temperature").value(40.0))
				.andExpect(jsonPath("$[?(@.toma=='TARDE')].time").value("16:05"));
		mvc.perform(get("/api/v1/guachera/milk-records").param("date", "2026-12-13"))
				.andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void milk_aSecondPutReplacesTheRecord() throws Exception {
		putMilk(TODAY, "MANANA", "38.5", "\"06:30\"", "12.5", VET).andExpect(status().isOk());
		clock.set(NOW.plusHours(1));
		putMilk(TODAY, "MANANA", "41.0", "\"07:00\"", "14.0", VET).andExpect(status().isOk())
				.andExpect(jsonPath("$.temperature").value(41.0)).andExpect(jsonPath("$.time").value("07:00"))
				.andExpect(jsonPath("$.recordedAt").value("2026-12-14T10:40:00"));
		mvc.perform(get("/api/v1/guachera/milk-records").param("date", TODAY)).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].temperature").value(41.0)).andExpect(jsonPath("$[0].brix").value(14.0))
				.andExpect(jsonPath("$[0].time").value("07:00"));
	}

	@Test
	void milk_boundsAreInclusive() throws Exception {
		putMilk(TODAY, "MANANA", "0", "\"06:30\"", "0", VET).andExpect(status().isOk());
		putMilk(TODAY, "TARDE", "80", "\"16:00\"", "40", VET).andExpect(status().isOk());
	}

	@Test
	void milk_temperatureOutOfRangeIs400() throws Exception {
		String message = "La temperatura debe estar entre 0 y 80 °C.";
		putMilk(TODAY, "MANANA", "80.1", "\"06:30\"", "12", VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(message));
		putMilk(TODAY, "MANANA", "-0.1", "\"06:30\"", "12", VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(message));
		putMilk(TODAY, "MANANA", "null", "\"06:30\"", "12", VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(message));
		mvc.perform(get("/api/v1/guachera/milk-records").param("date", TODAY)).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void milk_brixOutOfRangeIs400() throws Exception {
		String message = "El Brix debe estar entre 0 y 40.";
		putMilk(TODAY, "MANANA", "38", "\"06:30\"", "40.1", VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(message));
		putMilk(TODAY, "MANANA", "38", "\"06:30\"", "-1", VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(message));
		putMilk(TODAY, "MANANA", "38", "\"06:30\"", "null", VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(message));
	}

	@Test
	void milk_aMissingTimeIs400() throws Exception {
		putMilk(TODAY, "MANANA", "38", "null", "12", VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Indicá la hora."));
	}

	@Test
	void milk_aFutureDateIs400_todayIsAllowed() throws Exception {
		putMilk("2026-12-15", "MANANA", "38", "\"06:30\"", "12", VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("La fecha no puede ser posterior a hoy."));
		putMilk(TODAY, "MANANA", "38", "\"06:30\"", "12", VET).andExpect(status().isOk());
		putMilk("2026-12-13", "TARDE", "38", "\"16:30\"", "12", VET).andExpect(status().isOk());
	}

	@Test
	void milk_onlyTheGuacheraVetWrites() throws Exception {
		putMilk(TODAY, "MANANA", "38", "\"06:30\"", "12", PEON).andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message").value("Solo el veterinario de Guachera puede manejar los corrales."));
		mvc.perform(get("/api/v1/guachera/milk-records").param("date", TODAY)).andExpect(jsonPath("$", hasSize(0)));
	}

	// --- helpers -----------------------------------------------------------------

	private ResultActions setDelay(String calfId, int weeks, String by) throws Exception {
		return mvc.perform(put("/api/v1/guachera/feeding-delays/{id}", calfId).contentType(APPLICATION_JSON)
				.content("{\"weeks\":" + weeks + ",\"performedBy\":\"" + by + "\"}"));
	}

	private ResultActions putMilk(String date, String toma, String temperature, String time, String brix, String by)
			throws Exception {
		return mvc.perform(put("/api/v1/guachera/milk-records/{date}/{toma}", date, toma)
				.contentType(APPLICATION_JSON).content("{\"temperature\":" + temperature + ",\"time\":" + time
						+ ",\"brix\":" + brix + ",\"performedBy\":\"" + by + "\"}"));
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
