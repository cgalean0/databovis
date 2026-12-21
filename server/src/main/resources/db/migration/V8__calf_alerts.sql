-- Spec 022: sick-calf alerts raised by field staff. Mirrors the CalfAlert entity
-- and its symptom element collection. Hibernate runs with ddl-auto=validate, so
-- keep this file in sync with the entity metadata. No foreign key to calf: the
-- module references it by id only; caravana and senasa_id are a snapshot taken
-- when the alert is raised.

CREATE TABLE calf_alert (
    id           UUID          PRIMARY KEY,
    area         VARCHAR(16)   NOT NULL,
    calf_id      UUID          NOT NULL,
    -- calf_id while the alert is not closed, NULL once closed: one open alert per calf (S-A1).
    open_calf_id UUID          UNIQUE,
    caravana     VARCHAR(255),
    senasa_id    VARCHAR(255),
    note         VARCHAR(500),
    status       VARCHAR(16)   NOT NULL,
    reported_by  VARCHAR(255)  NOT NULL,
    reported_at  TIMESTAMP     NOT NULL,
    seen_by      VARCHAR(255),
    seen_at      TIMESTAMP,
    closed_by    VARCHAR(255),
    closed_at    TIMESTAMP,
    closing_note VARCHAR(2000)
);

CREATE INDEX idx_calf_alert_area_status ON calf_alert (area, status);
CREATE INDEX idx_calf_alert_calf ON calf_alert (calf_id);
CREATE INDEX idx_calf_alert_reported_by ON calf_alert (reported_by);

CREATE TABLE calf_alert_symptom (
    alert_id UUID        NOT NULL REFERENCES calf_alert (id),
    symptom  VARCHAR(16) NOT NULL,
    PRIMARY KEY (alert_id, symptom)
);
