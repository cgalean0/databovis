package com.databovis.gbovi.guachera.internal;

import java.time.Clock;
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

import com.databovis.gbovi.guachera.internal.GuacheraPenDtos.AssignManyRequest;
import com.databovis.gbovi.guachera.internal.GuacheraPenDtos.AssignPenRequest;
import com.databovis.gbovi.guachera.internal.GuacheraPenDtos.PenMoveResponse;
import com.databovis.gbovi.guachera.internal.GuacheraPenDtos.PenRequest;
import com.databovis.gbovi.guachera.internal.GuacheraPenDtos.PenResponse;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/** Guachera pens (spec 024): created by the vet, 12 animals at most, with the move log. */
@RestController
@RequestMapping("/api/v1/guachera")
@Tag(name = "Guachera", description = "Guachera area: pens and pen moves")
class GuacheraPenController extends GuacheraPenExceptions.Handler {

	private final GuacheraPenService service;

	GuacheraPenController(GuacheraPenService service, Clock clock) {
		super(clock);
		this.service = service;
	}

	@GetMapping("/pens")
	List<PenResponse> pens() {
		return service.list();
	}

	@PostMapping("/pens")
	@ResponseStatus(HttpStatus.CREATED)
	PenResponse create(@Valid @RequestBody PenRequest request) {
		return service.create(request);
	}

	@PostMapping("/calves/{id}/pen")
	PenResponse assign(@PathVariable UUID id, @Valid @RequestBody AssignPenRequest request) {
		return service.assign(id, request.penId(), request.performedBy());
	}

	@PostMapping("/pens/{id}/calves")
	PenResponse assignMany(@PathVariable UUID id, @Valid @RequestBody AssignManyRequest request) {
		return service.assignMany(id, request.calfIds(), request.performedBy());
	}

	@GetMapping("/calves/{id}/pen-moves")
	List<PenMoveResponse> moves(@PathVariable UUID id) {
		return service.moves(id);
	}
}
