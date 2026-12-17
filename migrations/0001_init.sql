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
-- ATHLETICS ASSOCIATION OF DADRA AND NAGAR HAVELI AND DAMAN AND DIU
-- Seed data — run after schema.sql:
--   npx wrangler d1 execute dadra-athletics-db --remote --file=./seed.sql
-- (Local dev: --local instead of --remote)
-- Committee: names + posts ONLY. No home addresses are stored anywhere.

INSERT OR IGNORE INTO site_content (key, value) VALUES
  ('association_name', 'Athletics Association of Dadra and Nagar Haveli and Daman and Diu'),
  ('affiliation_line', 'Affiliated to Athletics Federation of India'),
  ('about_en', 'The Athletics Association of Dadra and Nagar Haveli and Daman and Diu is the governing body for the sport of athletics in the Union Territory. The Association promotes track and field athletics across Dadra and Nagar Haveli, Daman and Diu, organises Union Territory championships, and prepares athletes from the Union Territory for national-level competitions under the Athletics Federation of India.'),
  ('about_hi', 'एथलेटिक्स एसोसिएशन ऑफ दादरा और नगर हवेली और दमन और दीव, केंद्र शासित प्रदेश में एथलेटिक्स खेल की नियामक संस्था है। एसोसिएशन दादरा और नगर हवेली, दमन और दीव में ट्रैक और फील्ड एथलेटिक्स को बढ़ावा देता है, प्रदेश स्तरीय चैंपियनशिप आयोजित करता है और भारतीय एथलेटिक्स महासंघ के अंतर्गत प्रदेश के खिलाड़ियों को राष्ट्रीय स्तर की प्रतियोगिताओं के लिए तैयार करता है।'),
  ('about_us_en', 'We are the athletics family of the Union Territory of Dadra and Nagar Haveli and Daman and Diu. Working with our affiliated district associations, we conduct championships, selection trials, coaching camps and technical officials'' programmes, so that talented athletes from every corner of the Union Territory get a fair chance to compete, improve and progress to the national stage.'),
  ('about_us_hi', 'हम केंद्र शासित प्रदेश दादरा और नगर हवेली और दमन और दीव का एथलेटिक्स परिवार हैं। अपने संबद्ध जिला संघों के साथ मिलकर हम चैंपियनशिप, चयन ट्रायल, कोचिंग शिविर और तकनीकी अधिकारियों के कार्यक्रम आयोजित करते हैं, ताकि प्रदेश के हर कोने के प्रतिभाशाली खिलाड़ियों को प्रतिस्पर्धा करने, बेहतर बनने और राष्ट्रीय मंच तक पहुँचने का उचित अवसर मिले।'),
  ('activities_en', 'The Association conducts competitions and training in track events — sprints, middle and long distance running, hurdles, steeplechase and relays — and field events — long jump, high jump, triple jump, shot put, discus throw, javelin throw and hammer throw — along with cross country running, road running and race walking. It also organises coaching camps for athletes and training programmes for technical officials and coaches.'),
  ('activities_hi', 'एसोसिएशन ट्रैक इवेंट्स — स्प्रिंट, मध्यम और लंबी दूरी की दौड़, बाधा दौड़, स्टीपलचेज़ और रिले — और फील्ड इवेंट्स — लंबी कूद, ऊँची कूद, त्रिकूद, गोला फेंक, चक्का फेंक, भाला फेंक और हथौड़ा फेंक — के साथ-साथ क्रॉस कंट्री दौड़, रोड रनिंग और रेस वॉकिंग में प्रतियोगिताएँ और प्रशिक्षण आयोजित करता है। यह खिलाड़ियों के लिए कोचिंग शिविर और तकनीकी अधिकारियों व कोचों के लिए प्रशिक्षण कार्यक्रम भी आयोजित करता है।'),
  ('association_en', 'The Association is the apex body for athletics in the Union Territory, affiliated to the Athletics Federation of India. It prepares the annual athletics calendar, conducts Union Territory championships for all age groups, maintains Union Territory records, nominates teams for national championships, and represents the Union Territory in national athletics affairs. The Association works through its affiliated district associations in Dadra and Nagar Haveli, Daman and Diu.'),
  ('association_hi', 'एसोसिएशन केंद्र शासित प्रदेश में एथलेटिक्स की सर्वोच्च संस्था है और भारतीय एथलेटिक्स महासंघ से संबद्ध है। यह वार्षिक एथलेटिक्स कैलेंडर तैयार करता है, सभी आयु वर्गों के लिए प्रदेश स्तरीय चैंपियनशिप आयोजित करता है, प्रदेश रिकॉर्ड रखता है, राष्ट्रीय चैंपियनशिप के लिए टीमों का नामांकन करता है और राष्ट्रीय एथलेटिक्स मामलों में प्रदेश का प्रतिनिधित्व करता है। एसोसिएशन दादरा और नगर हवेली, दमन और दीव में अपने संबद्ध जिला संघों के माध्यम से कार्य करता है।'),
  ('president_message_en', 'The President''s message will be published here. The Association can add the President''s message text from the Admin Panel (Edit Website).'),
  ('president_message_hi', 'अध्यक्ष का संदेश यहाँ प्रकाशित किया जाएगा। एसोसिएशन एडमिन पैनल (वेबसाइट संपादित करें) से अध्यक्ष का संदेश जोड़ सकता है।'),
  ('president_name', 'Deepesh T. Tandel'),
  ('address', 'Silvassa, Dadra and Nagar Haveli and Daman and Diu — full office address to be updated from the Admin Panel'),
  ('phone', 'To be updated from the Admin Panel'),
  ('email', 'To be updated from the Admin Panel'),
  ('office_hours', '10:00 AM to 5:00 PM (update from Admin Panel)'),
  ('facebook_url', ''),
  ('instagram_url', ''),
  ('twitter_url', ''),
  ('youtube_url', ''),
  ('admin_password_hash', '');

INSERT OR IGNORE INTO hero_slides (id, caption_en, caption_hi, image_url, cls, sort_order) VALUES
  (1, 'Young athletes in action on the track', 'ट्रैक पर एक्शन में युवा खिलाड़ी', '', 'hero-1', 1),
  (2, 'On your marks — sprint events', 'अपने निशान पर — स्प्रिंट इवेंट', '', 'hero-2', 2),
  (3, 'Championship racing at its best', 'चैंपियनशिप दौड़ अपने सर्वश्रेष्ठ रूप में', '', 'hero-3', 3);

INSERT OR IGNORE INTO committee_members (id, name, role, note, photo_url, sort_order) VALUES
  (1, 'Deepesh T. Tandel', 'President', '', '', 1),
  (2, 'Ashish Patel', 'Vice President', '', '', 2),
  (3, 'Philia A. Thomas', 'Secretary', '', '', 3),
  (4, 'Prakashdas Hiralal Tandel', 'Treasurer', '', '', 4),
  (5, 'Kalyani Bendare', 'Executive Member', '', '', 5),
  (6, 'Joel Shaji', 'Executive Member', '', '', 6),
  (7, 'Niyati Patel', 'Executive Member', '', '', 7);

INSERT OR IGNORE INTO district_associations (id, name, detail, sort_order) VALUES
  (1, 'Dadra and Nagar Haveli District Athletics Association', 'District unit for Dadra and Nagar Haveli (Silvassa region). Office-bearer and contact details will be updated by the Association from the Admin Panel.', 1),
  (2, 'Daman District Athletics Association', 'District unit for Daman. Office-bearer and contact details will be updated by the Association from the Admin Panel.', 2),
  (3, 'Diu District Athletics Association', 'District unit for Diu. Office-bearer and contact details will be updated by the Association from the Admin Panel.', 3);

INSERT OR IGNORE INTO election_entries (id, title_en, title_hi, body_en, body_hi, sort_order) VALUES
  (1, 'Annual General Meeting', 'वार्षिक आम बैठक', 'Details of the Annual General Meeting of the Association — date, venue and agenda — will be published here. The Association can update this notice from the Admin Panel.', 'एसोसिएशन की वार्षिक आम बैठक का विवरण — तिथि, स्थान और कार्यसूची — यहाँ प्रकाशित किया जाएगा। एसोसिएशन एडमिन पैनल से यह सूचना अपडेट कर सकता है।', 1),
  (2, 'List of Elected / Nominated Office Bearers', 'निर्वाचित / मनोनीत पदाधिकारियों की सूची', 'The list of elected and nominated office bearers of the Association will be published here after the elections. The Association can publish the list from the Admin Panel.', 'चुनाव के बाद एसोसिएशन के निर्वाचित और मनोनीत पदाधिकारियों की सूची यहाँ प्रकाशित की जाएगी। एसोसिएशन एडमिन पैनल से सूची प्रकाशित कर सकता है।', 2),
  (3, 'List of Contesting Candidate After Scrutiny', 'जांच के बाद चुनाव लड़ने वाले उम्मीदवारों की सूची', 'The list of contesting candidates after scrutiny of nominations will be published here. The Association can publish the list from the Admin Panel.', 'नामांकन पत्रों की जांच के बाद चुनाव लड़ने वाले उम्मीदवारों की सूची यहाँ प्रकाशित की जाएगी। एसोसिएशन एडमिन पैनल से सूची प्रकाशित कर सकता है।', 3);

-- Editable website words (added 2026-12-12; also in 0002_editable_words.sql) --
INSERT OR IGNORE INTO site_content (key, value) VALUES
  ('nav_home_en', 'Home'),
  ('nav_home_hi', 'होम'),
  ('nav_about_en', 'About'),
  ('nav_about_hi', 'जानकारी'),
  ('nav_about_us_en', 'About Us'),
  ('nav_about_us_hi', 'हमारे बारे में'),
  ('nav_about_assoc_en', 'About the Association'),
  ('nav_about_assoc_hi', 'संघ के बारे में'),
  ('nav_association_en', 'Association'),
  ('nav_association_hi', 'संघ'),
  ('nav_districts_en', 'Affiliated District Association'),
  ('nav_districts_hi', 'संबद्ध जिला संघ'),
  ('nav_committee_en', 'Committee'),
  ('nav_committee_hi', 'समिति'),
  ('nav_president_en', 'President''s Message'),
  ('nav_president_hi', 'अध्यक्ष का संदेश'),
  ('nav_elections_en', 'Elections'),
  ('nav_elections_hi', 'चुनाव'),
  ('nav_documents_en', 'Documents'),
  ('nav_documents_hi', 'दस्तावेज़'),
  ('nav_circulars_en', 'Circulars'),
  ('nav_circulars_hi', 'परिपत्र'),
  ('nav_activities_en', 'Activities'),
  ('nav_activities_hi', 'गतिविधियाँ'),
  ('nav_events_en', 'Events'),
  ('nav_events_hi', 'कार्यक्रम'),
  ('nav_events_upcoming_en', 'Upcoming Events'),
  ('nav_events_upcoming_hi', 'आगामी कार्यक्रम'),
  ('nav_events_state_en', 'State Events'),
  ('nav_events_state_hi', 'प्रदेश कार्यक्रम'),
  ('nav_events_national_en', 'National Events'),
  ('nav_events_national_hi', 'राष्ट्रीय कार्यक्रम'),
  ('nav_results_en', 'Results'),
  ('nav_results_hi', 'परिणाम'),
  ('nav_athletes_en', 'Athletes'),
  ('nav_athletes_hi', 'खिलाड़ी'),
  ('nav_gallery_en', 'Gallery'),
  ('nav_gallery_hi', 'गैलरी'),
  ('nav_gallery_event_en', 'Event Gallery'),
  ('nav_gallery_event_hi', 'कार्यक्रम गैलरी'),
  ('nav_gallery_media_en', 'Media Gallery'),
  ('nav_gallery_media_hi', 'मीडिया गैलरी'),
  ('nav_news_en', 'News'),
  ('nav_news_hi', 'समाचार'),
  ('nav_contact_en', 'Contact'),
  ('nav_contact_hi', 'संपर्क'),
  ('heading_who_we_are_en', 'Who We Are'),
  ('heading_who_we_are_hi', 'हम कौन हैं'),
  ('heading_what_we_do_en', 'What We Do'),
  ('heading_what_we_do_hi', 'हम क्या करते हैं'),
  ('heading_latest_news_en', 'Latest News'),
  ('heading_latest_news_hi', 'ताज़ा समाचार'),
  ('heading_social_media_en', 'Social Media'),
  ('heading_social_media_hi', 'सोशल मीडिया'),
  ('heading_get_in_touch_en', 'Get In Touch'),
  ('heading_get_in_touch_hi', 'संपर्क करें'),
  ('heading_about_us_en', 'About Us'),
  ('heading_about_us_hi', 'हमारे बारे में'),
  ('heading_our_committee_en', 'Our Committee'),
  ('heading_our_committee_hi', 'हमारी समिति'),
  ('heading_association_en', 'Association'),
  ('heading_association_hi', 'संघ'),
  ('heading_districts_en', 'Affiliated District Associations'),
  ('heading_districts_hi', 'संबद्ध जिला संघ'),
  ('heading_committee_en', 'Committee'),
  ('heading_committee_hi', 'समिति'),
  ('heading_president_en', 'President''s Message'),
  ('heading_president_hi', 'अध्यक्ष का संदेश'),
  ('heading_elections_en', 'Elections'),
  ('heading_elections_hi', 'चुनाव'),
  ('heading_documents_en', 'Documents'),
  ('heading_documents_hi', 'दस्तावेज़'),
  ('heading_circulars_en', 'Circulars'),
  ('heading_circulars_hi', 'परिपत्र'),
  ('heading_activities_en', 'Activities'),
  ('heading_activities_hi', 'गतिविधियाँ'),
  ('heading_events_en', 'Events'),
  ('heading_events_hi', 'कार्यक्रम'),
  ('heading_results_en', 'Results'),
  ('heading_results_hi', 'परिणाम'),
  ('heading_athletes_en', 'Athletes'),
  ('heading_athletes_hi', 'खिलाड़ी'),
  ('heading_gallery_en', 'Gallery'),
  ('heading_gallery_hi', 'गैलरी'),
  ('heading_news_en', 'News'),
  ('heading_news_hi', 'समाचार'),
  ('heading_contact_en', 'Contact Us'),
  ('heading_contact_hi', 'संपर्क करें'),
  ('btn_read_more_en', 'Read More'),
  ('btn_read_more_hi', 'और पढ़ें'),
  ('btn_submit_en', 'Submit'),
  ('btn_submit_hi', 'भेजें'),
  ('btn_download_pdf_en', 'Download PDF'),
  ('btn_download_pdf_hi', 'PDF डाउनलोड करें'),
  ('label_your_name_en', 'Your Name'),
  ('label_your_name_hi', 'आपका नाम'),
  ('label_phone_en', 'Phone'),
  ('label_phone_hi', 'फ़ोन'),
  ('label_email_en', 'Email'),
  ('label_email_hi', 'ईमेल'),
  ('label_your_message_en', 'Your Message'),
  ('label_your_message_hi', 'आपका संदेश'),
  ('label_address_en', 'Address'),
  ('label_address_hi', 'पता'),
  ('label_timing_en', 'Timing'),
  ('label_timing_hi', 'समय'),
  ('menu_label_en', 'Menu'),
  ('menu_label_hi', 'मेनू'),
  ('footer_quick_links_en', 'Quick Links'),
  ('footer_quick_links_hi', 'त्वरित लिंक'),
  ('empty_committee_en', 'Committee members will be added from the Admin Panel.'),
  ('empty_committee_hi', 'समिति के सदस्य एडमिन पैनल से जोड़े जाएंगे।'),
  ('empty_news_en', 'News will be published here. Check back soon.'),
  ('empty_news_hi', 'समाचार यहाँ प्रकाशित किए जाएंगे। जल्द ही देखें।'),
  ('empty_social_en', 'Social media links will be added from the Admin Panel.'),
  ('empty_social_hi', 'सोशल मीडिया लिंक एडमिन पैनल से जोड़े जाएंगे।'),
  ('empty_committee_note_en', 'Office bearers of the Association. Photos and details can be updated from the Admin Panel.'),
  ('empty_committee_note_hi', 'संघ के पदाधिकारी। फोटो और विवरण एडमिन पैनल से अपडेट किए जा सकते हैं।'),
  ('empty_documents_en', 'No documents published yet. Documents (PDFs) can be uploaded from the Admin Panel.'),
  ('empty_documents_hi', 'अभी कोई दस्तावेज़ प्रकाशित नहीं हुआ है। दस्तावेज़ (PDF) एडमिन पैनल से अपलोड किए जा सकते हैं।'),
  ('empty_circulars_en', 'No circulars published yet. Circulars (PDFs) can be uploaded from the Admin Panel.'),
  ('empty_circulars_hi', 'अभी कोई परिपत्र प्रकाशित नहीं हुआ है। परिपत्र (PDF) एडमिन पैनल से अपलोड किए जा सकते हैं।'),
  ('empty_events_en', 'No events in this category yet. Events can be added from the Admin Panel.'),
  ('empty_events_hi', 'इस श्रेणी में अभी कोई कार्यक्रम नहीं है। कार्यक्रम एडमिन पैनल से जोड़े जा सकते हैं।'),
  ('empty_results_en', 'No results published yet. Results can be added from the Admin Panel.'),
  ('empty_results_hi', 'अभी कोई परिणाम प्रकाशित नहीं हुआ है। परिणाम एडमिन पैनल से जोड़े जा सकते हैं।'),
  ('empty_athletes_en', 'No athletes listed yet. Athletes can be added from the Admin Panel with a photo, name and details.'),
  ('empty_athletes_hi', 'अभी कोई खिलाड़ी सूचीबद्ध नहीं है। खिलाड़ी एडमिन पैनल से फोटो, नाम और विवरण के साथ जोड़े जा सकते हैं।'),
  ('empty_gallery_en', 'No photos in this gallery yet. Photos can be uploaded from the Admin Panel.'),
  ('empty_gallery_hi', 'इस गैलरी में अभी कोई फोटो नहीं है। फोटो एडमिन पैनल से अपलोड की जा सकती हैं।'),
  ('form_offline_en', 'Thank you! The online form needs the backend to be connected. Please contact the Association on the phone/email shown here.'),
  ('form_offline_hi', 'धन्यवाद! ऑनलाइन फॉर्म के लिए बैकएंड जुड़ा होना चाहिए। कृपया यहाँ दिए गए फ़ोन/ईमेल पर संपर्क करें।'),
  ('form_success_en', 'Thank you! Your message has been sent to the Association.'),
  ('form_success_hi', 'धन्यवाद! आपका संदेश संघ को भेज दिया गया है।'),
  ('form_error_en', 'Could not send. Please try again.'),
  ('form_error_hi', 'भेजा नहीं जा सका। कृपया फिर प्रयास करें।'),
  ('form_send_fail_en', 'Could not send. Please try again later.'),
  ('form_send_fail_hi', 'भेजा नहीं जा सका। कृपया बाद में फिर प्रयास करें।'),
  ('admin_panel_needed_en', 'Admin Panel needs the backend URL. Set window.AA_API_BASE in config.js after deploying the backend, then open the backend /admin link.'),
  ('admin_panel_needed_hi', 'एडमिन पैनल के लिए बैकएंड URL चाहिए। बैकएंड deploy करने के बाद config.js में window.AA_API_BASE सेट करें, फिर बैकएंड का /admin लिंक खोलें।'),
  ('president_tag', 'PRESIDENT'),
  ('site_description', 'Athletics Association of Dadra and Nagar Haveli and Daman and Diu — affiliated to Athletics Federation of India. Championships, results, athletes, news and district associations.');
