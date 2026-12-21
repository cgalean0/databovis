package com.databovis.gbovi.guachera.internal;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

interface GroupEventRepository extends JpaRepository<GroupEvent, UUID> {

	List<GroupEvent> findAllByOrderByAppliedAtDescCreatedAtDesc();

	@Query("select distinct e from GroupEvent e join e.calfIds c where c = :calfId order by e.appliedAt desc, e.createdAt desc")
	List<GroupEvent> findByCalf(@Param("calfId") UUID calfId);

	@Query("select count(e) > 0 from GroupEvent e join e.calfIds c where c = :calfId and e.type = :type")
	boolean existsForCalf(@Param("calfId") UUID calfId, @Param("type") GroupEventType type);
}
