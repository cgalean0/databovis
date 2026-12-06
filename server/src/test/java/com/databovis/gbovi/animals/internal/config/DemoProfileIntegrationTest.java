package com.databovis.gbovi.animals.internal.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.sql.Connection;
import java.time.Clock;
import java.time.ZoneId;

import javax.sql.DataSource;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;

import com.databovis.gbovi.animals.internal.repository.CalfRepository;

/**
 * Verifies the {@code dev,demo} profile boots against in-memory H2 without
 * PostgreSQL and skips seeding when {@code app.demo.seed=false}.
 */
@SpringBootTest(properties = "app.demo.seed=false")
@ActiveProfiles({ "dev", "demo" })
@DirtiesContext
class DemoProfileIntegrationTest {

	@Autowired
	private ApplicationContext context;

	@Autowired
	private DataSource dataSource;

	@Autowired
	private CalfRepository repository;

	@Autowired
	private Clock clock;

	@Test
	void demoProfile_bootsWithH2WithoutSeedingWhenDisabled() throws Exception {
		try (Connection connection = dataSource.getConnection()) {
			assertEquals("H2", connection.getMetaData().getDatabaseProductName());
		}
		assertEquals(ZoneId.of("America/Argentina/Cordoba"), clock.getZone());
		assertTrue(context.getBeansOfType(DemoDataSeeder.class).isEmpty());
		assertEquals(0, repository.count());
	}
}
