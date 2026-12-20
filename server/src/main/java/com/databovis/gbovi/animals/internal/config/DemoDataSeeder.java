package com.databovis.gbovi.animals.internal.config;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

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
 * Demo fixtures for the 16/12 walkthrough.
 *
 * <p>Every case of the spec is present once: four calves in Pre-parto (two
 * explicitly marked ready by the partero and two not marked), one dead, two in
 * Guachera, one in Guachera with the 56 days elapsed and two already in
 * transition (ready for recría; the recría demo seeder admits the first one). The dates are relative to the injected {@link Clock}, so the exit
 * window is still correct on the day of the demo; the states and the identities
 * are fixed.
 *
 * <p>The transfer queue contains only the calves the partero marked ready:
 * {@code AR001A0003} and {@code AR001A0004}. Age alone never adds a calf, so
 * {@code AR001A0001} (5 h) and {@code AR001A0002} (12 h) stay out.
 *
 * <p>It seeds only with the {@code demo} profile and {@code app.demo.seed=true},
 * and stops when the table already has calves: the in-memory H2 starts clean,
 * and a shared database must not be filled twice.
 */
@Component
@Profile("demo")
@Order(100)
@ConditionalOnProperty(name = "app.demo.seed", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {

	private static final String PARTERO = "partero@campo.com";

	private static final String VETERINARIO = "vet@campo.com";

	private final CalfRepository repository;

	private final Clock clock;

	public DemoDataSeeder(CalfRepository repository, Clock clock) {
		this.repository = repository;
		this.clock = clock;
	}

	@Override
	public void run(ApplicationArguments args) {
		if (repository.count() > 0) {
			return;
		}
		LocalDateTime now = LocalDateTime.now(clock);
		Calf first = preparto("AR001A0001", "AR001M0147", now, 5, "M", BirthType.A1, "Parto distócico asistido.");
		first.addTreatment(new CalfTreatment(Drug.NIKETAMIDA, "2 ml", LocalTime.of(6, 0)));
		first.addTreatment(new CalfTreatment(Drug.DEXA, "1 ml", LocalTime.of(6, 15)));
		Calf third = readyByPartero(
				preparto("AR001A0003", "AR001M0158", now, 30, "M", BirthType.A1, "Listo para pasar a Guachera."),
				now.minusHours(1));
		Calf fourth = readyByPartero(
				preparto("AR001A0004", "AR001M0163", now, 50, "H", BirthType.A0, "Esperando lugar en Guachera."),
				now.minusHours(2));
		repository.saveAll(List.of(
				first,
				preparto("AR001A0002", "AR001M0152", now, 12, "H", BirthType.A2, ""),
				third,
				fourth,
				muerto("AR001A0005", "AR001M0171", now),
				guachera("AR001A0006", "AR001M0177", now, 10, "M"),
				guachera("AR001A0007", "AR001M0184", now, 30, "H"),
				guachera("AR001A0008", "AR001M0190", now, 57, "M"),
				egresado("AR001A0009", "AR001M0196", now),
				egresado("AR001A0010", "AR001M0201", now.minusDays(3))));
	}

	private Calf preparto(String senasaId, String motherCow, LocalDateTime now, long birthHoursAgo, String sex,
			BirthType birthType, String notes) {
		Calf calf = registered(senasaId, motherCow, now.minusHours(birthHoursAgo), sex, birthType, notes);
		calf.setStatus(CalfStatus.EN_PREPARTO);
		return calf;
	}

	/**
	 * Marks the calf as ready for transfer the same way the partero does through
	 * the API: the flag plus an audited {@code READY_MARKED} event. The demo
	 * queue is populated only by these explicit marks, never by age.
	 */
	private Calf readyByPartero(Calf calf, LocalDateTime at) {
		calf.setReadyByPartero(true);
		calf.setReadyByParteroAt(at);
		calf.setReadyByParteroBy(PARTERO);
		calf.addEvent(new CalfEvent(CalfEventType.READY_MARKED, at, PARTERO, "Marcado listo por partero"));
		return calf;
	}

	private Calf muerto(String senasaId, String motherCow, LocalDateTime now) {
		Calf calf = registered(senasaId, motherCow, now.minusHours(40), "M", BirthType.A5, "Baja por muerte.");
		LocalDateTime deathAt = now.minusHours(20);
		calf.setStatus(CalfStatus.MUERTO);
		calf.setDeathAt(deathAt);
		calf.setDeathCategory(DeathCategory.NEUMONIA_RESPIRATORIA);
		calf.setDeathDetail("Cuadro respiratorio agudo tras las primeras 24 horas.");
		calf.addEvent(new CalfEvent(CalfEventType.DIED, deathAt, PARTERO,
				"Neumonía / respiratoria — Cuadro respiratorio agudo tras las primeras 24 horas."));
		return calf;
	}

	private Calf guachera(String senasaId, String motherCow, LocalDateTime now, long admittedDaysAgo, String sex) {
		LocalDateTime admittedAt = now.minusDays(admittedDaysAgo);
		Calf calf = registered(senasaId, motherCow, admittedAt.minusDays(1), sex, BirthType.A1,
				admittedDaysAgo >= 56 ? "Cumplió las 8 semanas." : "En crianza.");
		calf.setStatus(CalfStatus.EN_GUACHERA);
		calf.setAdmittedAt(admittedAt);
		calf.setAdmissionWeightKg(new BigDecimal("41.5"));
		calf.addEvent(new CalfEvent(CalfEventType.ADMITTED, admittedAt, VETERINARIO, "Alta en Guachera"));
		return calf;
	}

	private Calf egresado(String senasaId, String motherCow, LocalDateTime now) {
		LocalDateTime exitedAt = now.minusDays(14);
		Calf calf = registered(senasaId, motherCow, exitedAt.minusDays(57), "H", BirthType.A3,
				"Egresado a transición.");
		calf.setStatus(CalfStatus.EGRESADO_TRANSICION);
		calf.setAdmittedAt(exitedAt.minusDays(56));
		calf.setAdmissionWeightKg(new BigDecimal("40.0"));
		calf.setExitedAt(exitedAt);
		calf.addEvent(new CalfEvent(CalfEventType.ADMITTED, exitedAt.minusDays(56), VETERINARIO, "Alta en Guachera"));
		calf.addEvent(new CalfEvent(CalfEventType.EXITED, exitedAt, VETERINARIO, "Egreso a transición"));
		return calf;
	}

	/**
	 * Clinical record shared by every fixture, with the CREATED event. The
	 * registration happens three hours after birth, as in the real walkthrough.
	 */
	private Calf registered(String senasaId, String motherCow, LocalDateTime birth, String sex, BirthType birthType,
			String notes) {
		LocalDateTime createdAt = birth.plusHours(3);
		Calf calf = new Calf();
		calf.setSenasaId(senasaId);
		calf.setCaravana("CAR-" + senasaId.substring(5));
		calf.setBirthDateTime(birth);
		calf.setBirthType(birthType);
		calf.setSex(sex);
		calf.setWeightKg(new BigDecimal("38.0"));
		calf.setMotherCow(motherCow);
		calf.setColostrumGiven(true);
		calf.setColostrumTime(birth.plusMinutes(30).toLocalTime());
		calf.setColostrumBrix(new BigDecimal("22.5"));
		calf.setGeneralState(GeneralState.ESTABLE);
		calf.setMucousColor(MucousColor.ROSADO);
		calf.setSuctionReflex(SuctionReflex.NORMAL);
		calf.setStands(true);
		calf.setNotes(notes);
		calf.setCreatedAt(createdAt);
		calf.addEvent(new CalfEvent(CalfEventType.CREATED, createdAt, PARTERO, "Alta en Pre-parto"));
		return calf;
	}
}
