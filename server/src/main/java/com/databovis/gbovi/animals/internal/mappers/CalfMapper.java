package com.databovis.gbovi.animals.internal.mappers;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

import com.databovis.gbovi.animals.CalfSummary;
import com.databovis.gbovi.animals.dtos.BirthTreatmentResponse;
import com.databovis.gbovi.animals.dtos.CalfEventResponse;
import com.databovis.gbovi.animals.dtos.CalfRequest;
import com.databovis.gbovi.animals.dtos.CalfResponse;
import com.databovis.gbovi.animals.internal.model.Calf;
import com.databovis.gbovi.animals.internal.model.CalfEvent;
import com.databovis.gbovi.animals.internal.model.CalfTreatment;

/**
 * Maps between the calf aggregate and its DTOs.
 *
 * <p>The read side is mechanical. The write side copies only the fields the
 * client sends: {@code id}, {@code status}, the {@code createdAt} instant, the
 * transition timestamps and both collections are ignored because the service
 * owns them (status and event on creation, timestamps on each transition).
 */
@Mapper(componentModel = "spring")
public interface CalfMapper {

	@Mapping(target = "id", ignore = true)
	@Mapping(target = "status", ignore = true)
	@Mapping(target = "createdAt", ignore = true)
	@Mapping(target = "admittedAt", ignore = true)
	@Mapping(target = "admissionWeightKg", ignore = true)
	@Mapping(target = "exitedAt", ignore = true)
	@Mapping(target = "deathAt", ignore = true)
	@Mapping(target = "deathCategory", ignore = true)
	@Mapping(target = "deathDetail", ignore = true)
	@Mapping(target = "readyByPartero", ignore = true)
	@Mapping(target = "readyByParteroAt", ignore = true)
	@Mapping(target = "readyByParteroBy", ignore = true)
	@Mapping(target = "events", ignore = true)
	@Mapping(target = "treatments", ignore = true)
	Calf toEntity(CalfRequest request);

	/**
	 * The three computed values are passed by the service, which owns the
	 * {@code Clock}; they are not stored on the entity.
	 */
	@Mapping(target = "birthTreatments", source = "calf.treatments")
	CalfResponse toResponse(Calf calf, long ageHours, boolean readyForTransfer, boolean readyForExit);

	@Mapping(target = "time", source = "appliedAt")
	BirthTreatmentResponse toBirthTreatmentResponse(CalfTreatment treatment);

	CalfEventResponse toEventResponse(CalfEvent event);

	CalfSummary toSummary(Calf calf);
}
