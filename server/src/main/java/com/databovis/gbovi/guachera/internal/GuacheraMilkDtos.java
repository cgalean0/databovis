package com.databovis.gbovi.guachera.internal;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonFormat;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/** Request and response bodies of the feeding delays and milk records (spec 024 S9). */
final class GuacheraMilkDtos {

	private GuacheraMilkDtos() {
	}

	/** Range and presence of the numbers are checked by the service, so the messages come out in a fixed order. */
	record DelayRequest(Integer weeks,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	record DelayResponse(UUID calfId, int weeks) {
	}

	record MilkRecordRequest(BigDecimal temperature,

			@JsonFormat(pattern = "HH:mm")
			LocalTime time,

			BigDecimal brix,

			@NotBlank(message = "El usuario que registra es obligatorio.")
			@Email(message = "El usuario debe ser un email.")
			String performedBy) {
	}

	record MilkRecordResponse(LocalDate date, Toma toma, BigDecimal temperature,
			@JsonFormat(pattern = "HH:mm") LocalTime time, BigDecimal brix, String recordedBy,
			LocalDateTime recordedAt) {
	}
}
