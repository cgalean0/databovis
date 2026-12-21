package com.databovis.gbovi.guachera.internal;

import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** A calf recría rejected, back in guachera until its vet decides (spec 024 S5). */
@Entity
@Table(name = "guachera_return")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class GuacheraReturn {

	@Id
	@Column(name = "calf_id", nullable = false, updatable = false)
	private UUID calfId;

	@Column(nullable = false, length = 500)
	private String reason;

	@Column(name = "rejected_by", nullable = false)
	private String rejectedBy;

	@Column(name = "rejected_at", nullable = false)
	private LocalDateTime rejectedAt;

	GuacheraReturn(UUID calfId, String reason, String rejectedBy, LocalDateTime rejectedAt) {
		this.calfId = calfId;
		this.reason = reason;
		this.rejectedBy = rejectedBy;
		this.rejectedAt = rejectedAt;
	}
}
