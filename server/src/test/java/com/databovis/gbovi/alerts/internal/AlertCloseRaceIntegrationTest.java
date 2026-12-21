package com.databovis.gbovi.alerts.internal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import com.databovis.gbovi.alerts.internal.AlertDtos.CloseRequest;
import com.databovis.gbovi.alerts.internal.AlertExceptions.AlertConflictException;

/**
 * Finding 022-01: once a close is committed, a request that read the alert
 * before it cannot change the status, note, author or date of the close.
 * Runs real, committed transactions (no class-level rollback), so the alert is
 * inserted and removed by hand.
 */
@SpringBootTest
@ActiveProfiles("dev")
class AlertCloseRaceIntegrationTest {

	private static final String VET = "veterinario@campo.com";

	@Autowired
	private AlertService service;

	@Autowired
	private AlertRepository alerts;

	@Autowired
	private JdbcTemplate jdbc;

	@Autowired
	private PlatformTransactionManager txManager;

	private final UUID id = UUID.randomUUID();

	@BeforeEach
	void openAlert() {
		UUID calf = UUID.randomUUID();
		jdbc.update("INSERT INTO calf_alert (id, area, calf_id, open_calf_id, status, reported_by, reported_at) "
				+ "VALUES (?, 'GUACHERA', ?, ?, 'ABIERTA', 'guachera@campo.com', ?)", id, calf, calf,
				LocalDateTime.of(2026, 12, 14, 9, 0));
		jdbc.update("INSERT INTO calf_alert_symptom (alert_id, symptom) VALUES (?, 'DIARREA')", id);
	}

	@AfterEach
	void removeAlert() {
		jdbc.update("DELETE FROM calf_alert_symptom WHERE alert_id = ?", id);
		jdbc.update("DELETE FROM calf_alert WHERE id = ?", id);
	}

	@Test
	void seen_thatReadTheAlertBeforeACommittedClose_cannotReopenItNorDropTheNote() {
		TransactionTemplate outer = new TransactionTemplate(txManager);
		TransactionTemplate inner = new TransactionTemplate(txManager);
		inner.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);

		assertThrows(AlertConflictException.class, () -> outer.executeWithoutResult(status -> {
			// The "seen" request reads the open alert first...
			alerts.findById(id).orElseThrow();
			// ...meanwhile another request closes it and commits...
			inner.executeWithoutResult(s -> service.close(id, new CloseRequest("resolved", VET)));
			// ...and then the "seen" request goes on.
			service.markSeen(id, VET);
		}));

		Map<String, Object> row = jdbc.queryForMap(
				"SELECT status, closing_note, closed_by, open_calf_id FROM calf_alert WHERE id = ?", id);
		assertEquals("CERRADA", row.get("STATUS"));
		assertEquals("resolved", row.get("CLOSING_NOTE"));
		assertEquals(VET, row.get("CLOSED_BY"));
		assertEquals(null, row.get("OPEN_CALF_ID"));
	}

	@Test
	void secondClose_withAnotherNote_isRefused_andTheFirstNoteStays() {
		TransactionTemplate outer = new TransactionTemplate(txManager);
		TransactionTemplate inner = new TransactionTemplate(txManager);
		inner.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);

		assertThrows(AlertConflictException.class, () -> outer.executeWithoutResult(status -> {
			alerts.findById(id).orElseThrow();
			inner.executeWithoutResult(s -> service.close(id, new CloseRequest("first note", VET)));
			service.close(id, new CloseRequest("second note", VET));
		}));

		Map<String, Object> row = jdbc.queryForMap("SELECT status, closing_note, closed_by FROM calf_alert WHERE id = ?", id);
		assertEquals("CERRADA", row.get("STATUS"));
		assertEquals("first note", row.get("CLOSING_NOTE"));
		assertEquals(VET, row.get("CLOSED_BY"));
	}
}
