package com.databovis.gbovi.animals.internal.model;

import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/**
 * Immutable entry of a calf's timeline (RNF-02).
 *
 * <p>Every column is {@code updatable = false} and the class exposes no setters:
 * an event is written once and never edited or deleted. The only mutable state
 * is the back-reference to the calf, set once through {@link #attachTo(Calf)}.
 */
@Entity
@Table(name = "calf_event")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CalfEvent {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "calf_id", nullable = false, updatable = false)
	private Calf calf;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, updatable = false, length = 16)
	private CalfEventType type;

	@Column(nullable = false, updatable = false)
	private LocalDateTime at;

	@Column(name = "performed_by", nullable = false, updatable = false)
	private String performedBy;

	@Column(updatable = false, length = 255)
	private String detail;

	public CalfEvent(CalfEventType type, LocalDateTime at, String performedBy, String detail) {
		this.type = type;
		this.at = at;
		this.performedBy = performedBy;
		this.detail = detail;
	}

	void attachTo(Calf calf) {
		this.calf = calf;
	}
}
