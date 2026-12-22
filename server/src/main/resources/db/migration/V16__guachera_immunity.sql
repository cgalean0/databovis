-- Passive immunity transfer per calf (feature 027): the guachera vet records the
-- serum Brix (%) measured by refractometry, ideally between 24 and 48 hours of
-- life. One row per calf; recording again replaces it. Kept after the calf
-- leaves guachera, so the dashboard can report every calf that went through it.

CREATE TABLE guachera_immunity_record (
    calf_id     UUID          PRIMARY KEY,
    serum_brix  NUMERIC(3, 1) NOT NULL,
    measured_at TIMESTAMP     NOT NULL,
    recorded_by VARCHAR(255)  NOT NULL,
    recorded_at TIMESTAMP     NOT NULL,
    CONSTRAINT ck_guachera_immunity_serum_brix CHECK (serum_brix BETWEEN 0 AND 20)
);
