package com.databovis.gbovi.treatments.internal;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;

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
import com.databovis.gbovi.treatments.internal.TreatmentDtos.DrugRequest;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.ImportItem;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.ImportRequest;
import com.databovis.gbovi.users.Area;

/**
 * Guachera treatments of the reproducible dataset (profile {@code seed}), so the
 * health cost has doses to value. It runs after the animals and Recría parts and
 * goes through the treatments import, so the rules are the API's and every dose
 * due before today is given at its due time.
 *
 * <ul>
 *   <li>Four calves in ten that passed through Guachera get a treatment from one
 *       of four protocols (pneumonia, diarrhoea, coccidiosis, prevention); one in
 *       five of those gets a second one two weeks later.</li>
 *   <li>A treatment starts 3 to 32 days after the admission and only while the
 *       calf is still in Guachera, so every dose is a Guachera cost.</li>
 *   <li>Dead calves are left out: their death date is not on the animals port,
 *       and a dose after the death would be wrong.</li>
 * </ul>
 *
 * <p>The drug names are the ones the cost settings know (spec 025). Deterministic
 * and relative to the injected {@link Clock}; it does nothing when treatments
 * already exist.
 */
@Component
@Profile("seed")
@ConditionalOnProperty(name = "app.dataset.seed", havingValue = "true")
@Order(300)
class TreatmentDatasetSeeder implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(TreatmentDatasetSeeder.class);

	private static final String VET = "veterinario@campo.com";

	private static final LocalTime MORNING = LocalTime.of(9, 0);

	private record Protocol(String pathology, List<DrugRequest> drugs, int days) {
	}

	private static final List<Protocol> PROTOCOLS = List.of(
			new Protocol("Neumonía", List.of(drug("Florfenicol", "2 ml / 15 kg", "IM", "c/48h", 5),
					drug("Flunixin", "2 ml / 45 kg", "IM", "c/24h", 3)), 5),
			new Protocol("Diarrea", List.of(drug("Oxitetraciclina", "1 ml / 10 kg", "IM", "c/24h", 3),
					drug("Electrolitos", "1 dosis", "Oral", "c/24h", 3)), 3),
			new Protocol("Coccidiosis", List.of(drug("Toltrazuril", "1 ml / 2,5 kg", "Oral", DoseSchedule.SINGLE, 1)), 1),
			new Protocol("Prevención", List.of(drug("Vacuna clostridial", "5 ml", "SC", DoseSchedule.SINGLE, 1),
					drug("Ivermectina", "1 ml / 50 kg", "SC", DoseSchedule.SINGLE, 1)), 1));

	private final AnimalsPort animals;

	private final TreatmentRepository treatments;

	private final TreatmentService service;

	private final Clock clock;

	TreatmentDatasetSeeder(AnimalsPort animals, TreatmentRepository treatments, TreatmentService service, Clock clock) {
		this.animals = animals;
		this.treatments = treatments;
		this.service = service;
		this.clock = clock;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		if (treatments.count() > 0) {
			return;
		}
		LocalDateTime now = LocalDateTime.now(clock);
		List<CalfSummary> calves = Stream.of(CalfStatus.EN_GUACHERA, CalfStatus.EGRESADO_TRANSICION,
				CalfStatus.EN_RECRIA, CalfStatus.EGRESADO_RECRIA)
				.flatMap(status -> animals.list(status, null).stream())
				.filter(calf -> calf.admittedAt() != null)
				.sorted(Comparator.comparing(CalfSummary::birthDateTime).thenComparing(CalfSummary::senasaId))
				.toList();
		List<ImportItem> items = new ArrayList<>();
		for (int i = 0; i < calves.size(); i++) {
			if (i % 10 >= 4) {
				continue;
			}
			CalfSummary calf = calves.get(i);
			LocalDateTime leaves = calf.exitedAt() == null ? now : calf.exitedAt();
			LocalDateTime start = calf.admittedAt().plusDays(3 + i % 30).with(MORNING);
			add(items, calf, PROTOCOLS.get(i % PROTOCOLS.size()), start, leaves, now, "seed-" + i + "-1");
			if (i % 5 == 0) {
				add(items, calf, PROTOCOLS.get((i / 5 + 1) % PROTOCOLS.size()), start.plusDays(14), leaves, now,
						"seed-" + i + "-2");
			}
		}
		var result = service.importAll(new ImportRequest(items));
		log.info("Seeded {} Guachera treatments ({} skipped)", result.imported(), result.skipped());
	}

	/** Only when the whole treatment fits in the Guachera stay; closed when it already ended. */
	private static void add(List<ImportItem> items, CalfSummary calf, Protocol protocol, LocalDateTime start,
			LocalDateTime leaves, LocalDateTime now, String legacyId) {
		LocalDateTime ends = start.plusDays(protocol.days());
		if (!ends.isBefore(leaves) && leaves.isBefore(now)) {
			return;
		}
		if (!start.isBefore(leaves)) {
			return;
		}
		boolean ended = ends.isBefore(now);
		items.add(new ImportItem(calf.id(), Area.GUACHERA, protocol.pathology(), protocol.pathology(), null, null,
				start, null, protocol.drugs(), VET, legacyId, ended ? "Alta clínica" : null,
				ended ? ends.toLocalDate() : null));
	}

	private static DrugRequest drug(String name, String dose, String route, String frequency, int days) {
		return new DrugRequest(null, name, dose, route, frequency, days);
	}
}
