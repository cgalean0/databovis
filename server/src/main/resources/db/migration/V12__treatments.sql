-- Spec 024 S8: treatments of a calf with the dose schedule of each drug, so the
-- vet's daily to-do can be computed and doses marked as given. Hibernate runs
-- with ddl-auto=validate, so keep this file in sync with the Treatment,
-- TreatmentDrug and TreatmentDose entities.

CREATE TABLE treatment (
    id         UUID          PRIMARY KEY,
    calf_id    UUID          NOT NULL REFERENCES calf (id),
    area       VARCHAR(20)   NOT NULL,
    pathology  VARCHAR(255),
    reason     VARCHAR(500)  NOT NULL,
    priority   VARCHAR(60),
    protocol_id VARCHAR(120),
    started_at TIMESTAMP     NOT NULL,
    ended_on   DATE,
    result     VARCHAR(120),
    notes      VARCHAR(2000),
    created_by VARCHAR(255)  NOT NULL,
    legacy_id  VARCHAR(120),
    created_at TIMESTAMP     NOT NULL
);

CREATE INDEX idx_treatment_calf ON treatment (calf_id);
CREATE INDEX idx_treatment_area ON treatment (area);
CREATE INDEX idx_treatment_legacy ON treatment (legacy_id);

CREATE TABLE treatment_drug (
    id            UUID          PRIMARY KEY,
    treatment_id  UUID          NOT NULL REFERENCES treatment (id),
    position      INTEGER       NOT NULL,
    drug          VARCHAR(255)  NOT NULL,
    dose          VARCHAR(120),
    route         VARCHAR(120),
    frequency     VARCHAR(120)  NOT NULL,
    duration_days INTEGER       NOT NULL
);

CREATE INDEX idx_treatment_drug_treatment ON treatment_drug (treatment_id);

CREATE TABLE treatment_dose (
    id       UUID         PRIMARY KEY,
    drug_id  UUID         NOT NULL REFERENCES treatment_drug (id),
    number   INTEGER      NOT NULL,
    due_at   TIMESTAMP    NOT NULL,
    given_at TIMESTAMP,
    given_by VARCHAR(255)
);

CREATE INDEX idx_treatment_dose_drug ON treatment_dose (drug_id);
-- The to-do reads the doses due up to the end of today that are not given yet.
CREATE INDEX idx_treatment_dose_due ON treatment_dose (due_at);
