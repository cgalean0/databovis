package com.databovis.gbovi.alerts.internal;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import com.databovis.gbovi.users.Area;

interface AlertRepository extends JpaRepository<CalfAlert, UUID>, JpaSpecificationExecutor<CalfAlert> {

	boolean existsByCalfIdAndStatusNot(UUID calfId, AlertStatus status);

	long countByStatusNot(AlertStatus status);

	long countByAreaAndStatusNot(Area area, AlertStatus status);
}
