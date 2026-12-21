-- Spec 024 S4: group events the guachera vet applies to several calves at once
-- (tratamiento, deslechar, egresar). Every calf of the group shares the same
-- date and, for TRATAMIENTO, the same treatment, which is also recorded on each
-- calf's own timeline. Keep in sync with the GroupEvent entity
-- (ddl-auto=validate). No foreign key to calf: referenced by id only.

CREATE TABLE guachera_group_event (
    id           UUID         PRIMARY KEY,
    type         VARCHAR(20)  NOT NULL,
    treatment    VARCHAR(120),
    applied_at   TIMESTAMP    NOT NULL,
    performed_by VARCHAR(255) NOT NULL,
    created_at   TIMESTAMP    NOT NULL
);

CREATE TABLE guachera_group_event_calf (
    event_id UUID NOT NULL REFERENCES guachera_group_event (id),
    calf_id  UUID NOT NULL,
    PRIMARY KEY (event_id, calf_id)
);

CREATE INDEX idx_guachera_group_event_calf ON guachera_group_event_calf (calf_id);
