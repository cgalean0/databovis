package com.databovis.gbovi;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import com.databovis.gbovi.animals.internal.dtos.CalfRequest;
import com.databovis.gbovi.animals.internal.enums.BirthType;
import com.databovis.gbovi.animals.internal.enums.GeneralState;
import com.databovis.gbovi.animals.internal.enums.MucousColor;
import com.databovis.gbovi.animals.internal.enums.SuctionReflex;

import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

/**
 * Locks D-009 with the application mapper, not a bare one: Jackson 3 fails on a
 * {@code null} for a primitive by default, and the application disables it so an
 * omitted clinical flag reads as {@code false}.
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
	void omittedClinicalFlagsDefaultToFalse() {
		CalfRequest request = jsonMapper.readValue("""
				{"senasaId":"ar001a0001","birthDateTime":"2026-12-14T06:30:00","birthType":"A1",
				 "sex":"M","weightKg":38.0,"generalState":"ESTABLE","mucousColor":"ROSADO",
				 "suctionReflex":"NORMAL","createdBy":"partero@campo.com"}""", CalfRequest.class);

		assertEquals("AR001A0001", request.senasaId());
		assertEquals(new BigDecimal("38.0"), request.weightKg());
		assertEquals(BirthType.A1, request.birthType());
		assertEquals(GeneralState.ESTABLE, request.generalState());
		assertEquals(MucousColor.ROSADO, request.mucousColor());
		assertEquals(SuctionReflex.NORMAL, request.suctionReflex());
		assertEquals(LocalDateTime.of(2026, 12, 14, 6, 30), request.birthDateTime());
		assertFalse(request.colostrumGiven());
		assertFalse(request.stands());
		assertFalse(request.breathingDifficulty());
		assertFalse(request.weakness());
		assertFalse(request.malformations());
		assertFalse(request.dystocicBirth());
	}
}
