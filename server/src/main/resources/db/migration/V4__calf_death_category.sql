-- Feature 007: replace single free-text death_cause with a structured
-- category (enum) plus an optional explanatory detail (mandatory when OTRA).
-- Flyway owns the schema and Hibernate runs with ddl-auto=validate, so the
-- column names and lengths must match Calf.java.

ALTER TABLE calf
    RENAME COLUMN death_cause TO death_detail;

ALTER TABLE calf
    ADD COLUMN death_category VARCHAR(32);
