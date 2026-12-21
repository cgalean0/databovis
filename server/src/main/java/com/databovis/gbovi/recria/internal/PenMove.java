package com.databovis.gbovi.recria.internal;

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

/** One pen move of a calf (R-03). The admission records the first one, without origin. */
@Entity
@Table(name = "recria_pen_move")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class PenMove {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(name = "calf_id", nullable = false, updatable = false)
	private UUID calfId;

	@Column(name = "from_pen_id", updatable = false)
	private UUID fromPenId;

	@Column(name = "to_pen_id", nullable = false, updatable = false)
	private UUID toPenId;

	@Column(name = "moved_by", nullable = false, updatable = false)
	private String movedBy;

	@Column(name = "moved_at", nullable = false, updatable = false)
	private LocalDateTime movedAt;

	PenMove(UUID calfId, UUID fromPenId, UUID toPenId, String movedBy, LocalDateTime movedAt) {
		this.calfId = calfId;
		this.fromPenId = fromPenId;
		this.toPenId = toPenId;
		this.movedBy = movedBy;
		this.movedAt = movedAt;
	}
}
