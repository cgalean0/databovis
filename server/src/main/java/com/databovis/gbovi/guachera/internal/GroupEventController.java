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

import com.databovis.gbovi.guachera.internal.GroupEventDtos.GroupEventRequest;
import com.databovis.gbovi.guachera.internal.GroupEventDtos.GroupEventResponse;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/** Group events over guachera calves (spec 024 S4): vacunar, deslechar, egresar. */
@RestController
@RequestMapping("/api/v1/guachera")
@Tag(name = "Guachera", description = "Guachera area: group events")
class GroupEventController extends GuacheraPenExceptions.Handler {

	private final GroupEventService service;

	GroupEventController(GroupEventService service, Clock clock) {
		super(clock);
		this.service = service;
	}

	@PostMapping("/group-events")
	@ResponseStatus(HttpStatus.CREATED)
	GroupEventResponse apply(@Valid @RequestBody GroupEventRequest request) {
		return service.apply(request);
	}

	@GetMapping("/group-events")
	List<GroupEventResponse> list() {
		return service.list();
	}

	@GetMapping("/calves/{id}/group-events")
	List<GroupEventResponse> ofCalf(@PathVariable UUID id) {
		return service.ofCalf(id);
	}
}
