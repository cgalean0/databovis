package com.databovis.gbovi.recria.internal;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

interface RecriaStayRepository extends JpaRepository<RecriaStay, UUID> {

	Optional<RecriaStay> findByCalfId(UUID calfId);

	List<RecriaStay> findByCalfIdIn(Collection<UUID> calfIds);

	/** Open stays per pen: a calf that exited or died no longer counts (R-04). Rows are {penId, count}. */
	@Query("select s.penId, count(s) from RecriaStay s where s.penId is not null and s.exitedAt is null group by s.penId")
	List<Object[]> countOpenByPen();

	long countByPenIdAndExitedAtIsNull(UUID penId);
}
