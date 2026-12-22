package com.databovis.gbovi.animals.internal.controller;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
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
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.support.MutableClock;
import com.jayway.jsonpath.JsonPath;

import jakarta.persistence.EntityManager;

/**
 * The HTTP contract of spec 001, end to end: controller, service, repository,
 * error handler and the application Jackson and Clock beans.
 *
 * <p>Runs with the {@code dev} profile (security open, H2 from the test
 * {@code application.yml}) and a fixed clock, so the 56 day exit window is
 * deterministic. Each test rolls back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
@Import(CalfControllerIntegrationTest.ClockTestConfig.class)
class CalfControllerIntegrationTest {

	private static final ZoneId ZONE = ZoneId.of("America/Argentina/Cordoba");

	private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 14, 9, 40);

	@Autowired
	private MockMvc mvc;

	@Autowired
	private MutableClock clock;

	@Autowired
	private EntityManager entityManager;

	@BeforeEach
	void resetClock() {
		clock.set(NOW);
	}

	@Test
	void register_returns201WithTheFieldsTheServerAdds() throws Exception {
		mvc.perform(post("/api/v1/calves").contentType(APPLICATION_JSON)
				.content(body("0000000001", NOW.minusHours(30), "partero@campo.com")))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.senasaId").value("0000000001"))
				.andExpect(jsonPath("$.status").value("EN_PREPARTO"))
				.andExpect(jsonPath("$.ageHours").value(30))
				.andExpect(jsonPath("$.readyForTransfer").value(false))
				.andExpect(jsonPath("$.readyForExit").value(false))
				.andExpect(jsonPath("$.createdAt").value("2026-12-14T09:40:00"))
				.andExpect(jsonPath("$.admittedAt").doesNotExist())
				.andExpect(jsonPath("$.events", hasSize(1)))
				.andExpect(jsonPath("$.events[0].type").value("CREATED"))
				.andExpect(jsonPath("$.events[0].performedBy").value("partero@campo.com"));
	}

	@Test
	void register_withInvalidSenasaFormat_returns400AndDoesNotPersist() throws Exception {
		mvc.perform(post("/api/v1/calves").contentType(APPLICATION_JSON)
				.content(body("INVALIDO", NOW.minusHours(5), "partero@campo.com")))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.message").value(containsString("senasaId")));

		mvc.perform(get("/api/v1/calves"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void register_withInvalidBody_returns400ApiError() throws Exception {
		// The primitive flags are omitted on purpose: they must read as false
		// instead of failing deserialization (D-009).
		mvc.perform(post("/api/v1/calves").contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000001\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.message").value(containsString("createdBy")))
				.andExpect(jsonPath("$.timestamp").value("2026-12-14T09:40:00"))
				.andExpect(jsonPath("$.path").value("/api/v1/calves"));
	}

	@Test
	void register_withUnknownEnum_returns400() throws Exception {
		mvc.perform(post("/api/v1/calves").contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000001\",\"birthType\":\"ZZ\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400));
	}

	@Test
	void register_withDuplicateSenasa_returns409() throws Exception {
		register("0000000001", NOW.minusHours(5));

		mvc.perform(post("/api/v1/calves").contentType(APPLICATION_JSON)
				.content(body("0000000001", NOW.minusHours(6), "partero@campo.com")))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.status").value(409))
				.andExpect(jsonPath("$.message").value(containsString("0000000001")));
	}

	@Test
	void list_filtersByStatusAndPartialSenasa() throws Exception {
		register("0000000001", NOW.minusHours(5));
		register("0000000002", NOW.minusHours(30));

		mvc.perform(get("/api/v1/calves"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(2)));

		mvc.perform(get("/api/v1/calves").param("q", "0002"))
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].senasaId").value("0000000002"));

		mvc.perform(get("/api/v1/calves").param("status", "EN_GUACHERA"))
				.andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void list_carriesTheColostrumBrixRecordedAtBirth() throws Exception {
		// Feature 027: guachera shows the colostrum quality next to the serum Brix.
		register("0000000001", NOW.minusHours(5));

		mvc.perform(get("/api/v1/calves"))
				.andExpect(jsonPath("$[0].colostrumBrix").value(22.5));
	}

	@Test
	void list_withUnknownStatus_returns400Not500() throws Exception {
		mvc.perform(get("/api/v1/calves").param("status", "BASURA"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("El parámetro status no es válido."));
	}

	@Test
	void readyForTransfer_onlyListsCalvesMarkedReadyByThePartero() throws Exception {
		register("0000000001", NOW.minusHours(30));
		String markedId = register("0000000002", NOW.minusHours(5));

		mvc.perform(get("/api/v1/calves/ready-for-transfer"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(0)));

		mvc.perform(post("/api/v1/calves/{id}/ready", markedId).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isOk());

		mvc.perform(get("/api/v1/calves/ready-for-transfer"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].senasaId").value("0000000002"))
				.andExpect(jsonPath("$[0].readyByPartero").value(true));
	}

	@Test
	void markReady_makesAnElevenHourCalfAvailableAndIsIdempotent() throws Exception {
		String id = register("0000000001", NOW.minusHours(11));

		mvc.perform(get("/api/v1/calves/ready-for-transfer"))
				.andExpect(jsonPath("$", hasSize(0)));

		clock.set(NOW.plusMinutes(1));

		mvc.perform(post("/api/v1/calves/{id}/ready", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.readyByPartero").value(true))
				.andExpect(jsonPath("$.readyByParteroAt").value("2026-12-14T09:41:00"))
				.andExpect(jsonPath("$.readyByParteroBy").value("partero@campo.com"));

		mvc.perform(get("/api/v1/calves/ready-for-transfer"))
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].senasaId").value("0000000001"))
				.andExpect(jsonPath("$[0].readyByPartero").value(true));

		mvc.perform(post("/api/v1/calves/{id}/ready", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isOk());

		mvc.perform(get("/api/v1/calves/{id}", id))
				.andExpect(jsonPath("$.events", hasSize(2)))
				.andExpect(jsonPath("$.events[1].type").value("READY_MARKED"));
	}

	@Test
	void markReady_unknownIdReturns404() throws Exception {
		mvc.perform(post("/api/v1/calves/{id}/ready", "00000000-0000-0000-0000-000000000000")
				.contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.status").value(404));
	}

	@Test
	void markReady_wrongStateReturns409() throws Exception {
		String id = register("0000000001", NOW.minusHours(5));
		mvc.perform(post("/api/v1/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000001\",\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk());

		mvc.perform(post("/api/v1/calves/{id}/ready", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.status").value(409));
	}

	@Test
	void markReady_missingPerformedByReturns400() throws Exception {
		String id = register("0000000001", NOW.minusHours(5));

		mvc.perform(post("/api/v1/calves/{id}/ready", id).contentType(APPLICATION_JSON)
				.content("{}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.message").value(containsString("performedBy")));
	}

	@Test
	void markReady_invalidEmailReturns400() throws Exception {
		String id = register("0000000001", NOW.minusHours(5));

		mvc.perform(post("/api/v1/calves/{id}/ready", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"no-es-email\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.status").value(400))
				.andExpect(jsonPath("$.message").value(containsString("performedBy")));
	}

	@Test
	void admission_movesToGuacheraAndMismatchedSenasaReturns422() throws Exception {
		String id = register("0000000001", NOW.minusHours(5));

		mvc.perform(post("/api/v1/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000002\",\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isUnprocessableContent())
				.andExpect(jsonPath("$.status").value(422));

		mvc.perform(post("/api/v1/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000001\",\"admissionWeightKg\":41.5,\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("EN_GUACHERA"))
				.andExpect(jsonPath("$.admissionWeightKg").value(41.5))
				.andExpect(jsonPath("$.admittedAt").value("2026-12-14T09:40:00"));
	}

	@Test
	void death_registersCategoryAndAllowsOptionalDetail() throws Exception {
		String id = register("0000000001", NOW.minusHours(5));

		mvc.perform(post("/api/v1/calves/{id}/death", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(containsString("category")));

		mvc.perform(post("/api/v1/calves/{id}/death", id).contentType(APPLICATION_JSON)
				.content("{\"at\":\"2026-12-14T09:00:00\",\"category\":\"DIARREA\",\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("MUERTO"))
				.andExpect(jsonPath("$.deathCategory").value("DIARREA"))
				.andExpect(jsonPath("$.deathDetail").value(nullValue()))
				.andExpect(jsonPath("$.deathAt").value("2026-12-14T09:00:00"));
	}

	@Test
	void death_requiresDetailOnlyWhenCategoryIsOtraAndRejectsUnknownEnum() throws Exception {
		String id = register("0000000001", NOW.minusHours(5));

		mvc.perform(post("/api/v1/calves/{id}/death", id).contentType(APPLICATION_JSON)
				.content("{\"at\":\"2026-12-14T09:00:00\",\"category\":\"OTRA\",\"detail\":\"   \",\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(containsString("texto explicativo")));

		mvc.perform(post("/api/v1/calves/{id}/death", id).contentType(APPLICATION_JSON)
				.content("{\"at\":\"2026-12-14T09:00:00\",\"category\":\"INVENTADA\",\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isBadRequest());

		mvc.perform(post("/api/v1/calves/{id}/death", id).contentType(APPLICATION_JSON)
				.content("{\"at\":\"2026-12-14T09:00:00\",\"category\":\"OTRA\",\"detail\":\"Timpanismo agudo\",\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("MUERTO"))
				.andExpect(jsonPath("$.deathCategory").value("OTRA"))
				.andExpect(jsonPath("$.deathDetail").value("Timpanismo agudo"));
	}

	@Test
	void exit_before56DaysReturns409AndAfterReturns200() throws Exception {
		String id = register("0000000001", NOW.minusDays(60));
		mvc.perform(post("/api/v1/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000001\",\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk());

		mvc.perform(post("/api/v1/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.status").value(409));

		clock.set(NOW.plusDays(56));

		mvc.perform(post("/api/v1/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("EGRESADO_TRANSICION"))
				.andExpect(jsonPath("$.exitedAt").value("2027-02-08T09:40:00"));
	}

	@Test
	void events_areReturnedInChronologicalOrder() throws Exception {
		String id = register("0000000001", NOW.minusHours(5));
		clock.set(NOW.plusHours(1));
		mvc.perform(post("/api/v1/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000001\",\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isOk());
		clock.set(NOW.plusHours(2));
		mvc.perform(post("/api/v1/calves/{id}/death", id).contentType(APPLICATION_JSON)
				.content("{\"at\":\"2026-12-14T11:40:00\",\"category\":\"NEUMONIA_RESPIRATORIA\",\"detail\":\"Cuadro agudo\",\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isOk());

		mvc.perform(get("/api/v1/calves/{id}/events", id))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(3)))
				.andExpect(jsonPath("$[0].type").value("CREATED"))
				.andExpect(jsonPath("$[1].type").value("ADMITTED"))
				.andExpect(jsonPath("$[2].type").value("DIED"))
				.andExpect(jsonPath("$[0].at").value("2026-12-14T09:40:00"))
				.andExpect(jsonPath("$[1].at").value("2026-12-14T10:40:00"))
				.andExpect(jsonPath("$[2].at").value("2026-12-14T11:40:00"));
	}

	@Test
	void getById_returnsComputedAgeAndReadinessFlags() throws Exception {
		String id = register("0000000001", NOW.minusHours(24));

		mvc.perform(get("/api/v1/calves/{id}", id))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(id))
				.andExpect(jsonPath("$.ageHours").value(24))
				.andExpect(jsonPath("$.readyForTransfer").value(false))
				.andExpect(jsonPath("$.readyForExit").value(false));

		mvc.perform(post("/api/v1/calves/{id}/ready", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isOk());

		mvc.perform(get("/api/v1/calves/{id}", id))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.readyForTransfer").value(true));
	}

	@Test
	void terminalCalf_rejectsFurtherTransitionsWith409() throws Exception {
		String id = register("0000000001", NOW.minusHours(5));
		mvc.perform(post("/api/v1/calves/{id}/death", id).contentType(APPLICATION_JSON)
				.content("{\"at\":\"2026-12-14T09:00:00\",\"category\":\"NEUMONIA_RESPIRATORIA\",\"performedBy\":\"partero@campo.com\"}"))
				.andExpect(status().isOk());

		mvc.perform(post("/api/v1/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"senasaId\":\"0000000001\",\"performedBy\":\"vet@campo.com\"}"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.status").value(409));
	}

	@Test
	void getById_returnsTheBirthTreatmentsInApplicationOrder() throws Exception {
		String withTreatments = body("0000000001", NOW.minusHours(3), "partero@campo.com").replace(
				"\"notes\":\"\"",
				"\"notes\":\"\",\"treatments\":[{\"drug\":\"DEXA\",\"dose\":\"1 ml\",\"appliedAt\":\"07:15:00\"},"
						+ "{\"drug\":\"NIKETAMIDA\",\"dose\":\"2 ml\",\"appliedAt\":\"06:30:00\"}]");
		String response = mvc.perform(post("/api/v1/calves").contentType(APPLICATION_JSON).content(withTreatments))
				.andExpect(status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();
		String id = JsonPath.read(response, "$.id");
		// Read back from the database, not from the persistence context of the POST.
		entityManager.flush();
		entityManager.clear();

		mvc.perform(get("/api/v1/calves/{id}", id))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.birthTreatments", hasSize(2)))
				.andExpect(jsonPath("$.birthTreatments[0].drug").value("NIKETAMIDA"))
				.andExpect(jsonPath("$.birthTreatments[0].dose").value("2 ml"))
				.andExpect(jsonPath("$.birthTreatments[0].time").value("06:30:00"))
				.andExpect(jsonPath("$.birthTreatments[1].drug").value("DEXA"));
	}

	@Test
	void getById_withoutTreatments_returnsAnEmptyList() throws Exception {
		String id = register("0000000001", NOW.minusHours(3));

		mvc.perform(get("/api/v1/calves/{id}", id))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.birthTreatments", hasSize(0)));
	}

	@Test
	void getById_withUnknownId_returns404ApiError() throws Exception {
		mvc.perform(get("/api/v1/calves/{id}", "00000000-0000-0000-0000-000000000000"))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.status").value(404))
				.andExpect(jsonPath("$.path").value("/api/v1/calves/00000000-0000-0000-0000-000000000000"));
	}

	private String register(String senasaId, LocalDateTime birth) throws Exception {
		String response = mvc.perform(post("/api/v1/calves").contentType(APPLICATION_JSON)
				.content(body(senasaId, birth, "partero@campo.com")))
				.andExpect(status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();
		return JsonPath.read(response, "$.id");
	}

	private String body(String senasaId, LocalDateTime birth, String createdBy) {
		return """
				{"senasaId":"%s","caravana":"1234567890","birthDateTime":"%s","birthType":"A1","sex":"M",
				 "weightKg":38.0,"motherCow":"0000000147","colostrumGiven":true,"colostrumTime":"07:00:00",
				 "colostrumBrix":22.5,"generalState":"ESTABLE","mucousColor":"ROSADO",
				 "suctionReflex":"NORMAL","stands":true,"notes":"","createdBy":"%s"}
				""".formatted(senasaId, birth, createdBy);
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
