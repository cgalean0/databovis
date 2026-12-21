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

/** Weeks the vet delays the milk plan of a calf (spec 024 S9). One row per calf, 1 to 3 weeks. */
@Entity
@Table(name = "guachera_feeding_delay")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class GuacheraFeedingDelay {

	@Id
	@Column(name = "calf_id", nullable = false, updatable = false)
	private UUID calfId;

	@Column(nullable = false)
	private int weeks;

	@Column(name = "set_by", nullable = false)
	private String setBy;

	@Column(name = "set_at", nullable = false)
	private LocalDateTime setAt;

	GuacheraFeedingDelay(UUID calfId, int weeks, String setBy, LocalDateTime setAt) {
		this.calfId = calfId;
		this.weeks = weeks;
		this.setBy = setBy;
		this.setAt = setAt;
	}

	void change(int weeks, String setBy, LocalDateTime setAt) {
		this.weeks = weeks;
		this.setBy = setBy;
		this.setAt = setAt;
	}
}
