-- Clinical core of the calf feature: the calf itself, its append-only event
-- timeline and its initial treatments.
-- Mirrors the JPA entities (Calf, CalfEvent, CalfTreatment). Flyway owns the
-- schema and Hibernate runs with ddl-auto=validate, so this file must stay in
-- sync with the entity metadata.

CREATE TABLE calf (
    id                   UUID         PRIMARY KEY,
    senasa_id            VARCHAR(10)  NOT NULL,
    caravana             VARCHAR(32),
    birth_date_time      TIMESTAMP    NOT NULL,
    birth_type           VARCHAR(2)   NOT NULL,
    sex                  VARCHAR(1)   NOT NULL,
    weight_kg            NUMERIC(5, 1),
    mother_cow           VARCHAR(10),
    colostrum_given      BOOLEAN      NOT NULL,
    colostrum_time       TIME,
    colostrum_brix       NUMERIC(4, 1),
    general_state        VARCHAR(16)  NOT NULL,
    mucous_color         VARCHAR(16)  NOT NULL,
    suction_reflex       VARCHAR(16)  NOT NULL,
    stands               BOOLEAN      NOT NULL,
    breathing_difficulty BOOLEAN      NOT NULL,
    weakness             BOOLEAN      NOT NULL,
    malformations        BOOLEAN      NOT NULL,
    dystocic_birth       BOOLEAN      NOT NULL,
    notes                VARCHAR(500),
    status               VARCHAR(24)  NOT NULL,
    admitted_at          TIMESTAMP,
    admission_weight_kg  NUMERIC(5, 1),
    exited_at            TIMESTAMP,
    death_at             TIMESTAMP,
    death_cause          VARCHAR(200),
    created_at           TIMESTAMP    NOT NULL
);

CREATE INDEX idx_calf_status ON calf (status);
CREATE INDEX idx_calf_birth_date_time ON calf (birth_date_time);
CREATE INDEX idx_calf_admitted_at ON calf (admitted_at);

CREATE TABLE calf_event (
    id           UUID         PRIMARY KEY,
    calf_id      UUID         NOT NULL,
    type         VARCHAR(16)  NOT NULL,
    at           TIMESTAMP    NOT NULL,
    performed_by VARCHAR(255) NOT NULL,
    detail       VARCHAR(255),
    CONSTRAINT fk_calf_event_calf FOREIGN KEY (calf_id) REFERENCES calf (id)
);

CREATE INDEX idx_calf_event_calf ON calf_event (calf_id);

CREATE TABLE calf_treatment (
    id         UUID        PRIMARY KEY,
    calf_id    UUID        NOT NULL,
    drug       VARCHAR(32) NOT NULL,
    dose       VARCHAR(60) NOT NULL,
    applied_at TIME        NOT NULL,
    CONSTRAINT fk_calf_treatment_calf FOREIGN KEY (calf_id) REFERENCES calf (id)
);

CREATE INDEX idx_calf_treatment_calf ON calf_treatment (calf_id);
