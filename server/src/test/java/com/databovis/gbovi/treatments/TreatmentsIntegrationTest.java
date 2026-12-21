package com.databovis.gbovi.treatments;

import static org.hamcrest.Matchers.hasSize;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.support.MutableClock;
import com.jayway.jsonpath.JsonPath;

/** Treatments with their dose schedule and the daily to-do of the vet (feature 024, S8). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Transactional
@Import(TreatmentsIntegrationTest.ClockTestConfig.class)
class TreatmentsIntegrationTest {

	private static final ZoneId ZONE = ZoneId.of("America/Argentina/Cordoba");

	private static final LocalDateTime NOW = LocalDateTime.of(2026, 12, 14, 9, 40);

	private static final String VET = "veterinario@campo.com";

	private static final String RECRIA_VET = "vet.recria@campo.com";

	private static final String PEON = "guachera@campo.com";

	private static final String BASE = "/api/v1/treatments";

	@Autowired
	private MockMvc mvc;

	@Autowired
	private MutableClock clock;

	private int nextSenasa = 0;

	@BeforeEach
	void resetClock() {
		clock.set(NOW);
	}

	// --- Schedule ----------------------------------------------------------------------

	@Test
	void s8_everyDay_forThreeDays_buildsThreeDoses() throws Exception {
		String calf = calfInGuachera();
		create(calf, "GUACHERA", drug("Amoxicilina", "c/24h", 3), NOW.toString(), VET).andExpect(status().isCreated())
				.andExpect(jsonPath("$.calfId").value(calf)).andExpect(jsonPath("$.area").value("GUACHERA"))
				.andExpect(jsonPath("$.reason").value("Diarrea")).andExpect(jsonPath("$.createdBy").value(VET))
				.andExpect(jsonPath("$.drugs", hasSize(1))).andExpect(jsonPath("$.drugs[0].drug").value("Amoxicilina"))
				.andExpect(jsonPath("$.drugs[0].doses", hasSize(3)))
				.andExpect(jsonPath("$.drugs[0].doses[0].number").value(1))
				.andExpect(jsonPath("$.drugs[0].doses[0].dueAt").value("2026-12-14T09:40:00"))
				.andExpect(jsonPath("$.drugs[0].doses[1].dueAt").value("2026-12-15T09:40:00"))
				.andExpect(jsonPath("$.drugs[0].doses[2].number").value(3))
				.andExpect(jsonPath("$.drugs[0].doses[2].dueAt").value("2026-12-16T09:40:00"))
				.andExpect(jsonPath("$.drugs[0].doses[0].givenAt").doesNotExist());
	}

	@Test
	void s8_singleDose_buildsOneDose() throws Exception {
		String calf = calfInGuachera();
		create(calf, "GUACHERA", drug("Meloxicam", "Dosis única", 1), NOW.toString(), VET).andExpect(status().isCreated())
				.andExpect(jsonPath("$.drugs[0].doses", hasSize(1)));
	}

	@Test
	void s8_every48Hours_forFiveDays_buildsThreeDoses() throws Exception {
		String calf = calfInGuachera();
		create(calf, "GUACHERA", drug("Ceftiofur", "c/48h", 5), NOW.toString(), VET).andExpect(status().isCreated())
				.andExpect(jsonPath("$.drugs[0].doses", hasSize(3)))
				.andExpect(jsonPath("$.drugs[0].doses[1].dueAt").value("2026-12-16T09:40:00"))
				.andExpect(jsonPath("$.drugs[0].doses[2].dueAt").value("2026-12-18T09:40:00"));
	}

	// --- Validation and authorization ----------------------------------------------------

	@Test
	void s8_invalidBodies_answerTheSpecMessages() throws Exception {
		String calf = calfInGuachera();
		postTreatment(body(calf, "GUACHERA", "  ", drugs(drug("A", "c/24h", 3)), NOW.toString(), VET, null))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Indicá el motivo del tratamiento."));
		postTreatment(body(calf, "GUACHERA", "Diarrea", "[]", NOW.toString(), VET, null)).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Agregá al menos un medicamento."));
		postTreatment(body(calf, "GUACHERA", "Diarrea", drugs(drug("A", "cada tanto", 3)), NOW.toString(), VET, null))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("La frecuencia no es válida."));
		postTreatment(body(calf, "GUACHERA", "Diarrea", drugs(drug("A", "c/0h", 3)), NOW.toString(), VET, null))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("La frecuencia no es válida."));
		postTreatment(body(calf, "GUACHERA", "Diarrea", drugs(drug("A", "c/169h", 3)), NOW.toString(), VET, null))
				.andExpect(status().isBadRequest()).andExpect(jsonPath("$.message").value("La frecuencia no es válida."));
		postTreatment(body(calf, "GUACHERA", "Diarrea", drugs(drug("A", "c/24h", 0)), NOW.toString(), VET, null))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("La duración debe ser de al menos 1 día."));
		mvc.perform(get(BASE).param("calfId", calf)).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void s8_onlyAVetWrites_anyVetAnyArea() throws Exception {
		String calf = calfInGuachera();
		create(calf, "GUACHERA", drug("A", "c/24h", 3), NOW.toString(), PEON).andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message").value("Solo un veterinario puede registrar tratamientos."));
		create(calf, "GUACHERA", drug("A", "c/24h", 3), NOW.toString(), "nadie@campo.com")
				.andExpect(status().isForbidden());
		create(calf, "GUACHERA", drug("A", "c/24h", 3), NOW.toString(), RECRIA_VET).andExpect(status().isCreated());
		mvc.perform(get(BASE).param("calfId", calf)).andExpect(status().isOk()).andExpect(jsonPath("$", hasSize(1)));
	}

	@Test
	void s8_unknownCalf_is404() throws Exception {
		create(UUID.randomUUID().toString(), "GUACHERA", drug("A", "c/24h", 3), NOW.toString(), VET)
				.andExpect(status().isNotFound());
	}

	// --- Reads ---------------------------------------------------------------------------

	@Test
	void s8_listsByCalf_andByArea() throws Exception {
		String a = calfInGuachera();
		String b = calfInGuachera();
		create(a, "GUACHERA", drug("A", "c/24h", 2), NOW.toString(), VET).andExpect(status().isCreated());
		create(b, "GUACHERA", drug("B", "c/24h", 2), NOW.toString(), VET).andExpect(status().isCreated());
		create(a, "RECRIA", drug("C", "c/24h", 2), NOW.toString(), VET).andExpect(status().isCreated());
		mvc.perform(get(BASE).param("calfId", a)).andExpect(jsonPath("$", hasSize(2)));
		mvc.perform(get(BASE).param("calfId", b)).andExpect(jsonPath("$", hasSize(1)));
		mvc.perform(get(BASE).param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(2)));
		mvc.perform(get(BASE).param("area", "RECRIA")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].drugs[0].drug").value("C"));
		mvc.perform(get(BASE).param("area", "PREPARTO")).andExpect(jsonPath("$", hasSize(0)));
	}

	// --- Today's to-do ---------------------------------------------------------------------

	@Test
	void s8_today_listsDueDoses_withNumberTotalAndCalfData_overdueFirst() throws Exception {
		String calf = calfInGuachera();
		// started 2 days ago: doses at -2d (overdue), -1d (overdue), today 09:40 (due, not overdue).
		create(calf, "GUACHERA", drug("Amoxicilina", "c/24h", 4), NOW.minusDays(2).toString(), VET)
				.andExpect(status().isCreated());
		// another calf, started today 07:00 with one dose: due today.
		String other = calfInGuachera();
		create(other, "GUACHERA", drug("Meloxicam", "Dosis única", 1), NOW.minusHours(3).toString(), VET)
				.andExpect(status().isCreated());
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(status().isOk())
				.andExpect(jsonPath("$", hasSize(4)))
				.andExpect(jsonPath("$[0].overdue").value(true)).andExpect(jsonPath("$[0].number").value(1))
				.andExpect(jsonPath("$[0].total").value(4)).andExpect(jsonPath("$[0].drug").value("Amoxicilina"))
				.andExpect(jsonPath("$[0].calfId").value(calf)).andExpect(jsonPath("$[0].caravana").value("1234567890"))
				.andExpect(jsonPath("$[0].senasaId").exists()).andExpect(jsonPath("$[0].reason").value("Diarrea"))
				.andExpect(jsonPath("$[0].pathology").value("Neumonía")).andExpect(jsonPath("$[0].dose").value("5 ml"))
				.andExpect(jsonPath("$[0].route").value("IM")).andExpect(jsonPath("$[0].doseId").exists())
				.andExpect(jsonPath("$[0].treatmentId").exists())
				.andExpect(jsonPath("$[0].dueAt").value("2026-12-12T09:40:00"))
				.andExpect(jsonPath("$[1].overdue").value(true)).andExpect(jsonPath("$[1].number").value(2))
				.andExpect(jsonPath("$[2].overdue").value(false)).andExpect(jsonPath("$[2].drug").value("Meloxicam"))
				.andExpect(jsonPath("$[2].number").value(1)).andExpect(jsonPath("$[2].total").value(1))
				.andExpect(jsonPath("$[3].overdue").value(false)).andExpect(jsonPath("$[3].number").value(3));
	}

	@Test
	void s8_today_excludesFutureDoses_givenDoses_andOtherAreas() throws Exception {
		String calf = calfInGuachera();
		create(calf, "GUACHERA", drug("Amoxicilina", "c/24h", 3), NOW.toString(), VET).andExpect(status().isCreated());
		// today only the first dose is due; the others are tomorrow and after.
		String first = firstDoseId("GUACHERA");
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].number").value(1)).andExpect(jsonPath("$[0].total").value(3));
		mvc.perform(get(BASE + "/today").param("area", "RECRIA")).andExpect(jsonPath("$", hasSize(0)));
		mvc.perform(get(BASE + "/today").param("area", "PREPARTO")).andExpect(jsonPath("$", hasSize(0)));
		given(first, VET).andExpect(status().isOk());
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(0)));
		clock.set(NOW.plusDays(1));
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].number").value(2)).andExpect(jsonPath("$[0].overdue").value(false));
		clock.set(NOW.plusDays(2).plusHours(1));
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[0].number").value(2)).andExpect(jsonPath("$[0].overdue").value(true))
				.andExpect(jsonPath("$[1].number").value(3)).andExpect(jsonPath("$[1].overdue").value(false));
	}

	@Test
	void s8_today_followsTheCalfsCurrentArea_notTheTreatmentArea() throws Exception {
		String inPreparto = register();
		create(inPreparto, "PREPARTO", drug("Amoxicilina", "c/24h", 3), NOW.toString(), VET)
				.andExpect(status().isCreated());
		mvc.perform(get(BASE + "/today").param("area", "PREPARTO")).andExpect(jsonPath("$", hasSize(1)));
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(0)));
		admit(inPreparto);
		mvc.perform(get(BASE + "/today").param("area", "PREPARTO")).andExpect(jsonPath("$", hasSize(0)));
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(1)));
	}

	@Test
	void s8_today_ofACalfInRecria_isListedUnderRecria() throws Exception {
		String calf = calfInRecria();
		LocalDateTime now = LocalDateTime.now(clock);
		create(calf, "RECRIA", drug("Amoxicilina", "c/24h", 3), now.toString(), RECRIA_VET)
				.andExpect(status().isCreated());
		mvc.perform(get(BASE + "/today").param("area", "RECRIA")).andExpect(jsonPath("$", hasSize(1)));
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void s8_today_skipsCuradoAndDosesAfterTheEndDate() throws Exception {
		String a = calfInGuachera();
		String b = calfInGuachera();
		String treatmentA = id(create(a, "GUACHERA", drug("A", "c/24h", 5), NOW.minusDays(1).toString(), VET)
				.andExpect(status().isCreated()));
		String treatmentB = id(create(b, "GUACHERA", drug("B", "c/24h", 5), NOW.minusDays(1).toString(), VET)
				.andExpect(status().isCreated()));
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(4)));
		// A is cured: nothing of it is due.
		update(treatmentA, "Diarrea", drugKeepingIds(treatmentA, "A", "c/24h", 5), VET, "Curado", null)
				.andExpect(status().isOk());
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(2)))
				.andExpect(jsonPath("$[0].calfId").value(b));
		// B ended yesterday: the doses of a later date are not listed, those up to endedOn are.
		update(treatmentB, "Diarrea", drugKeepingIds(treatmentB, "B", "c/24h", 5), VET, null, "2026-12-13")
				.andExpect(status().isOk()).andExpect(jsonPath("$.endedOn").value("2026-12-13"));
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].number").value(1)).andExpect(jsonPath("$[0].overdue").value(true));
	}

	// --- Marking a dose given ------------------------------------------------------------------

	@Test
	void s8_markingADoseGiven_stampsIt_putsItOnTheTimeline_andRejectsASecondCall() throws Exception {
		String calf = calfInGuachera();
		create(calf, "GUACHERA", drug("Amoxicilina", "c/24h", 3), NOW.minusDays(1).toString(), VET)
				.andExpect(status().isCreated());
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(2)));
		String second = JsonPath.read(mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andReturn()
				.getResponse().getContentAsString(), "$[1].doseId");
		given(second, VET).andExpect(status().isOk()).andExpect(jsonPath("$.id").value(second))
				.andExpect(jsonPath("$.number").value(2)).andExpect(jsonPath("$.givenAt").value("2026-12-14T09:40:00"))
				.andExpect(jsonPath("$.givenBy").value(VET));
		given(second, VET).andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value("La dosis ya fue dada."));
		mvc.perform(get("/api/v1/calves/{id}", calf)).andExpect(status().isOk())
				.andExpect(jsonPath("$.events[?(@.type=='TREATED')].detail").value("Amoxicilina · 2ª dosis de 3"))
				.andExpect(jsonPath("$.events[?(@.type=='TREATED')].performedBy").value(VET))
				.andExpect(jsonPath("$.events[?(@.type=='TREATED')]", hasSize(1)));
		mvc.perform(get(BASE).param("calfId", calf)).andExpect(jsonPath("$[0].drugs[0].doses[1].givenAt").value("2026-12-14T09:40:00"));
	}

	@Test
	void s8_import_aBadItemAfterGoodOnes_writesNothing() throws Exception {
		String calf = calfInGuachera();
		String ok = importItem(calf, "legacy-ok", "c/24h", 2, NOW.toString(), null);
		String bad = importItem(calf, "legacy-bad", "c/24h", 2, NOW.toString(), null).replace(VET, PEON);
		mvc.perform(post(BASE + "/import").contentType(APPLICATION_JSON)
				.content("{\"treatments\":[" + ok + "," + bad + "]}"))
				.andExpect(status().isForbidden());
		mvc.perform(get(BASE).param("calfId", calf)).andExpect(jsonPath("$", hasSize(0)));
	}

	@Test
	void s8_writesWithoutPerformedBy_are403_not500() throws Exception {
		String calf = calfInGuachera();
		create(calf, "GUACHERA", drug("Amoxicilina", "c/24h", 1), NOW.toString(), VET).andExpect(status().isCreated());
		String dose = firstDoseId("GUACHERA");
		for (String payload : new String[] { "{}", "{\"performedBy\":\"\"}", "{\"performedBy\":null}" }) {
			mvc.perform(post(BASE + "/doses/{id}/given", dose).contentType(APPLICATION_JSON).content(payload))
					.andExpect(status().is4xxClientError());
		}
		String noAuthor = body(calf, "GUACHERA", "Neumonía", drugs(drug("A", "c/24h", 1)), NOW.toString(), VET, null)
				.replace("\"performedBy\":\"" + VET + "\"", "\"performedBy\":null");
		postTreatment(noAuthor).andExpect(status().is4xxClientError());
	}

	@Test
	void s8_markingGiven_needsAVet_andAKnownDose() throws Exception {
		String calf = calfInGuachera();
		create(calf, "GUACHERA", drug("A", "c/24h", 3), NOW.toString(), VET).andExpect(status().isCreated());
		String dose = firstDoseId("GUACHERA");
		given(dose, PEON).andExpect(status().isForbidden())
				.andExpect(jsonPath("$.message").value("Solo un veterinario puede registrar tratamientos."));
		given(UUID.randomUUID().toString(), VET).andExpect(status().isNotFound());
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(1)));
	}

	// --- Editing -----------------------------------------------------------------------------------

	@Test
	void s8_put_keepsGivenDoses_andRebuildsThePendingOnes() throws Exception {
		String calf = calfInGuachera();
		String treatment = id(create(calf, "GUACHERA", drug("Amoxicilina", "c/24h", 3), NOW.toString(), VET)
				.andExpect(status().isCreated()));
		given(firstDoseId("GUACHERA"), VET).andExpect(status().isOk());
		String drugId = drugId(treatment, 0);
		// longer course: 5 days; the given dose stays, the pending ones are rebuilt and numbering continues.
		update(treatment, "Neumonía", "[{\"id\":\"" + drugId + "\"," + drugFields("Amoxicilina", "c/24h", 5) + "}]", VET,
				null, null).andExpect(status().isOk()).andExpect(jsonPath("$.reason").value("Neumonía"))
				.andExpect(jsonPath("$.drugs[0].id").value(drugId)).andExpect(jsonPath("$.drugs[0].durationDays").value(5))
				.andExpect(jsonPath("$.drugs[0].doses", hasSize(5)))
				.andExpect(jsonPath("$.drugs[0].doses[0].givenAt").value("2026-12-14T09:40:00"))
				.andExpect(jsonPath("$.drugs[0].doses[1].number").value(2))
				.andExpect(jsonPath("$.drugs[0].doses[1].dueAt").value("2026-12-15T09:40:00"))
				.andExpect(jsonPath("$.drugs[0].doses[4].number").value(5))
				.andExpect(jsonPath("$.drugs[0].doses[1].givenAt").doesNotExist());
		// shorter: 2 days -> one pending after the given one.
		update(treatment, "Neumonía", "[{\"id\":\"" + drugId + "\"," + drugFields("Amoxicilina", "c/24h", 2) + "}]", VET,
				null, null).andExpect(status().isOk()).andExpect(jsonPath("$.drugs[0].doses", hasSize(2)));
	}

	@Test
	void s8_put_onlyNotes_keepsEveryDose_evenWhenGivenOutOfOrder() throws Exception {
		// Finding 024-01: three doses, only the second one given, then only the notes change.
		String calf = calfInGuachera();
		String treatment = id(create(calf, "GUACHERA", drug("Amoxicilina", "c/8h", 1), NOW.toString(), VET)
				.andExpect(status().isCreated()));
		String list = mvc.perform(get(BASE).param("area", "GUACHERA")).andReturn().getResponse().getContentAsString();
		java.util.List<String> second = JsonPath.read(list, "$[?(@.id=='" + treatment + "')].drugs[0].doses[1].id");
		given(second.get(0), VET).andExpect(status().isOk());
		String drugId = drugId(treatment, 0);

		mvc.perform(put(BASE + "/{id}", treatment).contentType(APPLICATION_JSON).content("{\"pathology\":\"Neumonía\","
				+ "\"reason\":\"Diarrea\",\"notes\":\"Come mejor\",\"drugs\":[{\"id\":\"" + drugId + "\","
				+ drugFields("Amoxicilina", "c/8h", 1) + "}],\"performedBy\":\"" + VET + "\"}"))
				.andExpect(status().isOk()).andExpect(jsonPath("$.notes").value("Come mejor"))
				.andExpect(jsonPath("$.drugs[0].doses", hasSize(3)))
				.andExpect(jsonPath("$.drugs[0].doses[0].number").value(1))
				.andExpect(jsonPath("$.drugs[0].doses[0].dueAt").value("2026-12-14T09:40:00"))
				.andExpect(jsonPath("$.drugs[0].doses[0].givenAt").doesNotExist())
				.andExpect(jsonPath("$.drugs[0].doses[1].number").value(2))
				.andExpect(jsonPath("$.drugs[0].doses[1].dueAt").value("2026-12-14T17:40:00"))
				.andExpect(jsonPath("$.drugs[0].doses[1].givenAt").exists())
				.andExpect(jsonPath("$.drugs[0].doses[2].number").value(3))
				.andExpect(jsonPath("$.drugs[0].doses[2].dueAt").value("2026-12-15T01:40:00"))
				.andExpect(jsonPath("$.drugs[0].doses[2].givenAt").doesNotExist());
	}

	@Test
	void s8_put_dropsMissingDrugs_onlyWhenNoDoseWasGiven_andAddsNewOnes() throws Exception {
		String calf = calfInGuachera();
		String treatment = id(createWith(calf, drugs(drug("A", "c/24h", 3), drug("B", "c/24h", 3)), VET)
				.andExpect(status().isCreated()));
		String drugA = drugId(treatment, 0);
		// give a dose of B (today's, sorted by dueAt: A#1 then B#1)
		java.util.List<String> bDoses = JsonPath.read(mvc.perform(get(BASE + "/today").param("area", "GUACHERA"))
				.andReturn().getResponse().getContentAsString(), "$[?(@.drug=='B')].doseId");
		String doseOfB = bDoses.get(0);
		given(doseOfB, VET).andExpect(status().isOk());
		// body only carries A (kept) and a new drug C: B has a given dose so it stays, with no pending doses.
		update(treatment, "Diarrea", "[{\"id\":\"" + drugA + "\"," + drugFields("A", "c/24h", 3) + "},{"
				+ drugFields("C", "Dosis única", 1) + "}]", VET, null, null).andExpect(status().isOk())
				.andExpect(jsonPath("$.drugs", hasSize(3))).andExpect(jsonPath("$.drugs[?(@.drug=='B')].doses[*]", hasSize(1)))
				.andExpect(jsonPath("$.drugs[?(@.drug=='C')].doses[*]", hasSize(1)));
		// body without A: A had no given dose, so it is deleted.
		update(treatment, "Diarrea", "[{" + drugFields("D", "Dosis única", 1) + "}]", VET, null, null)
				.andExpect(status().isOk()).andExpect(jsonPath("$.drugs[?(@.drug=='A')]", hasSize(0)))
				.andExpect(jsonPath("$.drugs[?(@.drug=='C')]", hasSize(0)))
				.andExpect(jsonPath("$.drugs[?(@.drug=='B')]", hasSize(1)));
	}

	@Test
	void s8_put_validatesLikeTheCreation_andNeedsAVet() throws Exception {
		String calf = calfInGuachera();
		String treatment = id(create(calf, "GUACHERA", drug("A", "c/24h", 3), NOW.toString(), VET)
				.andExpect(status().isCreated()));
		update(treatment, "", drugs(drug("A", "c/24h", 3)), VET, null, null).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Indicá el motivo del tratamiento."));
		update(treatment, "Diarrea", "[]", VET, null, null).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("Agregá al menos un medicamento."));
		update(treatment, "Diarrea", drugs(drug("A", "x", 3)), VET, null, null).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("La frecuencia no es válida."));
		update(treatment, "Diarrea", drugs(drug("A", "c/24h", 0)), VET, null, null).andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value("La duración debe ser de al menos 1 día."));
		update(treatment, "Diarrea", drugs(drug("A", "c/24h", 3)), PEON, null, null).andExpect(status().isForbidden());
		update(UUID.randomUUID().toString(), "Diarrea", drugs(drug("A", "c/24h", 3)), VET, null, null)
				.andExpect(status().isNotFound());
	}

	// --- Import ---------------------------------------------------------------------------------------

	@Test
	void s8_import_isIdempotentByLegacyId_andLenientWithFrequencyAndDuration() throws Exception {
		String calf = calfInGuachera();
		String payload = "{\"treatments\":[" + importItem(calf, "legacy-1", "c/24h", 1, NOW.minusDays(4).toString(), "2026-12-12")
				+ "," + importItem(calf, "legacy-2", "cada tanto", 1, NOW.minusDays(1).toString(), null) + "]}";
		mvc.perform(post(BASE + "/import").contentType(APPLICATION_JSON).content(payload)).andExpect(status().isOk())
				.andExpect(jsonPath("$.imported").value(2)).andExpect(jsonPath("$.skipped").value(0));
		mvc.perform(post(BASE + "/import").contentType(APPLICATION_JSON).content(payload)).andExpect(status().isOk())
				.andExpect(jsonPath("$.imported").value(0)).andExpect(jsonPath("$.skipped").value(2));
		mvc.perform(get(BASE).param("calfId", calf)).andExpect(jsonPath("$", hasSize(2)))
				// duration from endedOn: 12-10 09:40 -> 12-12 is 2 days -> c/24h gives 2 doses.
				.andExpect(jsonPath("$[?(@.legacyId=='legacy-1')].drugs[0].durationDays").value(2))
				.andExpect(jsonPath("$[?(@.legacyId=='legacy-1')].endedOn").value("2026-12-12"))
				.andExpect(jsonPath("$[?(@.legacyId=='legacy-1')].result").value("Curado"))
				.andExpect(jsonPath("$[?(@.legacyId=='legacy-1')].drugs[0].doses[*]", hasSize(2)))
				// unparsable frequency: the text is kept and there is one dose at the start.
				.andExpect(jsonPath("$[?(@.legacyId=='legacy-2')].drugs[0].frequency").value("cada tanto"))
				.andExpect(jsonPath("$[?(@.legacyId=='legacy-2')].drugs[0].doses[*]", hasSize(1)));
	}

	@Test
	void s8_import_doesNotFloodTheTodoWithOldDoses_andNeedsAVet() throws Exception {
		String calf = calfInGuachera();
		String payload = "{\"treatments\":[" + importItem(calf, "legacy-3", "c/24h", 5, NOW.minusDays(4).toString(), null)
				+ "]}";
		mvc.perform(post(BASE + "/import").contentType(APPLICATION_JSON).content(payload.replace(VET, PEON)))
				.andExpect(status().isForbidden());
		mvc.perform(post(BASE + "/import").contentType(APPLICATION_JSON).content(payload)).andExpect(status().isOk())
				.andExpect(jsonPath("$.imported").value(1));
		// past doses were already applied in the browser; only today's remains for the vet.
		mvc.perform(get(BASE + "/today").param("area", "GUACHERA")).andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].number").value(5)).andExpect(jsonPath("$[0].overdue").value(false));
	}

	// --- Helpers ---------------------------------------------------------------------------------------

	private String importItem(String calf, String legacyId, String frequency, int days, String startedAt, String endedOn) {
		return "{\"calfId\":\"" + calf + "\",\"area\":\"GUACHERA\",\"pathology\":\"Neumonía\",\"reason\":\"Diarrea\","
				+ "\"startedAt\":\"" + startedAt + "\",\"drugs\":" + drugs(drug("Amoxicilina", frequency, days))
				+ ",\"performedBy\":\"" + VET + "\",\"legacyId\":\"" + legacyId + "\""
				+ (endedOn != null ? ",\"endedOn\":\"" + endedOn + "\",\"result\":\"Curado\"" : "") + "}";
	}

	private String drugFields(String name, String frequency, int days) {
		return "\"drug\":\"" + name + "\",\"dose\":\"5 ml\",\"route\":\"IM\",\"frequency\":\"" + frequency
				+ "\",\"durationDays\":" + days;
	}

	private String drug(String name, String frequency, int days) {
		return "{" + drugFields(name, frequency, days) + "}";
	}

	private String drugs(String... drugs) {
		return "[" + String.join(",", drugs) + "]";
	}

	private String body(String calf, String area, String reason, String drugs, String startedAt, String by, String extra) {
		return "{\"calfId\":\"" + calf + "\",\"area\":\"" + area + "\",\"pathology\":\"Neumonía\",\"reason\":\"" + reason
				+ "\",\"startedAt\":\"" + startedAt + "\",\"drugs\":" + drugs + ",\"performedBy\":\"" + by + "\""
				+ (extra != null ? "," + extra : "") + "}";
	}

	private ResultActions postTreatment(String body) throws Exception {
		return mvc.perform(post(BASE).contentType(APPLICATION_JSON).content(body));
	}

	private ResultActions create(String calf, String area, String drug, String startedAt, String by) throws Exception {
		return postTreatment(body(calf, area, "Diarrea", drugs(drug), startedAt, by, null));
	}

	private ResultActions createWith(String calf, String drugs, String by) throws Exception {
		return postTreatment(body(calf, "GUACHERA", "Diarrea", drugs, NOW.toString(), by, null));
	}

	private ResultActions update(String id, String reason, String drugs, String by, String result, String endedOn)
			throws Exception {
		String extra = (result != null ? ",\"result\":\"" + result + "\"" : "")
				+ (endedOn != null ? ",\"endedOn\":\"" + endedOn + "\"" : "");
		return mvc.perform(put(BASE + "/{id}", id).contentType(APPLICATION_JSON).content("{\"pathology\":\"Neumonía\","
				+ "\"reason\":\"" + reason + "\",\"drugs\":" + drugs + ",\"performedBy\":\"" + by + "\"" + extra + "}"));
	}

	private ResultActions given(String doseId, String by) throws Exception {
		return mvc.perform(post(BASE + "/doses/{id}/given", doseId).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + by + "\"}"));
	}

	private String id(ResultActions result) throws Exception {
		return JsonPath.read(result.andReturn().getResponse().getContentAsString(), "$.id");
	}

	private String drugId(String treatmentId, int index) throws Exception {
		String list = mvc.perform(get(BASE).param("area", "GUACHERA")).andReturn().getResponse().getContentAsString();
		java.util.List<String> ids = JsonPath.read(list, "$[?(@.id=='" + treatmentId + "')].drugs[" + index + "].id");
		return ids.get(0);
	}

	private String drugKeepingIds(String treatmentId, String name, String frequency, int days) throws Exception {
		return "[{\"id\":\"" + drugId(treatmentId, 0) + "\"," + drugFields(name, frequency, days) + "}]";
	}

	private String firstDoseId(String area) throws Exception {
		return JsonPath.read(mvc.perform(get(BASE + "/today").param("area", area)).andReturn().getResponse()
				.getContentAsString(), "$[0].doseId");
	}

	private String calfInGuachera() throws Exception {
		String id = register();
		admit(id);
		return id;
	}

	private String calfInRecria() throws Exception {
		String id = calfInGuachera();
		clock.set(NOW.plusDays(60));
		mvc.perform(post("/api/v1/guachera/calves/{id}/exit", id).contentType(APPLICATION_JSON)
				.content("{\"performedBy\":\"" + VET + "\"}")).andExpect(status().isOk());
		String pens = mvc.perform(get("/api/v1/recria/pens")).andReturn().getResponse().getContentAsString();
		String penId = JsonPath.read(pens, "$[2].id");
		mvc.perform(post("/api/v1/recria/calves/{id}/admission", id).contentType(APPLICATION_JSON)
				.content("{\"penId\":\"" + penId + "\",\"performedBy\":\"" + RECRIA_VET + "\"}"))
				.andExpect(status().isOk());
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

	private String register() throws Exception {
		nextSenasa++;
		String senasaId = "%010d".formatted(7_000_000_000L + nextSenasa);
		LocalDateTime born = LocalDateTime.now(clock).minusHours(6);
		String response = mvc.perform(post("/api/v1/preparto/calves").contentType(APPLICATION_JSON)
				.content("""
						{"senasaId":"%s","caravana":"1234567890","birthDateTime":"%s","birthType":"A1","sex":"M",
						 "weightKg":38.0,"motherCow":"0000000147","colostrumGiven":true,"colostrumTime":"07:00:00",
						 "colostrumBrix":22.5,"generalState":"ESTABLE","mucousColor":"ROSADO",
						 "suctionReflex":"NORMAL","stands":true,"notes":"","createdBy":"partero@campo.com"}
						""".formatted(senasaId, born)))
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
