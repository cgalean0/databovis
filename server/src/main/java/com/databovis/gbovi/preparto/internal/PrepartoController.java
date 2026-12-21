package com.databovis.gbovi.preparto.internal;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.animals.dtos.CalfRequest;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.dtos.CalfUpdateRequest;
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.animals.dtos.ReadyRequest;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/** Pre-parto use cases (feature 020). Same JSON contract as {@code /api/v1/calves}. */
@RestController
@RequestMapping("/api/v1/preparto/calves")
@Tag(name = "Preparto", description = "Pre-parto area: register, edit, list, mark ready and death")
class PrepartoController {

	private final PrepartoService service;

	PrepartoController(PrepartoService service) {
		this.service = service;
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	CalfResponse register(@Valid @RequestBody CalfRequest request) {
		return service.register(request);
	}

	/** Feature 025: the partero corrects the record of a calf still in preparto. */
	@PutMapping("/{id}")
	CalfResponse update(@PathVariable UUID id, @Valid @RequestBody CalfUpdateRequest request) {
		return service.update(id, request);
	}

	@GetMapping
	List<CalfSummary> list() {
		return service.inPreparto();
	}

	@PostMapping("/{id}/ready")
	CalfResponse markReady(@PathVariable UUID id, @Valid @RequestBody ReadyRequest request) {
		return service.markReady(id, request);
	}

	@PostMapping("/{id}/death")
	CalfResponse die(@PathVariable UUID id, @Valid @RequestBody DeathRequest request) {
		return service.die(id, request);
	}
}
