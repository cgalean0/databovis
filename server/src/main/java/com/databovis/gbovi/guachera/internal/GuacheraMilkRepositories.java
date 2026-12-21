package com.databovis.gbovi.guachera.internal;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

interface GuacheraFeedingDelayRepository extends JpaRepository<GuacheraFeedingDelay, UUID> {

	List<GuacheraFeedingDelay> findAllByOrderBySetAtAsc();
}

interface GuacheraMilkRecordRepository extends JpaRepository<GuacheraMilkRecord, UUID> {

	List<GuacheraMilkRecord> findByDateOrderByTomaAsc(LocalDate date);

	Optional<GuacheraMilkRecord> findByDateAndToma(LocalDate date, Toma toma);
}
