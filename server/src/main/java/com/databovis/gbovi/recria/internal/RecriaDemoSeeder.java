package com.databovis.gbovi.recria.internal;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.recria.internal.RecriaDtos.DietRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.DietResponse;
import com.databovis.gbovi.recria.internal.RecriaDtos.PenDietRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.PenResponse;
import com.databovis.gbovi.recria.internal.RecriaDtos.WeighingRequest;

/**
 * Demo data for recría (profile {@code demo}). It runs after the animals demo
 * seeder and goes through the same use cases as the API: it admits the oldest
 * calf that exited guachera and records two weighings, so the area has a calf
 * with a daily gain to show. It does nothing when recría already has stays.
 */
@Component
@Profile("demo")
@ConditionalOnProperty(name = "app.demo.seed", havingValue = "true")
@Order(200)
class RecriaDemoSeeder implements ApplicationRunner {

	private static final String OPERARIO = "recria@campo.com";

	private static final String VET = "vet.recria@campo.com";

	private final AnimalsPort animals;

	private final RecriaService service;

	private final PenService penService;

	private final RecriaStayRepository stays;

	private final Clock clock;

	RecriaDemoSeeder(AnimalsPort animals, RecriaService service, PenService penService, RecriaStayRepository stays, Clock clock) {
		this.animals = animals;
		this.service = service;
		this.penService = penService;
		this.stays = stays;
		this.clock = clock;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		if (stays.count() > 0) {
			return;
		}
		animals.list(CalfStatus.EGRESADO_TRANSICION, null).stream().findFirst().map(CalfSummary::id)
				.ifPresent(id -> {
					DietResponse initial = penService.createDiet(new DietRequest("Recría inicial", new BigDecimal("4.0"), VET));
					penService.createDiet(new DietRequest("Recría terminación", new BigDecimal("6.5"), VET));
					List<PenResponse> pens = penService.listPens();
					penService.assignDiet(pens.get(0).id(), new PenDietRequest(initial.id(), initial.kgPerAnimalPerDay(), null, VET));
					LocalDate today = LocalDate.now(clock);
					service.admit(id, pens.get(0).id(), OPERARIO);
					service.weigh(id, new WeighingRequest(today.minusDays(7), new BigDecimal("74.0"), OPERARIO));
					service.weigh(id, new WeighingRequest(today, new BigDecimal("81.0"), OPERARIO));
				});
	}
}
