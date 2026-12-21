package com.databovis.gbovi.treatments.internal;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.databovis.gbovi.users.Area;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** A treatment of a calf: reason, drugs and their dose schedule (spec 024 S8). */
@Entity
@Table(name = "treatment")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class Treatment {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(name = "calf_id", nullable = false, updatable = false)
	private UUID calfId;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, updatable = false, length = 20)
	private Area area;

	@Column(length = 255)
	private String pathology;

	@Column(nullable = false, length = 500)
	private String reason;

	@Column(length = 60)
	private String priority;

	@Column(name = "protocol_id", updatable = false, length = 120)
	private String protocolId;

	@Column(name = "started_at", nullable = false, updatable = false)
	private LocalDateTime startedAt;

	@Column(name = "ended_on")
	private LocalDate endedOn;

	@Column(length = 120)
	private String result;

	@Column(length = 2000)
	private String notes;

	@Column(name = "created_by", nullable = false, updatable = false)
	private String createdBy;

	@Column(name = "legacy_id", updatable = false, length = 120)
	private String legacyId;

	@Column(name = "created_at", nullable = false, updatable = false)
	private LocalDateTime createdAt;

	@OneToMany(mappedBy = "treatment", cascade = CascadeType.ALL, orphanRemoval = true)
	@OrderBy("position ASC")
	private List<TreatmentDrug> drugs = new ArrayList<>();

	Treatment(UUID calfId, Area area, String pathology, String reason, String priority, String protocolId,
			LocalDateTime startedAt, LocalDate endedOn, String result, String notes, String createdBy, String legacyId,
			LocalDateTime createdAt) {
		this.calfId = calfId;
		this.area = area;
		this.pathology = pathology;
		this.reason = reason;
		this.priority = priority;
		this.protocolId = protocolId;
		this.startedAt = startedAt;
		this.endedOn = endedOn;
		this.result = result;
		this.notes = notes;
		this.createdBy = createdBy;
		this.legacyId = legacyId;
		this.createdAt = createdAt;
	}

	void update(String pathology, String reason, String priority, LocalDate endedOn, String result, String notes) {
		this.pathology = pathology;
		this.reason = reason;
		this.priority = priority;
		this.endedOn = endedOn;
		this.result = result;
		this.notes = notes;
	}

	void addDrug(TreatmentDrug drug) {
		drugs.add(drug);
	}

	/** Active means not cured; the end date is checked per dose. */
	boolean cured() {
		return result != null && result.trim().equalsIgnoreCase("Curado");
	}
}
