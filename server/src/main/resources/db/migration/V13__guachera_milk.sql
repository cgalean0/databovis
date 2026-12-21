-- Spec 024 S9: the vet's feeding delay per calf (0-3 weeks, no row means no delay)
-- and the daily milk record (temperature, time and Brix) of each toma.
-- Hibernate runs with ddl-auto=validate, so keep this file in sync with the
-- GuacheraFeedingDelay and GuacheraMilkRecord entities. No foreign key to calf:
-- the module references it by id only.

CREATE TABLE guachera_feeding_delay (
    calf_id UUID         PRIMARY KEY,
    weeks   INTEGER      NOT NULL,
    set_by  VARCHAR(255) NOT NULL,
    set_at  TIMESTAMP    NOT NULL,
    CONSTRAINT ck_guachera_feeding_delay_weeks CHECK (weeks BETWEEN 1 AND 3)
);

-- One row per date and toma: a second record of the same toma replaces it.
CREATE TABLE guachera_milk_record (
    id          UUID          PRIMARY KEY,
    record_date DATE          NOT NULL,
    toma        VARCHAR(10)   NOT NULL,
    temperature NUMERIC(4, 1) NOT NULL,
    record_time TIME          NOT NULL,
    brix        NUMERIC(4, 1) NOT NULL,
    recorded_by VARCHAR(255)  NOT NULL,
    recorded_at TIMESTAMP     NOT NULL,
    CONSTRAINT uq_guachera_milk_record UNIQUE (record_date, toma)
);
