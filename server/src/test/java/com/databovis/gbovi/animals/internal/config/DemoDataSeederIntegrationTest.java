package com.databovis.gbovi.animals.internal.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.internal.repository.CalfRepository;
import com.databovis.gbovi.animals.internal.service.CalfService;

/**
 * Verifies {@link DemoDataSeeder} with {@code dev,demo} active and
 * {@code app.demo.seed=true}: all walkthrough cases load into H2 without
 * PostgreSQL and re-running the seeder does not duplicate data.
 */
@SpringBootTest(properties = "app.demo.seed=true")
@ActiveProfiles({ "dev", "demo" })
@DirtiesContext
class DemoDataSeederIntegrationTest {

	@Autowired
	private CalfRepository repository;

	@Autowired
	private CalfService service;

	@Autowired
	private DemoDataSeeder seeder;

	@Test
	void demoSeed_loadsAllWalkthroughCasesOnce() {
		assertEquals(10, repository.count());

		List<CalfSummary> preparto = service.list(CalfStatus.EN_PREPARTO, null);
		assertEquals(4, preparto.size());
		List<CalfSummary> ready = service.readyForTransfer();
		assertEquals(2, ready.size());
		assertEquals(List.of("AR001A0004", "AR001A0003"),
				ready.stream().map(CalfSummary::senasaId).toList());
		assertTrue(ready.stream().allMatch(CalfSummary::readyByPartero));
		assertFalse(ready.stream().anyMatch(c -> "AR001A0001".equals(c.senasaId())
				|| "AR001A0002".equals(c.senasaId())));

		assertEquals(1, service.list(CalfStatus.MUERTO, null).size());

		List<CalfSummary> guachera = service.list(CalfStatus.EN_GUACHERA, null);
		assertEquals(3, guachera.size());
		List<CalfResponse> guacheraDetails = guachera.stream()
				.map(s -> service.getById(s.id()))
				.toList();
		long readyForExitCount = guacheraDetails.stream().filter(CalfResponse::readyForExit).count();
		assertEquals(1, readyForExitCount);
		assertEquals(2, guacheraDetails.size() - readyForExitCount);
		assertTrue(guacheraDetails.stream()
				.anyMatch(c -> "AR001A0008".equals(c.senasaId()) && c.readyForExit()));
		assertFalse(guacheraDetails.stream()
				.filter(c -> !"AR001A0008".equals(c.senasaId()))
				.anyMatch(CalfResponse::readyForExit));

		// Ready for recría (L20): the recría demo seeder admitted the oldest one.
		assertEquals(1, service.list(CalfStatus.EGRESADO_TRANSICION, null).size());
		assertEquals(1, service.list(CalfStatus.EN_RECRIA, null).size());

		seeder.run(null);
		assertEquals(10, repository.count());
	}
}
