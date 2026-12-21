package com.databovis.gbovi.animals.dtos;

import java.time.LocalTime;

import com.databovis.gbovi.animals.enums.Drug;

/** A pre-parto treatment recorded on the calf (RF-02), echoed so an edit can show what was already given. */
public record TreatmentResponse(Drug drug, String dose, LocalTime appliedAt) {
}
