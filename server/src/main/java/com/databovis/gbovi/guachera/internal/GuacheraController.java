package com.databovis.gbovi.guachera.internal;

import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.animals.dtos.AdmissionRequest;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.animals.dtos.ExitRequest;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/** Guachera use cases (feature 020). Same JSON contract as {@code /api/v1/calves}. */
@RestController
@RequestMapping("/api/v1/guachera")
@Tag(name = "Guachera", description = "Guachera area: admission, list, exit and death")
class GuacheraController {

	private final GuacheraService service;

	private final ArrivalsLog arrivals;

	GuacheraController(GuacheraService service, ArrivalsLog arrivals) {
		this.service = service;
		this.arrivals = arrivals;
	}

	@GetMapping("/ready-to-admit")
	List<CalfSummary> readyToAdmit() {
		return service.readyToAdmit();
	}

	@GetMapping("/arrivals/count")
	long arrivalsCount() {
		return arrivals.count();
	}

	@GetMapping("/calves")
	List<CalfSummary> list() {
		return service.inGuachera();
	}

	@PostMapping("/calves/{id}/admission")
	CalfResponse admit(@PathVariable UUID id, @Valid @RequestBody AdmissionRequest request) {
		return service.admit(id, request);
	}

	@PostMapping("/calves/{id}/exit")
	CalfResponse exit(@PathVariable UUID id, @Valid @RequestBody ExitRequest request) {
		return service.exit(id, request);
	}

	@PostMapping("/calves/{id}/death")
	CalfResponse die(@PathVariable UUID id, @Valid @RequestBody DeathRequest request) {
		return service.die(id, request);
	}
}
