-- Spec 020 (E1): staff directory and area assignments, without credentials
-- (login is feature 007). Mirrors the StaffMember entity. Flyway owns the
-- schema and Hibernate runs with ddl-auto=validate, so this file must stay in
-- sync with the entity metadata.

CREATE TABLE app_user (
    id    UUID         PRIMARY KEY,
    email VARCHAR(255) NOT NULL UNIQUE,
    name  VARCHAR(255) NOT NULL,
    role  VARCHAR(32)  NOT NULL
);

CREATE TABLE app_user_area (
    user_id UUID        NOT NULL REFERENCES app_user (id),
    area    VARCHAR(32) NOT NULL,
    PRIMARY KEY (user_id, area)
);
