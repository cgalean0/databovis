package com.databovis.gbovi.treatments.internal;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.databovis.gbovi.animals.AnimalsPort;
import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.treatments.internal.DoseSchedule.Frequency;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.CreateRequest;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.DoseResponse;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.DrugRequest;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.ImportItem;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.ImportRequest;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.ImportResponse;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.TodayItem;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.TreatmentResponse;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.UpdateRequest;
import com.databovis.gbovi.treatments.internal.TreatmentExceptions.DoseAlreadyGivenException;
import com.databovis.gbovi.treatments.internal.TreatmentExceptions.TreatmentInvalidException;
import com.databovis.gbovi.treatments.internal.TreatmentExceptions.TreatmentNotFoundException;
import com.databovis.gbovi.users.Area;

/**
 * Treatments with their dose schedule and the vet's daily to-do (spec 024 S8).
 * Every request is validated whole before anything is written.
 */
@Service
@Transactional
class TreatmentService {

	private final TreatmentRepository treatments;

	private final TreatmentDoseRepository doses;

	private final AnimalsPort animals;

	private final TreatmentAccess access;

	private final Clock clock;

	TreatmentService(TreatmentRepository treatments, TreatmentDoseRepository doses, AnimalsPort animals,
			TreatmentAccess access, Clock clock) {
		this.treatments = treatments;
		this.doses = doses;
		this.animals = animals;
		this.access = access;
		this.clock = clock;
	}

	// --- Writes -------------------------------------------------------------------------------

	TreatmentResponse create(CreateRequest request) {
		String by = request.performedBy().trim();
		access.requireVet(by);
		validate(request.reason(), request.drugs(), true);
		requireCalf(request.calfId());
		Treatment treatment = new Treatment(request.calfId(), request.area(), clean(request.pathology()),
				request.reason().trim(), clean(request.priority()), clean(request.protocolId()), request.startedAt(),
				null, null, clean(request.notes()), by, clean(request.legacyId()), LocalDateTime.now(clock));
		for (int i = 0; i < request.drugs().size(); i++) {
			DrugRequest d = request.drugs().get(i);
			TreatmentDrug drug = newDrug(treatment, i, d, d.frequency().trim(), d.durationDays());
			fillDoses(drug, treatment.getStartedAt(), 0, 1);
			treatment.addDrug(drug);
		}
		return TreatmentResponse.of(treatments.save(treatment));
	}

	TreatmentResponse update(UUID id, UpdateRequest request) {
		access.requireVet(request.performedBy());
		validate(request.reason(), request.drugs(), true);
		Treatment treatment = treatments.findById(id)
				.orElseThrow(() -> new TreatmentNotFoundException("No existe el tratamiento."));
		Map<UUID, TreatmentDrug> existing = new HashMap<>();
		treatment.getDrugs().forEach(d -> existing.put(d.getId(), d));
		Set<UUID> kept = new HashSet<>();
		for (DrugRequest d : request.drugs()) {
			if (d.id() != null && !existing.containsKey(d.id())) {
				throw new TreatmentNotFoundException("No existe el medicamento.");
			}
			if (d.id() != null && !kept.add(d.id())) {
				throw new TreatmentInvalidException("Un medicamento está repetido.");
			}
		}
		treatment.update(clean(request.pathology()), request.reason().trim(), clean(request.priority()),
				request.endedOn(), clean(request.result()), clean(request.notes()));
		for (int i = 0; i < request.drugs().size(); i++) {
			DrugRequest d = request.drugs().get(i);
			if (d.id() == null) {
				TreatmentDrug drug = newDrug(treatment, i, d, d.frequency().trim(), d.durationDays());
				fillDoses(drug, treatment.getStartedAt(), 0, 1);
				treatment.addDrug(drug);
			} else {
				TreatmentDrug drug = existing.get(d.id());
				// Only a new frequency or duration changes the schedule; editing anything else
				// (notes, dose text, route) leaves every dose as it is (finding 024-01).
				boolean scheduleChanged = !drug.getFrequency().equals(d.frequency().trim())
						|| drug.getDurationDays() != d.durationDays();
				drug.edit(i, d.drug().trim(), clean(d.dose()), clean(d.route()), d.frequency().trim(),
						d.durationDays());
				if (scheduleChanged) {
					rebuildPending(drug, treatment.getStartedAt());
				}
			}
		}
		int position = request.drugs().size();
		for (TreatmentDrug drug : new ArrayList<>(treatment.getDrugs())) {
			if (drug.getId() != null && existing.containsKey(drug.getId()) && !kept.contains(drug.getId())) {
				if (drug.givenCount() == 0) {
					treatment.getDrugs().remove(drug);
				} else {
					drug.dropPendingDoses();
					drug.moveTo(position++);
				}
			}
		}
		return TreatmentResponse.of(treatments.save(treatment));
	}

	DoseResponse markGiven(UUID doseId, String performedBy) {
		String by = performedBy.trim();
		access.requireVet(by);
		TreatmentDose dose = doses.findById(doseId).orElseThrow(() -> new TreatmentNotFoundException("No existe la dosis."));
		if (dose.given()) {
			throw new DoseAlreadyGivenException();
		}
		LocalDateTime now = LocalDateTime.now(clock);
		TreatmentDrug drug = dose.getDrug();
		dose.give(now, by);
		animals.recordTreatment(drug.getTreatment().getCalfId(),
				drug.getDrug() + " · " + dose.getNumber() + "ª dosis de " + drug.getDoses().size(), now, by);
		return DoseResponse.of(dose);
	}

	ImportResponse importAll(ImportRequest request) {
		// Validate the whole payload before writing anything.
		for (ImportItem item : request.treatments()) {
			access.requireVet(item.performedBy());
			validate(item.reason(), item.drugs(), false);
		}
		LocalDateTime now = LocalDateTime.now(clock);
		LocalDateTime startOfToday = now.toLocalDate().atStartOfDay();
		Set<String> seen = new HashSet<>();
		int imported = 0;
		int skipped = 0;
		for (ImportItem item : request.treatments()) {
			String legacyId = clean(item.legacyId());
			boolean duplicate = legacyId != null && (!seen.add(legacyId) || treatments.existsByLegacyId(legacyId));
			if (duplicate || animals.findById(item.calfId()).isEmpty()) {
				skipped++;
				continue;
			}
			String by = item.performedBy().trim();
			Treatment treatment = new Treatment(item.calfId(), item.area(), clean(item.pathology()),
					item.reason().trim(), clean(item.priority()), clean(item.protocolId()), item.startedAt(),
					item.endedOn(), clean(item.result()), clean(item.notes()), by, legacyId, now);
			Integer endedDays = item.endedOn() == null ? null
					: (int) Math.max(1, ChronoUnit.DAYS.between(item.startedAt().toLocalDate(), item.endedOn()));
			for (int i = 0; i < item.drugs().size(); i++) {
				DrugRequest d = item.drugs().get(i);
				int days = endedDays != null ? endedDays
						: d.durationDays() != null && d.durationDays() >= 1 ? d.durationDays() : 1;
				String frequency = d.frequency() == null ? "" : d.frequency().trim();
				TreatmentDrug drug = newDrug(treatment, i, d, frequency, days);
				fillDoses(drug, item.startedAt(), 0, 1);
				// What was due before today was already applied in the browser: do not flood the to-do.
				drug.getDoses().stream().filter(dose -> dose.getDueAt().isBefore(startOfToday))
						.forEach(dose -> dose.give(dose.getDueAt(), by));
				treatment.addDrug(drug);
			}
			treatments.save(treatment);
			imported++;
		}
		return new ImportResponse(imported, skipped);
	}

	// --- Reads --------------------------------------------------------------------------------

	@Transactional(readOnly = true)
	List<TreatmentResponse> ofCalf(UUID calfId) {
		return treatments.findByCalfIdOrderByStartedAtAscCreatedAtAsc(calfId).stream().map(TreatmentResponse::of)
				.toList();
	}

	@Transactional(readOnly = true)
	List<TreatmentResponse> ofArea(Area area) {
		return treatments.findByAreaOrderByStartedAtAscCreatedAtAsc(area).stream().map(TreatmentResponse::of).toList();
	}

	/** Doses due up to the end of today, not given, of active treatments of calves currently in {@code area}. */
	@Transactional(readOnly = true)
	List<TodayItem> today(Area area) {
		LocalDateTime startOfToday = LocalDateTime.now(clock).toLocalDate().atStartOfDay();
		LocalDateTime startOfTomorrow = startOfToday.plusDays(1);
		Map<UUID, Optional<CalfSummary>> calves = new HashMap<>();
		List<TodayItem> items = new ArrayList<>();
		for (TreatmentDose dose : doses.findPendingDueBefore(startOfTomorrow)) {
			TreatmentDrug drug = dose.getDrug();
			Treatment treatment = drug.getTreatment();
			if (treatment.cured() || (treatment.getEndedOn() != null
					&& dose.getDueAt().toLocalDate().isAfter(treatment.getEndedOn()))) {
				continue;
			}
			Optional<CalfSummary> calf = calves.computeIfAbsent(treatment.getCalfId(), animals::findById);
			if (calf.isEmpty() || areaOf(calf.get().status()) != area) {
				continue;
			}
			CalfSummary c = calf.get();
			items.add(new TodayItem(dose.getId(), treatment.getId(), c.id(), c.caravana(), c.senasaId(),
					treatment.getPathology(), treatment.getReason(), drug.getDrug(), drug.getDose(), drug.getRoute(),
					dose.getNumber(), drug.getDoses().size(), dose.getDueAt(), dose.getDueAt().isBefore(startOfToday)));
		}
		items.sort(Comparator.comparing(TodayItem::overdue).reversed().thenComparing(TodayItem::dueAt)
				.thenComparing(TodayItem::number));
		return items;
	}

	// --- Helpers ------------------------------------------------------------------------------

	private static Area areaOf(CalfStatus status) {
		return switch (status) {
			case EN_PREPARTO -> Area.PREPARTO;
			case EN_GUACHERA -> Area.GUACHERA;
			case EN_RECRIA -> Area.RECRIA;
			default -> null;
		};
	}

	private void requireCalf(UUID calfId) {
		if (animals.findById(calfId).isEmpty()) {
			throw new TreatmentNotFoundException("No existe el ternero.");
		}
	}

	/** Reason, drugs, and, when {@code strict}, each frequency and duration (import keeps legacy text). */
	private static void validate(String reason, List<DrugRequest> drugs, boolean strict) {
		if (reason == null || reason.isBlank()) {
			throw new TreatmentInvalidException("Indicá el motivo del tratamiento.");
		}
		if (drugs == null || drugs.isEmpty()) {
			throw new TreatmentInvalidException("Agregá al menos un medicamento.");
		}
		for (DrugRequest d : drugs) {
			if (d == null || d.drug() == null || d.drug().isBlank()) {
				throw new TreatmentInvalidException("Indicá el nombre del medicamento.");
			}
			if (strict) {
				if (DoseSchedule.parse(d.frequency()).isEmpty()) {
					throw new TreatmentInvalidException("La frecuencia no es válida.");
				}
				if (d.durationDays() == null || d.durationDays() < 1) {
					throw new TreatmentInvalidException("La duración debe ser de al menos 1 día.");
				}
			}
		}
	}

	private TreatmentDrug newDrug(Treatment treatment, int position, DrugRequest d, String frequency, int durationDays) {
		return new TreatmentDrug(treatment, position, d.drug().trim(), clean(d.dose()), clean(d.route()), frequency,
				durationDays);
	}

	/** Adds the doses of the schedule from index {@code skip}, numbered from {@code firstNumber}. */
	private void fillDoses(TreatmentDrug drug, LocalDateTime start, int skip, int firstNumber) {
		Frequency frequency = DoseSchedule.parse(drug.getFrequency()).orElse(null);
		List<LocalDateTime> due = DoseSchedule.build(start, frequency, drug.getDurationDays());
		for (int k = skip; k < due.size(); k++) {
			drug.addDose(firstNumber + (k - skip), due.get(k));
		}
	}

	/** Given doses stay; the pending ones are rebuilt and the numbering continues. */
	private void rebuildPending(TreatmentDrug drug, LocalDateTime start) {
		int given = (int) drug.givenCount();
		int next = drug.lastGivenNumber() + 1;
		drug.dropPendingDoses();
		fillDoses(drug, start, given, next);
	}

	private static String clean(String text) {
		if (text == null || text.isBlank()) {
			return null;
		}
		return text.trim();
	}
}
