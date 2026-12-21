package com.databovis.gbovi.recria.internal;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One weighing of a calf in recría (R-13). Append-only: never edited. */
@Entity
@Table(name = "recria_weighing", uniqueConstraints = @UniqueConstraint(name = "uq_recria_weighing_calf_day",
		columnNames = { "calf_id", "weighed_on" }))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class Weighing {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(name = "calf_id", nullable = false, updatable = false)
	private UUID calfId;

	@Column(name = "weighed_on", nullable = false, updatable = false)
	private LocalDate weighedOn;

	@Column(name = "weight_kg", nullable = false, updatable = false, precision = 5, scale = 1)
	private BigDecimal weightKg;

	@Column(name = "recorded_by", nullable = false, updatable = false)
	private String recordedBy;

	@Column(name = "recorded_at", nullable = false, updatable = false)
	private LocalDateTime recordedAt;

	Weighing(UUID calfId, LocalDate weighedOn, BigDecimal weightKg, String recordedBy, LocalDateTime recordedAt) {
		this.calfId = calfId;
		this.weighedOn = weighedOn;
		this.weightKg = weightKg;
		this.recordedBy = recordedBy;
		this.recordedAt = recordedAt;
	}
}
