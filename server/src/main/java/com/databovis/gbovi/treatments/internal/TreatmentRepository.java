package com.databovis.gbovi.treatments.internal;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.databovis.gbovi.users.Area;

interface TreatmentRepository extends JpaRepository<Treatment, UUID> {

	List<Treatment> findByCalfIdOrderByStartedAtAscCreatedAtAsc(UUID calfId);

	List<Treatment> findByAreaOrderByStartedAtAscCreatedAtAsc(Area area);

	boolean existsByLegacyId(String legacyId);
}
