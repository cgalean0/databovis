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

/** A calf currently in a guachera pen; the calf id as key keeps it in one pen only (spec 024 S2). */
@Entity
@Table(name = "guachera_pen_member")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class GuacheraPenMember {

	@Id
	@Column(name = "calf_id", nullable = false, updatable = false)
	private UUID calfId;

	@Column(name = "pen_id", nullable = false)
	private UUID penId;

	@Column(name = "joined_by", nullable = false)
	private String joinedBy;

	@Column(name = "joined_at", nullable = false)
	private LocalDateTime joinedAt;

	GuacheraPenMember(UUID calfId, UUID penId, String joinedBy, LocalDateTime joinedAt) {
		this.calfId = calfId;
		this.penId = penId;
		this.joinedBy = joinedBy;
		this.joinedAt = joinedAt;
	}

	void moveTo(UUID penId, String by, LocalDateTime at) {
		this.penId = penId;
		this.joinedBy = by;
		this.joinedAt = at;
	}
}
