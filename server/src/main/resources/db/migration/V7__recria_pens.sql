-- Spec 021: recría pens, diets, feed-bunk readings and pen moves. Mirrors the
-- Pen, Diet, PenDietChange, FeedReading and PenMove entities and adds the pen
-- column to the stay. Hibernate runs with ddl-auto=validate, so keep this file
-- in sync with the entity metadata. No foreign key to calf: the module
-- references it by id only. Stays admitted before this feature keep pen_id NULL.

CREATE TABLE recria_diet (
    id                    UUID          PRIMARY KEY,
    name                  VARCHAR(120)  NOT NULL,
    kg_per_animal_per_day NUMERIC(6, 2) NOT NULL,
    created_by            VARCHAR(255)  NOT NULL,
    created_at            TIMESTAMP     NOT NULL
);

CREATE TABLE recria_pen (
    id                    UUID          PRIMARY KEY,
    number                INTEGER       NOT NULL UNIQUE,
    name                  VARCHAR(60)   NOT NULL,
    location              VARCHAR(4000),
    diet_id               UUID          REFERENCES recria_diet (id),
    kg_per_animal_per_day NUMERIC(6, 2)
);

CREATE TABLE recria_pen_diet_change (
    id             UUID          PRIMARY KEY,
    pen_id         UUID          NOT NULL REFERENCES recria_pen (id),
    from_diet_name VARCHAR(120),
    from_kg        NUMERIC(6, 2),
    to_diet_name   VARCHAR(120)  NOT NULL,
    to_kg          NUMERIC(6, 2) NOT NULL,
    reason         VARCHAR(500),
    changed_by     VARCHAR(255)  NOT NULL,
    changed_at     TIMESTAMP     NOT NULL
);

CREATE INDEX idx_recria_pen_diet_change_pen ON recria_pen_diet_change (pen_id, changed_at);

CREATE TABLE recria_feed_reading (
    id          UUID         PRIMARY KEY,
    pen_id      UUID         NOT NULL REFERENCES recria_pen (id),
    score       INTEGER      NOT NULL,
    note        VARCHAR(500),
    recorded_by VARCHAR(255) NOT NULL,
    recorded_at TIMESTAMP    NOT NULL
);

CREATE INDEX idx_recria_feed_reading_pen ON recria_feed_reading (pen_id, recorded_at);

CREATE TABLE recria_pen_move (
    id          UUID         PRIMARY KEY,
    calf_id     UUID         NOT NULL,
    from_pen_id UUID         REFERENCES recria_pen (id),
    to_pen_id   UUID         NOT NULL REFERENCES recria_pen (id),
    moved_by    VARCHAR(255) NOT NULL,
    moved_at    TIMESTAMP    NOT NULL
);

CREATE INDEX idx_recria_pen_move_calf ON recria_pen_move (calf_id, moved_at);

ALTER TABLE recria_stay ADD COLUMN pen_id UUID REFERENCES recria_pen (id);

CREATE INDEX idx_recria_stay_pen ON recria_stay (pen_id);

INSERT INTO recria_pen (id, number, name) VALUES ('00000000-0000-0000-0021-000000000001', 1, 'Corral 1');
INSERT INTO recria_pen (id, number, name) VALUES ('00000000-0000-0000-0021-000000000002', 2, 'Corral 2');
INSERT INTO recria_pen (id, number, name) VALUES ('00000000-0000-0000-0021-000000000003', 3, 'Corral 3');
INSERT INTO recria_pen (id, number, name) VALUES ('00000000-0000-0000-0021-000000000004', 4, 'Corral 4');
INSERT INTO recria_pen (id, number, name) VALUES ('00000000-0000-0000-0021-000000000005', 5, 'Corral 5');
INSERT INTO recria_pen (id, number, name) VALUES ('00000000-0000-0000-0021-000000000006', 6, 'Corral 6');
INSERT INTO recria_pen (id, number, name) VALUES ('00000000-0000-0000-0021-000000000007', 7, 'Corral 7');
INSERT INTO recria_pen (id, number, name) VALUES ('00000000-0000-0000-0021-000000000008', 8, 'Corral 8');
INSERT INTO recria_pen (id, number, name) VALUES ('00000000-0000-0000-0021-000000000009', 9, 'Corral 9');
INSERT INTO recria_pen (id, number, name) VALUES ('00000000-0000-0000-0021-000000000010', 10, 'Corral 10');
INSERT INTO recria_pen (id, number, name) VALUES ('00000000-0000-0000-0021-000000000011', 11, 'Corral 11');
INSERT INTO recria_pen (id, number, name) VALUES ('00000000-0000-0000-0021-000000000012', 12, 'Corral 12');
