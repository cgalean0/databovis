package com.databovis.gbovi.guachera.internal;

import java.util.concurrent.atomic.AtomicLong;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import com.databovis.gbovi.preparto.CalfReadyForGuachera;

/**
 * Receives the preparto handoff (D-04, preparto public package only). The
 * calf itself reaches the guachera queue through the core; this only logs and
 * counts the notifications received since startup.
 */
@Component
class ArrivalsLog {

	private static final Logger log = LoggerFactory.getLogger(ArrivalsLog.class);

	private final AtomicLong count = new AtomicLong();

	@EventListener
	void onCalfReady(CalfReadyForGuachera event) {
		count.incrementAndGet();
		log.info("Ternero {} listo para guachera (marcado por {})", event.senasaId(), event.performedBy());
	}

	long count() {
		return count.get();
	}
}
