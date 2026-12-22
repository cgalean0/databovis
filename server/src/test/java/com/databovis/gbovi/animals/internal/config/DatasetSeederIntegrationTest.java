package com.databovis.gbovi.animals.internal.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.enums.DeathCategory;
import com.databovis.gbovi.animals.internal.repository.CalfRepository;
import com.databovis.gbovi.animals.internal.service.CalfService;

/**
 * Verifies {@link DatasetSeeder} with {@code dev,seed} active and
 * {@code app.dataset.seed=true}: the dataset has enough history and variety to
 * feed the Administration health/efficiency indicators, and re-running it does
 * not duplicate data.
 */
@SpringBootTest
@ActiveProfiles({ "dev", "seed" })
@DirtiesContext
class DatasetSeederIntegrationTest {

	@Autowired
	private CalfRepository repository;

	@Autowired
	private CalfService service;

	@Autowired
	private DatasetSeeder seeder;

	@Test
	void datasetSeed_loadsRichHistoryOnce() {
		long total = repository.count();
		assertTrue(total >= 600, "expected a multi-month dataset, got " + total);

		assertFalse(service.list(CalfStatus.EN_PREPARTO, null).isEmpty());
		assertTrue(service.list(CalfStatus.EN_GUACHERA, null).size() >= 20);
		assertFalse(service.list(CalfStatus.EGRESADO_TRANSICION, null).isEmpty());

		List<CalfResponse> deaths = service.list(CalfStatus.MUERTO, null).stream()
				.map(summary -> service.getById(summary.id()))
				.toList();
		assertTrue(deaths.size() >= 50, "expected historical deaths, got " + deaths.size());
		assertTrue(deaths.stream().allMatch(c -> c.deathCategory() != null));

		Set<DeathCategory> causes = deaths.stream()
				.map(CalfResponse::deathCategory)
				.collect(Collectors.toSet());
		assertTrue(causes.size() >= 5, "expected varied death causes, got " + causes);

		long guacheraDeaths = deaths.stream()
				.filter(c -> c.admittedAt() != null && !c.deathAt().isBefore(c.admittedAt()))
				.count();
		long prepartoDeaths = deaths.size() - guacheraDeaths;
		assertTrue(guacheraDeaths > 0, "expected deaths during Guachera");
		assertTrue(prepartoDeaths > 0, "expected deaths during Pre-parto");

		// Every week of life has deaths in any 30-day window, grouped as the admin dashboard does (Sem 1 to 9+).
		LocalDateTime now = LocalDateTime.now();
		for (int window = 0; window < 6; window++) {
			LocalDateTime to = now.minusDays(30L * window);
			LocalDateTime from = to.minusDays(30);
			Set<Long> weeks = deaths.stream()
					.filter(c -> !c.deathAt().isBefore(from) && c.deathAt().isBefore(to))
					.map(c -> Math.min(java.time.Duration.between(c.birthDateTime(), c.deathAt()).toDays() / 7 + 1, 9))
					.collect(Collectors.toSet());
			assertEquals(Set.of(1L, 2L, 3L, 4L, 5L, 6L, 7L, 8L, 9L), weeks, "weeks of life with deaths, window " + window);
		}

		// Most calves of every cohort get doses at birth, so Pre-parto has a health cost.
		long withBirthDoses = deaths.stream().filter(c -> !c.birthTreatments().isEmpty()).count();
		assertTrue(withBirthDoses * 2 > deaths.size(), "expected birth doses on most calves, got " + withBirthDoses);

		seeder.run(null);
		assertEquals(total, repository.count(), "seeder must be idempotent");
	}

}
