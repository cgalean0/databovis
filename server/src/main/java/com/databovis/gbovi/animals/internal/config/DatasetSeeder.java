package com.databovis.gbovi.animals.internal.config;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.enums.BirthType;
import com.databovis.gbovi.animals.enums.DeathCategory;
import com.databovis.gbovi.animals.enums.Drug;
import com.databovis.gbovi.animals.enums.GeneralState;
import com.databovis.gbovi.animals.enums.MucousColor;
import com.databovis.gbovi.animals.enums.SuctionReflex;
import com.databovis.gbovi.animals.internal.model.Calf;
import com.databovis.gbovi.animals.internal.model.CalfEvent;
import com.databovis.gbovi.animals.internal.model.CalfEventType;
import com.databovis.gbovi.animals.internal.model.CalfTreatment;
import com.databovis.gbovi.animals.internal.repository.CalfRepository;

/**
 * Reproducible dataset for the v1 environment: 24 months of history so the
 * Administration health/efficiency indicators (feature 007) have something to
 * measure in every period (monthly, 6 months, annual and their previous window).
 *
 * <p>Composition:
 *
 * <ul>
 *   <li>12 active Pre-parto calves, born between 2 and 56 hours ago. Every other
 *       calf older than 24 hours is marked ready by the partero, with the audited
 *       {@code READY_MARKED} event, so the transfer queue is not empty.</li>
 *   <li>24 monthly cohorts of 26 births. Each cohort feeds the four indicators:
 *       some calves die in Pre-parto, some die in Guachera at a different week of
 *       life, some complete the 56-day window and exit to transition, and the
 *       most recent ones stay active in Guachera. A few overstayers remain active
 *       past the exit window on purpose, so "salen esta semana" and the weekly
 *       projection are not empty.</li>
 *   <li>Death causes cover every {@link DeathCategory}. Older cohorts carry more
 *       deaths than recent ones, so the period-over-period comparison is not
 *       flat and the survival curve has a visible decline.</li>
 * </ul>
 *
 * <p>Every date is relative to the injected {@link Clock}, so the windows stay
 * correct no matter when the database is seeded. The generation is deterministic
 * (index arithmetic, no random source), so two seeds of the same clock produce
 * the same data.
 *
 * <p>It seeds only with the {@code seed} profile and {@code app.dataset.seed=true}
 * (see {@code application-seed.yml}) and stops when the table already has calves,
 * so it never fills a shared database twice. It is deliberately separate from
 * {@link DemoDataSeeder}, which stays a small, scripted set tied to the in-memory
 * H2 demo profile.
 */
@Component
@Profile("seed")
@ConditionalOnProperty(name = "app.dataset.seed", havingValue = "true")
// Before the Recría part of the dataset (RecriaDatasetSeeder, order 200), which starts from these exits.
@Order(150)
public class DatasetSeeder implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(DatasetSeeder.class);

	/** Monthly buckets of 30 days back from "now"; 24 covers annual + previous window. */
	private static final int MONTHS_OF_HISTORY = 24;

	/** Births per 30-day bucket. Keeps every period denominator non-zero. */
	private static final int COHORT_SIZE = 40;

	/**
	 * Age in days of the Guachera deaths of every cohort: one in each week of life
	 * (1st to 9th), as the admin dashboard groups them. They sit at fixed positions
	 * of the cohort ({@link #FIRST_GUACHERA_DEATH} on), so births 30 days apart give
	 * any 30-day window one death of each age; the ages keep those deaths away from
	 * the edges of the windows.
	 */
	private static final int[] GUACHERA_DEATH_AGES = { 4, 10, 17, 24, 31, 38, 45, 52, 56 };

	/** After the Pre-parto deaths, which are at most three. */
	private static final int FIRST_GUACHERA_DEATH = 3;

	/** Matches the service exit window (56 days). */
	private static final long EXIT_WINDOW_DAYS = 56;

	/** Active Pre-parto calves, expressed as hours since birth. */
	private static final long[] ACTIVE_PREPARTO_HOURS = { 2, 6, 10, 14, 18, 22, 26, 30, 34, 40, 48, 56 };

	private static final String PARTERO = "partero@campo.com";

	private static final String VETERINARIO = "vet@campo.com";

	private final CalfRepository repository;

	private final Clock clock;

	public DatasetSeeder(CalfRepository repository, Clock clock) {
		this.repository = repository;
		this.clock = clock;
	}

	@Override
	public void run(ApplicationArguments args) {
		if (repository.count() > 0) {
			return;
		}
		LocalDateTime now = LocalDateTime.now(clock);
		List<Calf> calves = new ArrayList<>(MONTHS_OF_HISTORY * COHORT_SIZE + ACTIVE_PREPARTO_HOURS.length);
		long seq = seedActivePreparto(calves, now);
		seedMonthlyCohorts(calves, now, seq);
		repository.saveAll(calves);
		log.info("Seeded {} calves across {} months of history ({} active Pre-parto)",
				calves.size(), MONTHS_OF_HISTORY, ACTIVE_PREPARTO_HOURS.length);
	}

	/** Active Pre-parto calves, so the Pre-parto dashboard and transfer queue have rows. */
	private long seedActivePreparto(List<Calf> calves, LocalDateTime now) {
		long seq = 1;
		for (int i = 0; i < ACTIVE_PREPARTO_HOURS.length; i++) {
			long id = seq++;
			long hoursAgo = ACTIVE_PREPARTO_HOURS[i];
			LocalDateTime birth = now.minusHours(hoursAgo)
					.withMinute((int) (id * 7 % 60))
					.withSecond(0)
					.withNano(0);
			Calf calf = registered(id, birth, now, sex(id), birthType(id),
					hoursAgo >= 24 ? "Listo para pasar a Guachera." : "En observación de Pre-parto.");
			calf.setStatus(CalfStatus.EN_PREPARTO);
			if (id % 5 == 0) {
				calf.addTreatment(new CalfTreatment(Drug.NIKETAMIDA, "2 ml", LocalTime.of(6 + (int) (id % 6), 0)));
			}
			if (id % 7 == 0) {
				calf.addTreatment(new CalfTreatment(Drug.DEXA, "1 ml", LocalTime.of(7 + (int) (id % 5), 30)));
			}
			if (hoursAgo >= 24 && i % 2 == 0) {
				readyByPartero(calf, now.minusHours(1 + (i % 3)));
			}
			calves.add(calf);
		}
		return seq;
	}

	/** One deterministic 30-day cohort per month, oldest first. */
	private void seedMonthlyCohorts(List<Calf> calves, LocalDateTime now, long startSeq) {
		long seq = startSeq;
		for (int month = 0; month < MONTHS_OF_HISTORY; month++) {
			int prepartoDeaths = month >= 12 ? 3 : month >= 6 ? 2 : 1;
			for (int i = 0; i < COHORT_SIZE; i++) {
				long id = seq++;
				long daysAgo = (long) month * 30 + 2 + i;
				LocalDateTime birth = birthAt(now, daysAgo, id);
				Calf calf = registered(id, birth, now, sex(id), birthType(id),
						month >= 2 ? "Ciclo cumplido." : "En crianza.");
				birthDoses(calf, birth, id);

				if (i < prepartoDeaths) {
					DeathCategory cause = prepartoCause(id);
					dieInPreparto(calf, deathSoonAfter(birth, now, 1 + (int) (id % 5)), cause);
				} else if (i >= FIRST_GUACHERA_DEATH && i < FIRST_GUACHERA_DEATH + GUACHERA_DEATH_AGES.length
						&& birth.plusDays(GUACHERA_DEATH_AGES[i - FIRST_GUACHERA_DEATH]).isBefore(now.minusHours(3))) {
					// A death that would fall in the future leaves the calf alive, in the branch below.
					int age = GUACHERA_DEATH_AGES[i - FIRST_GUACHERA_DEATH];
					LocalDateTime admitted = birth.plusDays(1);
					admit(calf, admitted, id);
					dieInGuachera(calf, birth.plusDays(age), guacheraCause(age - 1, id));
				} else {
					LocalDateTime admitted = birth.plusDays(1 + id % 2);
					boolean exitDue = admitted.plusDays(EXIT_WINDOW_DAYS).isBefore(now);
					// One overstayer every ~37 calves keeps a few animals past the window.
					if (exitDue && id % 37 != 0) {
						LocalDateTime exitAt = admitted.plusDays(EXIT_WINDOW_DAYS + id % 9);
						if (exitAt.isAfter(now)) {
							exitAt = now.minusHours(3);
						}
						if (!exitAt.isAfter(admitted)) {
							exitAt = admitted.plusDays(1);
						}
						admit(calf, admitted, id);
						exit(calf, exitAt);
					} else {
						admit(calf, admitted, id);
					}
				}
				calves.add(calf);
			}
		}
	}

	private Calf registered(long id, LocalDateTime birth, LocalDateTime now, String sex, BirthType birthType,
			String notes) {
		LocalDateTime createdAt = birth.plusHours(3);
		if (createdAt.isAfter(now)) {
			createdAt = now.minusMinutes(5);
		}
		if (createdAt.isBefore(birth)) {
			createdAt = birth;
		}
		Calf calf = new Calf();
		calf.setSenasaId("000000" + String.format("%04d", id));
		calf.setCaravana("00000" + String.format("%05d", id));
		calf.setBirthDateTime(birth);
		calf.setBirthType(birthType);
		calf.setSex(sex);
		calf.setWeightKg(BigDecimal.valueOf(30.0 + id % 17));
		calf.setMotherCow("000000" + String.format("%04d", id));
		boolean colostrumGiven = id % 11 != 0;
		calf.setColostrumGiven(colostrumGiven);
		if (colostrumGiven) {
			calf.setColostrumTime(birth.plusMinutes(20 + id % 40).toLocalTime());
			calf.setColostrumBrix(BigDecimal.valueOf(18.5 + id % 8));
		}
		calf.setGeneralState(id % 23 == 0 ? GeneralState.CRITICO
				: id % 7 == 0 ? GeneralState.DEPRIMIDO : GeneralState.ESTABLE);
		calf.setMucousColor(id % 37 == 0 ? MucousColor.CIANOTICO
				: id % 11 == 0 ? MucousColor.PALIDO : MucousColor.ROSADO);
		calf.setSuctionReflex(id % 41 == 0 ? SuctionReflex.AUSENTE
				: id % 9 == 0 ? SuctionReflex.DEBIL : SuctionReflex.NORMAL);
		calf.setStands(id % 19 != 0);
		calf.setBreathingDifficulty(id % 13 == 0);
		calf.setWeakness(id % 17 == 0);
		calf.setMalformations(id % 97 == 0);
		calf.setDystocicBirth(birthType.ordinal() >= 3);
		calf.setNotes(notes);
		calf.setCreatedAt(createdAt);
		calf.addEvent(new CalfEvent(CalfEventType.CREATED, createdAt, PARTERO, "Alta en Pre-parto"));
		return calf;
	}

	/** Doses at birth, so Pre-parto has a health cost: DEXA to most calves, niketamida or bromhexine to some. */
	private void birthDoses(Calf calf, LocalDateTime birth, long id) {
		LocalTime at = birth.plusMinutes(30).toLocalTime();
		if (id % 10 < 7) {
			calf.addTreatment(new CalfTreatment(Drug.DEXA, "1 ml", at));
		}
		if (id % 3 == 0) {
			calf.addTreatment(new CalfTreatment(Drug.NIKETAMIDA, "2 ml", at));
		}
		if (id % 4 == 1) {
			calf.addTreatment(new CalfTreatment(Drug.BISOLVON, "2 ml", at));
		}
	}

	private void readyByPartero(Calf calf, LocalDateTime at) {
		calf.setReadyByPartero(true);
		calf.setReadyByParteroAt(at);
		calf.setReadyByParteroBy(PARTERO);
		calf.addEvent(new CalfEvent(CalfEventType.READY_MARKED, at, PARTERO, "Marcado listo por partero"));
	}

	private void admit(Calf calf, LocalDateTime at, long id) {
		calf.setStatus(CalfStatus.EN_GUACHERA);
		calf.setAdmittedAt(at);
		calf.setAdmissionWeightKg(BigDecimal.valueOf(calf.getWeightKg().doubleValue() + 3 + id % 6));
		calf.addEvent(new CalfEvent(CalfEventType.ADMITTED, at, VETERINARIO, "Alta en Guachera"));
	}

	private void exit(Calf calf, LocalDateTime at) {
		calf.setStatus(CalfStatus.EGRESADO_TRANSICION);
		calf.setExitedAt(at);
		calf.addEvent(new CalfEvent(CalfEventType.EXITED, at, VETERINARIO, "Egreso a transición"));
	}

	private void dieInPreparto(Calf calf, LocalDateTime at, DeathCategory cause) {
		die(calf, at, cause, PARTERO);
	}

	private void dieInGuachera(Calf calf, LocalDateTime at, DeathCategory cause) {
		die(calf, at, cause, VETERINARIO);
	}

	private void die(Calf calf, LocalDateTime at, DeathCategory cause, String performedBy) {
		String detail = detailFor(cause);
		calf.setStatus(CalfStatus.MUERTO);
		calf.setDeathAt(at);
		calf.setDeathCategory(cause);
		calf.setDeathDetail(detail);
		calf.addEvent(new CalfEvent(CalfEventType.DIED, at, performedBy, cause.label() + " — " + detail));
	}

	private LocalDateTime birthAt(LocalDateTime now, long daysAgo, long id) {
		return now.minusDays(daysAgo)
				.withHour(5 + (int) (id % 13))
				.withMinute((int) (id * 7 % 60))
				.withSecond(0)
				.withNano(0);
	}

	private LocalDateTime deathSoonAfter(LocalDateTime birth, LocalDateTime now, int daysAfterBirth) {
		LocalDateTime at = birth.plusDays(daysAfterBirth);
		if (at.isAfter(now.minusHours(1))) {
			at = now.minusHours(1);
		}
		if (!at.isAfter(birth)) {
			at = birth.plusHours(6);
		}
		return at;
	}

	private DeathCategory prepartoCause(long id) {
		DeathCategory[] causes = { DeathCategory.DEBILIDAD_AL_NACER, DeathCategory.MUERTE_NATURAL,
				DeathCategory.DIARREA, DeathCategory.ACCIDENTE_LESION };
		return causes[(int) (id % causes.length)];
	}

	private DeathCategory guacheraCause(int stayDays, long id) {
		if (stayDays <= 6) {
			return id % 5 == 0 ? DeathCategory.ACCIDENTE_LESION : DeathCategory.DIARREA;
		}
		if (stayDays <= 14) {
			return id % 4 == 0 ? DeathCategory.NEUMONIA_RESPIRATORIA : DeathCategory.DIARREA;
		}
		if (stayDays <= 30) {
			return id % 5 == 0 ? DeathCategory.DIARREA : DeathCategory.NEUMONIA_RESPIRATORIA;
		}
		if (id % 7 == 0) {
			return DeathCategory.ACCIDENTE_LESION;
		}
		if (id % 11 == 0) {
			return DeathCategory.OTRA;
		}
		return DeathCategory.NEUMONIA_RESPIRATORIA;
	}

	private String detailFor(DeathCategory cause) {
		return switch (cause) {
			case MUERTE_NATURAL -> "Muerte natural durante las primeras horas.";
			case DIARREA -> "Cuadro diarreico con deshidratación.";
			case NEUMONIA_RESPIRATORIA -> "Cuadro respiratorio agudo.";
			case DEBILIDAD_AL_NACER -> "Debilidad marcada al nacer.";
			case ACCIDENTE_LESION -> "Lesión traumática en el corral.";
			case OTRA -> "Causa no clasificada, evaluada por el veterinario.";
		};
	}

	private String sex(long id) {
		return id % 2 == 0 ? "H" : "M";
	}

	private BirthType birthType(long id) {
		return BirthType.values()[(int) (id % 5)];
	}

}
