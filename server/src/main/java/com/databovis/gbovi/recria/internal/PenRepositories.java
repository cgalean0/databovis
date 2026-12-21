package com.databovis.gbovi.recria.internal;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

interface PenRepository extends JpaRepository<Pen, UUID> {

	List<Pen> findAllByOrderByNumberAsc();
}

interface DietRepository extends JpaRepository<Diet, UUID> {

	List<Diet> findAllByOrderByNameAsc();
}

interface PenDietChangeRepository extends JpaRepository<PenDietChange, UUID> {

	List<PenDietChange> findByPenIdOrderByChangedAtDescIdDesc(UUID penId);
}

interface FeedReadingRepository extends JpaRepository<FeedReading, UUID> {

	List<FeedReading> findByPenIdOrderByRecordedAtDescIdDesc(UUID penId);

	Optional<FeedReading> findFirstByPenIdOrderByRecordedAtDescIdDesc(UUID penId);
}

interface PenMoveRepository extends JpaRepository<PenMove, UUID> {

	List<PenMove> findByCalfIdOrderByMovedAtDescIdDesc(UUID calfId);
}
