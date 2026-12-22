package com.databovis.gbovi.guachera.internal;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Serum Brix of a calf measured by refractometry (feature 027). One row per calf. */
@Entity
@Table(name = "guachera_immunity_record")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class GuacheraImmunityRecord {

	@Id
	@Column(name = "calf_id", nullable = false, updatable = false)
	private UUID calfId;

	@Column(name = "serum_brix", nullable = false, precision = 3, scale = 1)
	private BigDecimal serumBrix;

	@Column(name = "measured_at", nullable = false)
	private LocalDateTime measuredAt;

	@Column(name = "recorded_by", nullable = false)
	private String recordedBy;

	@Column(name = "recorded_at", nullable = false)
	private LocalDateTime recordedAt;

	GuacheraImmunityRecord(UUID calfId, BigDecimal serumBrix, LocalDateTime measuredAt, String recordedBy,
			LocalDateTime recordedAt) {
		this.calfId = calfId;
		change(serumBrix, measuredAt, recordedBy, recordedAt);
	}

	void change(BigDecimal serumBrix, LocalDateTime measuredAt, String recordedBy, LocalDateTime recordedAt) {
		this.serumBrix = serumBrix;
		this.measuredAt = measuredAt;
		this.recordedBy = recordedBy;
		this.recordedAt = recordedAt;
	}
}
