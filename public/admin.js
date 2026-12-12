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
  ['twitter_url', 'Twitter / X URL', 'text'], ['youtube_url', 'YouTube URL', 'text'],
  ['', 'Buttons & Form Labels', 'section'],
  ['btn_read_more_en', 'Button: Read More (English)', 'text'], ['btn_read_more_hi', 'Button: Read More (Hindi)', 'text'],
  ['btn_submit_en', 'Button: Submit (English)', 'text'], ['btn_submit_hi', 'Button: Submit (Hindi)', 'text'],
  ['btn_download_pdf_en', 'Button: Download PDF (English)', 'text'], ['btn_download_pdf_hi', 'Button: Download PDF (Hindi)', 'text'],
  ['label_your_name_en', 'Form label: Your Name (English)', 'text'], ['label_your_name_hi', 'Form label: Your Name (Hindi)', 'text'],
  ['label_phone_en', 'Form label: Phone (English)', 'text'], ['label_phone_hi', 'Form label: Phone (Hindi)', 'text'],
  ['label_email_en', 'Form label: Email (English)', 'text'], ['label_email_hi', 'Form label: Email (Hindi)', 'text'],
  ['label_your_message_en', 'Form label: Your Message (English)', 'text'], ['label_your_message_hi', 'Form label: Your Message (Hindi)', 'text'],
  ['label_address_en', 'Label: Address (English)', 'text'], ['label_address_hi', 'Label: Address (Hindi)', 'text'],
  ['label_timing_en', 'Label: Timing (English)', 'text'], ['label_timing_hi', 'Label: Timing (Hindi)', 'text'],
  ['menu_label_en', 'Menu button (English)', 'text'], ['menu_label_hi', 'Menu button (Hindi)', 'text'],
  ['footer_quick_links_en', 'Footer: Quick Links (English)', 'text'], ['footer_quick_links_hi', 'Footer: Quick Links (Hindi)', 'text'],
  ['president_tag', 'President card tag', 'text'],
  ['site_description', 'Website description (browser tab / search)', 'textarea'],
  ['', 'Contact Form Messages', 'section'],
  ['form_offline_en', 'Form message: backend not connected (English)', 'textarea'], ['form_offline_hi', 'Form message: backend not connected (Hindi)', 'textarea'],
  ['form_success_en', 'Form message: sent (English)', 'textarea'], ['form_success_hi', 'Form message: sent (Hindi)', 'textarea'],
  ['form_error_en', 'Form message: could not send (English)', 'textarea'], ['form_error_hi', 'Form message: could not send (Hindi)', 'textarea'],
  ['form_send_fail_en', 'Form message: send failed (English)', 'textarea'], ['form_send_fail_hi', 'Form message: send failed (Hindi)', 'textarea'],
  ['admin_panel_needed_en', 'Alert: Admin Panel needs backend URL (English)', 'textarea'], ['admin_panel_needed_hi', 'Alert: Admin Panel needs backend URL (Hindi)', 'textarea'],
  ['', 'Empty Messages (shown when a section has no items yet)', 'section'],
  ['empty_committee_en', 'Empty message: Committee (English)', 'textarea'], ['empty_committee_hi', 'Empty message: Committee (Hindi)', 'textarea'],
  ['empty_news_en', 'Empty message: News (English)', 'textarea'], ['empty_news_hi', 'Empty message: News (Hindi)', 'textarea'],
  ['empty_social_en', 'Empty message: Social Media (English)', 'textarea'], ['empty_social_hi', 'Empty message: Social Media (Hindi)', 'textarea'],
  ['empty_committee_note_en', 'Committee page note (English)', 'textarea'], ['empty_committee_note_hi', 'Committee page note (Hindi)', 'textarea'],
  ['empty_documents_en', 'Empty message: Documents (English)', 'textarea'], ['empty_documents_hi', 'Empty message: Documents (Hindi)', 'textarea'],
  ['empty_circulars_en', 'Empty message: Circulars (English)', 'textarea'], ['empty_circulars_hi', 'Empty message: Circulars (Hindi)', 'textarea'],
  ['empty_events_en', 'Empty message: Events (English)', 'textarea'], ['empty_events_hi', 'Empty message: Events (Hindi)', 'textarea'],
  ['empty_results_en', 'Empty message: Results (English)', 'textarea'], ['empty_results_hi', 'Empty message: Results (Hindi)', 'textarea'],
  ['empty_athletes_en', 'Empty message: Athletes (English)', 'textarea'], ['empty_athletes_hi', 'Empty message: Athletes (Hindi)', 'textarea'],
  ['empty_gallery_en', 'Empty message: Gallery (English)', 'textarea'], ['empty_gallery_hi', 'Empty message: Gallery (Hindi)', 'textarea'],
  ['', 'Home Page Headings', 'section'],
  ['heading_who_we_are_en', 'Heading: Who We Are (English)', 'text'], ['heading_who_we_are_hi', 'Heading: Who We Are (Hindi)', 'text'],
  ['heading_what_we_do_en', 'Heading: What We Do (English)', 'text'], ['heading_what_we_do_hi', 'Heading: What We Do (Hindi)', 'text'],
  ['heading_latest_news_en', 'Heading: Latest News (English)', 'text'], ['heading_latest_news_hi', 'Heading: Latest News (Hindi)', 'text'],
  ['heading_social_media_en', 'Heading: Social Media (English)', 'text'], ['heading_social_media_hi', 'Heading: Social Media (Hindi)', 'text'],
  ['heading_get_in_touch_en', 'Heading: Get In Touch (English)', 'text'], ['heading_get_in_touch_hi', 'Heading: Get In Touch (Hindi)', 'text'],
  ['', 'Navigation Menu', 'section'],
  ['nav_home_en', 'Menu: Home (English)', 'text'], ['nav_home_hi', 'Menu: Home (Hindi)', 'text'],
  ['nav_about_en', 'Menu: About (English)', 'text'], ['nav_about_hi', 'Menu: About (Hindi)', 'text'],
  ['nav_about_us_en', 'Menu: About Us (English)', 'text'], ['nav_about_us_hi', 'Menu: About Us (Hindi)', 'text'],
  ['nav_about_assoc_en', 'Menu: About the Association (English)', 'text'], ['nav_about_assoc_hi', 'Menu: About the Association (Hindi)', 'text'],
  ['nav_association_en', 'Menu: Association (English)', 'text'], ['nav_association_hi', 'Menu: Association (Hindi)', 'text'],
  ['nav_districts_en', 'Menu: Affiliated District Association (English)', 'text'], ['nav_districts_hi', 'Menu: Affiliated District Association (Hindi)', 'text'],
  ['nav_committee_en', 'Menu: Committee (English)', 'text'], ['nav_committee_hi', 'Menu: Committee (Hindi)', 'text'],
  ['nav_president_en', "Menu: President's Message (English)", 'text'], ['nav_president_hi', "Menu: President's Message (Hindi)", 'text'],
  ['nav_elections_en', 'Menu: Elections (English)', 'text'], ['nav_elections_hi', 'Menu: Elections (Hindi)', 'text'],
  ['nav_documents_en', 'Menu: Documents (English)', 'text'], ['nav_documents_hi', 'Menu: Documents (Hindi)', 'text'],
  ['nav_circulars_en', 'Menu: Circulars (English)', 'text'], ['nav_circulars_hi', 'Menu: Circulars (Hindi)', 'text'],
  ['nav_activities_en', 'Menu: Activities (English)', 'text'], ['nav_activities_hi', 'Menu: Activities (Hindi)', 'text'],
  ['nav_events_en', 'Menu: Events (English)', 'text'], ['nav_events_hi', 'Menu: Events (Hindi)', 'text'],
  ['nav_events_upcoming_en', 'Menu: Upcoming Events (English)', 'text'], ['nav_events_upcoming_hi', 'Menu: Upcoming Events (Hindi)', 'text'],
  ['nav_events_state_en', 'Menu: State Events (English)', 'text'], ['nav_events_state_hi', 'Menu: State Events (Hindi)', 'text'],
  ['nav_events_national_en', 'Menu: National Events (English)', 'text'], ['nav_events_national_hi', 'Menu: National Events (Hindi)', 'text'],
  ['nav_results_en', 'Menu: Results (English)', 'text'], ['nav_results_hi', 'Menu: Results (Hindi)', 'text'],
  ['nav_athletes_en', 'Menu: Athletes (English)', 'text'], ['nav_athletes_hi', 'Menu: Athletes (Hindi)', 'text'],
  ['nav_gallery_en', 'Menu: Gallery (English)', 'text'], ['nav_gallery_hi', 'Menu: Gallery (Hindi)', 'text'],
  ['nav_gallery_event_en', 'Menu: Event Gallery (English)', 'text'], ['nav_gallery_event_hi', 'Menu: Event Gallery (Hindi)', 'text'],
  ['nav_gallery_media_en', 'Menu: Media Gallery (English)', 'text'], ['nav_gallery_media_hi', 'Menu: Media Gallery (Hindi)', 'text'],
  ['nav_news_en', 'Menu: News (English)', 'text'], ['nav_news_hi', 'Menu: News (Hindi)', 'text'],
  ['nav_contact_en', 'Menu: Contact (English)', 'text'], ['nav_contact_hi', 'Menu: Contact (Hindi)', 'text'],
  ['', 'Page Headings', 'section'],
  ['heading_about_us_en', 'Heading: About Us (English)', 'text'], ['heading_about_us_hi', 'Heading: About Us (Hindi)', 'text'],
  ['heading_our_committee_en', 'Heading: Our Committee (English)', 'text'], ['heading_our_committee_hi', 'Heading: Our Committee (Hindi)', 'text'],
  ['heading_association_en', 'Heading: Association (English)', 'text'], ['heading_association_hi', 'Heading: Association (Hindi)', 'text'],
  ['heading_districts_en', 'Heading: Affiliated District Associations (English)', 'text'], ['heading_districts_hi', 'Heading: Affiliated District Associations (Hindi)', 'text'],
  ['heading_committee_en', 'Heading: Committee (English)', 'text'], ['heading_committee_hi', 'Heading: Committee (Hindi)', 'text'],
  ['heading_president_en', "Heading: President's Message (English)", 'text'], ['heading_president_hi', "Heading: President's Message (Hindi)", 'text'],
  ['heading_elections_en', 'Heading: Elections (English)', 'text'], ['heading_elections_hi', 'Heading: Elections (Hindi)', 'text'],
  ['heading_documents_en', 'Heading: Documents (English)', 'text'], ['heading_documents_hi', 'Heading: Documents (Hindi)', 'text'],
  ['heading_circulars_en', 'Heading: Circulars (English)', 'text'], ['heading_circulars_hi', 'Heading: Circulars (Hindi)', 'text'],
  ['heading_activities_en', 'Heading: Activities (English)', 'text'], ['heading_activities_hi', 'Heading: Activities (Hindi)', 'text'],
  ['heading_events_en', 'Heading: Events (English)', 'text'], ['heading_events_hi', 'Heading: Events (Hindi)', 'text'],
  ['heading_results_en', 'Heading: Results (English)', 'text'], ['heading_results_hi', 'Heading: Results (Hindi)', 'text'],
  ['heading_athletes_en', 'Heading: Athletes (English)', 'text'], ['heading_athletes_hi', 'Heading: Athletes (Hindi)', 'text'],
  ['heading_gallery_en', 'Heading: Gallery (English)', 'text'], ['heading_gallery_hi', 'Heading: Gallery (Hindi)', 'text'],
  ['heading_news_en', 'Heading: News (English)', 'text'], ['heading_news_hi', 'Heading: News (Hindi)', 'text'],
  ['heading_contact_en', 'Heading: Contact Us (English)', 'text'], ['heading_contact_hi', 'Heading: Contact Us (Hindi)', 'text'],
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
  if (type === 'section') return '<h3 class="content-section">' + esc(label) + '</h3>';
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
