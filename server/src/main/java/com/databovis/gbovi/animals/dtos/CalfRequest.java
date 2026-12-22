package com.databovis.gbovi.animals.dtos;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

import com.databovis.gbovi.animals.enums.BirthType;
import com.databovis.gbovi.animals.enums.GeneralState;
import com.databovis.gbovi.animals.enums.MucousColor;
import com.databovis.gbovi.animals.enums.SuctionReflex;
import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

/**
 * Body of {@code POST /api/v1/calves} (RF-01).
 *
 * <p>{@code senasaId} is normalized (trim + upper case) before validation, so a
 * lower case id is accepted and stored canonical. {@code createdBy} is the mock
 * session email of D-004 and is replaced by {@code IdentityPort} in feature 007.
 */
public record CalfRequest(

		@NotBlank(message = "El SENASA es obligatorio.")
		@Pattern(regexp = SENASA_PATTERN, message = "El SENASA no cumple el formato de RF-01.")
		String senasaId,

		@Size(max = 32, message = "La caravana no puede superar los 32 caracteres.")
		String caravana,

		@NotNull(message = "La fecha y hora de nacimiento son obligatorias.")
		LocalDateTime birthDateTime,

		@NotNull(message = "El tipo de parto es obligatorio.")
		BirthType birthType,

		@NotNull(message = "El sexo es obligatorio.")
		@Pattern(regexp = "[MH]", message = "El sexo debe ser M o H.")
		String sex,

		@Positive(message = "El peso debe ser positivo.")
		@Digits(integer = 4, fraction = 1, message = "El peso admite un decimal como máximo.")
		BigDecimal weightKg,

		@Pattern(regexp = SENASA_PATTERN, message = "La madre no cumple el formato SENASA.")
		String motherCow,

		boolean colostrumGiven,

		LocalTime colostrumTime,

		@DecimalMin(value = "0.0", message = "Los grados Brix no pueden ser negativos.")
		@DecimalMax(value = "40.0", message = "Los grados Brix no pueden superar 40.")
		@Digits(integer = 2, fraction = 1, message = "Los grados Brix admiten un decimal como máximo.")
		BigDecimal colostrumBrix,

		@Pattern(regexp = SENASA_PATTERN, message = "La vaca donante de calostro no cumple el formato SENASA.")
		String colostrumDonorCow,

		@NotNull(message = "El estado general es obligatorio.")
		GeneralState generalState,

		@NotNull(message = "El color de mucosa es obligatorio.")
		MucousColor mucousColor,

		@NotNull(message = "El reflejo de succión es obligatorio.")
		SuctionReflex suctionReflex,

		boolean stands,

		boolean breathingDifficulty,

		boolean weakness,

		boolean malformations,

		boolean dystocicBirth,

		@Size(max = 500, message = "Las notas no pueden superar los 500 caracteres.")
		String notes,

		@Valid
		List<@NotNull(message = "Cada tratamiento debe estar definido.") TreatmentRequest> treatments,

		@NotBlank(message = "El usuario que registra es obligatorio.")
		@Email(message = "El usuario debe ser un email.")
		String createdBy) {

	public static final String SENASA_PATTERN = "^[0-9]{10}$";

	public CalfRequest {
		senasaId = senasaId == null ? null : senasaId.trim().toUpperCase(Locale.ROOT);
		motherCow = motherCow == null ? null : motherCow.trim().toUpperCase(Locale.ROOT);
		colostrumDonorCow = colostrumDonorCow == null ? null : colostrumDonorCow.trim().toUpperCase(Locale.ROOT);
		treatments = treatments == null
				? List.of()
				: Collections.unmodifiableList(new ArrayList<>(treatments));
	}

	/**
	 * Cross-field rule of the data model: time and Brix are required when
	 * colostrum was given.
	 */
	@AssertTrue(message = "Si se registra calostro, la hora y los grados Brix son obligatorios.")
	@JsonIgnore
	public boolean isColostrumDataComplete() {
		return !colostrumGiven || (colostrumTime != null && colostrumBrix != null);
	}
}
