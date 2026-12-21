package com.databovis.gbovi.alerts.internal;

import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.databovis.gbovi.alerts.internal.AlertDtos.AlertResponse;
import com.databovis.gbovi.alerts.internal.AlertDtos.CloseRequest;
import com.databovis.gbovi.alerts.internal.AlertDtos.CreateRequest;
import com.databovis.gbovi.alerts.internal.AlertDtos.OpenCount;
import com.databovis.gbovi.alerts.internal.AlertDtos.SeenRequest;
import com.databovis.gbovi.users.Area;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/** Sick-calf alert routes (feature 022). */
@RestController
@RequestMapping("/api/v1/alerts")
@Tag(name = "Alertas", description = "Sick-calf alerts raised by field staff and handled by the vet")
class AlertController {

	private final AlertService service;

	AlertController(AlertService service) {
		this.service = service;
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	AlertResponse create(@Valid @RequestBody CreateRequest request) {
		return service.create(request);
	}

	@GetMapping
	List<AlertResponse> list(@RequestParam(required = false) Area area,
			@RequestParam(defaultValue = "false") boolean open, @RequestParam(required = false) String reportedBy) {
		return service.list(area, open, reportedBy);
	}

	@GetMapping("/count")
	OpenCount count(@RequestParam(required = false) Area area) {
		return service.count(area);
	}

	@PostMapping("/{id}/seen")
	AlertResponse seen(@PathVariable UUID id, @Valid @RequestBody SeenRequest request) {
		return service.markSeen(id, request.performedBy());
	}

	@PostMapping("/{id}/close")
	AlertResponse close(@PathVariable UUID id, @Valid @RequestBody CloseRequest request) {
		return service.close(id, request);
	}
}
