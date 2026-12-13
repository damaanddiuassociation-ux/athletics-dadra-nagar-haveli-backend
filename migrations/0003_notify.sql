-- ATHLETICS ASSOCIATION OF DADRA AND NAGAR HAVELI AND DAMAN AND DIU
-- Migration 0003: add the notified flag to contact_messages, used by the
-- token-gated notify feed (GET /api/notify-feed, POST /api/notify-mark)
-- that the Muse scheduled job polls to email new Get In Touch messages.
-- Run ONCE on the live D1 database (wrangler d1 migrations apply tracks
-- applied migrations, so it will not re-run; do not run this file a second
-- time by hand in the D1 console or the ALTER will fail because the column
-- already exists).
ALTER TABLE contact_messages ADD COLUMN notified INTEGER NOT NULL DEFAULT 0;
