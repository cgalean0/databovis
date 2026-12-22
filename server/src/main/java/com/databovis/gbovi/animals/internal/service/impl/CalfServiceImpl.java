package com.databovis.gbovi.animals.internal.service.impl;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.CalfDied;
import com.databovis.gbovi.animals.CalfExitedGuachera;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.animals.dtos.AdmissionRequest;
import com.databovis.gbovi.animals.dtos.CalfEventResponse;
import com.databovis.gbovi.animals.dtos.CalfRequest;
import com.databovis.gbovi.animals.dtos.CalfUpdateRequest;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.animals.dtos.ExitRequest;
import com.databovis.gbovi.animals.dtos.IdentificationRequest;
import com.databovis.gbovi.animals.dtos.ReadyRequest;
import com.databovis.gbovi.animals.enums.DeathCategory;
import com.databovis.gbovi.animals.internal.exceptions.CalfNotFoundException;
import com.databovis.gbovi.animals.internal.exceptions.DuplicateSenasaException;
import com.databovis.gbovi.animals.internal.exceptions.InvalidDateException;
import com.databovis.gbovi.animals.internal.exceptions.InvalidIdentificationException;
import com.databovis.gbovi.animals.internal.exceptions.InvalidTransitionException;
import com.databovis.gbovi.animals.internal.exceptions.SenasaMismatchException;
import com.databovis.gbovi.animals.internal.mappers.CalfMapper;
import com.databovis.gbovi.animals.internal.model.Calf;
import com.databovis.gbovi.animals.internal.model.CalfEvent;
import com.databovis.gbovi.animals.internal.model.CalfEventType;
import com.databovis.gbovi.animals.internal.model.CalfTreatment;
import com.databovis.gbovi.animals.internal.repository.CalfRepository;
import com.databovis.gbovi.animals.internal.service.CalfService;

/**
 * Default {@link CalfService}. Every timestamp comes from the injected
 * {@link Clock}, so the 56 day exit edge is reproducible with a fixed clock in
 * tests (D-002); nothing here calls {@code now()} directly.
 */
@Service
@Transactional
public class CalfServiceImpl implements CalfService {

	private static final long EXIT_WINDOW_DAYS = 56;

	/**
	 * States whose SENASA may be registered again. A calf that left Guachera
	 * keeps releasing it as before feature 020 (D-03), even though it is no
	 * longer terminal.
	 */
	private static final Set<CalfStatus> SENASA_RELEASED = EnumSet.of(CalfStatus.MUERTO,
			CalfStatus.EGRESADO_TRANSICION, CalfStatus.EGRESADO_RECRIA);

	private final CalfRepository repository;

	private final CalfMapper mapper;

	private final Clock clock;

	private final ApplicationEventPublisher events;

	public CalfServiceImpl(CalfRepository repository, CalfMapper mapper, Clock clock,
			ApplicationEventPublisher events) {
		this.repository = repository;
		this.mapper = mapper;
		this.clock = clock;
		this.events = events;
	}

	@Override
	public CalfResponse register(CalfRequest request) {
		if (repository.existsBySenasaIdAndStatusNotIn(request.senasaId(), SENASA_RELEASED)) {
			throw new DuplicateSenasaException(request.senasaId());
		}
		LocalDateTime now = LocalDateTime.now(clock);
		Calf calf = mapper.toEntity(request);
		calf.setStatus(CalfStatus.EN_PREPARTO);
		calf.setCreatedAt(now);
		request.treatments()
				.forEach(treatment -> calf.addTreatment(
						new CalfTreatment(treatment.drug(), treatment.dose(), treatment.appliedAt())));
		calf.addEvent(new CalfEvent(CalfEventType.CREATED, now, request.createdBy(), "Alta en Pre-parto"));
		return toResponse(repository.save(calf));
	}

	/**
	 * Feature 025: the partero corrects the whole record while the calf is in
	 * preparto. Recorded treatments stay (RNF-02) and new ones are appended; one
	 * UPDATED event lists every change with its author, and an edit that changes
	 * nothing records nothing.
	 */
	@Override
	public CalfResponse update(UUID id, CalfUpdateRequest request) {
		Calf calf = load(id);
		requireNotTerminal(calf);
		if (calf.getStatus() != CalfStatus.EN_PREPARTO) {
			throw new InvalidTransitionException("Solo un ternero en Pre-parto puede editarse.");
		}
		if (!request.senasaId().equals(calf.getSenasaId())
				&& repository.existsBySenasaIdAndStatusNotIn(request.senasaId(), SENASA_RELEASED)) {
			throw new DuplicateSenasaException(request.senasaId());
		}
		List<String> changes = new ArrayList<>();
		track(changes, "Botón", calf.getSenasaId(), request.senasaId());
		track(changes, "Caravana", calf.getCaravana(), request.caravana());
		track(changes, "Nacimiento", calf.getBirthDateTime(), request.birthDateTime());
		track(changes, "Tipo de parto", calf.getBirthType(), request.birthType());
		track(changes, "Sexo", calf.getSex(), request.sex());
		track(changes, "Peso", calf.getWeightKg(), request.weightKg());
		track(changes, "Madre", calf.getMotherCow(), request.motherCow());
		track(changes, "Calostro", calf.isColostrumGiven(), request.colostrumGiven());
		track(changes, "Hora calostro", calf.getColostrumTime(), request.colostrumTime());
		track(changes, "Brix", calf.getColostrumBrix(), request.colostrumBrix());
		track(changes, "Donante calostro", calf.getColostrumDonorCow(), blankToNull(request.colostrumDonorCow()));
		track(changes, "Estado general", calf.getGeneralState(), request.generalState());
		track(changes, "Mucosas", calf.getMucousColor(), request.mucousColor());
		track(changes, "Reflejo de succión", calf.getSuctionReflex(), request.suctionReflex());
		track(changes, "Se para", calf.isStands(), request.stands());
		track(changes, "Dificultad respiratoria", calf.isBreathingDifficulty(), request.breathingDifficulty());
		track(changes, "Debilidad", calf.isWeakness(), request.weakness());
		track(changes, "Malformaciones", calf.isMalformations(), request.malformations());
		track(changes, "Parto distócico", calf.isDystocicBirth(), request.dystocicBirth());
		track(changes, "Notas", calf.getNotes(), request.notes());
		calf.setSenasaId(request.senasaId());
		calf.setCaravana(blankToNull(request.caravana()));
		calf.setBirthDateTime(request.birthDateTime());
		calf.setBirthType(request.birthType());
		calf.setSex(request.sex());
		calf.setWeightKg(request.weightKg());
		calf.setMotherCow(blankToNull(request.motherCow()));
		calf.setColostrumGiven(request.colostrumGiven());
		calf.setColostrumTime(request.colostrumTime());
		calf.setColostrumBrix(request.colostrumBrix());
		calf.setColostrumDonorCow(blankToNull(request.colostrumDonorCow()));
		calf.setGeneralState(request.generalState());
		calf.setMucousColor(request.mucousColor());
		calf.setSuctionReflex(request.suctionReflex());
		calf.setStands(request.stands());
		calf.setBreathingDifficulty(request.breathingDifficulty());
		calf.setWeakness(request.weakness());
		calf.setMalformations(request.malformations());
		calf.setDystocicBirth(request.dystocicBirth());
		calf.setNotes(blankToNull(request.notes()));
		request.newTreatments().forEach(treatment -> {
			calf.addTreatment(new CalfTreatment(treatment.drug(), treatment.dose(), treatment.appliedAt()));
			changes.add("+ " + treatment.drug() + " " + treatment.dose() + " " + treatment.appliedAt());
		});
		if (changes.isEmpty()) {
			return toResponse(calf);
		}
		calf.addEvent(new CalfEvent(CalfEventType.UPDATED, LocalDateTime.now(clock), request.performedBy().trim(),
				truncate(String.join(" · ", changes))));
		return toResponse(repository.save(calf));
	}

	/** Adds "label before → after" when the value really changed (blank text and 38.0 vs 38 count as equal). */
	private static void track(List<String> changes, String label, Object before, Object after) {
		Object a = comparable(before);
		Object b = comparable(after);
		if (!Objects.equals(a, b)) {
			changes.add(label + " " + (a == null ? "—" : a) + " → " + (b == null ? "—" : b));
		}
	}

	private static Object comparable(Object value) {
		if (value instanceof String text) {
			return blankToNull(text);
		}
		if (value instanceof BigDecimal number) {
			return number.stripTrailingZeros().toPlainString();
		}
		return value;
	}

	private static String blankToNull(String text) {
		return text == null || text.isBlank() ? null : text.trim();
	}

	@Override
	@Transactional(readOnly = true)
	public CalfResponse getById(UUID id) {
		return toResponse(load(id));
	}

	@Override
	@Transactional(readOnly = true)
	public List<CalfSummary> list(CalfStatus status, String q) {
		return repository.search(status, q).stream().map(mapper::toSummary).toList();
	}

	@Override
	@Transactional(readOnly = true)
	public List<CalfSummary> readyForTransfer() {
		return repository
				.findReadyForTransfer(CalfStatus.EN_PREPARTO)
				.stream()
				.map(mapper::toSummary)
				.toList();
	}

	@Override
	@Transactional(readOnly = true)
	public List<CalfEventResponse> events(UUID id) {
		return load(id).getEvents().stream().map(mapper::toEventResponse).toList();
	}

	@Override
	public CalfResponse admit(UUID id, AdmissionRequest request) {
		Calf calf = load(id);
		requireNotTerminal(calf);
		if (calf.getStatus() != CalfStatus.EN_PREPARTO) {
			throw new InvalidTransitionException("Sólo un ternero en Pre-parto puede ingresar a Guachera.");
		}
		if (!calf.getSenasaId().equals(request.senasaId())) {
			throw new SenasaMismatchException(calf.getSenasaId(), request.senasaId());
		}
		LocalDateTime now = LocalDateTime.now(clock);
		calf.setStatus(CalfStatus.EN_GUACHERA);
		calf.setAdmittedAt(now);
		calf.setAdmissionWeightKg(request.admissionWeightKg());
		calf.addEvent(new CalfEvent(CalfEventType.ADMITTED, now, request.performedBy(), "Alta en Guachera"));
		return toResponse(repository.save(calf));
	}

	@Override
	public CalfResponse markReady(UUID id, ReadyRequest request) {
		Calf calf = load(id);
		requireNotTerminal(calf);
		if (calf.getStatus() != CalfStatus.EN_PREPARTO) {
			throw new InvalidTransitionException("Solo un ternero en Pre-parto puede marcarse listo.");
		}
		if (calf.isReadyByPartero()) {
			return toResponse(calf);
		}
		LocalDateTime now = LocalDateTime.now(clock);
		String performedBy = request.performedBy().trim();
		calf.setReadyByPartero(true);
		calf.setReadyByParteroAt(now);
		calf.setReadyByParteroBy(performedBy);
		calf.addEvent(new CalfEvent(CalfEventType.READY_MARKED, now, performedBy, "Marcado listo por partero"));
		return toResponse(repository.save(calf));
	}

	@Override
	public CalfResponse die(UUID id, DeathRequest request) {
		Calf calf = load(id);
		requireNotTerminal(calf);
		if (calf.getStatus() != CalfStatus.EN_PREPARTO && calf.getStatus() != CalfStatus.EN_GUACHERA
				&& calf.getStatus() != CalfStatus.EN_RECRIA) {
			throw new InvalidTransitionException(
					"Sólo un ternero en Pre-parto, Guachera o Recría puede registrarse como muerto.");
		}
		validateDeathDate(calf, request.at(), LocalDateTime.now(clock));
		String normalizedDetail = normalizeOptionalText(request.detail());
		calf.setStatus(CalfStatus.MUERTO);
		calf.setDeathAt(request.at());
		calf.setDeathCategory(request.category());
		calf.setDeathDetail(normalizedDetail);
		calf.addEvent(new CalfEvent(
				CalfEventType.DIED,
				request.at(),
				request.performedBy().trim(),
				formatDeathEventDetail(request.category(), normalizedDetail)));
		CalfResponse response = toResponse(repository.save(calf));
		// Every route that kills a calf frees what its area held (findings 021-01, 024-03).
		events.publishEvent(new CalfDied(calf.getId(), request.at(), request.performedBy().trim()));
		return response;
	}

	private static String normalizeOptionalText(String text) {
		if (text == null || text.isBlank()) {
			return null;
		}
		return text.trim();
	}

	private static String formatDeathEventDetail(DeathCategory category, String detail) {
		if (detail == null) {
			return category.label();
		}
		String combined = category.label() + " — " + detail;
		return combined.length() > 255 ? combined.substring(0, 255) : combined;
	}

	@Override
	public CalfResponse exit(UUID id, ExitRequest request) {
		return exit(id, request, false);
	}

	@Override
	public CalfResponse exitUnderAge(UUID id, ExitRequest request) {
		return exit(id, request, true);
	}

	private CalfResponse exit(UUID id, ExitRequest request, boolean underAgeConfirmed) {
		Calf calf = load(id);
		LocalDateTime exitAt = request.at() != null ? request.at() : LocalDateTime.now(clock);
		checkExit(calf, exitAt, underAgeConfirmed);
		boolean early = exitAt.isBefore(calf.getAdmittedAt().plusDays(EXIT_WINDOW_DAYS));
		calf.setStatus(CalfStatus.EGRESADO_TRANSICION);
		calf.setExitedAt(exitAt);
		calf.addEvent(new CalfEvent(CalfEventType.EXITED, exitAt, request.performedBy(),
				early ? "Egreso a transición antes de las 8 semanas, confirmado por el veterinario"
						: "Egreso a transición"));
		CalfResponse response = toResponse(repository.save(calf));
		// Every exit route frees the guachera pen slot and feeding delay (finding 024-03).
		events.publishEvent(new CalfExitedGuachera(calf.getId(), exitAt, request.performedBy()));
		return response;
	}

	/**
	 * Spec 024 S7: a lost caravana or botón gets a new number on the same calf, so
	 * its whole history stays; the change goes on the timeline with old and new.
	 */
	@Override
	public CalfResponse changeIdentification(UUID id, IdentificationRequest request) {
		Calf calf = load(id);
		requireNotTerminal(calf);
		String caravana = request.caravana() == null || request.caravana().isBlank() ? calf.getCaravana()
				: request.caravana().trim();
		String senasaId = request.senasaId() == null || request.senasaId().isBlank() ? calf.getSenasaId()
				: request.senasaId().trim().toUpperCase();
		if (caravana != null && caravana.length() > 32) {
			throw new InvalidIdentificationException("La caravana no puede superar los 32 caracteres.");
		}
		boolean caravanaChanged = !Objects.equals(caravana, calf.getCaravana());
		boolean senasaChanged = !senasaId.equals(calf.getSenasaId());
		// Only a new botón is checked: an old one may predate the RF-01 format.
		if (senasaChanged && !senasaId.matches(CalfRequest.SENASA_PATTERN)) {
			throw new InvalidIdentificationException("El SENASA no cumple el formato de RF-01.");
		}
		if (!caravanaChanged && !senasaChanged) {
			throw new InvalidIdentificationException("La identificación no cambió.");
		}
		if (senasaChanged && repository.existsBySenasaIdAndStatusNotIn(senasaId, SENASA_RELEASED)) {
			throw new DuplicateSenasaException(senasaId);
		}
		List<String> changes = new ArrayList<>();
		if (caravanaChanged) {
			changes.add("Caravana " + (calf.getCaravana() == null ? "—" : calf.getCaravana()) + " → " + caravana);
		}
		if (senasaChanged) {
			changes.add("Botón " + calf.getSenasaId() + " → " + senasaId);
		}
		calf.setCaravana(caravana);
		calf.setSenasaId(senasaId);
		calf.addEvent(new CalfEvent(CalfEventType.ID_CHANGED, LocalDateTime.now(clock), request.performedBy().trim(),
				truncate(String.join(" · ", changes))));
		return toResponse(repository.save(calf));
	}

	@Override
	public CalfResponse returnToGuachera(UUID id, String reason, String performedBy) {
		Calf calf = load(id);
		requireNotTerminal(calf);
		if (calf.getStatus() != CalfStatus.EGRESADO_TRANSICION) {
			throw new InvalidTransitionException("Sólo un ternero egresado de Guachera puede volver a Guachera.");
		}
		calf.setStatus(CalfStatus.EN_GUACHERA);
		calf.setExitedAt(null);
		calf.addEvent(new CalfEvent(CalfEventType.RETURNED, LocalDateTime.now(clock), performedBy.trim(),
				truncate("Rechazado por Recría: " + reason.trim())));
		return toResponse(repository.save(calf));
	}

	@Override
	public void recordTreatment(UUID id, String treatment, LocalDateTime at, String performedBy) {
		Calf calf = load(id);
		calf.addEvent(new CalfEvent(CalfEventType.TREATED, at, performedBy.trim(), truncate(treatment.trim())));
		repository.save(calf);
	}

	private static String truncate(String detail) {
		return detail.length() > 255 ? detail.substring(0, 255) : detail;
	}

	@Override
	@Transactional(readOnly = true)
	public Optional<String> exitBlocker(UUID id, LocalDateTime at) {
		return exitBlocker(id, at, false);
	}

	@Override
	@Transactional(readOnly = true)
	public Optional<String> exitBlockerUnderAge(UUID id, LocalDateTime at) {
		return exitBlocker(id, at, true);
	}

	private Optional<String> exitBlocker(UUID id, LocalDateTime at, boolean underAgeConfirmed) {
		try {
			checkExit(load(id), at != null ? at : LocalDateTime.now(clock), underAgeConfirmed);
			return Optional.empty();
		} catch (RuntimeException e) {
			return Optional.ofNullable(e.getMessage());
		}
	}

	/**
	 * The guachera exit rules (D-001): in guachera, not after now, 8 weeks since
	 * admission. The vet may confirm an exit before the 8 weeks (feature 026 S10).
	 */
	private void checkExit(Calf calf, LocalDateTime exitAt, boolean underAgeConfirmed) {
		requireNotTerminal(calf);
		if (calf.getStatus() != CalfStatus.EN_GUACHERA) {
			throw new InvalidTransitionException("Sólo un ternero en Guachera puede egresar.");
		}
		if (exitAt.isAfter(LocalDateTime.now(clock))) {
			throw new InvalidDateException("La fecha de egreso no puede ser posterior al ahora.");
		}
		if (!underAgeConfirmed && exitAt.isBefore(calf.getAdmittedAt().plusDays(EXIT_WINDOW_DAYS))) {
			throw new InvalidTransitionException("El ternero no cumple las 8 semanas para egresar.");
		}
	}

	@Override
	public CalfResponse admitToRecria(UUID id, String performedBy, LocalDateTime at) {
		Calf calf = load(id);
		requireNotTerminal(calf);
		if (calf.getStatus() != CalfStatus.EGRESADO_TRANSICION) {
			throw new InvalidTransitionException(
					"Sólo un ternero egresado de Guachera puede ingresar a Recría.");
		}
		requireBetween(at, calf.getExitedAt(), "El ingreso a Recría no puede ser anterior al egreso de Guachera.");
		calf.setStatus(CalfStatus.EN_RECRIA);
		calf.addEvent(new CalfEvent(CalfEventType.RECRIA_ADMITTED, at, performedBy.trim(), "Ingreso a Recría"));
		return toResponse(repository.save(calf));
	}

	@Override
	public CalfResponse exitRecria(UUID id, String performedBy, String destinationLabel, LocalDateTime at) {
		Calf calf = load(id);
		requireNotTerminal(calf);
		if (calf.getStatus() != CalfStatus.EN_RECRIA) {
			throw new InvalidTransitionException("Sólo un ternero en Recría puede egresar de Recría.");
		}
		LocalDateTime admitted = calf.getEvents().stream()
				.filter(event -> event.getType() == CalfEventType.RECRIA_ADMITTED)
				.map(CalfEvent::getAt)
				.reduce((first, last) -> last)
				.orElse(null);
		requireBetween(at, admitted, "El egreso de Recría no puede ser anterior al ingreso.");
		calf.setStatus(CalfStatus.EGRESADO_RECRIA);
		calf.addEvent(new CalfEvent(CalfEventType.RECRIA_EXITED, at, performedBy.trim(),
				"Egreso de Recría: " + destinationLabel));
		return toResponse(repository.save(calf));
	}

	@Override
	@Transactional(readOnly = true)
	public Optional<CalfSummary> findSummary(UUID id) {
		return repository.findById(id).map(mapper::toSummary);
	}

	private Calf load(UUID id) {
		return repository.findById(id).orElseThrow(() -> new CalfNotFoundException(id));
	}

	private void requireNotTerminal(Calf calf) {
		if (calf.getStatus().isTerminal()) {
			throw new InvalidTransitionException("El ternero está en un estado terminal; no admite transiciones.");
		}
	}

	/** {@code at} is not in the future nor before {@code earliest} (skipped when null). */
	private void requireBetween(LocalDateTime at, LocalDateTime earliest, String beforeMessage) {
		if (at.isAfter(LocalDateTime.now(clock))) {
			throw new InvalidDateException("La fecha no puede ser posterior al ahora.");
		}
		if (earliest != null && at.isBefore(earliest)) {
			throw new InvalidDateException(beforeMessage);
		}
	}

	private void validateDeathDate(Calf calf, LocalDateTime at, LocalDateTime now) {
		if (at.isAfter(now)) {
			throw new InvalidDateException("La fecha de muerte no puede ser posterior al ahora.");
		}
		if (at.isBefore(calf.getBirthDateTime())) {
			throw new InvalidDateException("La fecha de muerte no puede ser anterior al nacimiento.");
		}
		if (calf.getAdmittedAt() != null && at.isBefore(calf.getAdmittedAt())) {
			throw new InvalidDateException("La fecha de muerte no puede ser anterior al ingreso en Guachera.");
		}
	}

	private CalfResponse toResponse(Calf calf) {
		LocalDateTime now = LocalDateTime.now(clock);
		long ageHours = ChronoUnit.HOURS.between(calf.getBirthDateTime(), now);
		boolean readyForTransfer = calf.getStatus() == CalfStatus.EN_PREPARTO
				&& calf.isReadyByPartero();
		boolean readyForExit = calf.getStatus() == CalfStatus.EN_GUACHERA
				&& calf.getAdmittedAt() != null
				&& !calf.getAdmittedAt().plusDays(EXIT_WINDOW_DAYS).isAfter(now);
		return mapper.toResponse(calf, ageHours, readyForTransfer, readyForExit);
	}
}
