package com.databovis.gbovi.animals.internal.dtos;

import java.time.LocalDateTime;

import com.databovis.gbovi.animals.internal.enums.DeathCategory;
import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Body of {@code POST /api/v1/calves/{id}/death} (RF-03, feature 007).
 *
 * <p>Date/hour and category are mandatory. The explanatory {@code detail} is
 * optional for concrete categories and mandatory when {@code category} is
 * {@link DeathCategory#OTRA}. Range checks (not before birth/admission nor
 * after now) are business rules and live in the service.
 */
public record DeathRequest(

		@NotNull(message = "La fecha y hora de muerte son obligatorias.")
		LocalDateTime at,

		@NotNull(message = "La categoría de muerte es obligatoria.")
		DeathCategory category,

		@Size(max = 200, message = "El detalle de la muerte no puede superar los 200 caracteres.")
		String detail,

		@NotBlank(message = "El usuario que registra es obligatorio.")
		@Email(message = "El usuario debe ser un email.")
		String performedBy) {

	/**
	 * Cross-field rule (D-003): free-text detail is optional for concrete
	 * categories, but mandatory when the category is {@link DeathCategory#OTRA}.
	 */
	@AssertTrue(message = "El texto explicativo es obligatorio cuando la categoría es Otra.")
	@JsonIgnore
	public boolean isDetailValidForCategory() {
		return category != DeathCategory.OTRA || (detail != null && !detail.isBlank());
	}
}
