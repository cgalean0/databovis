package com.databovis.gbovi.treatments.internal;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface TreatmentDoseRepository extends JpaRepository<TreatmentDose, UUID> {

	/** Doses not given yet that fall before {@code end} (exclusive), with their drug and treatment. */
	@Query("select d from TreatmentDose d join fetch d.drug dr join fetch dr.treatment t "
			+ "where d.givenAt is null and d.dueAt < :end")
	List<TreatmentDose> findPendingDueBefore(@Param("end") LocalDateTime end);
}
