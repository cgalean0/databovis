package com.databovis.gbovi.animals.internal.model;

import java.time.LocalTime;
import java.util.UUID;

import com.databovis.gbovi.animals.internal.enums.Drug;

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
 * Initial treatment applied to a calf in Pre-parto (RF-02).
 *
 * <p>Recorded once: the columns are {@code updatable = false} and there are no
 * setters, so a correction is a new treatment instead of a silent edit. The
 * demo has no endpoint to edit treatments.
 */
@Entity
@Table(name = "calf_treatment")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CalfTreatment {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "calf_id", nullable = false, updatable = false)
	private Calf calf;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, updatable = false, length = 32)
	private Drug drug;

	@Column(nullable = false, updatable = false, length = 60)
	private String dose;

	@Column(name = "applied_at", nullable = false, updatable = false)
	private LocalTime appliedAt;

	public CalfTreatment(Drug drug, String dose, LocalTime appliedAt) {
		this.drug = drug;
		this.dose = dose;
		this.appliedAt = appliedAt;
	}

	void attachTo(Calf calf) {
		this.calf = calf;
	}
}
