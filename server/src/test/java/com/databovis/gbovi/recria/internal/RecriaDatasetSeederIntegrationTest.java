package com.databovis.gbovi.recria.internal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;

import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.recria.ExitDestination;

@SpringBootTest
@ActiveProfiles({ "dev", "seed" })
@DirtiesContext
class RecriaDatasetSeederIntegrationTest {

	@Autowired
	private AnimalsPort animals;

	@Autowired
	private RecriaStayRepository stays;

	@Autowired
	private WeighingRepository weighings;

	@Autowired
	private PenRepository pens;

	@Autowired
	private PenDietChangeRepository dietChanges;

	@Autowired
	private RecriaDatasetSeeder seeder;

	@Test
	void datasetSeed_takesTheExitedCalvesThroughRecria() {
		List<RecriaStay> all = stays.findAll();
		assertTrue(all.size() >= 300, "expected most exited calves in Recría, got " + all.size());
		assertFalse(animals.list(CalfStatus.EGRESADO_TRANSICION, null).isEmpty(), "the latest exits still wait");

		List<CalfSummary> inRecria = animals.list(CalfStatus.EN_RECRIA, null);
		List<CalfSummary> leftRecria = animals.list(CalfStatus.EGRESADO_RECRIA, null);
		assertFalse(inRecria.isEmpty());
		assertFalse(leftRecria.isEmpty());

		Map<UUID, RecriaStay> byCalf = all.stream().collect(Collectors.toMap(RecriaStay::getCalfId, Function.identity()));
		// Every stage has deaths: the ones that died in Recría have a stay closed without destination.
		List<CalfSummary> diedInRecria = animals.list(CalfStatus.MUERTO, null).stream()
				.filter(calf -> byCalf.containsKey(calf.id()))
				.toList();
		assertTrue(diedInRecria.size() >= 5, "expected deaths in Recría, got " + diedInRecria.size());
		// The dashboard counts Recría deaths too: every 30-day window of the last six has several.
		java.time.LocalDateTime now = java.time.LocalDateTime.now();
		for (int window = 0; window < 6; window++) {
			java.time.LocalDateTime to = now.minusDays(30L * window);
			java.time.LocalDateTime from = to.minusDays(30);
			long inWindow = diedInRecria.stream().map(calf -> byCalf.get(calf.id()).getExitedAt())
					.filter(at -> !at.isBefore(from) && at.isBefore(to)).count();
			assertTrue(inWindow >= 3, "expected at least 3 Recría deaths in window " + window + ", got " + inWindow);
		}
		assertTrue(diedInRecria.stream().map(calf -> byCalf.get(calf.id()))
				.allMatch(stay -> stay.getExitedAt() != null && stay.getDestination() == null));

		Set<ExitDestination> destinations = leftRecria.stream().map(calf -> byCalf.get(calf.id()).getDestination())
				.collect(Collectors.toSet());
		assertEquals(Set.of(ExitDestination.SERVICIO, ExitDestination.FEEDLOT), destinations);
		assertTrue(inRecria.stream().allMatch(calf -> byCalf.get(calf.id()).isOpen()));
		assertTrue(all.stream().allMatch(stay -> stay.getPenId() != null && stay.getAdmittedAt() != null));

		assertTrue(weighings.count() > all.size(), "expected a weighing on entry and monthly ones");
		assertTrue(pens.findAllByOrderByNumberAsc().stream().limit(3).allMatch(pen -> pen.getDietId() != null));
		UUID firstPen = pens.findAllByOrderByNumberAsc().get(0).getId();
		assertEquals(2, dietChanges.findByPenIdOrderByChangedAtDescIdDesc(firstPen).size(), "pen 1 changes diet");

		long before = stays.count();
		seeder.run(null);
		assertEquals(before, stays.count(), "seeder must be idempotent");
	}
}
