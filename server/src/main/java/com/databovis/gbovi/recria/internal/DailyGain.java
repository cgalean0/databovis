package com.databovis.gbovi.recria.internal;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;

/**
 * Daily weight gain rule (R-13, AC-07): the weight difference between two
 * weighings divided by the days between them, rounded half up to 2 decimals.
 * A loss is kept as a negative value.
 */
final class DailyGain {

	private static final int SCALE = 2;

	private DailyGain() {
	}

	/**
	 * @return the gain in kg/day, or {@code null} when there is no previous
	 *         weighing or both fall on the same day (not computable)
	 */
	static BigDecimal between(BigDecimal previousKg, LocalDate previousOn, BigDecimal currentKg, LocalDate currentOn) {
		if (previousKg == null || previousOn == null) {
			return null;
		}
		long days = ChronoUnit.DAYS.between(previousOn, currentOn);
		if (days <= 0) {
			return null;
		}
		return currentKg.subtract(previousKg).divide(BigDecimal.valueOf(days), SCALE, RoundingMode.HALF_UP);
	}
}
