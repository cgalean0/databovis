package com.databovis.gbovi.treatments.internal;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Frequency parsing and dose schedule (spec 024 S8): dose k is due at start + k·N hours while inside the duration. */
final class DoseSchedule {

	static final String SINGLE = "Dosis única";

	private static final Pattern EVERY = Pattern.compile("(?i)^c/(\\d{1,3})h$");

	private DoseSchedule() {
	}

	/** Result of reading a frequency text. */
	record Frequency(boolean single, int hours) {
	}

	/** Empty when the text is neither "Dosis única" nor "c/Nh" with N in 1..168. */
	static java.util.Optional<Frequency> parse(String text) {
		if (text == null) {
			return java.util.Optional.empty();
		}
		String value = text.trim();
		if (value.equalsIgnoreCase(SINGLE)) {
			return java.util.Optional.of(new Frequency(true, 0));
		}
		Matcher matcher = EVERY.matcher(value);
		if (matcher.matches()) {
			int hours = Integer.parseInt(matcher.group(1));
			if (hours >= 1 && hours <= 168) {
				return java.util.Optional.of(new Frequency(false, hours));
			}
		}
		return java.util.Optional.empty();
	}

	/** Due instants of every dose, at least one. A null frequency (unparsable legacy text) gives only the start. */
	static List<LocalDateTime> build(LocalDateTime start, Frequency frequency, int durationDays) {
		List<LocalDateTime> due = new ArrayList<>();
		due.add(start);
		if (frequency == null || frequency.single()) {
			return due;
		}
		LocalDateTime end = start.plusDays(durationDays);
		for (int k = 1;; k++) {
			LocalDateTime next = start.plusHours((long) k * frequency.hours());
			if (!next.isBefore(end)) {
				return due;
			}
			due.add(next);
		}
	}
}
