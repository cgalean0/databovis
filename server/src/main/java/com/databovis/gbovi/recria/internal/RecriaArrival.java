package com.databovis.gbovi.recria.internal;

import java.time.LocalDateTime;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** A calf guachera sent to recría, with the transfer group it came in (spec 024 S5). */
@Entity
@Table(name = "recria_arrival")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
class RecriaArrival {

	@Id
	@Column(name = "calf_id", nullable = false, updatable = false)
	private UUID calfId;

	@Column(name = "transfer_group_id")
	private UUID transferGroupId;

	@Column(name = "sent_by", nullable = false)
	private String sentBy;

	@Column(name = "sent_at", nullable = false)
	private LocalDateTime sentAt;

	RecriaArrival(UUID calfId, UUID transferGroupId, String sentBy, LocalDateTime sentAt) {
		this.calfId = calfId;
		this.transferGroupId = transferGroupId;
		this.sentBy = sentBy;
		this.sentAt = sentAt;
	}
}
