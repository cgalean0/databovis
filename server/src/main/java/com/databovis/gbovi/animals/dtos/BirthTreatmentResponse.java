package com.databovis.gbovi.animals.dtos;

import java.time.LocalTime;

import com.databovis.gbovi.animals.enums.Drug;

/**
 * One treatment applied at birth in Pre-parto, read only (spec 025, D-09).
 *
 * <p>Admin values the doses already given to each calf; these are the ones
 * recorded with the calf registration. {@code time} is the hour of the
 * application on the birth day.
 */
public record BirthTreatmentResponse(

		Drug drug,

		String dose,

		LocalTime time) {
}
