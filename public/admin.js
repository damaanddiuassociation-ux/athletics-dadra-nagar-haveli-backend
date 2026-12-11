/* Admin Panel — Athletics Association of Dadra and Nagar Haveli and Daman and Diu
   Talks to the Worker API on the same origin (/api/...). */
'use strict';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let token = localStorage.getItem('aa_admin_token') || '';
let tab = 'dashboard';
let editing = null; // {table, row}

const TABS = [
  ['dashboard', 'Dashboard'], ['content', 'Edit Website'], ['committee_members', 'Committee'],
  ['events', 'Events'], ['news_items', 'News'], ['results', 'Results'], ['athletes', 'Athletes'],
  ['gallery_items', 'Gallery Upload'], ['documents', 'Documents'], ['circulars', 'Circulars'],
  ['election_entries', 'Elections'], ['district_associations', 'Districts'],
  ['hero_slides', 'Hero Slides'], ['contact_messages', 'Messages'], ['settings', 'Settings']
];

// field definitions per table: [key, label, type]
// type: text | textarea | date | select:<options> | photo | readonly
const FIELDS = {
  hero_slides: [['caption_en', 'Caption (English)', 'text'], ['caption_hi', 'Caption (Hindi)', 'text'], ['image_url', 'Photo', 'photo'], ['cls', 'Style', 'select:hero-1,hero-2,hero-3'], ['sort_order', 'Order', 'text']],
  committee_members: [['name', 'Name', 'text'], ['role', 'Post', 'text'], ['note', 'Details', 'textarea'], ['photo_url', 'Photo', 'photo'], ['sort_order', 'Order', 'text']],
  district_associations: [['name', 'District Association Name', 'text'], ['detail', 'Details', 'textarea'], ['sort_order', 'Order', 'text']],
  election_entries: [['title_en', 'Title (English)', 'text'], ['title_hi', 'Title (Hindi)', 'text'], ['body_en', 'Details (English)', 'textarea'], ['body_hi', 'Details (Hindi)', 'textarea'], ['sort_order', 'Order', 'text']],
  documents: [['title', 'Title', 'text'], ['date', 'Date', 'date'], ['body', 'Details', 'textarea'], ['file_url', 'PDF file', 'pdf']],
  circulars: [['title', 'Title', 'text'], ['date', 'Date', 'date'], ['body', 'Details', 'textarea'], ['file_url', 'PDF file', 'pdf']],
  events: [['title', 'Event Title', 'text'], ['category', 'Category', 'select:upcoming,state,national'], ['event_date', 'Date', 'date'], ['description', 'Description', 'textarea'], ['sort_order', 'Order', 'text']],
  results: [['title', 'Result Title', 'text'], ['event_date', 'Date', 'date'], ['description', 'Result Details', 'textarea'], ['sort_order', 'Order', 'text']],
  athletes: [['name', 'Athlete Name', 'text'], ['event', 'Event / Sport', 'text'], ['detail', 'Details', 'textarea'], ['photo_url', 'Photo', 'photo'], ['sort_order', 'Order', 'text']],
  news_items: [['title', 'Title (English)', 'text'], ['title_hi', 'Title (Hindi)', 'text'], ['body', 'Body (English)', 'textarea'], ['body_hi', 'Body (Hindi)', 'textarea'], ['date', 'Date', 'date'], ['sort_order', 'Order', 'text']],
  gallery_items: [['caption', 'Caption', 'text'], ['kind', 'Gallery', 'select:event,media'], ['image_url', 'Photo', 'photo']],
  contact_messages: [['name', 'Name', 'readonly'], ['phone', 'Phone', 'readonly'], ['email', 'Email', 'readonly'], ['message', 'Message', 'readonly']]
};

const CONTENT_FIELDS = [
  ['association_name', 'Association Name', 'text'],
  ['affiliation_line', 'Affiliation Line', 'text'],
  ['about_en', 'About (English)', 'textarea'], ['about_hi', 'About (Hindi)', 'textarea'],
  ['about_us_en', 'About Us page (English)', 'textarea'], ['about_us_hi', 'About Us page (Hindi)', 'textarea'],
  ['activities_en', 'What We Do (English)', 'textarea'], ['activities_hi', 'What We Do (Hindi)', 'textarea'],
  ['association_en', 'Association page (English)', 'textarea'], ['association_hi', 'Association page (Hindi)', 'textarea'],
  ['president_name', "President's Name", 'text'],
  ['president_message_en', "President's Message (English)", 'textarea'],
  ['president_message_hi', "President's Message (Hindi)", 'textarea'],
  ['address', 'Office Address', 'textarea'], ['phone', 'Phone', 'text'], ['email', 'Email', 'text'],
  ['office_hours', 'Office Hours', 'text'],
  ['facebook_url', 'Facebook URL', 'text'], ['instagram_url', 'Instagram URL', 'text'],
  ['twitter_url', 'Twitter / X URL', 'text'], ['youtube_url', 'YouTube URL', 'text']
];

async function api(path, opts = {}) {
  const res = await fetch(path, {
    ...opts,
    headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}), ...(opts.headers || {}) }
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || ('Request failed (' + res.status + ')'));
  return data;
}
function showErr(msg) { const e = $('#adminError'); e.hidden = !msg; e.textContent = msg || ''; }
function showOk(msg) { const e = $('#adminOk'); e.hidden = !msg; e.textContent = msg || ''; if (msg) setTimeout(() => { e.hidden = true; }, 4000); }

function renderTabs() {
  $('#adminTabs').innerHTML = TABS.map(([id, label]) =>
    '<button type="button" data-tab="' + id + '" class="' + (tab === id ? 'on' : '') + '">' + label + '</button>').join('');
  document.querySelectorAll('#adminTabs button').forEach((b) =>
    b.addEventListener('click', () => { tab = b.dataset.tab; editing = null; renderTabs(); loadTab(); }));
}

function fieldInput([key, label, type], value) {
  const v = esc(value ?? '');
  let input = '';
  if (type === 'textarea') input = '<textarea name="' + key + '" rows="4">' + v + '</textarea>';
  else if (type === 'readonly') input = '<input name="' + key + '" value="' + v + '" readonly>';
  else if (type === 'date') input = '<input name="' + key + '" type="date" value="' + v + '">';
  else if (type && type.startsWith('select:')) {
    const opts = type.slice(7).split(',');
    input = '<select name="' + key + '">' + opts.map((o) => '<option value="' + o + '"' + (String(value) === o ? ' selected' : '') + '>' + o + '</option>').join('') + '</select>';
  } else if (type === 'photo') {
    input = (value ? '<img class="thumb" src="' + v + '" alt="">' : '') +
      '<input type="file" accept="image/*" data-photo-for="' + key + '">' +
      '<input name="' + key + '" type="hidden" value="' + v + '">' +
      '<small>Photo (JPG/PNG, under 1 MB). Leave empty to keep the current photo.</small>';
  } else if (type === 'pdf') {
    input = (value ? '<p><a href="' + v + '" target="_blank" rel="noopener">Current PDF</a></p>' : '') +
      '<input type="file" accept="application/pdf" data-pdf-for="' + key + '">' +
      '<input name="' + key + '" type="hidden" value="' + v + '">' +
      '<small>PDF (under 1 MB). Leave empty to keep the current file.</small>';
  } else input = '<input name="' + key + '" value="' + v + '">';
  return '<label>' + label + '</label>' + input;
}

function bindUploads(form) {
  form.querySelectorAll('[data-photo-for]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const f = inp.files[0];
      if (!f) return;
      if (f.size > 1000000) { alert('Photo is too large — use one under 1 MB.'); inp.value = ''; return; }
      const r = new FileReader();
      r.onload = () => { form.querySelector('[name="' + inp.dataset.photoFor + '"]').value = r.result; };
      r.readAsDataURL(f);
    });
  });
  form.querySelectorAll('[data-pdf-for]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const f = inp.files[0];
      if (!f) return;
      if (f.size > 1000000) { alert('PDF is too large — use one under 1 MB.'); inp.value = ''; return; }
      const r = new FileReader();
      r.onload = () => { form.querySelector('[name="' + inp.dataset.pdfFor + '"]').value = r.result; };
      r.readAsDataURL(f);
    });
  });
}

async function loadTab() {
  showErr(''); showOk('');
  const el = $('#tabContent');
  try {
    if (tab === 'dashboard') {
      const d = await api('/api/admin/dashboard');
      const c = d.counts;
      const label = { committee_members: 'Committee', district_associations: 'Districts', election_entries: 'Elections', documents: 'Documents', circulars: 'Circulars', events: 'Events', results: 'Results', athletes: 'Athletes', news_items: 'News', gallery_items: 'Gallery Photos', contact_messages: 'Messages' };
      el.innerHTML = '<h2>Dashboard</h2><div class="stat-grid">' +
        Object.entries(label).map(([k, l]) => '<div class="stat"><b>' + (c[k] || 0) + '</b><span>' + l + '</span></div>').join('') + '</div>' +
        '<h3>Latest Messages</h3>' + (d.recent_messages.length ? d.recent_messages.map((m) =>
          '<div class="msg"><b>' + esc(m.name) + '</b> (' + esc(m.phone || '') + ' ' + esc(m.email || '') + ')<br>' + esc(m.message) + '</div>').join('') : '<p>No messages yet.</p>') +
        '<h3>Upcoming Events</h3>' + (d.upcoming_events.length ? d.upcoming_events.map((e) =>
          '<div class="msg"><b>' + esc(e.title) + '</b> — ' + esc(e.event_date || '') + '</div>').join('') : '<p>No upcoming events yet. Add one from the Events tab.</p>');
      return;
    }
    if (tab === 'content') {
      const d = await api('/api/content');
      const s = d.settings || {};
      el.innerHTML = '<h2>Edit Website</h2><p>Change any text below and press Save — it goes live on the public website at once.</p>' +
        '<form id="contentForm">' + CONTENT_FIELDS.map((f) => fieldInput(f, s[f[0]])).join('') +
        '<button class="btn" type="submit">Save &amp; Go Live</button></form>';
      $('#contentForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const content = Object.fromEntries(new FormData(e.target).entries());
        await api('/api/admin/content', { method: 'POST', body: JSON.stringify({ content }) });
        showOk('Saved — the website now shows the new text.');
      });
      return;
    }
    if (tab === 'settings') {
      el.innerHTML = '<h2>Settings</h2><form id="pwForm">' +
        '<label>Current Password</label><input name="current" type="password" required>' +
        '<label>New Password (at least 6 characters)</label><input name="next" type="password" required minlength="6">' +
        '<button class="btn" type="submit">Change Password</button></form>' +
        '<p>After changing the password, use the new one for the next login. The password is stored only as a SHA-256 hash in the database — it is never written in the code.</p>';
      $('#pwForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        const b = Object.fromEntries(new FormData(e.target).entries());
        await api('/api/admin/change-password', { method: 'POST', body: JSON.stringify(b) });
        showOk('Password changed.');
        e.target.reset();
      });
      return;
    }
    // generic table tab
    const fields = FIELDS[tab];
    const d = await api('/api/admin/list?table=' + encodeURIComponent(tab));
    const rows = d.rows || [];
    const isMessages = tab === 'contact_messages';
    let html = '<h2>' + (TABS.find((t) => t[0] === tab) || [tab, tab])[1] + '</h2>';
    if (!isMessages) html += '<button class="btn blue" type="button" id="addBtn">+ Add New</button>';
    html += '<div id="editor"></div>';
    if (!rows.length) html += '<p>No rows yet.</p>';
    else {
      html += '<table><thead><tr>' + fields.map((f) => '<th>' + f[1] + '</th>').join('') + '<th>Actions</th></tr></thead><tbody>' +
        rows.map((r) => '<tr>' + fields.map(([k, , type]) => {
          const v = r[k];
          if (type === 'photo' && v) return '<td><img class="thumb" src="' + esc(v) + '" alt=""></td>';
          if (type === 'pdf' && v) return '<td><a href="' + esc(v) + '" target="_blank" rel="noopener">PDF</a></td>';
          return '<td>' + esc(v === null || v === undefined ? '' : String(v).slice(0, 80)) + '</td>';
        }).join('') + '<td class="row-actions">' +
        (isMessages
          ? '<button type="button" class="btn danger" data-del="' + r.id + '">Delete</button>'
          : '<button type="button" class="btn blue" data-edit="' + r.id + '">Edit</button> <button type="button" class="btn danger" data-del="' + r.id + '">Delete</button>') +
        '</td></tr>').join('') + '</tbody></table>';
    }
    el.innerHTML = html;
    const addBtn = $('#addBtn');
    if (addBtn) addBtn.addEventListener('click', () => openEditor(tab, {}));
    el.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
      const row = rows.find((r) => String(r.id) === b.dataset.edit);
      openEditor(tab, row || {});
    }));
    el.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', async () => {
      if (!confirm('Delete this row?')) return;
      await api('/api/admin/delete', { method: 'POST', body: JSON.stringify({ table: tab, id: Number(b.dataset.del) }) });
      showOk('Deleted.');
      loadTab();
    }));
  } catch (err) {
    showErr(err.message);
    if (/login/i.test(err.message)) doLogout();
  }
}

function openEditor(table, row) {
  const fields = FIELDS[table];
  const ed = $('#editor');
  ed.innerHTML = '<div class="editor"><h3>' + (row.id ? 'Edit' : 'Add New') + '</h3><form id="rowForm">' +
    (row.id ? '<input type="hidden" name="id" value="' + row.id + '">' : '') +
    fields.map((f) => fieldInput(f, row[f[0]])).join('') +
    '<button class="btn" type="submit">Save</button> ' +
    '<button class="btn grey" type="button" id="cancelEdit">Cancel</button></form></div>';
  const form = $('#rowForm');
  bindUploads(form);
  $('#cancelEdit').addEventListener('click', () => { ed.innerHTML = ''; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const r = Object.fromEntries(new FormData(form).entries());
    if (r.id) r.id = Number(r.id);
    // PDF data URLs go through the upload-doc endpoint (documents/circulars)
    const pdfField = fields.find((f) => f[2] === 'pdf');
    if (pdfField && r[pdfField[0]] && String(r[pdfField[0]]).startsWith('data:application/pdf')) {
      const up = await api('/api/admin/upload-doc', { method: 'POST', body: JSON.stringify({ table, title: r.title || 'Document', date: r.date || '', body: r.body || '', file_data: r[pdfField[0]] }) });
      showOk('PDF uploaded.');
      loadTab();
      return;
    }
    await api('/api/admin/save', { method: 'POST', body: JSON.stringify({ table, row: r }) });
    showOk('Saved.');
    loadTab();
  });
  ed.scrollIntoView({ behavior: 'smooth' });
}

function showAdmin() {
  $('#loginView').hidden = true;
  $('#adminView').hidden = false;
  renderTabs();
  loadTab();
}
function doLogout() {
  token = '';
  localStorage.removeItem('aa_admin_token');
  $('#adminView').hidden = true;
  $('#loginView').hidden = false;
}

document.addEventListener('DOMContentLoaded', () => {
  const siteUrl = (window.AA_SITE_URL || '').replace(/\/$/, '');
  if (siteUrl) $('#viewSite').href = siteUrl;
  else $('#viewSite').addEventListener('click', (e) => { e.preventDefault(); alert('Set the frontend Pages URL in admin.js (AA_SITE_URL) or open the Pages link directly.'); });
  $('#logoutBtn').addEventListener('click', doLogout);
  $('#loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#loginError');
    err.hidden = true;
    try {
      const d = await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: $('#password').value }) });
      token = d.token;
      localStorage.setItem('aa_admin_token', token);
      showAdmin();
    } catch (ex) {
      err.hidden = false;
      err.textContent = ex.message;
    }
  });
  if (token) showAdmin();
});
