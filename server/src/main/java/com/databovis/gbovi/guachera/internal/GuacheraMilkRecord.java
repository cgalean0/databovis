package com.databovis.gbovi.guachera.internal;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** The milk temperature, time and Brix of one toma of one day (spec 024 S9). */
@Entity
@Table(name = "guachera_milk_record",
		uniqueConstraints = @UniqueConstraint(name = "uq_guachera_milk_record", columnNames = { "record_date", "toma" }))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class GuacheraMilkRecord {

	@Id
	private UUID id;

	@Column(name = "record_date", nullable = false)
	private LocalDate date;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 10)
	private Toma toma;

	@Column(nullable = false, precision = 4, scale = 1)
	private BigDecimal temperature;

	@Column(name = "record_time", nullable = false)
	private LocalTime time;

	@Column(nullable = false, precision = 4, scale = 1)
	private BigDecimal brix;

	@Column(name = "recorded_by", nullable = false)
	private String recordedBy;

	@Column(name = "recorded_at", nullable = false)
	private LocalDateTime recordedAt;

	GuacheraMilkRecord(LocalDate date, Toma toma, BigDecimal temperature, LocalTime time, BigDecimal brix,
			String recordedBy, LocalDateTime recordedAt) {
		this.id = UUID.randomUUID();
		this.date = date;
		this.toma = toma;
		record(temperature, time, brix, recordedBy, recordedAt);
	}

	void record(BigDecimal temperature, LocalTime time, BigDecimal brix, String recordedBy, LocalDateTime recordedAt) {
		this.temperature = temperature.setScale(1, RoundingMode.HALF_UP);
		this.time = time;
		this.brix = brix.setScale(1, RoundingMode.HALF_UP);
		this.recordedBy = recordedBy;
		this.recordedAt = recordedAt;
	}
}
