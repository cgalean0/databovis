package com.databovis.gbovi.animals.dtos;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.UUID;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.enums.BirthType;
import com.databovis.gbovi.animals.enums.DeathCategory;
import com.databovis.gbovi.animals.enums.GeneralState;
import com.databovis.gbovi.animals.enums.MucousColor;
import com.databovis.gbovi.animals.enums.SuctionReflex;

/**
 * Calf read model: the registration fields plus everything the server adds
 * (identity, state, computed windows, transition timestamps and the timeline).
 *
 * <p>{@code ageHours}, {@code readyForTransfer} and {@code readyForExit} are
 * computed by the service from its {@code Clock} (D-002); they are not stored.
 * The pre-parto treatments are echoed (feature 025) so an edit shows what was
 * already given; they cannot be changed, only added to.
 * The birth treatments are echoed read only (spec 025, D-09) so admin can
 * value the doses already given; they are still created only with the calf.
 */
public record CalfResponse(

		UUID id,

		String senasaId,

		String caravana,

		LocalDateTime birthDateTime,

		BirthType birthType,

		String sex,

		BigDecimal weightKg,

		String motherCow,

		boolean colostrumGiven,

		LocalTime colostrumTime,

		BigDecimal colostrumBrix,

		String colostrumDonorCow,

		GeneralState generalState,

		MucousColor mucousColor,

		SuctionReflex suctionReflex,

		boolean stands,

		boolean breathingDifficulty,

		boolean weakness,

		boolean malformations,

		boolean dystocicBirth,

		String notes,

		CalfStatus status,

		long ageHours,

		boolean readyForTransfer,

		boolean readyByPartero,

		LocalDateTime readyByParteroAt,

		String readyByParteroBy,

		boolean readyForExit,

		LocalDateTime admittedAt,

		BigDecimal admissionWeightKg,

		LocalDateTime exitedAt,

		LocalDateTime deathAt,

		DeathCategory deathCategory,

		String deathDetail,

		LocalDateTime createdAt,

		List<CalfEventResponse> events,

		List<TreatmentResponse> treatments,

		List<BirthTreatmentResponse> birthTreatments) {
}
