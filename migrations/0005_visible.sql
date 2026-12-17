-- ATHLETICS ASSOCIATION OF DADRA AND NAGAR HAVELI AND DAMAN AND DIU
-- Migration 0005: add visible (Admin eye Hide/Show toggle) to
-- election_entries, documents and circulars. Rows with visible = 0 are
-- hidden from the public website but still shown in the Admin Panel.
-- Run ONCE on the live D1 database (wrangler d1 migrations apply tracks
-- applied migrations, so it will not re-run; do not run this file a second
-- time by hand in the D1 console or the ALTERs will fail because the
-- columns already exist). Note: the Worker also self-heals these columns
-- on GET /api/content, Admin list and Admin save, so the live site works
-- even before this migration is run by hand.
ALTER TABLE election_entries ADD COLUMN visible INTEGER NOT NULL DEFAULT 1;
ALTER TABLE documents ADD COLUMN visible INTEGER NOT NULL DEFAULT 1;
ALTER TABLE circulars ADD COLUMN visible INTEGER NOT NULL DEFAULT 1;
