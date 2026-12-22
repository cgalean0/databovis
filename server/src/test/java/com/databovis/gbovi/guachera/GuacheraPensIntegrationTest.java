package com.databovis.gbovi.guachera;

import static org.hamcrest.Matchers.hasSize;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.support.MutableClock;
import com.jayway.jsonpath.JsonPath;

/** Guachera pens created by the vet, 12 animals at most, and pen moves (feature 024, S1-S2). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
@Import(GuacheraPensIntegrationTest.ClockTestConfig.class)
class GuacheraPensIntegrationTest {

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

	// --- S1: the vet creates pens ------------------------------------------------

	@Test
	void s1_noPensUntilTheVetCreatesOne() throws Exception {
		mvc.perform(get("/api/v1/guachera/pens")).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void s1_theVetCreatesAPen_emptyWithCapacity12() throws Exception {
		createPen("MACHOS", "Machos semana 3").andExpect(status().isCreated())
				.andExpect(jsonPath("$.kind").value("MACHOS")).andExpect(jsonPath("$.name").value("Machos semana 3"))
				.andExpect(jsonPath("$.capacity").value(12)).andExpect(jsonPath("$.animals").value(0))
				.andExpect(jsonPath("$.calfIds", hasSize(0))).andExpect(jsonPath("$.createdBy").value(VET));
		mvc.perform(get("/api/v1/guachera/pens")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].name").value("Machos semana 3"));
	}

	@Test
	void s1_onlyTheGuacheraVetManagesPens() throws Exception {
		mvc.perform(post("/api/v1/guachera/pens").contentType(APPLICATION_JSON)
				.content("{\"kind\":\"MACHOS\",\"name\":\"Corral A\",\"performedBy\":\"" + PEON + "\"}"))
				.andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message").value("Solo el veterinario de Guachera puede manejar los corrales."));
		mvc.perform(get("/api/v1/guachera/pens")).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void s1_aPenNeedsAName_andAKnownKind() throws Exception {
		createPen("MACHOS", "  ").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Poné un nombre al corral."))
				.andExpect(jsonPath("$.status").value(400));
		createPen("VACAS", "Corral A").andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("La solicitud no es válida."));
	}

	// --- S1/S2: assignment rules -------------------------------------------------

	@Test
	void s2_theVetPutsAMaleInAMalesPen_andTheMoveIsRecorded() throws Exception {
		String pen = penId(createPen("MACHOS", "Corral A"));
		String calf = calfInGuachera("M");
		assign(calf, pen).andExpect(status().isOk()).andExpect(jsonPath("$.animals").value(1))
				.andExpect(jsonPath("$.calfIds[0]").value(calf));
		mvc.perform(get("/api/v1/guachera/calves/{id}/pen-moves", calf)).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].fromPenId").doesNotExist()).andExpect(jsonPath("$[0].toPenId").value(pen))
				.andExpect(jsonPath("$[0].toPenName").value("Corral A")).andExpect(jsonPath("$[0].movedBy").value(VET));
	}

	@Test
	void s1_onlyMalesInAMalesPen_onlyFemalesInATransitionPen() throws Exception {
		String males = penId(createPen("MACHOS", "Corral A"));
		String transition = penId(createPen("TRANSICION", "Transición 1"));
		assign(calfInGuachera("H"), males).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("En un corral de machos solo van machos."));
		assign(calfInGuachera("M"), transition).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("En un corral de transición solo van hembras."));
	}

	@Test
	void s1_thePenTakes12_andRejectsThe13th() throws Exception {
		String pen = penId(createPen("MACHOS", "Corral A"));
		for (int i = 0; i < 12; i++) {
			assign(calfInGuachera("M"), pen).andExpect(status().isOk());
		}
		assign(calfInGuachera("M"), pen).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("El corral ya tiene 12 animales."));
		mvc.perform(get("/api/v1/guachera/pens")).andExpect(jsonPath("$[0].animals").value(12));
	}

	@Test
	void s2_movingToAnotherPen_leavesTheFirst_andRecordsFromAndTo() throws Exception {
		String a = penId(createPen("MACHOS", "Corral A"));
		String b = penId(createPen("MACHOS", "Corral B"));
		String calf = calfInGuachera("M");
		assign(calf, a).andExpect(status().isOk());
		clock.set(NOW.plusMinutes(5));
		assign(calf, b).andExpect(status().isOk()).andExpect(jsonPath("$.animals").value(1));
		mvc.perform(get("/api/v1/guachera/pens")).andExpect(jsonPath("$[?(@.name=='Corral A')].animals").value(0));
		mvc.perform(get("/api/v1/guachera/calves/{id}/pen-moves", calf)).andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[0].fromPenId").value(a)).andExpect(jsonPath("$[0].toPenId").value(b));
		assign(calf, b).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("El ternero ya está en ese corral."));
	}

	@Test
	void s2_onlyCalvesInGuachera_andOnlyTheVet() throws Exception {
		String pen = penId(createPen("MACHOS", "Corral A"));
		String inPreparto = register("M");
		assign(inPreparto, pen).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("El ternero no está en Guachera."));
		mvc.perform(post("/api/v1/guachera/calves/{id}/pen", calfInGuachera("M")).contentType(APPLICATION_JSON)
				.content("{\"penId\":\"" + pen + "\",\"performedBy\":\"" + PEON + "\"}"))
				.andExpect(status().isForbidden());
	}

	@Test
	void s2_unknownPen_orUnknownCalf_isNotFound() throws Exception {
		String calf = calfInGuachera("M");
		assign(calf, "00000000-0000-0000-0000-000000000000").andExpect(status().isNotFound())
				.andExpect(jsonPath("$.message").value("No existe el corral."));
		String pen = penId(createPen("MACHOS", "Corral A"));
		assign("00000000-0000-0000-0000-000000000000", pen).andExpect(status().isNotFound());
	}

	@Test
	void s2_aCalfThatLeavesGuachera_leavesItsPen() throws Exception {
		String pen = penId(createPen("MACHOS", "Corral A"));
		String calf = calfInGuachera("M");
		assign(calf, pen).andExpect(status().isOk());
		clock.set(NOW.plusDays(57));
		mvc.perform(post("/api/v1/guachera/calves/{id}/exit", calf).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + VET + "\"}")).andExpect(status().isOk());
		mvc.perform(get("/api/v1/guachera/pens")).andExpect(jsonPath("$[0].animals").value(0))
				.andExpect(jsonPath("$[0].calfIds", hasSize(0)));
	}

	@Test
	void s2_aCalfThatDies_leavesItsPen() throws Exception {
		String pen = penId(createPen("MACHOS", "Corral A"));
		String calf = calfInGuachera("M");
		assign(calf, pen).andExpect(status().isOk());
		mvc.perform(post("/api/v1/guachera/calves/{id}/death", calf).contentType(APPLICATION_JSON)
				.content("{\"at\":\"" + NOW + "\",\"category\":\"DIARREA\",\"performedBy\":\"" + VET + "\"}"))
				.andExpect(status().isOk());
		mvc.perform(get("/api/v1/guachera/pens")).andExpect(jsonPath("$[0].animals").value(0));
	}

	@Test
	void s2_generalRoutes_deathAndExit_alsoFreeThePen() throws Exception {
		// Finding 024-03: every accepted exit frees the slot, whichever route the client used.
		String pen = penId(createPen("MACHOS", "Corral A"));
		String dead = calfInGuachera("M");
		String exited = calfInGuachera("M");
		assign(dead, pen).andExpect(status().isOk());
		assign(exited, pen).andExpect(status().isOk());
		mvc.perform(post("/api/v1/calves/{id}/death", dead).contentType(APPLICATION_JSON)
				.content("{\"at\":\"" + NOW + "\",\"category\":\"DIARREA\",\"performedBy\":\"" + VET + "\"}"))
				.andExpect(status().isOk());
		mvc.perform(get("/api/v1/guachera/pens")).andExpect(jsonPath("$[0].animals").value(1));
		clock.set(NOW.plusDays(57));
		mvc.perform(post("/api/v1/calves/{id}/exit", exited).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + VET + "\"}")).andExpect(status().isOk());
		mvc.perform(get("/api/v1/guachera/pens")).andExpect(jsonPath("$[0].animals").value(0))
				.andExpect(jsonPath("$[0].calfIds", hasSize(0)));
		// The move log stays: the history is not erased.
		mvc.perform(get("/api/v1/guachera/calves/{id}/pen-moves", dead)).andExpect(jsonPath("$", hasSize(1)));
	}

	@Test
	void invalidBodies_areBadRequest_withTheApiErrorShape() throws Exception {
		mvc.perform(post("/api/v1/guachera/pens").contentType(APPLICATION_JSON).content("{nope"))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("La solicitud no es válida."))
				.andExpect(jsonPath("$.path").value("/api/v1/guachera/pens"));
		mvc.perform(post("/api/v1/guachera/calves/{id}/pen", "not-a-uuid").contentType(APPLICATION_JSON)
				.content("{\"penId\":\"00000000-0000-0000-0000-000000000000\",\"performedBy\":\"" + VET + "\"}"))
				.andExpect(status().isBadRequest());
		mvc.perform(post("/api/v1/guachera/calves/{id}/pen", calfInGuachera("M")).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + VET + "\"}")).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Elegí el corral."));
	}

	// --- Fix: unique pen names, several animals at once ----------------------------------

	@Test
	void fix_aPenNameIsUnique_ignoringCaseAndSpaces() throws Exception {
		createPen("MACHOS", "Corral 23").andExpect(status().isCreated());
		createPen("TRANSICION", "  corral   23 ").andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("Ya existe un corral llamado «Corral 23»."));
		createPen("MACHOS", "Corral 24").andExpect(status().isCreated());
		mvc.perform(get("/api/v1/guachera/pens")).andExpect(jsonPath("$", hasSize(2)));
	}

	@Test
	void fix_theVetAddsSeveralAnimalsAtOnce_andEachMoveIsRecorded() throws Exception {
		String pen = penId(createPen("MACHOS", "Corral A"));
		String first = calfInGuachera("M");
		String second = calfInGuachera("M");
		String third = calfInGuachera("M");
		assignMany(pen, first, second, third).andExpect(status().isOk()).andExpect(jsonPath("$.animals").value(3))
				.andExpect(jsonPath("$.calfIds", hasSize(3)));
		mvc.perform(get("/api/v1/guachera/calves/{id}/pen-moves", second)).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].toPenName").value("Corral A"));
	}

	@Test
	void fix_severalAtOnce_isAllOrNothing() throws Exception {
		String pen = penId(createPen("MACHOS", "Corral A"));
		String male = calfInGuachera("M");
		String female = calfInGuachera("H");
		assignMany(pen, male, female).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.endsWith(": En un corral de machos solo van machos.")));
		mvc.perform(get("/api/v1/guachera/pens")).andExpect(jsonPath("$[0].animals").value(0));
	}

	@Test
	void fix_severalAtOnce_mustFitInThePen() throws Exception {
		String pen = penId(createPen("MACHOS", "Corral A"));
		for (int i = 0; i < 10; i++) {
			assign(calfInGuachera("M"), pen).andExpect(status().isOk());
		}
		assignMany(pen, calfInGuachera("M"), calfInGuachera("M"), calfInGuachera("M"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("El corral tiene lugar para 2 animales más."));
		mvc.perform(get("/api/v1/guachera/pens")).andExpect(jsonPath("$[0].animals").value(10));
	}

	@Test
	void fix_severalAtOnce_needsAtLeastOneAnimal() throws Exception {
		String pen = penId(createPen("MACHOS", "Corral A"));
		assignMany(pen).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Elegí al menos un animal."));
	}

	// --- helpers -------------------------------------------------------------------

	private ResultActions createPen(String kind, String name) throws Exception {
		return mvc.perform(post("/api/v1/guachera/pens").contentType(APPLICATION_JSON)
				.content("{\"kind\":\"" + kind + "\",\"name\":\"" + name + "\",\"performedBy\":\"" + VET + "\"}"));
	}

	private static String penId(ResultActions created) throws Exception {
		return JsonPath.read(created.andReturn().getResponse().getContentAsString(), "$.id");
	}

	private ResultActions assign(String calfId, String penId) throws Exception {
		return mvc.perform(post("/api/v1/guachera/calves/{id}/pen", calfId).contentType(APPLICATION_JSON)
				.content("{\"penId\":\"" + penId + "\",\"performedBy\":\"" + VET + "\"}"));
	}

	private ResultActions assignMany(String penId, String... calfIds) throws Exception {
		String ids = String.join("\",\"", calfIds);
		return mvc.perform(post("/api/v1/guachera/pens/{id}/calves", penId).contentType(APPLICATION_JSON)
				.content("{\"calfIds\":[" + (calfIds.length == 0 ? "" : "\"" + ids + "\"") + "],\"performedBy\":\""
						+ VET + "\"}"));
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
		return "%010d".formatted(7_000_000_000L + nextSenasa);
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
