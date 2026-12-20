package com.databovis.gbovi.recria.internal;

import java.util.concurrent.atomic.AtomicLong;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

import com.databovis.gbovi.guachera.CalfLeftGuachera;

/**
 * Receives the guachera handoff (D-04, guachera public package only). The calf
 * itself becomes available through the core ({@code EGRESADO_TRANSICION}); this
 * only logs and counts the notifications received since startup.
 */
@Component
class RecriaArrivals {

	private static final Logger log = LoggerFactory.getLogger(RecriaArrivals.class);

	private final AtomicLong count = new AtomicLong();

	@EventListener
	void onCalfLeftGuachera(CalfLeftGuachera event) {
		count.incrementAndGet();
		log.info("Ternero {} listo para recría (egresó de guachera por {})", event.senasaId(), event.performedBy());
	}

	long count() {
		return count.get();
	}
}
