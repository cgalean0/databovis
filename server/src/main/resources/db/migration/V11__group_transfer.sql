-- Spec 024 S5: recría receives the groups guachera sends and can reject calves.
-- recria_arrival keeps the transfer group each calf came in (the guachera group
-- event id, NULL when it exited alone). guachera_return lists the calves recría
-- rejected, with the reason, until the guachera vet decides. Keep in sync with
-- the RecriaArrival and GuacheraReturn entities (ddl-auto=validate). No foreign
-- keys across modules: calves and groups are referenced by id only.

CREATE TABLE recria_arrival (
    calf_id           UUID         PRIMARY KEY,
    transfer_group_id UUID,
    sent_by           VARCHAR(255) NOT NULL,
    sent_at           TIMESTAMP    NOT NULL
);

CREATE TABLE guachera_return (
    calf_id     UUID         PRIMARY KEY,
    reason      VARCHAR(500) NOT NULL,
    rejected_by VARCHAR(255) NOT NULL,
    rejected_at TIMESTAMP    NOT NULL
);
