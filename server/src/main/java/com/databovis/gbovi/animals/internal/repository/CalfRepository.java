package com.databovis.gbovi.animals.internal.repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.internal.model.Calf;

@Repository
public interface CalfRepository extends JpaRepository<Calf, UUID> {

	/**
	 * Uniqueness rule of D-001: a SENASA id is unique among non-terminal calves.
	 * Terminal ones do not block it.
	 */
	boolean existsBySenasaIdAndStatusNotIn(String senasaId, Collection<CalfStatus> statuses);

	/**
	 * Union of the two readiness rules: calves that already crossed the 12 h
	 * window at {@code cutoff} OR that the partero marked ready, oldest first.
	 * The cutoff is computed by the service from its {@code Clock}.
	 */
	@Query("""
			SELECT c FROM Calf c
			WHERE c.status = :status
			  AND (c.readyByPartero = true OR c.birthDateTime <= :cutoff)
			ORDER BY c.birthDateTime ASC, c.id ASC
			""")
	List<Calf> findReadyForTransfer(@Param("status") CalfStatus status, @Param("cutoff") LocalDateTime cutoff);

	/**
	 * List with both optional filters of the contract: {@code status} and a
	 * partial {@code senasaId}.
	 */
	@Query("""
			SELECT c FROM Calf c
			WHERE (:status IS NULL OR c.status = :status)
			  AND (:q IS NULL OR LOWER(c.senasaId) LIKE CONCAT('%', LOWER(CAST(:q AS string)), '%'))
			ORDER BY c.birthDateTime ASC, c.id ASC
			""")
	List<Calf> search(@Param("status") CalfStatus status, @Param("q") String q);
}
