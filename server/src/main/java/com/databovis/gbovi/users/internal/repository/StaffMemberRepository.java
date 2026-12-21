package com.databovis.gbovi.users.internal.repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.databovis.gbovi.users.Area;
import com.databovis.gbovi.users.Role;
import com.databovis.gbovi.users.internal.model.StaffMember;

public interface StaffMemberRepository extends JpaRepository<StaffMember, UUID> {

	Optional<StaffMember> findByEmail(String email);

	boolean existsByEmail(String email);

	@Query("select u from StaffMember u join u.areas a where u.role = :role and a = :area")
	List<StaffMember> findByRoleAndArea(Role role, Area area);

	List<StaffMember> findAllByOrderByEmailAsc();
}
