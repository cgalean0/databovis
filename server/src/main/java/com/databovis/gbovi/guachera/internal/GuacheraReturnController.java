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

import com.databovis.gbovi.guachera.internal.GuacheraReturnService.ReturnResponse;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/** Calves recría rejected, back in guachera with their reason (spec 024 S5). */
@RestController
@RequestMapping("/api/v1/guachera/returns")
@Tag(name = "Guachera", description = "Guachera area: calves rejected by recría")
class GuacheraReturnController extends GuacheraPenExceptions.Handler {

	record ResolveRequest(
			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	private final GuacheraReturnService service;

	GuacheraReturnController(GuacheraReturnService service, Clock clock) {
		super(clock);
		this.service = service;
	}

	@GetMapping
	List<ReturnResponse> pending() {
		return service.pending();
	}

	@PostMapping("/{id}/resolve")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void resolve(@PathVariable UUID id, @Valid @RequestBody ResolveRequest request) {
		service.resolve(id, request.performedBy());
	}
}
