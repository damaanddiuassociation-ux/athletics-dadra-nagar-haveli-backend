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
  sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS circulars (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  title       TEXT NOT NULL,
  date        TEXT NOT NULL DEFAULT '',
  body        TEXT NOT NULL DEFAULT '',
  file_url    TEXT NOT NULL DEFAULT '',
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
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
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
