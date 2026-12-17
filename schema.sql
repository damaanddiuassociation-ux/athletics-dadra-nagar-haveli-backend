-- ATHLETICS ASSOCIATION OF DADRA AND NAGAR HAVELI AND DAMAN AND DIU
-- Cloudflare D1 (SQLite) schema
-- Apply with:  npx wrangler d1 execute dadra-athletics-db --remote --file=./schema.sql
-- (Local dev:  npx wrangler d1 execute dadra-athletics-db --local  --file=./schema.sql)
-- This file is also copied as migrations/0001_init.sql for `wrangler d1 migrations apply`.
-- The seed data lives in seed.sql (run after this file).

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------- site content
-- One row per editable piece of website text. The Admin Panel "Edit Website"
-- tab reads/writes these rows; the public site reads them on every load.
-- Phone / email / address are placeholders until the Association fills them
-- in from the Admin Panel — nothing real is invented here.
CREATE TABLE IF NOT EXISTS site_content (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL DEFAULT ''
);

-- ----------------------------------------------------------------- hero slides
CREATE TABLE IF NOT EXISTS hero_slides (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  caption_en  TEXT NOT NULL DEFAULT '',
  caption_hi  TEXT NOT NULL DEFAULT '',
  image_url   TEXT NOT NULL DEFAULT '',
  cls         TEXT NOT NULL DEFAULT 'hero-1',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ------------------------------------------------------------ committee members
-- Names + posts ONLY. No home addresses, no occupations — never store them here.
CREATE TABLE IF NOT EXISTS committee_members (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  role        TEXT NOT NULL DEFAULT '',
  note        TEXT NOT NULL DEFAULT '',
  photo_url   TEXT NOT NULL DEFAULT '',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- --------------------------------------------------------- district associations
CREATE TABLE IF NOT EXISTS district_associations (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  detail      TEXT NOT NULL DEFAULT '',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ------------------------------------------------------------------- elections
CREATE TABLE IF NOT EXISTS election_entries (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title_en    TEXT NOT NULL,
  title_hi    TEXT NOT NULL DEFAULT '',
  body_en     TEXT NOT NULL DEFAULT '',
  body_hi     TEXT NOT NULL DEFAULT '',
  file_url    TEXT DEFAULT '',
  visible     INTEGER NOT NULL DEFAULT 1,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ------------------------------------------------------- documents & circulars
-- file_url is a data: URL (small PDF) uploaded from Admin, or an external link.
CREATE TABLE IF NOT EXISTS documents (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,
  date        TEXT NOT NULL DEFAULT '',
  body        TEXT NOT NULL DEFAULT '',
  file_url    TEXT NOT NULL DEFAULT '',
  visible     INTEGER NOT NULL DEFAULT 1,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS circulars (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,
  date        TEXT NOT NULL DEFAULT '',
  body        TEXT NOT NULL DEFAULT '',
  file_url    TEXT NOT NULL DEFAULT '',
  visible     INTEGER NOT NULL DEFAULT 1,
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ---------------------------------------------------------------------- events
-- category: upcoming / state / national
CREATE TABLE IF NOT EXISTS events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,
  category    TEXT NOT NULL DEFAULT 'upcoming',
  event_date  TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- --------------------------------------------------------------------- results
CREATE TABLE IF NOT EXISTS results (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,
  event_date  TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- -------------------------------------------------------------------- athletes
CREATE TABLE IF NOT EXISTS athletes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  event       TEXT NOT NULL DEFAULT '',
  detail      TEXT NOT NULL DEFAULT '',
  photo_url   TEXT NOT NULL DEFAULT '',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ------------------------------------------------------------------ news items
CREATE TABLE IF NOT EXISTS news_items (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,
  title_hi    TEXT NOT NULL DEFAULT '',
  body        TEXT NOT NULL DEFAULT '',
  body_hi     TEXT NOT NULL DEFAULT '',
  date        TEXT NOT NULL DEFAULT '',
  sort_order  INTEGER NOT NULL DEFAULT 0
);

-- ---------------------------------------------------------------- gallery items
-- kind: event / media. image_url is a data: URL uploaded from Admin (<1 MB).
CREATE TABLE IF NOT EXISTS gallery_items (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  caption     TEXT NOT NULL DEFAULT '',
  kind        TEXT NOT NULL DEFAULT 'event',
  image_url   TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ------------------------------------------------------------ contact messages
-- Messages from the website's Get In Touch form. Read-only in Admin.
CREATE TABLE IF NOT EXISTS contact_messages (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  phone       TEXT NOT NULL DEFAULT '',
  email       TEXT NOT NULL DEFAULT '',
  message     TEXT NOT NULL DEFAULT '',
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  notified    INTEGER NOT NULL DEFAULT 0
);
