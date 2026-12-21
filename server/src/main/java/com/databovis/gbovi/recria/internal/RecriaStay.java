package com.databovis.gbovi.recria.internal;

import java.time.LocalDateTime;
import java.util.UUID;

import com.databovis.gbovi.recria.ExitDestination;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** Stage data owned by recría (D-01): when and by whom a calf entered and left the area. */
@Entity
@Table(name = "recria_stay")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class RecriaStay {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(name = "calf_id", nullable = false, unique = true, updatable = false)
	private UUID calfId;

	@Column(name = "admitted_at", nullable = false, updatable = false)
	private LocalDateTime admittedAt;

	@Column(name = "admitted_by", nullable = false, updatable = false)
	private String admittedBy;

	@Column(name = "pen_id")
	private UUID penId;

	@Column(name = "exited_at")
	private LocalDateTime exitedAt;

	@Column(name = "exited_by")
	private String exitedBy;

	@Enumerated(EnumType.STRING)
	@Column(length = 16)
	private ExitDestination destination;

	RecriaStay(UUID calfId, LocalDateTime admittedAt, String admittedBy) {
		this.calfId = calfId;
		this.admittedAt = admittedAt;
		this.admittedBy = admittedBy;
	}

	RecriaStay(UUID calfId, LocalDateTime admittedAt, String admittedBy, UUID penId) {
		this(calfId, admittedAt, admittedBy);
		this.penId = penId;
	}

	void moveTo(UUID penId) {
		this.penId = penId;
	}

	boolean isOpen() {
		return exitedAt == null;
	}

	void close(LocalDateTime at, String by, ExitDestination destination) {
		this.exitedAt = at;
		this.exitedBy = by;
		this.destination = destination;
	}
}
