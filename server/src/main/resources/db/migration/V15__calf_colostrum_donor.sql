-- The partero records the cow whose colostrum fed the calf (optional): a
-- 10-digit SENASA number, like mother_cow. Existing calves keep it empty.

ALTER TABLE calf ADD COLUMN colostrum_donor_cow VARCHAR(10);
