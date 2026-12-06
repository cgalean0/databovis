package com.databovis.gbovi.animals.internal.dtos;

import java.time.LocalTime;

import com.databovis.gbovi.animals.internal.enums.Drug;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Initial treatment sent with the calf registration (RF-02).
 *
 * <p>{@code drug} is a closed enum: an unknown medication is rejected before
 * the service, so the frontend does not need its own list to validate.
 */
public record TreatmentRequest(

		@NotNull(message = "El fármaco es obligatorio.")
		Drug drug,

		@NotBlank(message = "La dosis es obligatoria.")
		@Size(max = 60, message = "La dosis no puede superar los 60 caracteres.")
		String dose,

		@NotNull(message = "La hora de aplicación es obligatoria.")
		LocalTime appliedAt) {
}
