-- Spec 024: guachera pens created by the vet (males, or females in transition),
-- at most 12 animals each, with their members and the log of pen moves.
-- Hibernate runs with ddl-auto=validate, so keep this file in sync with the
-- GuacheraPen, GuacheraPenMember and GuacheraPenMove entities. No foreign key
-- to calf: the module references it by id only.

CREATE TABLE guachera_pen (
    id         UUID         PRIMARY KEY,
    kind       VARCHAR(20)  NOT NULL,
    name       VARCHAR(60)  NOT NULL,
    created_by VARCHAR(255) NOT NULL,
    created_at TIMESTAMP    NOT NULL
);

-- One row per calf currently in a pen: the primary key keeps a calf in one pen only.
CREATE TABLE guachera_pen_member (
    calf_id   UUID         PRIMARY KEY,
    pen_id    UUID         NOT NULL REFERENCES guachera_pen (id),
    joined_by VARCHAR(255) NOT NULL,
    joined_at TIMESTAMP    NOT NULL
);

CREATE INDEX idx_guachera_pen_member_pen ON guachera_pen_member (pen_id);

CREATE TABLE guachera_pen_move (
    id          UUID         PRIMARY KEY,
    calf_id     UUID         NOT NULL,
    from_pen_id UUID         REFERENCES guachera_pen (id),
    to_pen_id   UUID         NOT NULL REFERENCES guachera_pen (id),
    moved_by    VARCHAR(255) NOT NULL,
    moved_at    TIMESTAMP    NOT NULL
);

CREATE INDEX idx_guachera_pen_move_calf ON guachera_pen_move (calf_id, moved_at);
