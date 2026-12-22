-- 001_initial.down.sql
-- Reverses indexes added in 001_initial.up.sql without dropping user data

DROP INDEX IF EXISTS idx_candidate_resumes_candidate_id;
DROP INDEX IF EXISTS idx_company_users_email;
DROP INDEX IF EXISTS idx_candidates_status;
DROP INDEX IF EXISTS idx_candidates_email;
