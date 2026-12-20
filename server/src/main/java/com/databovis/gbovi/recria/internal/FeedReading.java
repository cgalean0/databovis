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

/** A feed-bunk reading of a pen, 1 (empty) to 5 (full) (R-08). Append-only. */
@Entity
@Table(name = "recria_feed_reading")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class FeedReading {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(name = "pen_id", nullable = false, updatable = false)
	private UUID penId;

	@Column(nullable = false, updatable = false)
	private int score;

	@Column(length = 500, updatable = false)
	private String note;

	@Column(name = "recorded_by", nullable = false, updatable = false)
	private String recordedBy;

	@Column(name = "recorded_at", nullable = false, updatable = false)
	private LocalDateTime recordedAt;

	FeedReading(UUID penId, int score, String note, String recordedBy, LocalDateTime recordedAt) {
		this.penId = penId;
		this.score = score;
		this.note = note;
		this.recordedBy = recordedBy;
		this.recordedAt = recordedAt;
	}
}
