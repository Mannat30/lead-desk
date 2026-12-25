
-- Backfill existing note content from the legacy body column.
-- Preserve content that may already have been populated.

UPDATE notes
SET content = body
WHERE content IS NULL;
