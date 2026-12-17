// ATHLETICS ASSOCIATION OF DADRA AND NAGAR HAVELI AND DAMAN AND DIU — API
// (Cloudflare Worker + D1)
// Entry point: src/index.js — handles every /api/* call, serves the Admin
// Panel UI from ./public, and redirects / to /admin.
// No password is stored in this file. The admin password comes only from the
// Cloudflare secret ADMIN_PASSWORD (wrangler secret put ADMIN_PASSWORD).
// Changing the password stores only its SHA-256 hash in D1 site_content.
// Default local-test password is admin123 (see .dev.vars.example) — change it
// in Admin → Settings after the first login.

const TABLES = {
  hero_slides: ['caption_en', 'caption_hi', 'image_url', 'cls', 'sort_order'],
  committee_members: ['name', 'role', 'note', 'photo_url', 'sort_order'],
  district_associations: ['name', 'detail', 'sort_order'],
  election_entries: ['title_en', 'title_hi', 'body_en', 'body_hi', 'file_url', 'visible', 'sort_order'],
  documents: ['title', 'date', 'body', 'file_url', 'visible', 'sort_order'],
  circulars: ['title', 'date', 'body', 'file_url', 'visible', 'sort_order'],
  events: ['title', 'category', 'event_date', 'description', 'sort_order'],
  results: ['title', 'event_date', 'description', 'sort_order'],
  athletes: ['name', 'event', 'detail', 'photo_url', 'sort_order'],
  news_items: ['title', 'title_hi', 'body', 'body_hi', 'date', 'sort_order'],
  gallery_items: ['caption', 'kind', 'image_url'],
  contact_messages: ['name', 'phone', 'email', 'message'],
};

const LIST_TABLES = Object.keys(TABLES);

// Tables with an Admin eye Hide/Show toggle: rows with visible = 0 are
// excluded from the public site but still listed in Admin.
const VISIBLE_TABLES = ['election_entries', 'documents', 'circulars'];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function hmacHex(key, text) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function b64urlEncode(str) {
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str) {
  return atob(str.replace(/-/g, '+').replace(/_/g, '/'));
}

// Admin token: <base64url(expiryMs)>.<hmac(secret, expiryMs)>, valid 12 hours.
async function makeToken(env) {
  const exp = String(Date.now() + 12 * 60 * 60 * 1000);
  const sig = await hmacHex(env.ADMIN_PASSWORD || '', exp);
  return `${b64urlEncode(exp)}.${sig}`;
}

async function checkToken(env, req) {
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token || !env.ADMIN_PASSWORD) return false;
  const [expB64, sig] = token.split('.');
  if (!expB64 || !sig) return false;
  let exp;
  try { exp = b64urlDecode(expB64); } catch { return false; }
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  const expect = await hmacHex(env.ADMIN_PASSWORD, exp);
  return sig.length === expect.length &&
    [...sig].every((c, i) => c === expect[i]);
}

async function getStoredHash(env) {
  const row = await env.DB.prepare(
    "SELECT value FROM site_content WHERE key = 'admin_password_hash'"
  ).first();
  return row ? row.value : '';
}

async function verifyAdminPassword(env, password) {
  if (!password) return false;
  const stored = await getStoredHash(env);
  if (stored) return (await sha256Hex(password)) === stored;
  if (!env.ADMIN_PASSWORD) return false; // no secret configured -> login disabled
  return password === env.ADMIN_PASSWORD;
}

async function readJson(req) {
  try { return await req.json(); } catch { return {}; }
}

function need(body, fields) {
  return fields.filter((f) => body[f] === undefined || body[f] === null || body[f] === '');
}

async function handleApi(request, env) {
  const url = new URL(request.url);
  const parts = url.pathname.replace(/^\/api\//, '').split('/').filter(Boolean);
  const method = request.method;

  if (!env.DB) return json({ ok: false, error: 'Database not connected (D1 binding DB missing).' }, 500);

  // Self-heal: visible (eye Hide/Show) columns predate migration 0005 on
  // the live D1. If a column already exists its ALTER errors and is ignored.
  async function ensureVisibleColumns() {
    for (const t of VISIBLE_TABLES) {
      try {
        await env.DB.prepare(
          `ALTER TABLE ${t} ADD COLUMN visible INTEGER NOT NULL DEFAULT 1`
        ).run();
      } catch (e) { /* column already exists */ }
    }
  }

  // Self-heal: the live D1 gallery_items table predates the caption/kind
  // columns. Add any missing gallery columns; existing ones error and are
  // ignored.
  async function ensureGalleryColumns() {
    const cols = [
      "ALTER TABLE gallery_items ADD COLUMN caption TEXT NOT NULL DEFAULT ''",
      "ALTER TABLE gallery_items ADD COLUMN kind TEXT NOT NULL DEFAULT 'event'",
      "ALTER TABLE gallery_items ADD COLUMN image_url TEXT NOT NULL DEFAULT ''",
    ];
    for (const sql of cols) {
      try { await env.DB.prepare(sql).run(); } catch (e) { /* exists */ }
    }
  }

  try {
    // ------------------------------------------------------------ public GET
    if (method === 'GET' && parts[0] === 'content' && parts.length === 1) {
      const contentRows = await env.DB.prepare('SELECT key, value FROM site_content').all();
      const settings = {};
      for (const r of contentRows.results || []) {
        // Never leak secrets through the public content API.
        if (r.key === 'admin_password_hash' || r.key === 'notify_token') continue;
        settings[r.key] = r.value;
      }
      const out = { ok: true, settings };
      // Self-heal: election_entries.file_url (PDF link) predates migration
      // 0004 on the live D1. If the column already exists this errors and
      // is ignored.
      try {
        await env.DB.prepare(
          "ALTER TABLE election_entries ADD COLUMN file_url TEXT DEFAULT ''"
        ).run();
      } catch (e) { /* column already exists */ }
      await ensureVisibleColumns();
      const tableKey = {
        hero_slides: 'slides', committee_members: 'committee',
        district_associations: 'districts', election_entries: 'elections',
        documents: 'documents', circulars: 'circulars', events: 'events',
        results: 'results', athletes: 'athletes', news_items: 'news',
        gallery_items: 'gallery',
      };
      for (const [t, key] of Object.entries(tableKey)) {
        const order = t === 'gallery_items' ? 'id DESC' : 'sort_order ASC, id ASC';
        // Eye-hidden rows (visible = 0) never reach the public site.
        const where = VISIBLE_TABLES.includes(t) ? 'WHERE visible IS NULL OR visible <> 0 ' : '';
        const rows = await env.DB.prepare(`SELECT * FROM ${t} ${where}ORDER BY ${order}`).all();
        out[key] = rows.results || [];
      }
      return json(out);
    }

    // ----------------------------------------------------------- public POST
    // Get In Touch contact form.
    if (method === 'POST' && parts[0] === 'messages' && parts.length === 1) {
      const b = await readJson(request);
      const missing = need(b, ['name', 'message']);
      if (missing.length) return json({ ok: false, error: 'Missing: ' + missing.join(', ') }, 400);
      const r = await env.DB.prepare(
        'INSERT INTO contact_messages (name, phone, email, message) VALUES (?, ?, ?, ?)'
      ).bind(b.name, b.phone || '', b.email || '', b.message).run();
      return json({ ok: true, id: r.meta.last_row_id });
    }

    // ------------------------------------------- notify feed (email polling)
    // Token-gated feed for the Muse scheduled job that emails new contact
    // form messages to the Association. The token lives in D1 site_content
    // under key 'notify_token' (set via the Admin API, never in code).
    // GET /api/notify-feed?token=TOKEN -> {ok, messages:[...notified=0]}
    // POST /api/notify-mark {token, ids:[...]} -> {ok, marked}
    // POST /api/gallery-sync {token, photos:[{id, name}]} (Drive gallery)
    async function getNotifyToken() {
      const row = await env.DB.prepare(
        "SELECT value FROM site_content WHERE key = 'notify_token'"
      ).first();
      return row ? String(row.value || '') : '';
    }
    function tokensEqual(a, b) {
      if (!a || !b || a.length !== b.length) return false;
      let diff = 0;
      for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
      return diff === 0;
    }
    // Self-heal: create the notified column on first use (live D1 predates
    // migration 0003). If it already exists this errors and is ignored.
    async function ensureNotifiedColumn() {
      try {
        await env.DB.prepare(
          'ALTER TABLE contact_messages ADD COLUMN notified INTEGER NOT NULL DEFAULT 0'
        ).run();
      } catch (e) { /* column already exists */ }
    }
    if (method === 'GET' && parts[0] === 'notify-feed' && parts.length === 1) {
      const configured = await getNotifyToken();
      if (!configured) return json({ ok: false, error: 'notify token not configured' }, 503);
      const token = url.searchParams.get('token') || '';
      if (!tokensEqual(token, configured)) return json({ ok: false, error: 'Invalid notify token.' }, 401);
      await ensureNotifiedColumn();
      const rows = await env.DB.prepare(
        'SELECT id, name, phone, email, message, created_at FROM contact_messages WHERE notified = 0 OR notified IS NULL ORDER BY id ASC LIMIT 50'
      ).all();
      return json({ ok: true, messages: rows.results || [] });
    }
    if (method === 'POST' && parts[0] === 'notify-mark' && parts.length === 1) {
      const b = await readJson(request);
      const configured = await getNotifyToken();
      if (!configured) return json({ ok: false, error: 'notify token not configured' }, 503);
      if (!tokensEqual(String(b.token || ''), configured)) return json({ ok: false, error: 'Invalid notify token.' }, 401);
      const ids = Array.isArray(b.ids) ? b.ids.map((x) => Number(x)).filter((x) => Number.isInteger(x) && x > 0) : [];
      if (!ids.length) return json({ ok: false, error: 'No message ids given.' }, 400);
      await ensureNotifiedColumn();
      const placeholders = ids.map(() => '?').join(', ');
      const r = await env.DB.prepare(
        `UPDATE contact_messages SET notified = 1 WHERE id IN (${placeholders})`
      ).bind(...ids).run();
      return json({ ok: true, marked: (r.meta && r.meta.changes) || 0 });
    }

    // ------------------------------------- gallery sync (Drive folder)
    // Token-gated sync for the Muse scheduled job that lists the public
    // Google Drive "Gallery Photos" folder every 15 minutes and pushes the
    // photo list here, so the website Gallery updates automatically.
    // POST /api/gallery-sync {token, photos:[{id, name}, ...]}
    //   -> {ok, total, added, removed}
    // Drive-sourced rows are marked by image_url
    // https://drive.google.com/thumbnail?id=<drive_id>&sz=w1200 and
    // kind='event'. Admin-uploaded rows (data URLs / other links) are
    // never touched.
    if (method === 'POST' && parts[0] === 'gallery-sync' && parts.length === 1) {
      const b = await readJson(request);
      const configured = await getNotifyToken();
      if (!configured) return json({ ok: false, error: 'notify token not configured' }, 503);
      if (!tokensEqual(String(b.token || ''), configured)) return json({ ok: false, error: 'Invalid notify token.' }, 401);
      if (!Array.isArray(b.photos)) return json({ ok: false, error: 'photos must be an array.' }, 400);
      if (b.photos.length > 500) return json({ ok: false, error: 'Too many photos (max 500).' }, 400);
      await ensureGalleryColumns();
      const DRIVE_PREFIX = 'https://drive.google.com/thumbnail?id=';
      const driveUrl = (id) => `${DRIVE_PREFIX}${id}&sz=w1200`;
      const captionOf = (name) => {
        const base = String(name || '').replace(/\.[^.]+$/, '').trim();
        return base || 'Gallery Photo';
      };
      // Valid, de-duplicated photos from the request (invalid ids skipped).
      const wanted = new Map();
      for (const p of b.photos) {
        const id = p && typeof p.id === 'string' ? p.id : '';
        if (!/^[A-Za-z0-9_-]+$/.test(id)) continue;
        wanted.set(id, captionOf(p.name));
      }
      // Existing drive-sourced rows, keyed by drive id.
      const existingRows = await env.DB.prepare(
        "SELECT id, caption, image_url FROM gallery_items WHERE image_url LIKE 'https://drive.google.com/thumbnail?id=%'"
      ).all();
      const existing = new Map();
      for (const row of existingRows.results || []) {
        const m = String(row.image_url || '').match(/^https:\/\/drive\.google\.com\/thumbnail\?id=([A-Za-z0-9_-]+)/);
        if (m) existing.set(m[1], row);
      }
      let added = 0;
      let removed = 0;
      // Remove drive rows whose photo left the folder.
      for (const [driveId, row] of existing) {
        if (!wanted.has(driveId)) {
          await env.DB.prepare('DELETE FROM gallery_items WHERE id = ?').bind(row.id).run();
          removed++;
        }
      }
      // Insert new photos; refresh caption if the file was renamed.
      for (const [driveId, caption] of wanted) {
        const row = existing.get(driveId);
        if (!row) {
          await env.DB.prepare(
            "INSERT INTO gallery_items (caption, kind, image_url) VALUES (?, 'event', ?)"
          ).bind(caption, driveUrl(driveId)).run();
          added++;
        } else if (row.caption !== caption) {
          await env.DB.prepare(
            'UPDATE gallery_items SET caption = ? WHERE id = ?'
          ).bind(caption, row.id).run();
        }
      }
      return json({ ok: true, total: wanted.size, added, removed });
    }

    // ----------------------------------------------------------- admin login
    if (method === 'POST' && parts[0] === 'admin' && parts[1] === 'login') {
      const b = await readJson(request);
      if (!env.ADMIN_PASSWORD && !(await getStoredHash(env))) {
        return json({ ok: false, error: 'Admin password is not configured yet. Set the ADMIN_PASSWORD secret in Cloudflare (see README) and try again.' }, 503);
      }
      if (!(await verifyAdminPassword(env, b.password || ''))) {
        return json({ ok: false, error: 'Wrong password. Please try again.' }, 401);
      }
      return json({ ok: true, token: await makeToken(env) });
    }

    // ------------------------------------------------- everything below: admin
    if (parts[0] === 'admin') {
      if (!(await checkToken(env, request))) {
        return json({ ok: false, error: 'Admin login required.' }, 401);
      }

      if (method === 'POST' && parts[1] === 'change-password') {
        const b = await readJson(request);
        if (!b.current || !b.next || String(b.next).length < 6) {
          return json({ ok: false, error: 'New password must be at least 6 characters.' }, 400);
        }
        if (!(await verifyAdminPassword(env, b.current))) {
          return json({ ok: false, error: 'Current password is wrong.' }, 401);
        }
        await env.DB.prepare(
          "INSERT INTO site_content (key, value) VALUES ('admin_password_hash', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value"
        ).bind(await sha256Hex(b.next)).run();
        return json({ ok: true });
      }

      if (method === 'GET' && parts[1] === 'dashboard') {
        const q = async (sql) => (await env.DB.prepare(sql).first()) || {};
        const counts = {};
        for (const t of ['committee_members', 'district_associations', 'election_entries', 'documents', 'circulars', 'events', 'results', 'athletes', 'news_items', 'gallery_items', 'contact_messages']) {
          counts[t] = ((await q(`SELECT COUNT(*) AS n FROM ${t}`)).n) || 0;
        }
        const recent = await env.DB.prepare(
          'SELECT * FROM contact_messages ORDER BY id DESC LIMIT 5'
        ).all();
        const upcoming = await env.DB.prepare(
          "SELECT * FROM events WHERE category = 'upcoming' ORDER BY sort_order ASC LIMIT 5"
        ).all();
        return json({ ok: true, counts, recent_messages: recent.results || [], upcoming_events: upcoming.results || [] });
      }

      if (method === 'GET' && parts[1] === 'list') {
        const table = url.searchParams.get('table');
        if (!LIST_TABLES.includes(table)) return json({ ok: false, error: 'Unknown table.' }, 400);
        // Admin sees every row, hidden ones included (with visible value).
        if (VISIBLE_TABLES.includes(table)) await ensureVisibleColumns();
        const order = table === 'gallery_items' || table === 'contact_messages' ? 'id DESC' : 'sort_order ASC, id ASC';
        const rows = await env.DB.prepare(`SELECT * FROM ${table} ORDER BY ${order} LIMIT 500`).all();
        return json({ ok: true, rows: rows.results || [] });
      }

      if (method === 'POST' && parts[1] === 'save') {
        const b = await readJson(request);
        const table = b.table;
        if (!LIST_TABLES.includes(table)) return json({ ok: false, error: 'Unknown table.' }, 400);
        if (table === 'contact_messages') return json({ ok: false, error: 'Messages are read-only.' }, 400);
        if (VISIBLE_TABLES.includes(table)) await ensureVisibleColumns();
        if (table === 'election_entries') {
          // Self-heal file_url column (see /api/content) so an Admin save
          // works even before the public site has been fetched once.
          try {
            await env.DB.prepare(
              "ALTER TABLE election_entries ADD COLUMN file_url TEXT DEFAULT ''"
            ).run();
          } catch (e) { /* column already exists */ }
        }
        const cols = TABLES[table].filter((c) => b.row && b.row[c] !== undefined);
        if (!cols.length) return json({ ok: false, error: 'Nothing to save.' }, 400);
        if (b.row.id) {
          const set = cols.map((c) => `${c} = ?`).join(', ');
          await env.DB.prepare(`UPDATE ${table} SET ${set} WHERE id = ?`).bind(...cols.map((c) => b.row[c]), b.row.id).run();
          return json({ ok: true, id: b.row.id });
        }
        const r = await env.DB.prepare(
          `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`
        ).bind(...cols.map((c) => b.row[c])).run();
        return json({ ok: true, id: r.meta.last_row_id });
      }

      if (method === 'POST' && parts[1] === 'delete') {
        const b = await readJson(request);
        if (!LIST_TABLES.includes(b.table) || !b.id) return json({ ok: false, error: 'Unknown table or id.' }, 400);
        await env.DB.prepare(`DELETE FROM ${b.table} WHERE id = ?`).bind(b.id).run();
        return json({ ok: true });
      }

      // Edit Website: save site_content keys.
      if (method === 'POST' && parts[1] === 'content') {
        const b = await readJson(request);
        if (!b.content || typeof b.content !== 'object') return json({ ok: false, error: 'No content sent.' }, 400);
        const allowed = ['association_name', 'affiliation_line', 'about_en', 'about_hi', 'about_us_en', 'about_us_hi', 'activities_en', 'activities_hi', 'association_en', 'association_hi', 'president_message_en', 'president_message_hi', 'president_name', 'address', 'phone', 'email', 'office_hours', 'facebook_url', 'instagram_url', 'twitter_url', 'youtube_url',
          'nav_home_en', 'nav_home_hi', 'nav_about_en', 'nav_about_hi', 'nav_about_us_en', 'nav_about_us_hi', 'nav_about_assoc_en', 'nav_about_assoc_hi', 'nav_association_en', 'nav_association_hi', 'nav_districts_en', 'nav_districts_hi', 'nav_committee_en', 'nav_committee_hi', 'nav_president_en', 'nav_president_hi', 'nav_elections_en', 'nav_elections_hi', 'nav_documents_en', 'nav_documents_hi', 'nav_circulars_en', 'nav_circulars_hi', 'nav_activities_en', 'nav_activities_hi', 'nav_events_en', 'nav_events_hi', 'nav_events_upcoming_en', 'nav_events_upcoming_hi', 'nav_events_state_en', 'nav_events_state_hi', 'nav_events_national_en', 'nav_events_national_hi', 'nav_results_en', 'nav_results_hi', 'nav_athletes_en', 'nav_athletes_hi', 'nav_gallery_en', 'nav_gallery_hi', 'nav_gallery_event_en', 'nav_gallery_event_hi', 'nav_gallery_media_en', 'nav_gallery_media_hi', 'nav_news_en', 'nav_news_hi', 'nav_contact_en', 'nav_contact_hi', 'heading_who_we_are_en', 'heading_who_we_are_hi', 'heading_what_we_do_en', 'heading_what_we_do_hi', 'heading_latest_news_en', 'heading_latest_news_hi', 'heading_social_media_en', 'heading_social_media_hi', 'heading_get_in_touch_en', 'heading_get_in_touch_hi', 'heading_about_us_en', 'heading_about_us_hi', 'heading_our_committee_en', 'heading_our_committee_hi', 'heading_association_en', 'heading_association_hi', 'heading_districts_en', 'heading_districts_hi', 'heading_committee_en', 'heading_committee_hi', 'heading_president_en', 'heading_president_hi', 'heading_elections_en', 'heading_elections_hi', 'heading_documents_en', 'heading_documents_hi', 'heading_circulars_en', 'heading_circulars_hi', 'heading_activities_en', 'heading_activities_hi', 'heading_events_en', 'heading_events_hi', 'heading_results_en', 'heading_results_hi', 'heading_athletes_en', 'heading_athletes_hi', 'heading_gallery_en', 'heading_gallery_hi', 'heading_news_en', 'heading_news_hi', 'heading_contact_en', 'heading_contact_hi', 'btn_read_more_en', 'btn_read_more_hi', 'btn_submit_en', 'btn_submit_hi', 'btn_download_pdf_en', 'btn_download_pdf_hi', 'label_your_name_en', 'label_your_name_hi', 'label_phone_en', 'label_phone_hi', 'label_email_en', 'label_email_hi', 'label_your_message_en', 'label_your_message_hi', 'label_address_en', 'label_address_hi', 'label_timing_en', 'label_timing_hi', 'menu_label_en', 'menu_label_hi', 'footer_quick_links_en', 'footer_quick_links_hi', 'empty_committee_en', 'empty_committee_hi', 'empty_news_en', 'empty_news_hi', 'empty_social_en', 'empty_social_hi', 'empty_committee_note_en', 'empty_committee_note_hi', 'empty_documents_en', 'empty_documents_hi', 'empty_circulars_en', 'empty_circulars_hi', 'empty_events_en', 'empty_events_hi', 'empty_results_en', 'empty_results_hi', 'empty_athletes_en', 'empty_athletes_hi', 'empty_gallery_en', 'empty_gallery_hi', 'form_offline_en', 'form_offline_hi', 'form_success_en', 'form_success_hi', 'form_error_en', 'form_error_hi', 'form_send_fail_en', 'form_send_fail_hi', 'admin_panel_needed_en', 'admin_panel_needed_hi', 'president_tag', 'site_description', 'notify_token'];
        for (const [k, v] of Object.entries(b.content)) {
          if (!allowed.includes(k)) continue;
          await env.DB.prepare(
            'INSERT INTO site_content (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'
          ).bind(k, String(v ?? '')).run();
        }
        return json({ ok: true });
      }

      // Photo upload (gallery / hero / committee / athlete): base64 data URL <1 MB.
      if (method === 'POST' && parts[1] === 'upload') {
        const b = await readJson(request);
        if (!b.image_data || typeof b.image_data !== 'string' || !b.image_data.startsWith('data:image/')) {
          return json({ ok: false, error: 'Choose a photo first (JPG/PNG, under 1 MB).' }, 400);
        }
        if (b.image_data.length > 1400000) {
          return json({ ok: false, error: 'Photo is too large for the database. Use a photo under 1 MB.' }, 400);
        }
        if (b.table === 'gallery_items') {
          const r = await env.DB.prepare(
            'INSERT INTO gallery_items (caption, kind, image_url) VALUES (?, ?, ?)'
          ).bind(b.caption || 'Gallery Photo', b.kind || 'event', b.image_data).run();
          return json({ ok: true, id: r.meta.last_row_id, image_url: b.image_data });
        }
        // For committee / athletes / hero slides the Admin saves the data URL
        // into the row's photo_url / image_url field via /admin/save — this
        // endpoint just validates size and echoes it back.
        return json({ ok: true, image_url: b.image_data });
      }

      // Document / circular PDF upload: base64 data URL <1 MB.
      if (method === 'POST' && parts[1] === 'upload-doc') {
        const b = await readJson(request);
        if (!b.file_data || typeof b.file_data !== 'string' || !b.file_data.startsWith('data:application/pdf')) {
          return json({ ok: false, error: 'Choose a PDF file first (under 1 MB).' }, 400);
        }
        if (b.file_data.length > 1400000) {
          return json({ ok: false, error: 'PDF is too large for the database. Use a PDF under 1 MB.' }, 400);
        }
        const table = b.table === 'circulars' ? 'circulars' : 'documents';
        const r = await env.DB.prepare(
          `INSERT INTO ${table} (title, date, body, file_url) VALUES (?, ?, ?, ?)`
        ).bind(b.title || 'Document', b.date || '', b.body || '', b.file_data).run();
        return json({ ok: true, id: r.meta.last_row_id });
      }

      return json({ ok: false, error: 'Unknown admin action.' }, 404);
    }

    return json({ ok: false, error: 'Unknown API route.' }, 404);
  } catch (err) {
    return json({ ok: false, error: err && err.message ? err.message : 'Server error.' }, 500);
  }
}

// ---------------------------------------------------------------------------
// Worker entrypoint: /api/* goes to the D1 API above, / goes to the admin
// panel, everything else is served from ./public (the admin UI) via ASSETS.
// ---------------------------------------------------------------------------
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // CORS: the frontend is a different origin (Cloudflare Pages), so the
    // backend must answer preflights and allow cross-origin API calls.
    // The allowed origin can be locked down with the FRONTEND_ORIGIN secret;
    // by default the request's own Origin is reflected.
    const origin = request.headers.get('origin') || '*';
    const cors = {
      'Access-Control-Allow-Origin': env.FRONTEND_ORIGIN || origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'content-type, authorization',
      'Access-Control-Max-Age': '86400',
    };
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }
    if (url.pathname.startsWith('/api/')) {
      const res = await handleApi(request, env);
      const headers = new Headers(res.headers);
      for (const [k, v] of Object.entries(cors)) headers.set(k, v);
      return new Response(res.body, { status: res.status, headers });
    }
    if (url.pathname === '/') return Response.redirect(url.origin + '/admin', 302);
    return env.ASSETS.fetch(request);
  },
};
