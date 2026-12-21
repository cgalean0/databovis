package com.databovis.gbovi.guachera.internal;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.databovis.gbovi.guachera.internal.GuacheraMilkDtos.DelayRequest;
import com.databovis.gbovi.guachera.internal.GuacheraMilkDtos.DelayResponse;
import com.databovis.gbovi.guachera.internal.GuacheraMilkDtos.MilkRecordRequest;
import com.databovis.gbovi.guachera.internal.GuacheraMilkDtos.MilkRecordResponse;

import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;

/** Feeding delays per calf and daily milk records (spec 024 S9), written by the guachera vet. */
@RestController
@RequestMapping("/api/v1/guachera")
@Tag(name = "Guachera", description = "Guachera area: feeding delays and milk records")
class GuacheraFeedingController extends GuacheraPenExceptions.Handler {

	private final GuacheraFeedingService service;

	GuacheraFeedingController(GuacheraFeedingService service, Clock clock) {
		super(clock);
		this.service = service;
	}

	@GetMapping("/feeding-delays")
	List<DelayResponse> delays() {
		return service.listDelays();
	}

	@PutMapping("/feeding-delays/{calfId}")
	DelayResponse setDelay(@PathVariable UUID calfId, @Valid @RequestBody DelayRequest request) {
		return service.setDelay(calfId, request.weeks(), request.performedBy());
	}

	@GetMapping("/milk-records")
	List<MilkRecordResponse> milkRecords(@RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
		return service.listMilkRecords(date);
	}

	@PutMapping("/milk-records/{date}/{toma}")
	MilkRecordResponse recordMilk(@PathVariable @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
			@PathVariable Toma toma, @Valid @RequestBody MilkRecordRequest request) {
		return service.recordMilk(date, toma, request);
	}
}
