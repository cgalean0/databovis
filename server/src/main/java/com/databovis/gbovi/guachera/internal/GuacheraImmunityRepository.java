package com.databovis.gbovi.guachera.internal;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

interface GuacheraImmunityRepository extends JpaRepository<GuacheraImmunityRecord, UUID> {

	List<GuacheraImmunityRecord> findAllByOrderByMeasuredAtAsc();
}
