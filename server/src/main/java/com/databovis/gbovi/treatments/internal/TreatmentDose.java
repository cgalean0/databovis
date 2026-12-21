package com.databovis.gbovi.treatments.internal;

import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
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

/** One scheduled dose of a drug; given once the vet marks it. */
@Entity
@Table(name = "treatment_dose")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class TreatmentDose {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "drug_id", nullable = false, updatable = false)
	private TreatmentDrug drug;

	@Column(nullable = false)
	private int number;

	@Column(name = "due_at", nullable = false)
	private LocalDateTime dueAt;

	@Column(name = "given_at")
	private LocalDateTime givenAt;

	@Column(name = "given_by")
	private String givenBy;

	TreatmentDose(TreatmentDrug drug, int number, LocalDateTime dueAt) {
		this.drug = drug;
		this.number = number;
		this.dueAt = dueAt;
	}

	boolean given() {
		return givenAt != null;
	}

	void give(LocalDateTime at, String by) {
		this.givenAt = at;
		this.givenBy = by;
	}
}
