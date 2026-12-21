package com.databovis.gbovi.treatments.internal;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** One drug of a treatment with its dose, route, frequency, duration and dose schedule. */
@Entity
@Table(name = "treatment_drug")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class TreatmentDrug {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "treatment_id", nullable = false, updatable = false)
	private Treatment treatment;

	@Column(nullable = false)
	private int position;

	@Column(nullable = false)
	private String drug;

	@Column(length = 120)
	private String dose;

	@Column(length = 120)
	private String route;

	@Column(nullable = false, length = 120)
	private String frequency;

	@Column(name = "duration_days", nullable = false)
	private int durationDays;

	@OneToMany(mappedBy = "drug", cascade = CascadeType.ALL, orphanRemoval = true)
	@OrderBy("number ASC")
	private List<TreatmentDose> doses = new ArrayList<>();

	TreatmentDrug(Treatment treatment, int position, String drug, String dose, String route, String frequency,
			int durationDays) {
		this.treatment = treatment;
		this.position = position;
		this.drug = drug;
		this.dose = dose;
		this.route = route;
		this.frequency = frequency;
		this.durationDays = durationDays;
	}

	void edit(int position, String drug, String dose, String route, String frequency, int durationDays) {
		this.position = position;
		this.drug = drug;
		this.dose = dose;
		this.route = route;
		this.frequency = frequency;
		this.durationDays = durationDays;
	}

	void addDose(int number, LocalDateTime dueAt) {
		doses.add(new TreatmentDose(this, number, dueAt));
	}

	void moveTo(int position) {
		this.position = position;
	}

	long givenCount() {
		return doses.stream().filter(TreatmentDose::given).count();
	}

	int lastGivenNumber() {
		return doses.stream().filter(TreatmentDose::given).mapToInt(TreatmentDose::getNumber).max().orElse(0);
	}

	void dropPendingDoses() {
		doses.removeIf(dose -> !dose.given());
	}
}
