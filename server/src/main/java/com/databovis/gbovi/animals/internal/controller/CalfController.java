package com.databovis.gbovi.animals.internal.controller;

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

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.animals.dtos.AdmissionRequest;
import com.databovis.gbovi.animals.dtos.CalfEventResponse;
import com.databovis.gbovi.animals.dtos.CalfRequest;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.animals.dtos.ExitRequest;
import com.databovis.gbovi.animals.dtos.IdentificationRequest;
import com.databovis.gbovi.animals.dtos.ReadyRequest;
import com.databovis.gbovi.animals.internal.service.CalfService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/**
 * HTTP contract of the feature (spec 001). It only translates the request to a
 * {@link CalfService} call: the state machine and the time rules live in the
 * service, and the error bodies are produced by {@code AnimalsExceptionHandler}.
 */
@RestController
@RequestMapping("/api/v1/calves")
@Tag(name = "Calves", description = "Calves, their state machine and the demo walkthrough transitions")
public class CalfController {

	private final CalfService calfService;

	public CalfController(CalfService calfService) {
		this.calfService = calfService;
	}

	@Operation(summary = "Register a calf",
			description = "Creates the calf in Pre-parto with its initial clinical evaluation, the treatments and the CREATED event.")
	@ApiResponses({
			@ApiResponse(responseCode = "201", description = "Calf registered in Pre-parto"),
			@ApiResponse(responseCode = "400", description = "Invalid body"),
			@ApiResponse(responseCode = "409", description = "SENASA already used by an active calf") })
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public CalfResponse register(@Valid @RequestBody CalfRequest request) {
		return calfService.register(request);
	}

	@Operation(summary = "List calves",
			description = "Optionally filtered by state and by a partial SENASA. Oldest birth first.")
	@ApiResponses(@ApiResponse(responseCode = "200", description = "Matching calves"))
	@GetMapping
	public List<CalfSummary> list(@RequestParam(required = false) CalfStatus status,
			@RequestParam(required = false) String q) {
		return calfService.list(status, q);
	}

	@Operation(summary = "Calves ready to move to Guachera",
			description = "Calves in Pre-parto that the partero marked ready, oldest birth first.")
	@ApiResponses(@ApiResponse(responseCode = "200", description = "Calves ready for transfer"))
	@GetMapping("/ready-for-transfer")
	public List<CalfSummary> readyForTransfer() {
		return calfService.readyForTransfer();
	}

	@Operation(summary = "Get a calf",
			description = "Full read model, including the computed age in hours and both readiness windows.")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Calf found"),
			@ApiResponse(responseCode = "404", description = "No calf with that id") })
	@GetMapping("/{id}")
	public CalfResponse getById(@PathVariable UUID id) {
		return calfService.getById(id);
	}

	@Operation(summary = "Get the timeline",
			description = "Append-only events of the calf, in chronological order.")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Timeline of the calf"),
			@ApiResponse(responseCode = "404", description = "No calf with that id") })
	@GetMapping("/{id}/events")
	public List<CalfEventResponse> events(@PathVariable UUID id) {
		return calfService.events(id);
	}

	@Operation(summary = "Admit the calf into Guachera",
			description = "Pre-parto to Guachera. The SENASA in the body must match the calf's.")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Calf admitted in Guachera"),
			@ApiResponse(responseCode = "400", description = "Invalid body"),
			@ApiResponse(responseCode = "404", description = "No calf with that id"),
			@ApiResponse(responseCode = "409", description = "The calf is not in Pre-parto or is in a terminal state"),
			@ApiResponse(responseCode = "422", description = "The SENASA does not match the calf's") })
	@PostMapping("/{id}/admission")
	public CalfResponse admit(@PathVariable UUID id, @Valid @RequestBody AdmissionRequest request) {
		return calfService.admit(id, request);
	}

	@Operation(summary = "Mark a calf as ready for transfer",
			description = "Pre-parto only and idempotent: marking an already ready calf does not duplicate the READY_MARKED event.")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Calf marked ready"),
			@ApiResponse(responseCode = "400", description = "Invalid body"),
			@ApiResponse(responseCode = "404", description = "No calf with that id"),
			@ApiResponse(responseCode = "409", description = "The calf is not in Pre-parto or is in a terminal state") })
	@PostMapping("/{id}/ready")
	public CalfResponse markReady(@PathVariable UUID id, @Valid @RequestBody ReadyRequest request) {
		return calfService.markReady(id, request);
	}

	@Operation(summary = "Register the death",
			description = "Pre-parto or Guachera to Muerto, with date and cause.")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Calf registered as dead"),
			@ApiResponse(responseCode = "400", description = "Invalid body or date out of range"),
			@ApiResponse(responseCode = "404", description = "No calf with that id"),
			@ApiResponse(responseCode = "409", description = "The calf is not in a state that admits death") })
	@PostMapping("/{id}/death")
	public CalfResponse die(@PathVariable UUID id, @Valid @RequestBody DeathRequest request) {
		return calfService.die(id, request);
	}

	@Operation(summary = "Exit to transition",
			description = "Guachera to Egresado a transición once the 56 day window has elapsed. The date is optional: it defaults to now.")
	@ApiResponses({
			@ApiResponse(responseCode = "200", description = "Calf moved to transition"),
			@ApiResponse(responseCode = "400", description = "Invalid body or date out of range"),
			@ApiResponse(responseCode = "404", description = "No calf with that id"),
			@ApiResponse(responseCode = "409", description = "The calf is not in Guachera or has not completed 56 days") })
	@PostMapping("/{id}/exit")
	public CalfResponse exit(@PathVariable UUID id, @Valid @RequestBody ExitRequest request) {
		return calfService.exit(id, request);
	}

	@Operation(summary = "Replace a lost caravana or botón",
			description = "Spec 024 S7: new caravana and/or botón (SENASA number) on the same calf; the history stays and the change is recorded on the timeline.")
	@ApiResponses({ @ApiResponse(responseCode = "200", description = "Identification changed"),
			@ApiResponse(responseCode = "400", description = "Invalid format or nothing changed"),
			@ApiResponse(responseCode = "409", description = "Another active calf has that SENASA, or the calf is terminal") })
	@PostMapping("/{id}/identification")
	public CalfResponse changeIdentification(@PathVariable UUID id, @Valid @RequestBody IdentificationRequest request) {
		return calfService.changeIdentification(id, request);
	}
}
