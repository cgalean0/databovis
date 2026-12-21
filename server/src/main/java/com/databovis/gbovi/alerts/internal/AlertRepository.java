package com.databovis.gbovi.alerts.internal;

import java.time.LocalDateTime;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.databovis.gbovi.users.Area;

interface AlertRepository extends JpaRepository<CalfAlert, UUID>, JpaSpecificationExecutor<CalfAlert> {

	boolean existsByCalfIdAndStatusNot(UUID calfId, AlertStatus status);

	long countByStatusNot(AlertStatus status);

	long countByAreaAndStatusNot(Area area, AlertStatus status);

	/**
	 * ABIERTA → VISTA only if the row is still open when the database applies it,
	 * so a request that read the alert before a close cannot reopen it (finding 022-01).
	 * Returns the rows changed: 0 when it was already seen or closed.
	 */
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("update CalfAlert a set a.status = com.databovis.gbovi.alerts.internal.AlertStatus.VISTA, "
			+ "a.seenBy = :by, a.seenAt = :at "
			+ "where a.id = :id and a.status = com.databovis.gbovi.alerts.internal.AlertStatus.ABIERTA")
	int markSeenIfOpen(@Param("id") UUID id, @Param("by") String by, @Param("at") LocalDateTime at);

	/**
	 * Closes the alert only if it is not closed yet when the database applies it:
	 * of two concurrent closes only one wins (finding 022-01). Returns the rows changed.
	 */
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query("update CalfAlert a set a.status = com.databovis.gbovi.alerts.internal.AlertStatus.CERRADA, "
			+ "a.openCalfId = null, a.closedBy = :by, a.closedAt = :at, a.closingNote = :note "
			+ "where a.id = :id and a.status <> com.databovis.gbovi.alerts.internal.AlertStatus.CERRADA")
	int closeIfNotClosed(@Param("id") UUID id, @Param("by") String by, @Param("at") LocalDateTime at,
			@Param("note") String note);
}
