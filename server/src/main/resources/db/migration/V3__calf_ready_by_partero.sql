-- Feature A: the partero can mark a calf as ready before the 12 hour window.
-- Mirrors the new server-owned fields of the Calf entity. Flyway owns the
-- schema and Hibernate runs with ddl-auto=validate, so this file must stay in
-- sync with the entity metadata.

ALTER TABLE calf
    ADD COLUMN ready_by_partero    BOOLEAN      NOT NULL DEFAULT FALSE,
    ADD COLUMN ready_by_partero_at TIMESTAMP,
    ADD COLUMN ready_by_partero_by VARCHAR(255);
