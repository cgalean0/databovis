package com.databovis.gbovi.guachera;

import static org.hamcrest.Matchers.hasSize;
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
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.support.MutableClock;
import com.jayway.jsonpath.JsonPath;

import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;

/**
 * On admission the receiver confirms the caravana and the botón (the SENASA
 * number); a lost one gets a new number on the same calf, keeping its history
 * (feature 024, S7).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
@Import(CalfIdentificationIntegrationTest.ClockTestConfig.class)
class CalfIdentificationIntegrationTest {

	private static final ZoneId ZONE = ZoneId.of("America/Argentina/Cordoba");

	private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 14, 9, 40);

	private static final String VET = "veterinario@campo.com";

	@Autowired
	private MockMvc mvc;

	@Autowired
	private MutableClock clock;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@PersistenceContext
	private EntityManager entityManager;

	@BeforeEach
	void resetClock() {
		clock.set(NOW);
	}

	@Test
	void s7_aLostCaravanaAndBoton_getNewNumbers_andTheHistoryStays() throws Exception {
		String id = register("7770000001", "1234567890");
		admit(id, "7770000001");
		change(id, "9990000001", "7770000099").andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(id)).andExpect(jsonPath("$.caravana").value("9990000001"))
				.andExpect(jsonPath("$.senasaId").value("7770000099"));
		mvc.perform(get("/api/v1/calves/{id}", id)).andExpect(jsonPath("$.caravana").value("9990000001"))
				.andExpect(jsonPath("$.senasaId").value("7770000099"))
				.andExpect(jsonPath("$.events[?(@.type=='CREATED')]", hasSize(1)))
				.andExpect(jsonPath("$.events[?(@.type=='ADMITTED')]", hasSize(1)))
				.andExpect(jsonPath("$.events[?(@.type=='ID_CHANGED')].detail")
						.value("Caravana 1234567890 → 9990000001 · Botón 7770000001 → 7770000099"))
				.andExpect(jsonPath("$.events[?(@.type=='ID_CHANGED')].performedBy").value(VET));
	}

	@Test
	void s7_onlyTheCaravana_canChange() throws Exception {
		String id = register("7770000002", "1111111111");
		change(id, "2222222222", "7770000002").andExpect(status().isOk());
		mvc.perform(get("/api/v1/calves/{id}", id)).andExpect(jsonPath("$.events[?(@.type=='ID_CHANGED')].detail")
				.value("Caravana 1111111111 → 2222222222"));
	}

	@Test
	void s7_aNewBoton_mustBeValid_andNotUsedByAnotherActiveCalf() throws Exception {
		String id = register("7770000003", "1111111111");
		register("7770000004", "3333333333");
		change(id, "1111111111", "77700").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("El SENASA no cumple el formato de RF-01."));
		change(id, "1111111111", "7770000004").andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("Ya existe un ternero activo con SENASA 7770000004."));
		change(id, "1111111111", "7770000003").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("La identificación no cambió."));
		mvc.perform(get("/api/v1/calves/{id}", id)).andExpect(jsonPath("$.events[?(@.type=='ID_CHANGED')]", hasSize(0)));
	}

	@Test
	void s7_keepingAnOldBoton_doesNotCheckItsFormat() throws Exception {
		String id = register("7770000006", "1111111111");
		// A calf loaded before the RF-01 format (like the demo data) keeps a botón such as AR001A0004.
		entityManager.flush();
		jdbcTemplate.update("update calf set senasa_id = 'AR001A0004' where id = ?", UUID.fromString(id));
		entityManager.clear();
		change(id, "2222222222", "AR001A0004").andExpect(status().isOk())
				.andExpect(jsonPath("$.caravana").value("2222222222"));
	}

	@Test
	void s7_afterTheChange_admissionChecksTheNewBoton() throws Exception {
		String id = register("7770000005", "1111111111");
		change(id, "1111111111", "7770000055").andExpect(status().isOk());
		admit(id, "7770000055");
		mvc.perform(get("/api/v1/calves/{id}", id)).andExpect(jsonPath("$.status").value("EN_GUACHERA"));
	}

	// --- helpers --------------------------------------------------------------------

	private ResultActions change(String id, String caravana, String senasaId) throws Exception {
		return mvc.perform(post("/api/v1/calves/{id}/identification", id).contentType(APPLICATION_JSON)
				.content("{\"caravana\":\"" + caravana + "\",\"senasaId\":\"" + senasaId + "\",\"performedBy\":\"" + VET
						+ "\"}"));
	}

	private void admit(String id, String senasaId) throws Exception {
		mvc.perform(post("/api/v1/guachera/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"" + senasaId + "\",\"admissionWeightKg\":41.5,\"performedBy\":\"" + VET
						+ "\"}"))
				.andExpect(status().isOk());
	}

	private String register(String senasaId, String caravana) throws Exception {
		String response = mvc.perform(post("/api/v1/preparto/calves").contentType(APPLICATION_JSON)
				.content("""
						{"senasaId":"%s","caravana":"%s","birthDateTime":"%s","birthType":"A1","sex":"M",
						 "weightKg":38.0,"motherCow":"0000000147","colostrumGiven":true,"colostrumTime":"07:00:00",
						 "colostrumBrix":22.5,"generalState":"ESTABLE","mucousColor":"ROSADO",
						 "suctionReflex":"NORMAL","stands":true,"notes":"","createdBy":"partero@campo.com"}
						""".formatted(senasaId, caravana, NOW.minusHours(6))))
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
