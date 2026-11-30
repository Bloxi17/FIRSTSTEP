-- First Step Senior Secondary School, Chhindwara
-- Cloudflare D1 Schema & Starter Seed Migration

CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS banners (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  img_path TEXT NOT NULL,
  caption TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS gallery (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category TEXT NOT NULL,
  type TEXT NOT NULL,
  src_path TEXT NOT NULL,
  caption TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS achievements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  meta TEXT,
  description TEXT,
  img_path TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS notices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT DEFAULT 'General',
  notice_date TEXT,
  body TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  text TEXT NOT NULL,
  link_nav TEXT DEFAULT 'admissions',
  link_label TEXT DEFAULT 'Apply Now',
  enabled INTEGER DEFAULT 1,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student TEXT,
  class_applied TEXT,
  parent TEXT,
  phone TEXT,
  email TEXT,
  message TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT,
  phone TEXT,
  email TEXT,
  message TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS school_disclosure (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  affiliation_no TEXT,
  school_code TEXT,
  udise_code TEXT,
  principal_name TEXT,
  affiliation_period TEXT,
  pass_x_recent TEXT,
  pass_xii_recent TEXT,
  teaching_staff_count TEXT,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS disclosure_docs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  doc_type TEXT NOT NULL,
  title TEXT NOT NULL,
  authority TEXT,
  valid_till TEXT,
  file_path TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transfer_certificates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tc_number TEXT UNIQUE NOT NULL,
  admission_no TEXT NOT NULL,
  student_name TEXT NOT NULL,
  father_name TEXT,
  dob TEXT NOT NULL,
  class_last TEXT NOT NULL,
  issue_date TEXT NOT NULL,
  leaving_reason TEXT,
  conduct TEXT DEFAULT 'Good',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS media_files (
  id TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  data BLOB NOT NULL,
  size_bytes INTEGER NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Starter Seed Data (idempotent inserts for empty tables)
INSERT INTO announcements (id, text, link_nav, link_label, enabled)
SELECT 1, 'Admissions Open for Session 2026-27 (Nursery to Class 12) — Campus Enquiries Open', 'admissions', 'Apply Now', 1
WHERE NOT EXISTS (SELECT 1 FROM announcements WHERE id = 1);

INSERT INTO school_disclosure (id, affiliation_no, school_code, udise_code, principal_name, affiliation_period, pass_x_recent, pass_xii_recent, teaching_staff_count)
SELECT 1, 'Available at School Office', 'Available at School Office', 'Available at School Office', 'Principal (M.A., B.Ed.)', 'Senior Secondary (CBSE)', '100% Pass Record', '100% Pass Record', 'Qualified Wing Faculty'
WHERE NOT EXISTS (SELECT 1 FROM school_disclosure WHERE id = 1);

INSERT INTO banners (img_path, caption)
SELECT '/img/building.jpg', 'First Step Senior Secondary School campus on Khapa Bhat Road, Dharam Tekri, Chhindwara'
WHERE NOT EXISTS (SELECT 1 FROM banners);

INSERT INTO gallery (category, type, src_path, caption)
SELECT 'Campus', 'image', '/img/building.jpg', 'The First Step Senior Secondary School campus building'
WHERE NOT EXISTS (SELECT 1 FROM gallery);

INSERT INTO achievements (title, meta, description)
SELECT 'District Math Olympiad, First Place', 'Aarav Sharma (Class 10)', 'Exceptional dedication in mathematics and strong problem-solving impressed teachers and peers alike.'
WHERE NOT EXISTS (SELECT 1 FROM achievements);

INSERT INTO notices (title, category, notice_date, body)
SELECT 'Admissions open for Academic Session 2026-27', 'Admissions', '24/09/2026', 'Enquiries are open for Nursery through Class 12. Connect with the school office or submit online.'
WHERE NOT EXISTS (SELECT 1 FROM notices);

INSERT INTO notices (title, category, notice_date, body)
SELECT 'Modern Computer Lab & Coding Practical Schedule', 'Exams', '20/09/2026', 'Weekly practical sessions and unit assessments in Computer Science commence this month for Middle & Senior wings.'
WHERE (SELECT COUNT(*) FROM notices) < 2;

INSERT INTO notices (title, category, notice_date, body)
SELECT 'School Office & Winter Vacation Schedule', 'Holidays', 'Mon-Fri', 'The school administrative office is open Monday to Friday, 9:00 AM to 12:30 PM for parent visits and holiday circulars.'
WHERE (SELECT COUNT(*) FROM notices) < 3;

INSERT INTO disclosure_docs (doc_type, title, authority, valid_till, file_path)
SELECT 'Affiliation', 'CBSE Affiliation / Extension Certificate', 'Central Board of Secondary Education', 'Active Session', NULL
WHERE NOT EXISTS (SELECT 1 FROM disclosure_docs);

INSERT INTO disclosure_docs (doc_type, title, authority, valid_till, file_path)
SELECT 'Society', 'Society / Trust Registration Deed', 'Registrar of Societies, M.P.', 'Permanent', NULL
WHERE (SELECT COUNT(*) FROM disclosure_docs) < 2;

INSERT INTO disclosure_docs (doc_type, title, authority, valid_till, file_path)
SELECT 'NOC', 'State Education No Objection Certificate (NOC)', 'Dept. of School Education, M.P.', 'Active', NULL
WHERE (SELECT COUNT(*) FROM disclosure_docs) < 3;

INSERT INTO disclosure_docs (doc_type, title, authority, valid_till, file_path)
SELECT 'Recognition', 'RTE Recognition Certificate', 'District Education Officer, Chhindwara', 'Active', NULL
WHERE (SELECT COUNT(*) FROM disclosure_docs) < 4;

INSERT INTO disclosure_docs (doc_type, title, authority, valid_till, file_path)
SELECT 'Safety', 'Building Safety Certificate (NBC Compliant)', 'Public Works Dept. / Competent Engineer', 'Active', NULL
WHERE (SELECT COUNT(*) FROM disclosure_docs) < 5;

INSERT INTO disclosure_docs (doc_type, title, authority, valid_till, file_path)
SELECT 'Safety', 'Fire Safety NOC', 'Fire & Emergency Authority, Chhindwara', 'Active', NULL
WHERE (SELECT COUNT(*) FROM disclosure_docs) < 6;

INSERT INTO disclosure_docs (doc_type, title, authority, valid_till, file_path)
SELECT 'Sanitation', 'Safe Drinking Water & Sanitation Certificate', 'Municipal / Health Authority', 'Active', NULL
WHERE (SELECT COUNT(*) FROM disclosure_docs) < 7;

INSERT INTO disclosure_docs (doc_type, title, authority, valid_till, file_path)
SELECT 'Governance', 'SMC & Parent-Teacher Association (PTA) List', 'First Step School Management', 'Session 2026-27', NULL
WHERE (SELECT COUNT(*) FROM disclosure_docs) < 8;

INSERT OR IGNORE INTO transfer_certificates (tc_number, admission_no, student_name, father_name, dob, class_last, issue_date, leaving_reason, conduct)
VALUES ('TC-2026-DEMO', 'FSS-1042', 'Aarav Sharma (Sample Record)', 'Rajesh Sharma', '2011-05-14', 'Class 10', '2026-04-15', 'Board Passed & Higher Studies (Sample)', 'Good & Exemplary');
