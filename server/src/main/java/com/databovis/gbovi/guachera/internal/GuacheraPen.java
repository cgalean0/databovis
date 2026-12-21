package com.databovis.gbovi.guachera.internal;

import java.time.LocalDateTime;
import java.util.UUID;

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

/** A pen (group) of guachera created by the vet (spec 024 S1). */
@Entity
@Table(name = "guachera_pen")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class GuacheraPen {

	/** Most animals a pen holds: groups of 12 (spec 024 S1). */
	static final int CAPACITY = 12;

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, updatable = false, length = 20)
	private PenKind kind;

	@Column(nullable = false, length = 60)
	private String name;

	@Column(name = "created_by", nullable = false, updatable = false)
	private String createdBy;

	@Column(name = "created_at", nullable = false, updatable = false)
	private LocalDateTime createdAt;

	GuacheraPen(PenKind kind, String name, String createdBy, LocalDateTime createdAt) {
		this.kind = kind;
		this.name = name;
		this.createdBy = createdBy;
		this.createdAt = createdAt;
	}
}
