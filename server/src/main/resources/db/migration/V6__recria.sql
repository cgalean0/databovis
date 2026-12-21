-- Spec 020 (E4): stage data owned by the recría module (D-01). Mirrors the
-- RecriaStay and Weighing entities. Flyway owns the schema and Hibernate runs
-- with ddl-auto=validate, so this file must stay in sync with the entity
-- metadata. No foreign key to calf: the module references it by id only.
-- The new calf statuses (EN_RECRIA, EGRESADO_RECRIA) and event types
-- (RECRIA_ADMITTED, RECRIA_EXITED) fit the existing VARCHAR columns of V2.

CREATE TABLE recria_stay (
    id          UUID         PRIMARY KEY,
    calf_id     UUID         NOT NULL UNIQUE,
    admitted_at TIMESTAMP    NOT NULL,
    admitted_by VARCHAR(255) NOT NULL,
    exited_at   TIMESTAMP,
    exited_by   VARCHAR(255),
    destination VARCHAR(16)
);

CREATE TABLE recria_weighing (
    id          UUID          PRIMARY KEY,
    calf_id     UUID          NOT NULL,
    weighed_on  DATE          NOT NULL,
    weight_kg   NUMERIC(5, 1) NOT NULL,
    recorded_by VARCHAR(255)  NOT NULL,
    recorded_at TIMESTAMP     NOT NULL,
    CONSTRAINT uq_recria_weighing_calf_day UNIQUE (calf_id, weighed_on)
);

CREATE INDEX idx_recria_weighing_calf ON recria_weighing (calf_id, weighed_on);
