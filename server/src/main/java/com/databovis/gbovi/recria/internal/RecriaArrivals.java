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
 * keeps the transfer group it came in (spec 024 S5), logs and counts the
 * notifications received since startup.
 */
@Component
class RecriaArrivals {

	private static final Logger log = LoggerFactory.getLogger(RecriaArrivals.class);

	private final AtomicLong count = new AtomicLong();

	private final RecriaArrivalRepository arrivals;

	RecriaArrivals(RecriaArrivalRepository arrivals) {
		this.arrivals = arrivals;
	}

	@EventListener
	void onCalfLeftGuachera(CalfLeftGuachera event) {
		count.incrementAndGet();
		arrivals.findById(event.calfId()).ifPresent(arrivals::delete);
		arrivals.flush();
		arrivals.save(new RecriaArrival(event.calfId(), event.transferGroupId(), event.performedBy(), event.at()));
		log.info("Ternero {} listo para recría (egresó de guachera por {})", event.senasaId(), event.performedBy());
	}

	long count() {
		return count.get();
	}
}
