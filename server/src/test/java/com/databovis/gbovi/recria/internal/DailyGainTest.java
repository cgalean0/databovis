package com.databovis.gbovi.recria.internal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.math.BigDecimal;
import java.time.LocalDate;

import org.junit.jupiter.api.Test;

/** Daily gain rule (AC-07): (weight - previous weight) / days between, 2 decimals. */
class DailyGainTest {

	private static final LocalDate DAY = LocalDate.of(2026, 12, 1);

	@Test
	void ac07_80kgThen95kgTenDaysLater_is1_5() {
		BigDecimal gain = DailyGain.between(new BigDecimal("80.0"), DAY, new BigDecimal("95.0"), DAY.plusDays(10));
		assertEquals(new BigDecimal("1.50"), gain);
	}

	@Test
	void roundsHalfUpToTwoDecimals() {
		// 10.0 kg over 3 days = 3.333... ; 1.0 kg over 8 days = 0.125 -> 0.13
		assertEquals(new BigDecimal("3.33"),
				DailyGain.between(new BigDecimal("70.0"), DAY, new BigDecimal("80.0"), DAY.plusDays(3)));
		assertEquals(new BigDecimal("0.13"),
				DailyGain.between(new BigDecimal("70.0"), DAY, new BigDecimal("71.0"), DAY.plusDays(8)));
	}

	@Test
	void negativeGainIsKept() {
		assertEquals(new BigDecimal("-1.00"),
				DailyGain.between(new BigDecimal("80.0"), DAY, new BigDecimal("78.0"), DAY.plusDays(2)));
	}

	@Test
	void withoutPreviousWeighing_isNull() {
		assertNull(DailyGain.between(null, null, new BigDecimal("80.0"), DAY));
	}

	@Test
	void sameDayIsNotComputable() {
		assertNull(DailyGain.between(new BigDecimal("80.0"), DAY, new BigDecimal("81.0"), DAY));
	}
}
