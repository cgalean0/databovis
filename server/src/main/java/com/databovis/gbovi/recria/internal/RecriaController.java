package com.databovis.gbovi.recria.internal;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.AdmissionRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.ExitRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.RecriaCalfResponse;
import com.databovis.gbovi.recria.internal.RecriaDtos.WeighingRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.WeighingResponse;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/** Recría routes (feature 020, E4). */
@RestController
@RequestMapping("/api/v1/recria")
@Tag(name = "Recría", description = "Recría area: admission, weighings, exit and death")
class RecriaController {

	private final RecriaService service;

	private final RecriaArrivals arrivals;

	RecriaController(RecriaService service, RecriaArrivals arrivals) {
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
	List<RecriaCalfResponse> list() {
		return service.inRecria();
	}

	@PostMapping("/calves/{id}/admission")
	CalfResponse admit(@PathVariable UUID id, @Valid @RequestBody AdmissionRequest request) {
		return service.admit(id, request.performedBy());
	}

	@PostMapping("/calves/{id}/weighings")
	@ResponseStatus(HttpStatus.CREATED)
	WeighingResponse weigh(@PathVariable UUID id, @Valid @RequestBody WeighingRequest request) {
		return service.weigh(id, request);
	}

	@GetMapping("/calves/{id}/weighings")
	List<WeighingResponse> weighings(@PathVariable UUID id) {
		return service.history(id);
	}

	@PostMapping("/calves/{id}/death")
	CalfResponse die(@PathVariable UUID id, @Valid @RequestBody DeathRequest request) {
		return service.die(id, request);
	}

	@PostMapping("/calves/{id}/exit")
	CalfResponse exit(@PathVariable UUID id, @Valid @RequestBody ExitRequest request) {
		return service.exit(id, request.destination(), request.performedBy());
	}
}
