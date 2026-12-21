package com.databovis.gbovi.guachera.internal;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

interface GuacheraPenRepository extends JpaRepository<GuacheraPen, UUID> {

	List<GuacheraPen> findAllByOrderByCreatedAtAscNameAsc();

	java.util.Optional<GuacheraPen> findByNameKey(String nameKey);
}

interface GuacheraPenMemberRepository extends JpaRepository<GuacheraPenMember, UUID> {

	List<GuacheraPenMember> findByPenIdOrderByJoinedAtAsc(UUID penId);

	long countByPenId(UUID penId);
}

interface GuacheraPenMoveRepository extends JpaRepository<GuacheraPenMove, UUID> {

	List<GuacheraPenMove> findByCalfIdOrderByMovedAtDescIdDesc(UUID calfId);
}
