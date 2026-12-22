package com.databovis.gbovi.guachera.internal;

import java.time.Clock;
import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.databovis.gbovi.guachera.internal.GuacheraImmunityDtos.ImmunityRequest;
import com.databovis.gbovi.guachera.internal.GuacheraImmunityDtos.ImmunityResponse;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/** Immunity records per calf (feature 027), written by the guachera vet. */
@RestController
@RequestMapping("/api/v1/guachera/immunity")
@Tag(name = "Guachera", description = "Guachera area: passive immunity records")
class GuacheraImmunityController extends GuacheraPenExceptions.Handler {

	private final GuacheraImmunityService service;

	GuacheraImmunityController(GuacheraImmunityService service, Clock clock) {
		super(clock);
		this.service = service;
	}

	@GetMapping
	List<ImmunityResponse> list() {
		return service.list();
	}

	@PutMapping("/{calfId}")
	ImmunityResponse record(@PathVariable UUID calfId, @Valid @RequestBody ImmunityRequest request) {
		return service.record(calfId, request);
	}
}
