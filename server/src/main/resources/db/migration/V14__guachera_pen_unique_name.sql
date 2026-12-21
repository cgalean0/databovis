-- Fix: a guachera pen name is unique, ignoring case and extra spaces, so two
-- "Corral 23" cannot exist. name_key holds the normalized name (lower case,
-- trimmed; the service also collapses inner spaces) and carries the constraint.
-- Pens that already share a name keep the oldest as is; the later ones get
-- " (2)", " (3)"... so the constraint can be created without deleting anything.

ALTER TABLE guachera_pen ADD COLUMN name_key VARCHAR(60);

UPDATE guachera_pen SET name_key = LOWER(TRIM(name));

UPDATE guachera_pen g
SET name = SUBSTRING(TRIM(g.name) FROM 1 FOR 54) || ' ('
        || CAST((SELECT COUNT(*) FROM guachera_pen o
                 WHERE o.name_key = g.name_key
                   AND (o.created_at < g.created_at OR (o.created_at = g.created_at AND o.id < g.id))) + 1
                AS VARCHAR(5))
        || ')'
WHERE EXISTS (SELECT 1 FROM guachera_pen o
              WHERE o.name_key = g.name_key
                AND (o.created_at < g.created_at OR (o.created_at = g.created_at AND o.id < g.id)));

UPDATE guachera_pen SET name_key = LOWER(TRIM(name));

ALTER TABLE guachera_pen ALTER COLUMN name_key SET NOT NULL;

ALTER TABLE guachera_pen ADD CONSTRAINT uq_guachera_pen_name_key UNIQUE (name_key);
