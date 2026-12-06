package com.databovis.gbovi;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

/**
 * Locks D-009 with the application mapper, not a bare one: Jackson 3 fails on a
 * {@code null} for a primitive by default, and the application disables it so an
 * omitted boolean flag reads as {@code false}.
 */
@SpringBootTest
class JacksonConfigTest {

	@Autowired
	private JsonMapper jsonMapper;

	@Test
	void nullForPrimitiveIsNotAFailure() {
		assertFalse(jsonMapper.isEnabled(DeserializationFeature.FAIL_ON_NULL_FOR_PRIMITIVES));
	}

	@Test
	void omittedPrimitiveBooleanDefaultsToFalse() {
		PrimitiveFlagSample sample = jsonMapper.readValue("{\"name\":\"ok\"}", PrimitiveFlagSample.class);

		assertEquals("ok", sample.name());
		assertFalse(sample.active());
	}

	private record PrimitiveFlagSample(String name, boolean active) {
	}
}
