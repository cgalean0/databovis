package com.databovis.gbovi.animals.internal.config;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.internal.enums.BirthType;
import com.databovis.gbovi.animals.internal.enums.GeneralState;
import com.databovis.gbovi.animals.internal.enums.MucousColor;
import com.databovis.gbovi.animals.internal.enums.SuctionReflex;
import com.databovis.gbovi.animals.internal.model.Calf;
import com.databovis.gbovi.animals.internal.model.CalfEvent;
import com.databovis.gbovi.animals.internal.model.CalfEventType;
import com.databovis.gbovi.animals.internal.repository.CalfRepository;

/**
 * Reproducible volume dataset for the v1 environment: 300 calves in Guachera and
 * 5 in Pre-parto, persisted in PostgreSQL.
 *
 * <p>Every date is relative to the injected {@link Clock}, so the time windows
 * stay correct no matter when the database is seeded:
 *
 * <ul>
 *   <li>Guachera calves are admitted between 0 and 59 days ago ({@code i % 60}),
 *       so roughly one fifth of them already crossed the 56-day exit window and
 *       report {@code readyForExit = true}.</li>
 *   <li>Pre-parto calves are born 5, 12, 30, 40 and 50 hours ago, so three of
 *       them already crossed the 24-hour transfer window and appear in
 *       "Ingresos Futuros".</li>
 * </ul>
 *
 * <p>It seeds only with the {@code seed} profile and {@code app.dataset.seed=true}
 * (see {@code application-seed.yml}) and stops when the table already has calves,
 * so it never fills a shared database twice. It is deliberately separate from
 * {@link DemoDataSeeder}, which stays tied to the in-memory H2 demo profile.
 */
@Component
@Profile("seed")
@ConditionalOnProperty(name = "app.dataset.seed", havingValue = "true")
public class DatasetSeeder implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(DatasetSeeder.class);

	private static final int PREPARTO_COUNT = 5;

	private static final int GUACHERA_COUNT = 300;

	/** Matches the service exit window (56 days); used only for the notes text. */
	private static final long EXIT_WINDOW_DAYS = 56;

	private static final long[] PREPARTO_BIRTH_HOURS_AGO = { 30, 40, 50, 12, 5 };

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
		List<Calf> calves = new ArrayList<>(PREPARTO_COUNT + GUACHERA_COUNT);
		long seq = 1;
		for (long hoursAgo : PREPARTO_BIRTH_HOURS_AGO) {
			calves.add(preparto(seq++, now, hoursAgo));
		}
		for (int i = 0; i < GUACHERA_COUNT; i++) {
			calves.add(guachera(seq++, now, i % 60));
		}
		repository.saveAll(calves);
		log.info("Seeded {} calves: {} in Guachera, {} in Pre-parto", calves.size(), GUACHERA_COUNT, PREPARTO_COUNT);
	}

	private Calf preparto(long seq, LocalDateTime now, long birthHoursAgo) {
		LocalDateTime birth = now.minusHours(birthHoursAgo);
		String notes = birthHoursAgo >= 24 ? "Listo para pasar a Guachera." : "En observación de Pre-parto.";
		Calf calf = registered(seq, birth, sex(seq), BirthType.A1, notes);
		calf.setStatus(CalfStatus.EN_PREPARTO);
		return calf;
	}

	private Calf guachera(long seq, LocalDateTime now, long admittedDaysAgo) {
		LocalDateTime admittedAt = now.minusDays(admittedDaysAgo).minusHours(seq % 8);
		LocalDateTime birth = admittedAt.minusDays(1);
		String notes = admittedDaysAgo >= EXIT_WINDOW_DAYS ? "Cumplió las 8 semanas." : "En crianza.";
		Calf calf = registered(seq, birth, sex(seq), BirthType.A1, notes);
		calf.setStatus(CalfStatus.EN_GUACHERA);
		calf.setAdmittedAt(admittedAt);
		calf.setAdmissionWeightKg(new BigDecimal("41.5"));
		calf.addEvent(new CalfEvent(CalfEventType.ADMITTED, admittedAt, VETERINARIO, "Alta en Guachera"));
		return calf;
	}

	/**
	 * Clinical record shared by every seeded calf, including the CREATED event.
	 * Registration happens three hours after birth, as in the real walkthrough.
	 */
	private Calf registered(long seq, LocalDateTime birth, String sex, BirthType birthType, String notes) {
		LocalDateTime createdAt = birth.plusHours(3);
		Calf calf = new Calf();
		calf.setSenasaId("000000" + String.format("%04d", seq));
		calf.setCaravana("00000" + String.format("%05d", seq));
		calf.setBirthDateTime(birth);
		calf.setBirthType(birthType);
		calf.setSex(sex);
		calf.setWeightKg(new BigDecimal("38.0"));
		calf.setMotherCow("000000" + String.format("%04d", seq));
		calf.setColostrumGiven(true);
		calf.setColostrumTime(birth.plusMinutes(30).toLocalTime());
		calf.setColostrumBrix(new BigDecimal("22.5"));
		calf.setGeneralState(GeneralState.ESTABLE);
		calf.setMucousColor(MucousColor.ROSADO);
		calf.setSuctionReflex(SuctionReflex.NORMAL);
		calf.setStands(true);
		calf.setBreathingDifficulty(false);
		calf.setWeakness(false);
		calf.setMalformations(false);
		calf.setDystocicBirth(false);
		calf.setNotes(notes);
		calf.setCreatedAt(createdAt);
		calf.addEvent(new CalfEvent(CalfEventType.CREATED, createdAt, PARTERO, "Alta en Pre-parto"));
		return calf;
	}

	private String sex(long seq) {
		return seq % 2 == 0 ? "H" : "M";
	}

}
