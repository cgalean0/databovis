package com.databovis.gbovi.shared.config;

import java.time.Clock;
import java.time.Duration;
import java.time.ZoneId;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Provides the application {@link Clock} so every time-based rule (24 h for
 * transfer, 56 days for exit) is evaluated in the configured zone and can be
 * replaced with a fixed clock in tests.
 *
 * <p>The clock is truncated to whole seconds: the contract shows timestamps
 * without a fraction, and the column round-trip would cut them anyway.
 */
@Configuration
public class TimeConfig {

	@Bean
	public Clock clock(@Value("${app.time-zone:America/Argentina/Cordoba}") String timeZone) {
		return Clock.tick(Clock.system(ZoneId.of(timeZone)), Duration.ofSeconds(1));
	}
}
