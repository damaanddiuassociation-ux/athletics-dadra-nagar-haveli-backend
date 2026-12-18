/* Admin Panel — Athletics Association of Dadra and Nagar Haveli and Daman and Diu
   Talks to the Worker API on the same origin (/api/...). */
'use strict';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let token = localStorage.getItem('aa_admin_token') || '';
let tab = 'dashboard';
let editing = null; // {table, row}

// Auto-logout: 2 minute inactivity / away = logout; panel activity timer reset karti hai.
const IDLE_LIMIT = 120000;
const IDLE_MSG = '2 minute kuch nahi kiya — suraksha ke liye logout ho gaya. Dobara login karo.';
const LAST_ACTIVE_KEY = 'dadraathletics_admin_last_active';
let idleTimer = null;
let lastActiveAt = Number(localStorage.getItem(LAST_ACTIVE_KEY)) || 0;
let lastActiveWrite = 0;
function writeLastActive(force) {
  if (!token) return;
  const now = Date.now();
  lastActiveAt = now;
  if (force || now - lastActiveWrite >= 5000) {
    try { localStorage.setItem(LAST_ACTIVE_KEY, String(now)); } catch (e) {}
    lastActiveWrite = now;
  }
}
function stopIdleTimer() { if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; } }
function idleLogout() {
  if (!token) return;
  doLogout();
  const err = $('#loginError');
  if (err) { err.hidden = false; err.textContent = IDLE_MSG; }
}
function scheduleIdleLogout() {
  stopIdleTimer();
  if (!token) return;
  const remaining = IDLE_LIMIT - (Date.now() - lastActiveAt);
  if (remaining <= 0) { idleLogout(); return; }
  idleTimer = setTimeout(() => {
    if (Date.now() - lastActiveAt >= IDLE_LIMIT) idleLogout(); else scheduleIdleLogout();
  }, remaining);
}
function markActivity() {
  if (!token || document.hidden) return;
  writeLastActive(false);
  scheduleIdleLogout();
}
function checkIdleOnReturn() {
  if (!token) return false;
  const stored = Number(localStorage.getItem(LAST_ACTIVE_KEY)) || 0;
  if (stored > lastActiveAt) lastActiveAt = stored;
  if (!lastActiveAt || Date.now() - lastActiveAt >= IDLE_LIMIT) { idleLogout(); return true; }
  scheduleIdleLogout();
  return false;
}
['pointerdown', 'touchstart', 'keydown', 'input', 'click'].forEach((ev) =>
  document.addEventListener(ev, markActivity, { passive: true }));
document.addEventListener('visibilitychange', () => {
  if (!token) return;
  if (document.hidden) writeLastActive(true); else checkIdleOnReturn();
});
window.addEventListener('pagehide', () => { if (token) writeLastActive(true); });
window.addEventListener('pageshow', () => { if (token) checkIdleOnReturn(); });

const TABS = [
  ['dashboard', 'Dashboard'], ['content', 'Edit Website'], ['committee_members', 'Committee'],
  ['events', 'Events'], ['news_items', 'News'], ['results', 'Results'], ['athletes', 'Athletes'],
  ['gallery_items', 'Gallery'], ['documents', 'Documents'], ['circulars', 'Circulars'],
  ['election_entries', 'Elections'], ['district_associations', 'Districts'],
  ['hero_slides', 'Hero Slides'], ['contact_messages', 'Messages'], ['settings', 'Settings']
];

// field definitions per table: [key, label, type]
// type: text | textarea | date | select:<options> | photo | readonly
const FIELDS = {
  hero_slides: [['caption_en', 'Caption (English)', 'text'], ['caption_hi', 'Caption (Hindi)', 'text'], ['image_url', 'Photo', 'photo'], ['cls', 'Style', 'select:hero-1,hero-2,hero-3'], ['sort_order', 'Order', 'text']],
  committee_members: [['name', 'Name', 'text'], ['role', 'Post', 'text'], ['note', 'Details', 'textarea'], ['photo_url', 'Photo', 'photo'], ['sort_order', 'Order', 'text']],
  district_associations: [['name', 'District Association Name', 'text'], ['detail', 'Details', 'textarea'], ['sort_order', 'Order', 'text']],
  election_entries: [['title_en', 'Title (English)', 'text'], ['title_hi', 'Title (Hindi)', 'text'], ['body_en', 'Details (English)', 'textarea'], ['body_hi', 'Details (Hindi)', 'textarea'], ['file_url', 'PDF Link / Upload', 'pdf'], ['sort_order', 'Order', 'text']],
  documents: [['title', 'Title', 'text'], ['date', 'Date', 'date'], ['body', 'Details', 'textarea'], ['file_url', 'PDF Link / Upload', 'pdf']],
  circulars: [['title', 'Title', 'text'], ['date', 'Date', 'date'], ['body', 'Details', 'textarea'], ['file_url', 'PDF Link / Upload', 'pdf']],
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

const TAB_ICONS = { dashboard: '🏠', content: '✏️', committee_members: '👥', events: '🏃', news_items: '📰', results: '🏆', athletes: '🥇', gallery_items: '🖼️', documents: '📄', circulars: '📢', election_entries: '🗳️', district_associations: '📍', hero_slides: '🎞️', contact_messages: '📩', settings: '⚙️' };
function renderTabs() {
  $('#adminTabs').innerHTML = TABS.map(([id, label]) =>
    '<button type="button" data-tab="' + id + '" class="' + (tab === id ? 'on' : '') + '">' + (TAB_ICONS[id] || '•') + ' ' + label + '</button>').join('');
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
      '<small>Photo (JPG/PNG). After choosing, crop it and pick the upload size below — the final photo must be under 1 MB.</small>' +
      '<div class="photo-tools" data-photo-tools-for="' + key + '" hidden>' +
        '<div class="ptools-row">' +
          '<label>Crop shape <select data-crop-ratio>' +
            '<option value="1">Square 1:1</option>' +
            '<option value="1.7778">Wide 16:9</option>' +
            '<option value="1.3333">4:3</option>' +
            '<option value="0">Original shape</option>' +
          '</select></label>' +
          '<label>Upload size <select data-size-kb>' +
            '<option value="0">Auto (up to 1 MB)</option>' +
            '<option value="100">100 KB</option>' +
            '<option value="200">200 KB</option>' +
            '<option value="500">500 KB</option>' +
            '<option value="1000">1 MB (max)</option>' +
          '</select></label>' +
        '</div>' +
        '<canvas class="pcrop-canvas" width="520" height="340"></canvas>' +
        '<p class="ptools-info" data-info>Drag the box to move it, drag a corner to resize.</p>' +
        '<div class="ptools-actions">' +
          '<button type="button" class="btn blue small" data-apply-crop>Crop &amp; Use This Photo</button>' +
          '<button type="button" class="btn grey small" data-use-original>Use Original (No Crop)</button>' +
        '</div>' +
        '<p class="ptools-final" data-final hidden></p>' +
      '</div>';
  } else if (type === 'pdf') {
    const isDataUrl = value && String(value).startsWith('data:');
    input = (value ? '<p><a href="' + v + '" target="_blank" rel="noopener">Current PDF</a></p>' : '') +
      '<label>PDF Link (Google Drive link paste karo — upload ki jagah)</label>' +
      '<input type="text" data-pdf-link-for="' + key + '" value="' + (isDataUrl ? '' : v) + '" placeholder="https://drive.google.com/file/d/...">' +
      '<small>PDF ko Google Drive par daal kar uska link yahan paste karo, phir Save dabao. Website par PDF khul jayega.</small>' +
      '<label>Ya PDF file upload karo</label>' +
      '<input type="file" accept="application/pdf" data-pdf-for="' + key + '">' +
      '<input name="' + key + '" type="hidden" value="' + v + '">' +
      '<small>PDF (under 1 MB). Link aur file dono khaali chhode to purana PDF hi rahega.</small>';
  } else input = '<input name="' + key + '" value="' + v + '">';
  return '<label>' + label + '</label>' + input;
}

/* ------------------------------------------------- photo crop + compress */
/* Hand-rolled canvas cropper: no external library. After a photo is chosen,
   the admin drags a crop box on a preview canvas, picks a crop shape and a
   target upload size, and the cropped + compressed JPEG is what gets saved.
   Original files up to 10 MB are accepted — compression shrinks them. */
const CROP_MAX_EDGE = 1600;       // longest side of the cropped output photo
const CROP_MIN_EDGE = 240;        // smallest we shrink to while chasing a size target
const BACKEND_MAX_BYTES = 950000; // stay safely under the ~1.4 MB data-URL limit
const CROP_MAX_FILE = 10000000;   // 10 MB original file

function dataUrlBytes(dataUrl) {
  const i = dataUrl.indexOf(',');
  return Math.floor((dataUrl.length - i - 1) * 3 / 4);
}
function fmtKB(bytes) {
  return bytes >= 102400 ? (bytes / 1048576).toFixed(2) + ' MB' : Math.round(bytes / 1024) + ' KB';
}

// Draw the image + dark overlay + crop box + corner handles on the preview canvas.
function drawCropPreview(st) {
  const ctx = st.canvas.getContext('2d');
  if (!ctx) return;
  const W = st.canvas.width, H = st.canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#222';
  ctx.fillRect(0, 0, W, H);
  ctx.drawImage(st.img, st.view.x, st.view.y, st.view.w, st.view.h);
  const b = st.box;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(st.view.x, st.view.y, st.view.w, b.y - st.view.y);
  ctx.fillRect(st.view.x, b.y + b.h, st.view.w, st.view.y + st.view.h - (b.y + b.h));
  ctx.fillRect(st.view.x, b.y, b.x - st.view.x, b.h);
  ctx.fillRect(b.x + b.w, b.y, st.view.x + st.view.w - (b.x + b.w), b.h);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.strokeRect(b.x, b.y, b.w, b.h);
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#0b4f9c';
  [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].forEach(([x, y]) => {
    ctx.fillRect(x - 6, y - 6, 12, 12);
    ctx.strokeRect(x - 6, y - 6, 12, 12);
  });
}

function cropRatio(st) {
  return st.ratio > 0 ? st.ratio : st.img.naturalWidth / st.img.naturalHeight;
}

// Largest centred box of the current ratio that fits inside the image view.
function defaultCropBox(st) {
  const v = st.view, r = cropRatio(st);
  let w = v.w - 16, h = w / r;
  if (h > v.h - 16) { h = v.h - 16; w = h * r; }
  return { x: v.x + (v.w - w) / 2, y: v.y + (v.h - h) / 2, w, h };
}

function clampBox(st, b) {
  const v = st.view;
  b.w = Math.max(40, Math.min(b.w, v.w));
  b.h = Math.max(40, Math.min(b.h, v.h));
  b.x = Math.max(v.x, Math.min(b.x, v.x + v.w - b.w));
  b.y = Math.max(v.y, Math.min(b.y, v.y + v.h - b.h));
  return b;
}

function canvasPos(st, e) {
  const r = st.canvas.getBoundingClientRect();
  return {
    x: (e.clientX - r.left) * (st.canvas.width / r.width),
    y: (e.clientY - r.top) * (st.canvas.height / r.height)
  };
}

function cropHandleAt(st, p) {
  const b = st.box;
  const pts = { nw: [b.x, b.y], ne: [b.x + b.w, b.y], sw: [b.x, b.y + b.h], se: [b.x + b.w, b.y + b.h] };
  for (const [h, [x, y]] of Object.entries(pts)) {
    if (Math.abs(p.x - x) <= 12 && Math.abs(p.y - y) <= 12) return h;
  }
  return null;
}

function bindCropCanvas(st) {
  const cv = st.canvas;
  cv.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    cv.setPointerCapture(e.pointerId);
    const p = canvasPos(st, e);
    const handle = cropHandleAt(st, p);
    if (handle) st.drag = { mode: 'resize', handle, start: p, box0: { ...st.box } };
    else if (p.x >= st.box.x && p.x <= st.box.x + st.box.w && p.y >= st.box.y && p.y <= st.box.y + st.box.h) {
      st.drag = { mode: 'move', start: p, box0: { ...st.box } };
    } else {
      // Start a fresh box centred where the user tapped.
      const r = cropRatio(st), v = st.view;
      let w = Math.min(160, v.w - 16), h = w / r;
      if (h > v.h - 16) { h = v.h - 16; w = h * r; }
      st.box = clampBox(st, { x: p.x - w / 2, y: p.y - h / 2, w, h });
      st.drag = { mode: 'move', start: p, box0: { ...st.box } };
      drawCropPreview(st);
    }
  });
  cv.addEventListener('pointermove', (e) => {
    if (!st.drag) return;
    const p = canvasPos(st, e);
    const dx = p.x - st.drag.start.x, dy = p.y - st.drag.start.y;
    const v = st.view, r = cropRatio(st), b0 = st.drag.box0;
    if (st.drag.mode === 'move') {
      st.box = clampBox(st, { x: b0.x + dx, y: b0.y + dy, w: b0.w, h: b0.h });
    } else {
      // Resize from the dragged corner, keeping the crop ratio.
      let w = b0.w, h = b0.h, x = b0.x, y = b0.y;
      const hd = st.drag.handle;
      if (hd.includes('e')) w = b0.w + dx;
      if (hd.includes('s')) h = b0.h + dy;
      if (hd.includes('w')) w = b0.w - dx;
      if (hd.includes('n')) h = b0.h - dy;
      // Keep the ratio: drive from whichever side moved more.
      if (Math.abs(w - b0.w) >= Math.abs(h - b0.h) * r) h = w / r; else w = h * r;
      w = Math.max(40, w); h = w / r;
      if (hd.includes('w')) x = b0.x + b0.w - w;
      if (hd.includes('n')) y = b0.y + b0.h - h;
      // Clamp inside the image view.
      if (x < v.x) { w -= v.x - x; x = v.x; h = w / r; }
      if (y < v.y) { h -= v.y - y; y = v.y; w = h * r; }
      if (x + w > v.x + v.w) { w = v.x + v.w - x; h = w / r; }
      if (y + h > v.y + v.h) { h = v.y + v.h - y; w = h * r; }
      st.box = clampBox(st, { x, y, w, h });
    }
    drawCropPreview(st);
  });
  const endDrag = () => { st.drag = null; };
  cv.addEventListener('pointerup', endDrag);
  cv.addEventListener('pointercancel', endDrag);
}

// Crop the chosen box out of the original image, then compress (JPEG quality
// steps, then shrinking) until it fits the target size. Returns
// { dataUrl, bytes, w, h, hitTarget }.
function cropAndCompress(st, targetKB) {
  const target = targetKB > 0 ? targetKB * 1024 : BACKEND_MAX_BYTES;
  const scale = st.img.naturalWidth / st.view.w;
  const sx = Math.max(0, (st.box.x - st.view.x) * scale);
  const sy = Math.max(0, (st.box.y - st.view.y) * scale);
  const sw = Math.min(st.img.naturalWidth - sx, st.box.w * scale);
  const sh = Math.min(st.img.naturalHeight - sy, st.box.h * scale);
  // Full-size cropped canvas (longest edge capped at CROP_MAX_EDGE).
  const k = Math.min(1, CROP_MAX_EDGE / Math.max(sw, sh));
  let cw = Math.max(1, Math.round(sw * k)), ch = Math.max(1, Math.round(sh * k));
  const full = document.createElement('canvas');
  full.width = cw; full.height = ch;
  full.getContext('2d').drawImage(st.img, sx, sy, sw, sh, 0, 0, cw, ch);
  const qualities = [0.92, 0.85, 0.78, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2];
  let cur = full, out = null;
  for (;;) {
    for (const q of qualities) {
      const url = cur.toDataURL('image/jpeg', q);
      const bytes = dataUrlBytes(url);
      if (bytes <= target || q === qualities[qualities.length - 1]) {
        out = { dataUrl: url, bytes, w: cur.width, h: cur.height, hitTarget: bytes <= target };
        if (bytes <= target) return out;
      }
    }
    // Still too big: shrink by 20% and try again.
    if (Math.max(cur.width, cur.height) <= CROP_MIN_EDGE) return out;
    const nw = Math.max(1, Math.round(cur.width * 0.8)), nh = Math.max(1, Math.round(cur.height * 0.8));
    const smaller = document.createElement('canvas');
    smaller.width = nw; smaller.height = nh;
    smaller.getContext('2d').drawImage(cur, 0, 0, nw, nh);
    cur = smaller;
  }
}

function setupPhotoCrop(toolsEl, img, hiddenInput, form, defaultRatio) {
  const canvas = toolsEl.querySelector('.pcrop-canvas');
  const ratioSel = toolsEl.querySelector('[data-crop-ratio]');
  const sizeSel = toolsEl.querySelector('[data-size-kb]');
  const infoEl = toolsEl.querySelector('[data-info]');
  const finalEl = toolsEl.querySelector('[data-final]');
  ratioSel.value = String(defaultRatio);
  const scale = Math.min(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight);
  const st = {
    img, toolsEl, hiddenInput, form, canvas,
    originalDataUrl: hiddenInput.value, // keep the untouched original to restore
    ratio: parseFloat(ratioSel.value) || 0,
    view: {
      w: img.naturalWidth * scale, h: img.naturalHeight * scale,
      x: (canvas.width - img.naturalWidth * scale) / 2,
      y: (canvas.height - img.naturalHeight * scale) / 2
    },
    box: null, drag: null
  };
  st.box = defaultCropBox(st);
  drawCropPreview(st);
  bindCropCanvas(st);
  ratioSel.addEventListener('change', () => {
    st.ratio = parseFloat(ratioSel.value) || 0;
    const c = { x: st.box.x + st.box.w / 2, y: st.box.y + st.box.h / 2 };
    let w = st.box.w, h = w / cropRatio(st);
    if (h > st.view.h - 16) { h = st.view.h - 16; w = h * cropRatio(st); }
    st.box = clampBox(st, { x: c.x - w / 2, y: c.y - h / 2, w, h });
    drawCropPreview(st);
  });
  infoEl.textContent = 'Original: ' + fmtKB(dataUrlBytes(hiddenInput.value)) + ' • ' +
    img.naturalWidth + ' × ' + img.naturalHeight + ' px. Drag the box to move it, drag a corner to resize.';
  finalEl.hidden = true;
  toolsEl.querySelector('[data-apply-crop]').addEventListener('click', () => {
    const res = cropAndCompress(st, parseInt(sizeSel.value, 10) || 0);
    hiddenInput.value = res.dataUrl;
    let thumb = form.querySelector('img.thumb');
    if (thumb) thumb.src = res.dataUrl;
    else {
      thumb = document.createElement('img');
      thumb.className = 'thumb'; thumb.src = res.dataUrl; thumb.alt = '';
      const fileInp = form.querySelector('[data-photo-for]');
      if (fileInp) fileInp.parentElement.insertBefore(thumb, fileInp);
    }
    finalEl.hidden = false;
    finalEl.classList.toggle('warn', !res.hitTarget);
    finalEl.textContent = 'Final: ~' + fmtKB(res.bytes) + ' • ' + res.w + ' × ' + res.h + ' px' +
      (res.hitTarget ? ' — ready to save.' : ' — smallest possible, the chosen size could not be reached.');
  });
  toolsEl.querySelector('[data-use-original]').addEventListener('click', () => {
    hiddenInput.value = st.originalDataUrl;
    const thumb = form.querySelector('img.thumb');
    if (thumb) thumb.src = st.originalDataUrl;
    const bytes = dataUrlBytes(st.originalDataUrl);
    finalEl.hidden = false;
    finalEl.classList.toggle('warn', bytes > BACKEND_MAX_BYTES);
    finalEl.textContent = bytes > BACKEND_MAX_BYTES
      ? 'Original is ~' + fmtKB(bytes) + ' — over 1 MB, it may fail to save. Please crop it or pick a smaller size.'
      : 'Using original photo: ~' + fmtKB(bytes) + ' • ' + img.naturalWidth + ' × ' + img.naturalHeight + ' px — ready to save.';
  });
}

function bindUploads(form, table) {
  form.querySelectorAll('[data-photo-for]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const f = inp.files[0];
      if (!f) return;
      if (f.size > CROP_MAX_FILE) { alert('Photo is too large — use one under 10 MB.'); inp.value = ''; return; }
      const hiddenInput = form.querySelector('[name="' + inp.dataset.photoFor + '"]');
      const toolsEl = form.querySelector('[data-photo-tools-for="' + inp.dataset.photoFor + '"]');
      const r = new FileReader();
      r.onload = () => {
        hiddenInput.value = r.result; // keep the original until the user crops
        const img = new Image();
        img.onload = () => {
          if (!toolsEl) return;
          toolsEl.hidden = false;
          // Committee / athlete photos are square 1:1; gallery / hero start wide.
          const defRatio = (table === 'committee_members' || table === 'athletes') ? '1' : '1.7778';
          setupPhotoCrop(toolsEl, img, hiddenInput, form, defRatio);
        };
        img.onerror = () => alert('That file could not be opened as a photo.');
        img.src = r.result;
      };
      r.readAsDataURL(f);
    });
  });
  form.querySelectorAll('[data-pdf-link-for]').forEach((inp) => {
    inp.addEventListener('input', () => {
      form.querySelector('[name="' + inp.dataset.pdfLinkFor + '"]').value = inp.value.trim();
    });
  });
  form.querySelectorAll('[data-pdf-for]').forEach((inp) => {
    inp.addEventListener('change', () => {
      const f = inp.files[0];
      if (!f) return;
      if (f.size > 1000000) { alert('PDF is too large — use one under 1 MB.'); inp.value = ''; return; }
      const r = new FileReader();
      r.onload = () => {
        form.querySelector('[name="' + inp.dataset.pdfFor + '"]').value = r.result;
        const linkInp = form.querySelector('[data-pdf-link-for="' + inp.dataset.pdfFor + '"]');
        if (linkInp) linkInp.value = '';
      };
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
      const c = d.counts || {};
      const label = { committee_members: 'Committee', district_associations: 'Districts', election_entries: 'Elections', documents: 'Documents', circulars: 'Circulars', events: 'Events', results: 'Results', athletes: 'Athletes', news_items: 'News', gallery_items: 'Gallery Photos', contact_messages: 'Messages' };
      const stats = [
        ['committee_members', 'Committee Members', '👥'], ['district_associations', 'Districts', '📍'],
        ['events', 'Events', '🏃'], ['news_items', 'News', '📰'],
        ['athletes', 'Athletes', '🥇'], ['contact_messages', 'Messages', '📩']
      ];
      const bars = Object.entries(label).map(([k, l]) => [l, c[k] || 0]).sort((a, b) => b[1] - a[1]).slice(0, 8);
      const barMax = Math.max(1, ...bars.map((b) => b[1]));
      const totalEvents = c.events || 0;
      const upcoming = (d.upcoming_events || []).length;
      const otherEvents = Math.max(0, totalEvents - upcoming);
      const pct = totalEvents ? Math.round(upcoming / totalEvents * 100) : 0;
      const donutBg = totalEvents
        ? 'conic-gradient(#0d9488 0 ' + pct + '%, #dbe4ef ' + pct + '% 100%)'
        : 'conic-gradient(#dbe4ef 0 100%)';
      el.innerHTML = '<h1 class="welcome">Welcome back, Admin 👋</h1>' +
        '<p class="welcome-sub">Athletics Association of Dadra and Nagar Haveli and Daman and Diu — website ki poori jaankari ek nazar me.</p>' +
        '<div class="stat-grid">' + stats.map(([k, l, icon]) =>
          '<div class="stat"><span class="stat-icon">' + icon + '</span><b>' + (c[k] || 0) + '</b><span>' + l + '</span></div>').join('') + '</div>' +
        '<div class="chart-grid">' +
          '<div class="dash-card"><h3>Content by Section</h3><p>Sabse zyada items wale top 8 sections</p>' +
            bars.map(([l, n]) => '<div class="bar-row"><span>' + l + '</span><div class="bar-track"><div class="bar-fill" style="width:' + Math.round(n / barMax * 100) + '%"></div></div><b>' + n + '</b></div>').join('') + '</div>' +
          '<div class="dash-card"><h3>Events</h3><p>Upcoming events vs baaki events</p><div class="donut-wrap">' +
            '<div class="donut" style="background:' + donutBg + '"><div class="donut-inner"><b>' + totalEvents + '</b><span>Total events</span></div></div>' +
            '<div class="legend"><span class="dot" style="background:#0d9488"></span>Upcoming: <b>' + upcoming + '</b><br>' +
            '<span class="dot" style="background:#dbe4ef"></span>Baaki events: <b>' + otherEvents + '</b></div></div></div>' +
        '</div>' +
        '<div class="dash-lists">' +
          '<div class="dash-card"><h3>Latest Messages</h3>' + (d.recent_messages.length ? d.recent_messages.map((m) =>
            '<div class="msg"><b>' + esc(m.name) + '</b> (' + esc(m.phone || '') + ' ' + esc(m.email || '') + ')<br>' + esc(m.message) + '</div>').join('') : '<p>No messages yet.</p>') + '</div>' +
          '<div class="dash-card"><h3>Upcoming Events</h3>' + (d.upcoming_events.length ? d.upcoming_events.map((e) =>
            '<div class="msg"><b>' + esc(e.title) + '</b> — ' + esc(e.event_date || '') + '</div>').join('') : '<p>No upcoming events yet. Add one from the Events tab.</p>') + '</div>' +
        '</div>';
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
    // Elections/Documents/Circulars get an eye Hide/Show toggle per row.
    const eyeTables = ['election_entries', 'documents', 'circulars'];
    const hasEye = eyeTables.includes(tab);
    let html = '<h2>' + (TABS.find((t) => t[0] === tab) || [tab, tab])[1] + '</h2>';
    if (!isMessages) html += '<button class="btn blue" type="button" id="addBtn">+ Add New</button>';
    html += '<div id="editor"></div>';
    if (!rows.length) html += '<p>No rows yet.</p>';
    else {
      html += '<div class="table-wrap"><table><thead><tr>' + fields.map((f) => '<th>' + f[1] + '</th>').join('') + '<th>Actions</th></tr></thead><tbody>' +
        rows.map((r) => {
          const hidden = hasEye && Number(r.visible) === 0;
          return '<tr' + (hidden ? ' class="row-hidden"' : '') + '>' + fields.map(([k, , type]) => {
          const v = r[k];
          if (type === 'photo' && v) return '<td><img class="thumb" src="' + esc(v) + '" alt=""></td>';
          if (type === 'pdf' && v) return '<td><a href="' + esc(v) + '" target="_blank" rel="noopener">PDF</a></td>';
          return '<td>' + esc(v === null || v === undefined ? '' : String(v).slice(0, 80)) + '</td>';
        }).join('') + '<td class="row-actions">' +
        (isMessages
          ? '<button type="button" class="btn danger" data-del="' + r.id + '">Delete</button>'
          : (hasEye
              ? '<button type="button" class="btn eye" data-eye="' + r.id + '" title="' + (hidden ? 'Show karo' : 'Hide karo') + '">' + (hidden ? '🙈' : '👁️') + '</button> '
              : '') +
            '<button type="button" class="btn blue" data-edit="' + r.id + '">Edit</button> <button type="button" class="btn danger" data-del="' + r.id + '">Delete</button>') +
        '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    el.innerHTML = html;
    const addBtn = $('#addBtn');
    if (addBtn) addBtn.addEventListener('click', () => openEditor(tab, {}));
    el.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => {
      const row = rows.find((r) => String(r.id) === b.dataset.edit);
      openEditor(tab, row || {});
    }));
    el.querySelectorAll('[data-eye]').forEach((b) => b.addEventListener('click', async () => {
      const row = rows.find((r) => String(r.id) === b.dataset.eye);
      if (!row) return;
      const next = Number(row.visible) === 0 ? 1 : 0;
      b.disabled = true;
      try {
        await api('/api/admin/save', { method: 'POST', body: JSON.stringify({ table: tab, row: { id: row.id, visible: next } }) });
        row.visible = next;
        const tr = b.closest('tr');
        if (tr) tr.classList.toggle('row-hidden', next === 0);
        b.textContent = next === 0 ? '🙈' : '👁️';
        b.title = next === 0 ? 'Show karo' : 'Hide karo';
        showOk(next === 0 ? 'Hide kar diya — website par nahi dikhega.' : 'Show kar diya — website par dikhega.');
      } catch (err) {
        showErr(err.message);
      } finally {
        b.disabled = false;
      }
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
  bindUploads(form, table);
  $('#cancelEdit').addEventListener('click', () => { ed.innerHTML = ''; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const r = Object.fromEntries(new FormData(form).entries());
    if (r.id) r.id = Number(r.id);
    // Newly uploaded PDF files (data URLs) for documents/circulars go
    // through the upload-doc endpoint. A pasted Drive/other link, an
    // unchanged existing PDF, and Elections PDFs save normally via
    // /api/admin/save with file_url as-is.
    const pdfField = fields.find((f) => f[2] === 'pdf');
    if (pdfField && (table === 'documents' || table === 'circulars') &&
        r[pdfField[0]] && String(r[pdfField[0]]).startsWith('data:application/pdf') &&
        String(r[pdfField[0]]) !== String(row[pdfField[0]] || '')) {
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
  scheduleIdleLogout();
  $('#loginView').hidden = true;
  $('#adminView').hidden = false;
  renderTabs();
  loadTab();
}
function doLogout() {
  stopIdleTimer();
  token = '';
  localStorage.removeItem('aa_admin_token');
  try { localStorage.removeItem(LAST_ACTIVE_KEY); } catch (e) {}
  if ($('#password')) $('#password').value = '';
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
      writeLastActive(true);
      showAdmin();
    } catch (ex) {
      err.hidden = false;
      err.textContent = ex.message;
    }
  });
  if (token && !checkIdleOnReturn()) showAdmin();
});
