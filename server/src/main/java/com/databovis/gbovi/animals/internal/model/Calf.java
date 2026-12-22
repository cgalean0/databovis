package com.databovis.gbovi.animals.internal.model;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import com.databovis.gbovi.animals.CalfStatus;
import com.databovis.gbovi.animals.enums.BirthType;
import com.databovis.gbovi.animals.enums.DeathCategory;
import com.databovis.gbovi.animals.enums.GeneralState;
import com.databovis.gbovi.animals.enums.MucousColor;
import com.databovis.gbovi.animals.enums.SuctionReflex;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Aggregate root of the animals feature: a calf, its clinical record and its
 * append-only timeline.
 *
 * <p>Timestamps are assigned by the service from the injected {@code Clock}
 * instead of JPA auditing, so the 56 day exit rule is reproducible with
 * a fixed clock in tests.
 */
@Entity
@Table(name = "calf")
@Getter
@Setter
@NoArgsConstructor
public class Calf {

	@Id
	@GeneratedValue(strategy = GenerationType.UUID)
	@Setter(AccessLevel.NONE)
	private UUID id;

	@Column(name = "senasa_id", nullable = false, length = 10)
	private String senasaId;

	@Column(length = 32)
	private String caravana;

	@Column(name = "birth_date_time", nullable = false)
	private LocalDateTime birthDateTime;

	@Enumerated(EnumType.STRING)
	@Column(name = "birth_type", nullable = false, length = 2)
	private BirthType birthType;

	@Column(nullable = false, length = 1)
	private String sex;

	@Column(name = "weight_kg", precision = 5, scale = 1)
	private BigDecimal weightKg;

	@Column(name = "mother_cow", length = 10)
	private String motherCow;

	@Column(name = "colostrum_given", nullable = false)
	private boolean colostrumGiven;

	@Column(name = "colostrum_time")
	private LocalTime colostrumTime;

	@Column(name = "colostrum_brix", precision = 4, scale = 1)
	private BigDecimal colostrumBrix;

	@Column(name = "colostrum_donor_cow", length = 10)
	private String colostrumDonorCow;

	@Enumerated(EnumType.STRING)
	@Column(name = "general_state", nullable = false, length = 16)
	private GeneralState generalState;

	@Enumerated(EnumType.STRING)
	@Column(name = "mucous_color", nullable = false, length = 16)
	private MucousColor mucousColor;

	@Enumerated(EnumType.STRING)
	@Column(name = "suction_reflex", nullable = false, length = 16)
	private SuctionReflex suctionReflex;

	@Column(nullable = false)
	private boolean stands;

	@Column(name = "breathing_difficulty", nullable = false)
	private boolean breathingDifficulty;

	@Column(nullable = false)
	private boolean weakness;

	@Column(nullable = false)
	private boolean malformations;

	@Column(name = "dystocic_birth", nullable = false)
	private boolean dystocicBirth;

	@Column(length = 500)
	private String notes;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 24)
	private CalfStatus status;

	@Column(name = "admitted_at")
	private LocalDateTime admittedAt;

	@Column(name = "admission_weight_kg", precision = 5, scale = 1)
	private BigDecimal admissionWeightKg;

	/**
	 * The partero explicitly makes a calf available for transfer. It is the
	 * only readiness rule; age alone never makes a calf transfer-ready. It is a
	 * flag, not a status, so the state machine of 001 is not affected; who and
	 * when are also written to the timeline as {@code READY_MARKED}.
	 */
	@Column(name = "ready_by_partero", nullable = false)
	private boolean readyByPartero;

	@Column(name = "ready_by_partero_at")
	private LocalDateTime readyByParteroAt;

	@Column(name = "ready_by_partero_by", length = 255)
	private String readyByParteroBy;

	@Column(name = "exited_at")
	private LocalDateTime exitedAt;

	@Column(name = "death_at")
	private LocalDateTime deathAt;

	@Enumerated(EnumType.STRING)
	@Column(name = "death_category", length = 32)
	private DeathCategory deathCategory;

	@Column(name = "death_detail", length = 200)
	private String deathDetail;

	/**
	 * Registration instant, set once from the {@code Clock} in the service. It
	 * matches the {@code CREATED} event and never changes; the who and the rest
	 * of the audit trail live in the events, not duplicated here.
	 */
	@Column(name = "created_at", nullable = false, updatable = false)
	private LocalDateTime createdAt;

	/**
	 * Append-only timeline. No {@code orphanRemoval} and no setter: the only way
	 * to modify it is {@link #addEvent(CalfEvent)}.
	 */
	@OneToMany(mappedBy = "calf", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
	@OrderBy("at ASC, id ASC")
	@Setter(AccessLevel.NONE)
	private List<CalfEvent> events = new ArrayList<>();

	/**
	 * Initial treatments recorded with the calf (RF-02). No {@code orphanRemoval}:
	 * a treatment is clinical history, so removing it from the collection must
	 * keep the row (RNF-02). Rows themselves are immutable.
	 */
	@OneToMany(mappedBy = "calf", cascade = CascadeType.ALL, fetch = FetchType.LAZY)
	@OrderBy("appliedAt ASC, id ASC")
	@Setter(AccessLevel.NONE)
	private List<CalfTreatment> treatments = new ArrayList<>();

	public void addEvent(CalfEvent event) {
		events.add(event);
		event.attachTo(this);
	}

	public void addTreatment(CalfTreatment treatment) {
		treatments.add(treatment);
		treatment.attachTo(this);
	}
}
