package com.databovis.gbovi.animals.internal.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.internal.dtos.AdmissionRequest;
import com.databovis.gbovi.animals.internal.dtos.CalfRequest;
import com.databovis.gbovi.animals.internal.dtos.CalfResponse;
import com.databovis.gbovi.animals.internal.dtos.DeathRequest;
import com.databovis.gbovi.animals.internal.dtos.ExitRequest;
import com.databovis.gbovi.animals.internal.dtos.ReadyRequest;
import com.databovis.gbovi.animals.internal.enums.BirthType;
import com.databovis.gbovi.animals.internal.enums.DeathCategory;
import com.databovis.gbovi.animals.internal.enums.GeneralState;
import com.databovis.gbovi.animals.internal.enums.MucousColor;
import com.databovis.gbovi.animals.internal.enums.SuctionReflex;
import com.databovis.gbovi.animals.internal.exceptions.CalfNotFoundException;
import com.databovis.gbovi.animals.internal.exceptions.DuplicateSenasaException;
import com.databovis.gbovi.animals.internal.exceptions.InvalidDateException;
import com.databovis.gbovi.animals.internal.exceptions.InvalidTransitionException;
import com.databovis.gbovi.animals.internal.exceptions.SenasaMismatchException;
import com.databovis.gbovi.animals.internal.model.CalfEventType;
import com.databovis.gbovi.support.MutableClock;

/**
 * Behaviour of the state machine and the time rules (D-001, D-002) with a fixed
 * clock. Each test runs in a rolled-back transaction, so the in-memory H2 is
 * clean between cases.
 */
@SpringBootTest
@Transactional
@Import(CalfServiceTest.ClockTestConfig.class)
class CalfServiceTest {

	private static final ZoneId ZONE = ZoneId.of("America/Argentina/Cordoba");

	private static final LocalDateTime BIRTH = LocalDateTime.of(2026, 12, 14, 6, 30);

	private static final LocalDateTime REGISTERED_AT = LocalDateTime.of(2026, 12, 14, 9, 40);

	@Autowired
	private CalfService service;

	@Autowired
	private MutableClock clock;

	@BeforeEach
	void resetClock() {
		clock.set(REGISTERED_AT);
	}

	@Test
	void register_createsPrepartoCalfWithCreatedEvent() {
		CalfResponse response = service.register(request("AR001A0001"));

		assertNotNull(response.id());
		assertEquals(CalfStatus.EN_PREPARTO, response.status());
		assertEquals(REGISTERED_AT, response.createdAt());
		assertEquals(3L, response.ageHours());
		assertFalse(response.readyForTransfer());
		assertEquals(1, response.events().size());
		assertEquals(CalfEventType.CREATED, response.events().get(0).type());
		assertEquals("partero@campo.com", response.events().get(0).performedBy());
	}

	@Test
	void register_duplicateActiveSenasa_throws() {
		service.register(request("AR001A0001"));

		assertThrows(DuplicateSenasaException.class, () -> service.register(request("AR001A0001")));
	}

	@Test
	void register_reusesSenasaOfTerminalCalf() {
		CalfResponse dead = service.register(request("AR001A0001"));
		clock.set(REGISTERED_AT.plusHours(1));
		service.die(dead.id(),
				new DeathRequest(REGISTERED_AT.plusMinutes(30), DeathCategory.NEUMONIA_RESPIRATORIA, "Cuadro agudo", "partero@campo.com"));

		CalfResponse again = service.register(request("AR001A0001"));

		assertNotEquals(dead.id(), again.id());
		assertEquals(CalfStatus.EN_PREPARTO, again.status());
	}

	@Test
	void readyForTransfer_unmarkedCalfNeverAppearsEvenWhenOld() {
		service.register(request("AR001A0001"));

		clock.set(BIRTH.plusHours(30));

		assertTrue(service.readyForTransfer().isEmpty());
		assertFalse(service.getById(registeredId("AR001A0001")).readyForTransfer());
	}

	@Test
	void readyForTransfer_markedCalfAppearsRegardlessOfAge() {
		CalfResponse created = service.register(request("AR001A0001"));
		clock.set(BIRTH.plusHours(2));

		service.markReady(created.id(), new ReadyRequest("partero@campo.com"));

		assertEquals(1, service.readyForTransfer().size());
		assertTrue(service.getById(created.id()).readyForTransfer());
	}

	@Test
	void markReady_elevenHourCalfAppearsInQueueAndFlagsReady() {
		CalfResponse created = service.register(request("AR001A0001"));
		clock.set(BIRTH.plusHours(11));
		assertTrue(service.readyForTransfer().isEmpty());

		CalfResponse marked = service.markReady(created.id(), new ReadyRequest("partero@campo.com"));

		assertTrue(marked.readyByPartero());
		assertEquals(1, service.readyForTransfer().size());
		assertTrue(service.getById(created.id()).readyForTransfer());
	}

	@Test
	void markReady_isIdempotentAndAuditsOnceWithClockAndAuthor() {
		CalfResponse created = service.register(request("AR001A0001"));
		LocalDateTime markedAt = BIRTH.plusHours(8);
		clock.set(markedAt);

		CalfResponse first = service.markReady(created.id(), new ReadyRequest(" partero@campo.com "));
		assertTrue(first.readyByPartero());
		assertEquals(markedAt, first.readyByParteroAt());
		assertEquals("partero@campo.com", first.readyByParteroBy());
		assertEquals(1, countReadyMarked(first));

		clock.set(markedAt.plusHours(1));
		CalfResponse second = service.markReady(created.id(), new ReadyRequest("otro@campo.com"));

		assertEquals(markedAt, second.readyByParteroAt());
		assertEquals("partero@campo.com", second.readyByParteroBy());
		assertEquals(1, countReadyMarked(second));
	}

	@Test
	void markReady_terminalCalf_throwsInvalidTransition() {
		CalfResponse created = service.register(request("AR001A0001"));
		clock.set(REGISTERED_AT.plusHours(1));
		service.die(created.id(),
				new DeathRequest(REGISTERED_AT.plusMinutes(30), DeathCategory.NEUMONIA_RESPIRATORIA, "Cuadro agudo", "partero@campo.com"));

		assertThrows(InvalidTransitionException.class,
				() -> service.markReady(created.id(), new ReadyRequest("partero@campo.com")));
	}

	@Test
	void markReady_admittedCalf_throwsInvalidTransition() {
		CalfResponse created = admitted("AR001A0001");

		assertThrows(InvalidTransitionException.class,
				() -> service.markReady(created.id(), new ReadyRequest("partero@campo.com")));
	}

	@Test
	void admit_movesToGuacheraAndAddsEvent() {
		CalfResponse created = service.register(request("AR001A0001"));
		clock.set(REGISTERED_AT.plusHours(2));

		CalfResponse response = service.admit(created.id(),
				new AdmissionRequest("ar001a0001", new BigDecimal("40.0"), "vet@campo.com"));

		assertEquals(CalfStatus.EN_GUACHERA, response.status());
		assertEquals(REGISTERED_AT.plusHours(2), response.admittedAt());
		assertEquals(new BigDecimal("40.0"), response.admissionWeightKg());
		assertEquals(2, response.events().size());
		assertEquals(CalfEventType.ADMITTED, response.events().get(1).type());
	}

	@Test
	void admit_senasaMismatch_throws() {
		CalfResponse created = service.register(request("AR001A0001"));

		assertThrows(SenasaMismatchException.class,
				() -> service.admit(created.id(),
						new AdmissionRequest("AR001A0002", new BigDecimal("40.0"), "vet@campo.com")));
	}

	@Test
	void admit_fromWrongState_throwsInvalidTransition() {
		CalfResponse created = service.register(request("AR001A0001"));
		service.admit(created.id(), new AdmissionRequest("AR001A0001", null, "vet@campo.com"));

		assertThrows(InvalidTransitionException.class,
				() -> service.admit(created.id(), new AdmissionRequest("AR001A0001", null, "vet@campo.com")));
	}

	@Test
	void die_fromPrepartoSetsMuerto() {
		CalfResponse created = service.register(request("AR001A0001"));
		clock.set(REGISTERED_AT.plusHours(1));

		CalfResponse response = service.die(created.id(),
				new DeathRequest(REGISTERED_AT.plusMinutes(30), DeathCategory.NEUMONIA_RESPIRATORIA, "Cuadro agudo", "partero@campo.com"));

		assertEquals(CalfStatus.MUERTO, response.status());
		assertEquals(DeathCategory.NEUMONIA_RESPIRATORIA, response.deathCategory());
		assertEquals("Cuadro agudo", response.deathDetail());
		assertEquals(REGISTERED_AT.plusMinutes(30), response.deathAt());
		assertEquals(CalfEventType.DIED, response.events().get(1).type());
		assertEquals("Neumonía / respiratoria — Cuadro agudo", response.events().get(1).detail());
	}

	@Test
	void die_concreteCategoryAllowsEmptyDetailAndNormalizesBlankToNull() {
		CalfResponse created = service.register(request("AR001A0001"));
		clock.set(REGISTERED_AT.plusHours(1));

		CalfResponse response = service.die(created.id(),
				new DeathRequest(REGISTERED_AT.plusMinutes(30), DeathCategory.MUERTE_NATURAL, "   ", "partero@campo.com"));

		assertEquals(CalfStatus.MUERTO, response.status());
		assertEquals(DeathCategory.MUERTE_NATURAL, response.deathCategory());
		assertNull(response.deathDetail());
		assertEquals("Muerte natural", response.events().get(1).detail());
	}

	@Test
	void die_afterNow_throwsInvalidDate() {
		CalfResponse created = service.register(request("AR001A0001"));

		assertThrows(InvalidDateException.class,
				() -> service.die(created.id(),
						new DeathRequest(REGISTERED_AT.plusDays(1), DeathCategory.NEUMONIA_RESPIRATORIA, null, "partero@campo.com")));
	}

	@Test
	void die_beforeBirth_throwsInvalidDate() {
		CalfResponse created = service.register(request("AR001A0001"));

		assertThrows(InvalidDateException.class,
				() -> service.die(created.id(),
						new DeathRequest(BIRTH.minusHours(1), DeathCategory.NEUMONIA_RESPIRATORIA, null, "partero@campo.com")));
	}

	@Test
	void exit_before56Days_throwsInvalidTransition() {
		CalfResponse created = admitted("AR001A0001");
		clock.set(REGISTERED_AT.plusDays(10));

		assertThrows(InvalidTransitionException.class,
				() -> service.exit(created.id(), new ExitRequest(null, "vet@campo.com")));
	}

	@Test
	void exit_at56Days_movesToEgresado() {
		admitted("AR001A0001");
		clock.set(REGISTERED_AT.plusDays(56));

		CalfResponse response = service.exit(registeredId("AR001A0001"),
				new ExitRequest(null, "vet@campo.com"));

		assertEquals(CalfStatus.EGRESADO_TRANSICION, response.status());
		assertEquals(REGISTERED_AT.plusDays(56), response.exitedAt());
	}

	@Test
	void terminalStatus_rejectsTransitions() {
		CalfResponse created = admitted("AR001A0001");
		clock.set(REGISTERED_AT.plusDays(1));
		service.die(created.id(),
				new DeathRequest(REGISTERED_AT.plusHours(3), DeathCategory.NEUMONIA_RESPIRATORIA, null, "partero@campo.com"));

		assertThrows(InvalidTransitionException.class,
				() -> service.exit(created.id(), new ExitRequest(null, "vet@campo.com")));
	}

	@Test
	void getById_missing_throwsNotFound() {
		assertThrows(CalfNotFoundException.class,
				() -> service.getById(UUID.randomUUID()));
	}

	@Test
	void list_appliesOptionalFilters() {
		service.register(request("AR001A0001"));
		service.register(request("AR001A0002"));

		assertEquals(2, service.list(null, null).size());
		assertEquals(2, service.list(null, "ar001").size());
		assertTrue(service.list(CalfStatus.EN_GUACHERA, null).isEmpty());
	}

	private long countReadyMarked(CalfResponse response) {
		return response.events().stream()
				.filter(event -> event.type() == CalfEventType.READY_MARKED)
				.count();
	}

	private CalfResponse admitted(String senasaId) {
		CalfResponse created = service.register(request(senasaId));
		return service.admit(created.id(), new AdmissionRequest(senasaId, null, "vet@campo.com"));
	}

	private UUID registeredId(String senasaId) {
		return service.list(null, senasaId).get(0).id();
	}

	private CalfRequest request(String senasaId) {
		return new CalfRequest(senasaId, "1234567890", BIRTH, BirthType.A1, "M", new BigDecimal("38.0"),
				"VCA-147", true, LocalTime.of(7, 0), new BigDecimal("22.5"),
				GeneralState.ESTABLE, MucousColor.ROSADO, SuctionReflex.NORMAL,
				true, false, false, false, false, "", List.of(), "partero@campo.com");
	}

	@TestConfiguration
	static class ClockTestConfig {

		@Bean
		@Primary
		MutableClock testClock() {
			return new MutableClock(ZONE, REGISTERED_AT);
		}
	}

}
