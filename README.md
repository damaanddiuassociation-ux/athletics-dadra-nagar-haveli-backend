# Athletics Association of Dadra and Nagar Haveli and Daman and Diu — Backend

Cloudflare Worker + D1 database (free tier). Serves the public API and the
password-protected Admin Panel.

## Planned live links (SHORT)

- **Backend / Admin:** `https://dadraathleticsbackend.<your-subdomain>.workers.dev`
  - Admin Panel: `https://dadraathleticsbackend.<your-subdomain>.workers.dev/admin`
- **Frontend:** `https://dadraathletics.pages.dev` (see `../frontend/README.md`)

Worker name: **`dadraathleticsbackend`** (short, no hyphen).
GitHub repo name stays long — `athletics-dadra-nagar-haveli-backend` — only
the Cloudflare Worker name / live link is short, as requested.

## What it does

| Route | What it does |
|---|---|
| `GET /api/content` | Everything the public site renders: settings, hero slides, committee, districts, elections, documents, circulars, events, results, athletes, news, gallery |
| `POST /api/messages` | Get In Touch contact form → saved to `contact_messages` (read in Admin → Messages) |
| `POST /api/admin/login` | Admin login → 12-hour token |
| `GET /api/admin/dashboard` | Counts + latest messages + upcoming events |
| `GET /api/admin/list?table=…` | Rows of one table |
| `POST /api/admin/save` | Add / edit one row |
| `POST /api/admin/delete` | Delete one row |
| `POST /api/admin/content` | Edit Website — every word on the site |
| `POST /api/admin/upload` | Photo upload (data URL, <1 MB) |
| `POST /api/admin/upload-doc` | PDF upload for Documents / Circulars (<1 MB) |
| `POST /api/admin/change-password` | Change admin password (stored as SHA-256 hash only) |
| `GET /admin` | Admin Panel UI (served from `./public`) |

## Admin Panel tabs

Dashboard, Edit Website, Committee, Events, News, Results, Athletes,
Gallery Upload, Documents, Circulars, Elections, Districts, Hero Slides,
Messages, Settings.

## Deploy — backend first

```bash
cd backend
npm install

# 1. Create the D1 database (free) and paste the database_id into wrangler.toml
npx wrangler d1 create dadraathleticsdb

# 2. Create tables + seed data (committee 7, districts 3, elections 3, hero 3)
npx wrangler d1 execute dadraathleticsdb --remote --file=./schema.sql
npx wrangler d1 execute dadraathleticsdb --remote --file=./seed.sql
# (or: npx wrangler d1 migrations apply dadraathleticsdb --remote)

# 3. Set the admin password (NEVER in a file — Cloudflare stores the secret)
npx wrangler secret put ADMIN_PASSWORD
#    type your chosen password when asked

# 4. Deploy
npm run deploy
#    note the Workers URL it prints, e.g.
#    https://dadraathleticsbackend.<subdomain>.workers.dev
```

## Frontend connection

Put the Workers URL into `../frontend/config.js` as `window.AA_API_BASE`,
then deploy the frontend (see `../frontend/README.md`).

## Local development

```bash
cd backend
npm install
cp .dev.vars.example .dev.vars   # local-test password: admin123
npm run db:migrate:local
npm run dev                      # http://localhost:8787, admin at /admin
```

Change the password in Admin → Settings after the first login.

## Credentials — what is (and is not) in this repo

- **No password is written in any file in this project.** The admin password
  lives only in the Cloudflare secret `ADMIN_PASSWORD` (production) or in the
  git-ignored `.dev.vars` file (local dev).
- The seed contact details are placeholders ("To be updated from the Admin
  Panel") — the Association's real office address, phone and email must be
  filled in from Admin → Edit Website. Nothing is invented.
- Committee data is names + posts only. No home addresses are stored or
  shown anywhere.

## Binary files — push note

`public/assets/logo.jpg` and `public/assets/indian-athletics.jpg` are binary
images. They **cannot** be pushed through the GitHub connector's snapshot
push (text files only). Push them with `git` from a computer, or upload them
through the GitHub web UI (Add file → Upload files) into `public/assets/`
after the text files are in the repo.
