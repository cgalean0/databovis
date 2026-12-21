package com.databovis.gbovi.guachera.internal;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One event applied to a group of calves, with one date (and treatment) for all of them (spec 024 S4). */
@Entity
@Table(name = "guachera_group_event")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class GroupEvent {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, updatable = false, length = 20)
	private GroupEventType type;

	/** What was applied, for TRATAMIENTO: "Desparasitación", "Vacuna Rotavirus", … */
	@Column(updatable = false, length = 120)
	private String treatment;

	@Column(name = "applied_at", nullable = false, updatable = false)
	private LocalDateTime appliedAt;

	@Column(name = "performed_by", nullable = false, updatable = false)
	private String performedBy;

	@Column(name = "created_at", nullable = false, updatable = false)
	private LocalDateTime createdAt;

	@ElementCollection(fetch = FetchType.EAGER)
	@CollectionTable(name = "guachera_group_event_calf", joinColumns = @JoinColumn(name = "event_id"))
	@Column(name = "calf_id", nullable = false)
	private List<UUID> calfIds = new ArrayList<>();

	GroupEvent(GroupEventType type, String treatment, LocalDateTime appliedAt, String performedBy,
			LocalDateTime createdAt, List<UUID> calfIds) {
		this.type = type;
		this.treatment = treatment;
		this.appliedAt = appliedAt;
		this.performedBy = performedBy;
		this.createdAt = createdAt;
		this.calfIds = new ArrayList<>(calfIds);
	}
}
