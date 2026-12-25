
-- Prevent duplicate enquiry submissions.
-- Multiple NULL submission IDs are allowed.

CREATE UNIQUE INDEX IF NOT EXISTS idx_leads_submission_id
ON leads (submission_id)
WHERE submission_id IS NOT NULL AND submission_id <> '';
