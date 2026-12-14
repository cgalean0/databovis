package com.databovis.gbovi.support;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;

/**
 * Clock whose instant the tests move to exercise the 12 h and 56 day edges. It
 * is replaced over the application bean with {@code @Primary}.
 */
public final class MutableClock extends Clock {

	private final ZoneId zone;

	private Instant instant;

	public MutableClock(ZoneId zone, LocalDateTime at) {
		this.zone = zone;
		set(at);
	}

	public void set(LocalDateTime at) {
		this.instant = at.atZone(zone).toInstant();
	}

	@Override
	public ZoneId getZone() {
		return zone;
	}

	@Override
	public Clock withZone(ZoneId newZone) {
		return new MutableClock(newZone, LocalDateTime.ofInstant(instant, newZone));
	}

	@Override
	public Instant instant() {
		return instant;
	}
}
