package com.databovis.gbovi.recria.internal;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.animals.enums.DeathCategory;
import com.databovis.gbovi.recria.ExitDestination;

/**
 * Recría part of the reproducible dataset (profile {@code seed}). It runs after
 * the animals {@code DatasetSeeder} and takes the calves that exited Guachera
 * through their whole Recría stay, so the cost screens have every stage:
 *
 * <ul>
 *   <li>Three diets, one per pen: heifers in pens 1 and 2, males in pen 3.
 *       Pen 1 changes diet {@link #DIET_CHANGE_DAYS_AGO} days ago.</li>
 *   <li>Every calf that exited Guachera more than {@link #WAITING_DAYS} days ago
 *       enters Recría the next day; the most recent ones stay waiting.</li>
 *   <li>A weighing on entry and every 30 days while it stays.</li>
 *   <li>Males leave for the feedlot after about 4 months and heifers go to
 *       service after about 10; one calf in {@link #DEATH_EVERY} dies in Recría.</li>
 * </ul>
 *
 * <p>It goes through the animals port, so the calf state and its timeline keep
 * their rules, and writes its own records with the past dates. Every date is
 * relative to the injected {@link Clock} and there is no random source, so two
 * seeds of the same clock give the same data. It does nothing when Recría
 * already has stays.
 */
@Component
@Profile("seed")
@ConditionalOnProperty(name = "app.dataset.seed", havingValue = "true")
@Order(200)
class RecriaDatasetSeeder implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(RecriaDatasetSeeder.class);

	private static final String OPERARIO = "recria@campo.com";

	private static final String VET = "vet.recria@campo.com";

	/** Calves that exited Guachera this recently are still waiting for Recría. */
	private static final long WAITING_DAYS = 10;

	private static final long DIET_CHANGE_DAYS_AGO = 90;

	private static final int WEIGHING_EVERY_DAYS = 30;

	/** One calf in this many dies during Recría (about 12 %), so every month has several Recría deaths. */
	private static final int DEATH_EVERY = 8;

	private static final DeathCategory[] DEATH_CAUSES = { DeathCategory.NEUMONIA_RESPIRATORIA,
			DeathCategory.ACCIDENTE_LESION, DeathCategory.DIARREA, DeathCategory.NEUMONIA_RESPIRATORIA,
			DeathCategory.OTRA };

	private final AnimalsPort animals;

	private final PenRepository pens;

	private final DietRepository diets;

	private final PenDietChangeRepository dietChanges;

	private final RecriaStayRepository stays;

	private final PenMoveRepository moves;

	private final WeighingRepository weighings;

	private final Clock clock;

	RecriaDatasetSeeder(AnimalsPort animals, PenRepository pens, DietRepository diets,
			PenDietChangeRepository dietChanges, RecriaStayRepository stays, PenMoveRepository moves,
			WeighingRepository weighings, Clock clock) {
		this.animals = animals;
		this.pens = pens;
		this.diets = diets;
		this.dietChanges = dietChanges;
		this.stays = stays;
		this.moves = moves;
		this.weighings = weighings;
		this.clock = clock;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		if (stays.count() > 0) {
			return;
		}
		LocalDateTime now = LocalDateTime.now(clock);
		List<CalfSummary> exited = animals.list(CalfStatus.EGRESADO_TRANSICION, null).stream()
				.filter(calf -> calf.exitedAt() != null && calf.exitedAt().isBefore(now.minusDays(WAITING_DAYS)))
				.toList();
		if (exited.isEmpty()) {
			return;
		}
		List<Pen> penList = pens.findAllByOrderByNumberAsc();
		LocalDateTime start = exited.get(0).exitedAt().minusDays(1);
		feedPens(penList, start, now);

		int deaths = 0;
		int exits = 0;
		for (int i = 0; i < exited.size(); i++) {
			CalfSummary calf = exited.get(i);
			boolean heifer = "H".equals(calf.sex());
			Pen pen = penList.get(heifer ? i % 2 : 2);
			LocalDateTime admitted = calf.exitedAt().plusDays(1);
			animals.admitToRecria(calf.id(), OPERARIO, admitted);
			RecriaStay stay = stays.save(new RecriaStay(calf.id(), admitted, OPERARIO, pen.getId()));
			moves.save(new PenMove(calf.id(), null, pen.getId(), OPERARIO, admitted));

			LocalDateTime leaves = admitted.plusDays(heifer ? 300 + i % 45 : 120 + i % 30);
			// 15 to 75 days after admission, before anyone leaves: then the calves admitted
			// in the last months have already died and the latest month has deaths too.
			LocalDateTime dies = i % DEATH_EVERY == DEATH_EVERY - 1 ? admitted.plusDays(15 + i % 61) : null;
			LocalDateTime end = earliest(now, leaves, dies);
			weigh(calf, heifer, admitted, end);

			if (dies != null && !dies.isAfter(now) && dies.isBefore(leaves)) {
				DeathCategory cause = DEATH_CAUSES[i % DEATH_CAUSES.length];
				String detail = cause == DeathCategory.OTRA ? "Causa no clasificada, evaluada por el veterinario." : null;
				// The CalfDied listener closes the stay, as with any other death.
				animals.die(calf.id(), new DeathRequest(dies, cause, detail, VET));
				deaths++;
			} else if (!leaves.isAfter(now)) {
				ExitDestination destination = heifer ? ExitDestination.SERVICIO : ExitDestination.FEEDLOT;
				animals.exitRecria(calf.id(), OPERARIO, destination.label(), leaves);
				stay.close(leaves, OPERARIO, destination);
				stays.save(stay);
				exits++;
			}
		}
		log.info("Seeded Recría: {} admitted, {} exited, {} died", exited.size(), exits, deaths);
	}

	/** Pen 1 starts on the first diet and changes to the second; pens 2 and 3 keep theirs. */
	private void feedPens(List<Pen> penList, LocalDateTime start, LocalDateTime now) {
		Diet initial = diets.save(new Diet("Recría inicial", new BigDecimal("4.0"), VET, start));
		Diet growth = diets.save(new Diet("Recría crecimiento", new BigDecimal("6.0"), VET, start));
		Diet finishing = diets.save(new Diet("Recría terminación", new BigDecimal("8.0"), VET, start));
		assign(penList.get(0), null, initial, "Alta de la dieta", start);
		assign(penList.get(1), null, growth, "Alta de la dieta", start);
		assign(penList.get(2), null, finishing, "Alta de la dieta", start);
		LocalDateTime change = now.minusDays(DIET_CHANGE_DAYS_AGO);
		if (change.isAfter(start)) {
			assign(penList.get(0), initial, growth, "Pasan a crecimiento", change);
		}
	}

	private void assign(Pen pen, Diet from, Diet to, String reason, LocalDateTime at) {
		dietChanges.save(new PenDietChange(pen.getId(), from == null ? null : from.getName(),
				from == null ? null : from.getKgPerAnimalPerDay(), to.getName(), to.getKgPerAnimalPerDay(), reason,
				VET, at));
		pen.assignDiet(to.getId(), to.getKgPerAnimalPerDay());
		pens.save(pen);
	}

	/** Entry weight of about 80 kg; heifers gain 0.70 kg a day and males 0.85. */
	private void weigh(CalfSummary calf, boolean heifer, LocalDateTime admitted, LocalDateTime end) {
		BigDecimal gain = new BigDecimal(heifer ? "0.70" : "0.85");
		BigDecimal entry = BigDecimal.valueOf(75 + (calf.weightKg() == null ? 0 : calf.weightKg().intValue() % 10));
		for (int day = 0; !admitted.plusDays(day).isAfter(end); day += WEIGHING_EVERY_DAYS) {
			BigDecimal weight = entry.add(gain.multiply(BigDecimal.valueOf(day))).setScale(1, RoundingMode.HALF_UP);
			LocalDateTime on = admitted.plusDays(day);
			weighings.save(new Weighing(calf.id(), on.toLocalDate(), weight, OPERARIO, on));
		}
	}

	private static LocalDateTime earliest(LocalDateTime now, LocalDateTime leaves, LocalDateTime dies) {
		LocalDateTime end = leaves.isBefore(now) ? leaves : now;
		return dies != null && dies.isBefore(end) ? dies : end;
	}
}
