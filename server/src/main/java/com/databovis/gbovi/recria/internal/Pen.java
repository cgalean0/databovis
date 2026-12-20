package com.databovis.gbovi.recria.internal;

import java.math.BigDecimal;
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

/** A recría pen with its current diet and ration (R-01, R-06). */
@Entity
@Table(name = "recria_pen")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class Pen {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Column(nullable = false, unique = true, updatable = false)
	private int number;

	@Column(nullable = false, length = 60)
	private String name;

	/** GeoJSON Polygon as text, for the future satellite view. Not edited yet. */
	@Column(length = 4000)
	private String location;

	@Column(name = "diet_id")
	private UUID dietId;

	@Column(name = "kg_per_animal_per_day", precision = 6, scale = 2)
	private BigDecimal kgPerAnimalPerDay;

	Pen(int number, String name) {
		this.number = number;
		this.name = name;
	}

	void assignDiet(UUID dietId, BigDecimal kgPerAnimalPerDay) {
		this.dietId = dietId;
		this.kgPerAnimalPerDay = kgPerAnimalPerDay;
	}
}
