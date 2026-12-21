package com.databovis.gbovi.recria;

import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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

/** Recría pens, diets, feed-bunk readings and pen moves (feature 021, AC-02..AC-07). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
@Import(RecriaPensIntegrationTest.ClockTestConfig.class)
class RecriaPensIntegrationTest {

	private static final ZoneId ZONE = ZoneId.of("America/Argentina/Cordoba");

	private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 14, 9, 40);

	private static final LocalDateTime AFTER_GUACHERA = NOW.plusDays(57);

	private static final String OPERARIO = "recria@campo.com";

	private static final String VET = "vet.recria@campo.com";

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

	// --- Pens (R-01) ------------------------------------------------------------

	@Test
	void twelvePens_areListedByNumber_withoutDietNorAnimals() throws Exception {
		mvc.perform(get("/api/v1/recria/pens")).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(12)))
				.andExpect(jsonPath("$[0].number").value(1)).andExpect(jsonPath("$[0].name").value("Corral 1"))
				.andExpect(jsonPath("$[11].name").value("Corral 12")).andExpect(jsonPath("$[0].location").doesNotExist())
				.andExpect(jsonPath("$[0].diet").doesNotExist()).andExpect(jsonPath("$[0].kgPerAnimalPerDay").doesNotExist())
				.andExpect(jsonPath("$[0].animals").value(0)).andExpect(jsonPath("$[0].dailyRationKg").value(0))
				.andExpect(jsonPath("$[0].lastReading").doesNotExist());
	}

	// --- Admission with pen (AC-02, R-02) -------------------------------------------

	@Test
	void ac02_admissionWithoutPen_isRejected() throws Exception {
		String id = calfExitedFromGuachera("0000000201");
		mvc.perform(post("/api/v1/recria/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + OPERARIO + "\"}")).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Elegí el corral del animal.")));
		mvc.perform(get("/api/v1/recria/ready-to-admit")).andExpect(jsonPath("$", hasSize(1)));
	}

	@Test
	void admission_withUnknownPen_isNotFound_andDoesNotAdmit() throws Exception {
		String id = calfExitedFromGuachera("0000000202");
		mvc.perform(post("/api/v1/recria/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"penId\":\"" + UUID.randomUUID() + "\",\"performedBy\":\"" + OPERARIO + "\"}"))
				.andExpect(status().isNotFound()).andExpect(jsonPath("$.message").value("No existe el corral."));
		mvc.perform(get("/api/v1/recria/ready-to-admit")).andExpect(jsonPath("$", hasSize(1)));
	}

	@Test
	void ac02_admissionWithPen3_putsTheCalfInPen3_andRecordsTheFirstMove() throws Exception {
		String id = admit("0000000203", 3);
		mvc.perform(get("/api/v1/recria/calves")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].penId").value(penId(3))).andExpect(jsonPath("$[0].penNumber").value(3));
		mvc.perform(get("/api/v1/recria/pens")).andExpect(jsonPath("$[2].animals").value(1))
				.andExpect(jsonPath("$[1].animals").value(0));
		mvc.perform(get("/api/v1/recria/calves/{id}/pen-moves", id)).andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1))).andExpect(jsonPath("$[0].calfId").value(id))
				.andExpect(jsonPath("$[0].fromPenNumber").doesNotExist()).andExpect(jsonPath("$[0].toPenNumber").value(3))
				.andExpect(jsonPath("$[0].movedBy").value(OPERARIO)).andExpect(jsonPath("$[0].movedAt").exists());
		assertEquals(penId(3), jdbc.queryForObject("select pen_id from recria_stay where calf_id = ?", String.class,
				UUID.fromString(id)).toString());
	}

	@Test
	void previousBehavior_admissionWeighingAndExit_stillWorkWithAPen() throws Exception {
		String id = admit("0000000204", 1);
		mvc.perform(post("/api/v1/recria/calves/{id}/weighings", id).contentType(APPLICATION_JSON)
				.content("{\"weighedOn\":\"" + AFTER_GUACHERA.toLocalDate() + "\",\"weightKg\":80.0,\"performedBy\":\""
						+ OPERARIO + "\"}"))
				.andExpect(status().isCreated()).andExpect(jsonPath("$.weightKg").value(80.0));
		mvc.perform(post("/api/v1/recria/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"destination\":\"FEEDLOT\",\"performedBy\":\"" + VET + "\"}")).andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("EGRESADO_RECRIA"));
	}

	// --- Pen moves (AC-03, R-03) ----------------------------------------------------

	@Test
	void ac03_movingFromPen3To5_updatesCounts_andLeavesHistory() throws Exception {
		String id = admit("0000000205", 3);
		clock.set(AFTER_GUACHERA.plusHours(2));
		move(id, 5, VET).andExpect(status().isOk()).andExpect(jsonPath("$.id").value(id))
				.andExpect(jsonPath("$.penId").value(penId(5))).andExpect(jsonPath("$.penNumber").value(5));

		mvc.perform(get("/api/v1/recria/pens")).andExpect(jsonPath("$[2].animals").value(0))
				.andExpect(jsonPath("$[4].animals").value(1));
		mvc.perform(get("/api/v1/recria/calves/{id}/pen-moves", id)).andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[0].fromPenNumber").value(3)).andExpect(jsonPath("$[0].toPenNumber").value(5))
				.andExpect(jsonPath("$[0].movedBy").value(VET))
				.andExpect(jsonPath("$[1].fromPenNumber").doesNotExist()).andExpect(jsonPath("$[1].toPenNumber").value(3));
	}

	@Test
	void ac03_movingToTheSamePen_isRejected() throws Exception {
		String id = admit("0000000206", 3);
		move(id, 3, VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("El animal ya está en ese corral."));
		mvc.perform(get("/api/v1/recria/calves/{id}/pen-moves", id)).andExpect(jsonPath("$", hasSize(1)));
	}

	@Test
	void move_toUnknownPen_isNotFound_andOnlyTheVetMayMove() throws Exception {
		String id = admit("0000000207", 3);
		mvc.perform(post("/api/v1/recria/calves/{id}/pen", id).contentType(APPLICATION_JSON)
				.content("{\"penId\":\"" + UUID.randomUUID() + "\",\"performedBy\":\"" + VET + "\"}"))
				.andExpect(status().isNotFound()).andExpect(jsonPath("$.message").value("No existe el corral."));
		move(id, 4, OPERARIO).andExpect(status().isForbidden()).andExpect(jsonPath("$.status").value(403));
		move(id, 4, "veterinario@campo.com").andExpect(status().isForbidden());
		mvc.perform(get("/api/v1/recria/calves")).andExpect(jsonPath("$[0].penNumber").value(3));
	}

	// --- Counts (AC-07, R-04) -------------------------------------------------------

	@Test
	void ac07_exitedAndDeadCalves_stopCountingInTheirPen() throws Exception {
		String exited = admit("0000000208", 3);
		String dead = admit("0000000209", 3);
		admit("0000000210", 3);
		mvc.perform(get("/api/v1/recria/pens")).andExpect(jsonPath("$[2].animals").value(3));

		mvc.perform(post("/api/v1/recria/calves/{id}/exit", exited).contentType(APPLICATION_JSON)
				.content("{\"destination\":\"SERVICIO\",\"performedBy\":\"" + VET + "\"}")).andExpect(status().isOk());
		mvc.perform(get("/api/v1/recria/pens")).andExpect(jsonPath("$[2].animals").value(2));

		mvc.perform(post("/api/v1/recria/calves/{id}/death", dead).contentType(APPLICATION_JSON)
				.content("{\"at\":\"" + AFTER_GUACHERA.minusHours(2) + "\",\"category\":\"DIARREA\","
						+ "\"detail\":\"x\",\"performedBy\":\"" + VET + "\"}"))
				.andExpect(status().isOk());
		mvc.perform(get("/api/v1/recria/pens")).andExpect(jsonPath("$[2].animals").value(1));
	}

	@Test
	void ac07_aDeathThroughTheGeneralRoute_alsoStopsCountingInThePen() throws Exception {
		// Finding 021-01: the general death route used to leave the stay open.
		String dead = admit("0000000211", 3);
		admit("0000000212", 3);
		mvc.perform(get("/api/v1/recria/pens")).andExpect(jsonPath("$[2].animals").value(2));
		mvc.perform(post("/api/v1/calves/{id}/death", dead).contentType(APPLICATION_JSON)
				.content("{\"at\":\"" + AFTER_GUACHERA.minusHours(2) + "\",\"category\":\"DIARREA\","
						+ "\"detail\":\"x\",\"performedBy\":\"" + VET + "\"}"))
				.andExpect(status().isOk());
		mvc.perform(get("/api/v1/recria/pens")).andExpect(jsonPath("$[2].animals").value(1));
	}

	// --- Diets (AC-04, AC-06, R-05..R-07) -------------------------------------------

	@Test
	void ac04_dietOf4kgAnd10Animals_giveA40kgDailyRation() throws Exception {
		String diet = createDiet("Recría inicial", "4");
		for (int i = 0; i < 10; i++) {
			admit("00000003%02d".formatted(i), 3);
		}
		clock.set(AFTER_GUACHERA.plusHours(1));
		assignDiet(3, diet, "4", null, VET).andExpect(status().isOk())
				.andExpect(jsonPath("$.diet.id").value(diet)).andExpect(jsonPath("$.diet.name").value("Recría inicial"))
				.andExpect(jsonPath("$.kgPerAnimalPerDay").value(4.0)).andExpect(jsonPath("$.animals").value(10))
				.andExpect(jsonPath("$.dailyRationKg").value(40.0));
		mvc.perform(get("/api/v1/recria/pens")).andExpect(jsonPath("$[2].dailyRationKg").value(40.0))
				.andExpect(jsonPath("$[3].dailyRationKg").value(0));
	}

	@Test
	void dietCreation_isListedByName_andValidated() throws Exception {
		createDiet("Terminación", "6.5");
		createDiet("Recría inicial", "4");
		mvc.perform(get("/api/v1/recria/diets")).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[0].name").value("Recría inicial")).andExpect(jsonPath("$[0].kgPerAnimalPerDay").value(4.0))
				.andExpect(jsonPath("$[1].name").value("Terminación")).andExpect(jsonPath("$[1].kgPerAnimalPerDay").value(6.5));

		postDiet(" ", "4", VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("El nombre de la dieta es obligatorio.")));
		postDiet("X", "0", VET).andExpect(status().isBadRequest()).andExpect(jsonPath("$.message")
				.value(org.hamcrest.Matchers.containsString("Los kg por animal por día deben ser mayores a 0.")));
		postDiet("X", "-1", VET).andExpect(status().isBadRequest());
		postDiet("X", "4", OPERARIO).andExpect(status().isForbidden());
		postDiet("X", "4", "veterinario@campo.com").andExpect(status().isForbidden());
		mvc.perform(get("/api/v1/recria/diets")).andExpect(jsonPath("$", hasSize(2)));
	}

	@Test
	void ac06_rationChange_from4To4_5_withReason_isInTheHistory() throws Exception {
		String diet = createDiet("Recría inicial", "4");
		clock.set(AFTER_GUACHERA);
		assignDiet(3, diet, "4", null, VET).andExpect(status().isOk());
		clock.set(AFTER_GUACHERA.plusDays(1));
		assignDiet(3, diet, "4.5", "comederos vacíos", VET).andExpect(status().isOk())
				.andExpect(jsonPath("$.kgPerAnimalPerDay").value(4.5));

		mvc.perform(get("/api/v1/recria/pens/{id}/diet-changes", penId(3))).andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2))).andExpect(jsonPath("$[0].penId").value(penId(3)))
				.andExpect(jsonPath("$[0].fromDietName").value("Recría inicial")).andExpect(jsonPath("$[0].fromKg").value(4.0))
				.andExpect(jsonPath("$[0].toDietName").value("Recría inicial")).andExpect(jsonPath("$[0].toKg").value(4.5))
				.andExpect(jsonPath("$[0].reason").value("comederos vacíos")).andExpect(jsonPath("$[0].changedBy").value(VET))
				.andExpect(jsonPath("$[0].changedAt").exists())
				.andExpect(jsonPath("$[1].fromDietName").doesNotExist()).andExpect(jsonPath("$[1].fromKg").doesNotExist())
				.andExpect(jsonPath("$[1].reason").doesNotExist()).andExpect(jsonPath("$[1].toKg").value(4.0));
	}

	@Test
	void ac06_rationChangeWithoutReason_isRejected_butTheFirstAssignmentNeedsNone() throws Exception {
		String diet = createDiet("Recría inicial", "4");
		assignDiet(3, diet, "4", null, VET).andExpect(status().isOk());
		assignDiet(3, diet, "4.5", null, VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Indicá el motivo del cambio."));
		assignDiet(3, diet, "4.5", "   ", VET).andExpect(status().isBadRequest());
		mvc.perform(get("/api/v1/recria/pens")).andExpect(jsonPath("$[2].kgPerAnimalPerDay").value(4.0));
		mvc.perform(get("/api/v1/recria/pens/{id}/diet-changes", penId(3))).andExpect(jsonPath("$", hasSize(1)));
	}

	@Test
	void dietAssignment_errorsAndAuthorization() throws Exception {
		String diet = createDiet("Recría inicial", "4");
		assignDiet(3, UUID.randomUUID().toString(), "4", null, VET).andExpect(status().isNotFound())
				.andExpect(jsonPath("$.message").value("No existe la dieta."));
		mvc.perform(put("/api/v1/recria/pens/{id}/diet", UUID.randomUUID()).contentType(APPLICATION_JSON)
				.content(dietBody(diet, "4", null, VET))).andExpect(status().isNotFound())
				.andExpect(jsonPath("$.message").value("No existe el corral."));
		assignDiet(3, diet, "0", null, VET).andExpect(status().isBadRequest());
		assignDiet(3, diet, "4", null, OPERARIO).andExpect(status().isForbidden());
		mvc.perform(get("/api/v1/recria/pens")).andExpect(jsonPath("$[2].diet").doesNotExist());
	}

	// --- Readings (AC-05, R-08..R-10) ------------------------------------------------

	@Test
	void ac05_readingOf1_isTheLastReading_andIsInTheHistory() throws Exception {
		read(3, 4, "bien", OPERARIO).andExpect(status().isCreated());
		clock.set(NOW.plusHours(3));
		read(3, 1, "vacío", VET).andExpect(status().isCreated()).andExpect(jsonPath("$.penId").value(penId(3)))
				.andExpect(jsonPath("$.score").value(1)).andExpect(jsonPath("$.note").value("vacío"))
				.andExpect(jsonPath("$.recordedBy").value(VET)).andExpect(jsonPath("$.recordedAt").exists());

		mvc.perform(get("/api/v1/recria/pens")).andExpect(jsonPath("$[2].lastReading.score").value(1))
				.andExpect(jsonPath("$[2].lastReading.recordedBy").value(VET));
		mvc.perform(get("/api/v1/recria/pens/{id}/readings", penId(3))).andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2))).andExpect(jsonPath("$[0].score").value(1))
				.andExpect(jsonPath("$[1].score").value(4)).andExpect(jsonPath("$[1].recordedBy").value(OPERARIO));
	}

	@Test
	void ac05_readingsOutOfRange_areRejected() throws Exception {
		String message = "La lectura debe ser un número del 1 al 5.";
		read(3, 0, null, VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString(message)));
		read(3, 6, null, VET).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString(message)));
		mvc.perform(post("/api/v1/recria/pens/{id}/readings", penId(3)).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + VET + "\"}")).andExpect(status().isBadRequest());
		mvc.perform(get("/api/v1/recria/pens/{id}/readings", penId(3))).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void readings_areOnlyForRecriaStaff_andNeedAnExistingPen() throws Exception {
		read(3, 3, null, "guachera@campo.com").andExpect(status().isForbidden()).andExpect(jsonPath("$.status").value(403));
		read(3, 3, null, "veterinario@campo.com").andExpect(status().isForbidden());
		read(3, 3, null, "desconocido@campo.com").andExpect(status().isForbidden());
		mvc.perform(post("/api/v1/recria/pens/{id}/readings", UUID.randomUUID()).contentType(APPLICATION_JSON)
				.content("{\"score\":3,\"performedBy\":\"" + VET + "\"}")).andExpect(status().isNotFound())
				.andExpect(jsonPath("$.message").value("No existe el corral."));
		mvc.perform(get("/api/v1/recria/pens/{id}/readings", penId(3))).andExpect(jsonPath("$", hasSize(0)));
	}

	// --- helpers ---------------------------------------------------------------------

	private String penId(int number) throws Exception {
		String pens = mvc.perform(get("/api/v1/recria/pens")).andReturn().getResponse().getContentAsString();
		return JsonPath.read(pens, "$[" + (number - 1) + "].id");
	}

	private ResultActions move(String calfId, int pen, String by) throws Exception {
		return mvc.perform(post("/api/v1/recria/calves/{id}/pen", calfId).contentType(APPLICATION_JSON)
				.content("{\"penId\":\"" + penId(pen) + "\",\"performedBy\":\"" + by + "\"}"));
	}

	private String createDiet(String name, String kg) throws Exception {
		String body = postDiet(name, kg, VET).andExpect(status().isCreated()).andExpect(jsonPath("$.name").value(name))
				.andReturn().getResponse().getContentAsString();
		return JsonPath.read(body, "$.id");
	}

	private ResultActions postDiet(String name, String kg, String by) throws Exception {
		return mvc.perform(post("/api/v1/recria/diets").contentType(APPLICATION_JSON)
				.content("{\"name\":\"%s\",\"kgPerAnimalPerDay\":%s,\"performedBy\":\"%s\"}".formatted(name, kg, by)));
	}

	private String dietBody(String dietId, String kg, String reason, String by) {
		return "{\"dietId\":\"%s\",\"kgPerAnimalPerDay\":%s,%s\"performedBy\":\"%s\"}".formatted(dietId, kg,
				reason == null ? "" : "\"reason\":\"" + reason + "\",", by);
	}

	private ResultActions assignDiet(int pen, String dietId, String kg, String reason, String by) throws Exception {
		return mvc.perform(put("/api/v1/recria/pens/{id}/diet", penId(pen)).contentType(APPLICATION_JSON)
				.content(dietBody(dietId, kg, reason, by)));
	}

	private ResultActions read(int pen, int score, String note, String by) throws Exception {
		return mvc.perform(post("/api/v1/recria/pens/{id}/readings", penId(pen)).contentType(APPLICATION_JSON)
				.content("{\"score\":%d,%s\"performedBy\":\"%s\"}".formatted(score,
						note == null ? "" : "\"note\":\"" + note + "\",", by)));
	}

	private String admit(String senasaId, int pen) throws Exception {
		String id = calfExitedFromGuachera(senasaId);
		mvc.perform(post("/api/v1/recria/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"penId\":\"" + penId(pen) + "\",\"performedBy\":\"" + OPERARIO + "\"}"))
				.andExpect(status().isOk());
		return id;
	}

	private String calfExitedFromGuachera(String senasaId) throws Exception {
		clock.set(NOW);
		String id = register(senasaId);
		mvc.perform(post("/api/v1/guachera/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"" + senasaId
						+ "\",\"admissionWeightKg\":41.5,\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk());
		clock.set(AFTER_GUACHERA);
		mvc.perform(post("/api/v1/guachera/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"vet@campo.com\"}")).andExpect(status().isOk());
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
