package com.databovis.gbovi.recria.internal;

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
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.dtos.DeathRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.AdmissionRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.DietChangeResponse;
import com.databovis.gbovi.recria.internal.RecriaDtos.DietRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.DietResponse;
import com.databovis.gbovi.recria.internal.RecriaDtos.MoveRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.PenDietRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.PenMoveResponse;
import com.databovis.gbovi.recria.internal.RecriaDtos.PenResponse;
import com.databovis.gbovi.recria.internal.RecriaDtos.ReadingRequest;
import com.databovis.gbovi.recria.internal.RecriaDtos.ReadingResponse;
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

	private final PenService penService;

	private final RecriaArrivals arrivals;

	private final RecriaReceiveService receiving;

	RecriaController(RecriaService service, PenService penService, RecriaArrivals arrivals,
			RecriaReceiveService receiving) {
		this.receiving = receiving;
		this.penService = penService;
		this.service = service;
		this.arrivals = arrivals;
	}

	@GetMapping("/ready-to-admit")
	List<CalfSummary> readyToAdmit() {
		return service.readyToAdmit();
	}

	/** Spec 024 S5: calves ready for recría, by the transfer group they came in. */
	@GetMapping("/arrivals")
	List<RecriaReceiveService.ArrivalGroup> arrivals() {
		return receiving.groups();
	}

	/** Spec 024 S5: accept calves into a pen and reject others, each with its reason. */
	@PostMapping("/arrivals/receive")
	RecriaReceiveService.ReceiveResult receive(@Valid @RequestBody RecriaDtos.ReceiveRequest request) {
		List<RecriaReceiveService.Rejection> rejected = request.rejected() == null ? List.of()
				: request.rejected().stream()
						.map(r -> new RecriaReceiveService.Rejection(r.calfId(), r.reason())).toList();
		return receiving.receive(request.penId(), request.accepted(), rejected, request.performedBy());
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
		return service.admit(id, request.penId(), request.performedBy());
	}

	@PostMapping("/calves/{id}/pen")
	RecriaCalfResponse move(@PathVariable UUID id, @Valid @RequestBody MoveRequest request) {
		return service.move(id, request.penId(), request.performedBy());
	}

	@GetMapping("/calves/{id}/pen-moves")
	List<PenMoveResponse> penMoves(@PathVariable UUID id) {
		return penService.movesOf(id);
	}

	@GetMapping("/pens")
	List<PenResponse> pens() {
		return penService.listPens();
	}

	@GetMapping("/diets")
	List<DietResponse> diets() {
		return penService.listDiets();
	}

	@PostMapping("/diets")
	@ResponseStatus(HttpStatus.CREATED)
	DietResponse createDiet(@Valid @RequestBody DietRequest request) {
		return penService.createDiet(request);
	}

	@PutMapping("/pens/{penId}/diet")
	PenResponse assignDiet(@PathVariable UUID penId, @Valid @RequestBody PenDietRequest request) {
		return penService.assignDiet(penId, request);
	}

	@GetMapping("/pens/{penId}/diet-changes")
	List<DietChangeResponse> dietChanges(@PathVariable UUID penId) {
		return penService.dietChanges(penId);
	}

	@PostMapping("/pens/{penId}/readings")
	@ResponseStatus(HttpStatus.CREATED)
	ReadingResponse addReading(@PathVariable UUID penId, @Valid @RequestBody ReadingRequest request) {
		return penService.addReading(penId, request);
	}

	@GetMapping("/pens/{penId}/readings")
	List<ReadingResponse> readings(@PathVariable UUID penId) {
		return penService.readings(penId);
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
