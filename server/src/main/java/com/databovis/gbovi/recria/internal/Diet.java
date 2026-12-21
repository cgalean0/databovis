package com.databovis.gbovi.recria.internal;

import java.math.BigDecimal;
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

/** A diet: name and suggested kg per animal per day (R-05). The ration in force lives in the pen. */
@Entity
@Table(name = "recria_diet")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class Diet {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(nullable = false, length = 120, updatable = false)
	private String name;

	@Column(name = "kg_per_animal_per_day", nullable = false, updatable = false, precision = 6, scale = 2)
	private BigDecimal kgPerAnimalPerDay;

	@Column(name = "created_by", nullable = false, updatable = false)
	private String createdBy;

	@Column(name = "created_at", nullable = false, updatable = false)
	private LocalDateTime createdAt;

	Diet(String name, BigDecimal kgPerAnimalPerDay, String createdBy, LocalDateTime createdAt) {
		this.name = name;
		this.kgPerAnimalPerDay = kgPerAnimalPerDay;
		this.createdBy = createdBy;
		this.createdAt = createdAt;
	}
}
