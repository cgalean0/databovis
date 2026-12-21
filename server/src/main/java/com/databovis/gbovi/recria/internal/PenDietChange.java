package com.databovis.gbovi.recria.internal;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One diet or ration change of a pen (R-07). Append-only. */
@Entity
@Table(name = "recria_pen_diet_change")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class PenDietChange {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(name = "pen_id", nullable = false, updatable = false)
	private UUID penId;

	@Column(name = "from_diet_name", length = 120, updatable = false)
	private String fromDietName;

	@Column(name = "from_kg", precision = 6, scale = 2, updatable = false)
	private BigDecimal fromKg;

	@Column(name = "to_diet_name", nullable = false, length = 120, updatable = false)
	private String toDietName;

	@Column(name = "to_kg", nullable = false, precision = 6, scale = 2, updatable = false)
	private BigDecimal toKg;

	@Column(length = 500, updatable = false)
	private String reason;

	@Column(name = "changed_by", nullable = false, updatable = false)
	private String changedBy;

	@Column(name = "changed_at", nullable = false, updatable = false)
	private LocalDateTime changedAt;

	PenDietChange(UUID penId, String fromDietName, BigDecimal fromKg, String toDietName, BigDecimal toKg,
			String reason, String changedBy, LocalDateTime changedAt) {
		this.penId = penId;
		this.fromDietName = fromDietName;
		this.fromKg = fromKg;
		this.toDietName = toDietName;
		this.toKg = toKg;
		this.reason = reason;
		this.changedBy = changedBy;
		this.changedAt = changedAt;
	}
}
