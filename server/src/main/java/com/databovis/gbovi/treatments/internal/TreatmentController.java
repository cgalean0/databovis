package com.databovis.gbovi.treatments.internal;

import java.time.Clock;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.databovis.gbovi.treatments.internal.TreatmentDtos.CreateRequest;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.DoseResponse;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.GivenRequest;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.ImportRequest;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.ImportResponse;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.TodayItem;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.TreatmentResponse;
import com.databovis.gbovi.treatments.internal.TreatmentDtos.UpdateRequest;
import com.databovis.gbovi.treatments.internal.TreatmentExceptions.TreatmentInvalidException;
import com.databovis.gbovi.users.Area;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/** Treatments, dose schedule and the vet's daily to-do (spec 024 S8). */
@RestController
@RequestMapping("/api/v1/treatments")
@Tag(name = "Treatments", description = "Treatments with their dose schedule and the daily to-do")
class TreatmentController extends TreatmentExceptions.Handler {

	private final TreatmentService service;

	TreatmentController(TreatmentService service, Clock clock) {
		super(clock);
		this.service = service;
	}

	@GetMapping
	List<TreatmentResponse> list(@RequestParam(required = false) UUID calfId,
			@RequestParam(required = false) Area area) {
		if (calfId != null) {
			return service.ofCalf(calfId);
		}
		if (area != null) {
			return service.ofArea(area);
		}
		throw new TreatmentInvalidException("Indicá calfId o area.");
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	TreatmentResponse create(@Valid @RequestBody CreateRequest request) {
		return service.create(request);
	}

	@PutMapping("/{id}")
	TreatmentResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateRequest request) {
		return service.update(id, request);
	}

	@GetMapping("/today")
	List<TodayItem> today(@RequestParam Area area) {
		return service.today(area);
	}

	@PostMapping("/doses/{doseId}/given")
	DoseResponse given(@PathVariable UUID doseId, @Valid @RequestBody GivenRequest request) {
		return service.markGiven(doseId, request.performedBy());
	}

	@PostMapping("/import")
	ImportResponse importAll(@Valid @RequestBody ImportRequest request) {
		return service.importAll(request);
	}
}
