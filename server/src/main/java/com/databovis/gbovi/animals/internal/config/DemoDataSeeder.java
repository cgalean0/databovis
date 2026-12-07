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
import org.springframework.stereotype.Component;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.internal.enums.BirthType;
import com.databovis.gbovi.animals.internal.enums.Drug;
import com.databovis.gbovi.animals.internal.enums.GeneralState;
import com.databovis.gbovi.animals.internal.enums.MucousColor;
import com.databovis.gbovi.animals.internal.enums.SuctionReflex;
import com.databovis.gbovi.animals.internal.model.Calf;
import com.databovis.gbovi.animals.internal.model.CalfEvent;
import com.databovis.gbovi.animals.internal.model.CalfEventType;
import com.databovis.gbovi.animals.internal.model.CalfTreatment;
import com.databovis.gbovi.animals.internal.repository.CalfRepository;

/**
 * Demo fixtures for the 16/12 walkthrough.
 *
 * <p>Every case of the spec is present once: two calves in Pre-parto inside the
 * 24 h window, two past it, one dead, two in Guachera, one in Guachera with the
 * 56 days elapsed and one already in transition. The dates are relative to the
 * injected {@link Clock}, so the windows are still correct on the day of the
 * demo; the states and the identities are fixed.
 *
 * <p>It seeds only with the {@code demo} profile and {@code app.demo.seed=true},
 * and stops when the table already has calves: the in-memory H2 starts clean,
 * and a shared database must not be filled twice.
 */
@Component
@Profile("demo")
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
		Calf first = preparto("AR001A0001", "VCA-147", now, 5, "M", BirthType.A1, "Parto distócico asistido.");
		first.addTreatment(new CalfTreatment(Drug.NIKETAMIDA, "2 ml", LocalTime.of(6, 0)));
		first.addTreatment(new CalfTreatment(Drug.DEXA, "1 ml", LocalTime.of(6, 15)));
		repository.saveAll(List.of(
				first,
				preparto("AR001A0002", "VCA-152", now, 12, "H", BirthType.A2, ""),
				preparto("AR001A0003", "VCA-158", now, 30, "M", BirthType.A1, "Listo para pasar a Guachera."),
				preparto("AR001A0004", "VCA-163", now, 50, "H", BirthType.A0, "Esperando lugar en Guachera."),
				muerto("AR001A0005", "VCA-171", now),
				guachera("AR001A0006", "VCA-177", now, 10, "M"),
				guachera("AR001A0007", "VCA-184", now, 30, "H"),
				guachera("AR001A0008", "VCA-190", now, 57, "M"),
				egresado("AR001A0009", "VCA-196", now)));
	}

	private Calf preparto(String senasaId, String motherCow, LocalDateTime now, long birthHoursAgo, String sex,
			BirthType birthType, String notes) {
		Calf calf = registered(senasaId, motherCow, now.minusHours(birthHoursAgo), sex, birthType, notes);
		calf.setStatus(CalfStatus.EN_PREPARTO);
		return calf;
	}

	private Calf muerto(String senasaId, String motherCow, LocalDateTime now) {
		Calf calf = registered(senasaId, motherCow, now.minusHours(40), "M", BirthType.A5, "Baja por muerte.");
		LocalDateTime deathAt = now.minusHours(20);
		calf.setStatus(CalfStatus.MUERTO);
		calf.setDeathAt(deathAt);
		calf.setDeathCause("Neumonía");
		calf.addEvent(new CalfEvent(CalfEventType.DIED, deathAt, PARTERO, "Neumonía"));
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
