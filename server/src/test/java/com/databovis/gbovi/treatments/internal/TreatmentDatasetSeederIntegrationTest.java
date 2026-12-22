package com.databovis.gbovi.treatments.internal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.users.Area;

@SpringBootTest
@ActiveProfiles({ "dev", "seed" })
@DirtiesContext
@Transactional
class TreatmentDatasetSeederIntegrationTest {

	@Autowired
	private AnimalsPort animals;

	@Autowired
	private TreatmentRepository treatments;

	@Autowired
	private TreatmentDatasetSeeder seeder;

	@Test
	void datasetSeed_treatsGuacheraCalvesWithTheirDosesGiven() {
		List<Treatment> all = treatments.findByAreaOrderByStartedAtAscCreatedAtAsc(Area.GUACHERA);
		assertTrue(all.size() >= 150, "expected Guachera treatments, got " + all.size());

		Map<UUID, CalfSummary> calves = Stream.of(CalfStatus.values())
				.flatMap(status -> animals.list(status, null).stream())
				.collect(Collectors.toMap(CalfSummary::id, Function.identity()));
		LocalDateTime now = LocalDateTime.now();
		for (Treatment treatment : all) {
			CalfSummary calf = calves.get(treatment.getCalfId());
			assertTrue(calf.admittedAt() != null && !treatment.getStartedAt().isBefore(calf.admittedAt()),
					"a treatment starts after the Guachera admission");
			LocalDateTime leftGuachera = calf.exitedAt() == null ? now : calf.exitedAt();
			assertTrue(treatment.getStartedAt().isBefore(leftGuachera), "a treatment starts while in Guachera");
			assertTrue(calf.status() != CalfStatus.MUERTO, "dead calves are left untreated");
		}

		List<TreatmentDose> doses = all.stream().flatMap(t -> t.getDrugs().stream())
				.flatMap(d -> d.getDoses().stream()).toList();
		assertTrue(doses.stream().filter(d -> d.getGivenAt() != null).count() >= 300, "expected given doses");
		assertTrue(doses.stream().filter(d -> d.getGivenAt() != null).allMatch(d -> d.getGivenAt().equals(d.getDueAt())));

		// Each drug is one the cost settings know by name or alias (spec 025).
		Set<String> drugs = all.stream().flatMap(t -> t.getDrugs().stream()).map(TreatmentDrug::getDrug)
				.collect(Collectors.toSet());
		assertEquals(Set.of("Florfenicol", "Flunixin", "Oxitetraciclina", "Electrolitos", "Toltrazuril",
				"Vacuna clostridial", "Ivermectina"), drugs);

		long before = treatments.count();
		seeder.run(null);
		assertEquals(before, treatments.count(), "seeder must be idempotent");
	}
}
