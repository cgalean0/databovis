package com.databovis.gbovi.alerts.internal;

import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.Set;
import java.util.UUID;

import com.databovis.gbovi.users.Area;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** A sick-calf alert raised by field staff and handled by the vet (R-03, R-05). */
@Entity
@Table(name = "calf_alert")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class CalfAlert {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	private UUID id;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, updatable = false, length = 16)
	private Area area;

	@Column(name = "calf_id", nullable = false, updatable = false)
	private UUID calfId;

	/**
	 * The calf id while the alert is not closed, null once closed. Unique, so the
	 * database itself keeps one non-closed alert per calf (S-A1) even when two
	 * creates race past the service check. Nulls never collide.
	 */
	@Column(name = "open_calf_id", unique = true)
	private UUID openCalfId;

	private String caravana;

	@Column(name = "senasa_id")
	private String senasaId;

	@ElementCollection(fetch = FetchType.EAGER)
	@CollectionTable(name = "calf_alert_symptom", joinColumns = @JoinColumn(name = "alert_id"))
	@Column(name = "symptom", nullable = false, length = 16)
	@Enumerated(EnumType.STRING)
	private Set<Symptom> symptoms = EnumSet.noneOf(Symptom.class);

	@Column(length = 500)
	private String note;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 16)
	private AlertStatus status;

	@Column(name = "reported_by", nullable = false, updatable = false)
	private String reportedBy;

	@Column(name = "reported_at", nullable = false, updatable = false)
	private LocalDateTime reportedAt;

	@Column(name = "seen_by")
	private String seenBy;

	@Column(name = "seen_at")
	private LocalDateTime seenAt;

	@Column(name = "closed_by")
	private String closedBy;

	@Column(name = "closed_at")
	private LocalDateTime closedAt;

	@Column(name = "closing_note", length = 2000)
	private String closingNote;

	CalfAlert(Area area, UUID calfId, String caravana, String senasaId, Set<Symptom> symptoms, String note,
			String reportedBy, LocalDateTime reportedAt) {
		this.area = area;
		this.calfId = calfId;
		this.openCalfId = calfId;
		this.caravana = caravana;
		this.senasaId = senasaId;
		this.symptoms = EnumSet.copyOf(symptoms);
		this.note = note;
		this.reportedBy = reportedBy;
		this.reportedAt = reportedAt;
		this.status = AlertStatus.ABIERTA;
	}

	void markSeen(String by, LocalDateTime at) {
		this.status = AlertStatus.VISTA;
		this.seenBy = by;
		this.seenAt = at;
	}

	void close(String by, LocalDateTime at, String closingNote) {
		this.status = AlertStatus.CERRADA;
		this.openCalfId = null;
		this.closedBy = by;
		this.closedAt = at;
		this.closingNote = closingNote;
	}
}
