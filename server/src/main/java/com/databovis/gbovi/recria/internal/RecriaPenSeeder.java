package com.databovis.gbovi.recria.internal;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates Corral 1..12 when the table is empty (R-01). Production gets them
 * from the V7 migration; schemas that Hibernate creates (tests) get them here.
 */
@Component
@Order(100)
class RecriaPenSeeder implements ApplicationRunner {

	private static final int PENS = 12;

	private final PenRepository pens;

	RecriaPenSeeder(PenRepository pens) {
		this.pens = pens;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		if (pens.count() > 0) {
			return;
		}
		for (int number = 1; number <= PENS; number++) {
			pens.save(new Pen(number, "Corral " + number));
		}
	}
}
