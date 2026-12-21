package com.databovis.gbovi.recria.internal;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

interface WeighingRepository extends JpaRepository<Weighing, UUID> {

	List<Weighing> findByCalfIdOrderByWeighedOnAsc(UUID calfId);

	Optional<Weighing> findFirstByCalfIdOrderByWeighedOnDesc(UUID calfId);

	List<Weighing> findByCalfIdInOrderByCalfIdAscWeighedOnAsc(Collection<UUID> calfIds);
}
