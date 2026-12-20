package com.databovis.gbovi.recria.internal;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

interface RecriaStayRepository extends JpaRepository<RecriaStay, UUID> {

	Optional<RecriaStay> findByCalfId(UUID calfId);

	List<RecriaStay> findByCalfIdIn(Collection<UUID> calfIds);
}
