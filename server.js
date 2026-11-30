/**
 * First Step Senior Secondary School — production server
 * Express + SQLite (file-based, no external DB service to pay for) + JWT cookie auth + file uploads.
 *
 * Run locally:   npm install && npm start
 * See README.md for deployment instructions.
 */
require('dotenv').config();
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const Database = require('better-sqlite3');

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
const JWT_SECRET = process.env.JWT_SECRET || 'a1b2c3d4d2d3d4d8e9xa9firststepschhindwara2026';

/* ---------------------------------------------------------------------- */
/* Database setup                                                         */
/* ---------------------------------------------------------------------- */
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new Database(path.join(DATA_DIR, 'school.db'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL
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
    student TEXT, class_applied TEXT, parent TEXT, phone TEXT, email TEXT, message TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT, phone TEXT, email TEXT, message TEXT,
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
`);

// Seed the admin account on first run only
const adminCount = db.prepare('SELECT COUNT(*) AS c FROM admins').get().c;
if (adminCount === 0) {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'ainesh@1710';
  const hash = bcrypt.hashSync(password, 12);
  db.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)').run(username, hash);
  console.log(`Admin account created for username "${username}".`);
}

// Seed starter achievements, notices, banners, and gallery on first run
const achCount = db.prepare('SELECT COUNT(*) AS c FROM achievements').get().c;
if (achCount === 0) {
  const seedAch = db.prepare('INSERT INTO achievements (title, meta, description) VALUES (?, ?, ?)');
  seedAch.run('District Math Olympiad, First Place', 'Aarav Sharma (Class 10)', 'Exceptional dedication in mathematics and strong problem-solving impressed teachers and peers alike.');
  seedAch.run('Published Young Writer', 'Meera Patel (Class 9)', 'Her short story "The Secret Garden" was published in the school magazine, praised for its originality and depth.');
  seedAch.run('Eco Club Leadership', 'Riya Nair (Class 12)', 'Led the Eco Club and organised a school-wide tree plantation drive, building environmental awareness across classes.');
  seedAch.run('International Commerce Olympiad, 1st Prize', 'Ainesh (Class 11)', 'Won 1st Prize in the International Commerce Olympiad (ICO) showcasing academic mastery in commerce and analytical aptitude.');
}
const noticeCols = db.prepare("PRAGMA table_info(notices)").all().map(c => c.name);
if (!noticeCols.includes('category')) {
  db.exec("ALTER TABLE notices ADD COLUMN category TEXT DEFAULT 'General'");
}
const noticeCount = db.prepare('SELECT COUNT(*) AS c FROM notices').get().c;
if (noticeCount === 0) {
  const seedNotice = db.prepare('INSERT INTO notices (title, category, notice_date, body) VALUES (?, ?, ?, ?)');
  seedNotice.run('Admissions open for Academic Session 2026-27', 'Admissions', '24/09/2026', 'Enquiries are open for Nursery through Class 12. Connect with the school office or submit online.');
  seedNotice.run('Modern Computer Lab & Coding Practical Schedule', 'Exams', '20/09/2026', 'Weekly practical sessions and unit assessments in Computer Science commence this month for Middle & Senior wings.');
  seedNotice.run('School Office & Winter Vacation Schedule', 'Holidays', 'Mon-Fri', 'The school administrative office is open Monday to Friday, 9:00 AM to 12:30 PM for parent visits and holiday circulars.');
}
const annCount = db.prepare('SELECT COUNT(*) AS c FROM announcements').get().c;
if (annCount === 0) {
  db.prepare('INSERT INTO announcements (id, text, link_nav, link_label, enabled) VALUES (1, ?, ?, ?, 1)')
    .run('Admissions Open for Session 2026-27 (Nursery to Class 12) — Campus Enquiries Open', 'admissions', 'Apply Now');
}
const discCount = db.prepare('SELECT COUNT(*) AS c FROM school_disclosure').get().c;
if (discCount === 0) {
  db.prepare('INSERT INTO school_disclosure (id, affiliation_no, school_code, udise_code, principal_name, affiliation_period, pass_x_recent, pass_xii_recent, teaching_staff_count) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run(
      'Available at School Office',
      'Available at School Office',
      'Available at School Office',
      'Principal (M.A., B.Ed.)',
      'Senior Secondary (CBSE)',
      '100% Pass Record',
      '100% Pass Record',
      'Qualified Wing Faculty'
    );
}
const docCount = db.prepare('SELECT COUNT(*) AS c FROM disclosure_docs').get().c;
if (docCount === 0) {
  const seedDoc = db.prepare('INSERT INTO disclosure_docs (doc_type, title, authority, valid_till, file_path) VALUES (?, ?, ?, ?, ?)');
  seedDoc.run('Affiliation', 'CBSE Affiliation / Extension Certificate', 'Central Board of Secondary Education', 'Active Session', null);
  seedDoc.run('Society', 'Society / Trust Registration Deed', 'Registrar of Societies, M.P.', 'Permanent', null);
  seedDoc.run('NOC', 'State Education No Objection Certificate (NOC)', 'Dept. of School Education, M.P.', 'Active', null);
  seedDoc.run('Recognition', 'RTE Recognition Certificate', 'District Education Officer, Chhindwara', 'Active', null);
  seedDoc.run('Safety', 'Building Safety Certificate (NBC Compliant)', 'Public Works Dept. / Competent Engineer', 'Active', null);
  seedDoc.run('Safety', 'Fire Safety NOC', 'Fire & Emergency Authority, Chhindwara', 'Active', null);
  seedDoc.run('Sanitation', 'Safe Drinking Water & Sanitation Certificate', 'Municipal / Health Authority', 'Active', null);
  seedDoc.run('Governance', 'SMC & Parent-Teacher Association (PTA) List', 'First Step School Management', 'Session 2026-27', null);
}
const tcCount = db.prepare('SELECT COUNT(*) AS c FROM transfer_certificates').get().c;
if (tcCount === 0) {
  db.prepare('INSERT INTO transfer_certificates (tc_number, admission_no, student_name, father_name, dob, class_last, issue_date, leaving_reason, conduct) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run('TC-2026-DEMO', 'FSS-1042', 'Aarav Sharma (Sample Record)', 'Rajesh Sharma', '2011-05-14', 'Class 10', '2026-04-15', 'Board Passed & Higher Studies (Sample)', 'Good & Exemplary');
}
const bannerCount = db.prepare('SELECT COUNT(*) AS c FROM banners').get().c;
if (bannerCount === 0) {
  db.prepare('INSERT INTO banners (img_path, caption) VALUES (?, ?)').run('/img/building.jpg', 'First Step Senior Secondary School campus on Khapa Bhat Road, Dharam Tekri, Chhindwara');
}
const galleryCount = db.prepare('SELECT COUNT(*) AS c FROM gallery').get().c;
if (galleryCount === 0) {
  const seedGal = db.prepare('INSERT INTO gallery (category, type, src_path, caption) VALUES (?, ?, ?, ?)');
  seedGal.run('Campus', 'image', '/img/building.jpg', 'The First Step Senior Secondary School campus building');
  seedGal.run('Activities', 'image', '/img/building.jpg', 'Smart Classroom & Digital Learning Wing');
  seedGal.run('Sports', 'image', '/img/building.jpg', 'Campus Sports Ground & Athletics Arena');
}

/* ---------------------------------------------------------------------- */
/* File uploads                                                           */
/* ---------------------------------------------------------------------- */
const UPLOAD_DIR = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov'
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    // Derive extension strictly from validated mime type (prevents HTML/SVG/executable upload bypass)
    const ext = MIME_TO_EXT[file.mimetype] || '.bin';
    const name = crypto.randomBytes(12).toString('hex') + ext;
    cb(null, name);
  }
});
function fileFilter(allowVideo, allowPdf) {
  return (req, file, cb) => {
    const okImage = /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype);
    const okVideo = allowVideo && /^video\/(mp4|webm|quicktime)$/.test(file.mimetype);
    const okPdf = allowPdf && file.mimetype === 'application/pdf';
    if (okImage || okVideo || okPdf) cb(null, true);
    else cb(new Error('Unsupported file format uploaded.'));
  };
}
const uploadImageOnly = multer({ storage, limits: { fileSize: 8 * 1024 * 1024 }, fileFilter: fileFilter(false, false) });
const uploadImageOrVideo = multer({ storage, limits: { fileSize: 40 * 1024 * 1024 }, fileFilter: fileFilter(true, false) });
const uploadDocOrImage = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 }, fileFilter: fileFilter(false, true) });

/* ---------------------------------------------------------------------- */
/* App setup                                                               */
/* ---------------------------------------------------------------------- */
const app = express();
app.set('trust proxy', 1);
// Restrict CORS: Same-origin by default; do not reflect untrusted origins with credentials
const allowedOrigins = process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : [];
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  credentials: true
}));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Security HTTP response headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '1h',
  etag: true,
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  }
}));

const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { error: 'Too many login attempts. Try again in a few minutes.' } });
const formLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 30, message: { error: 'Too many submissions. Please try again later.' } });

/* ---------------------------------------------------------------------- */
/* Auth helpers                                                            */
/* ---------------------------------------------------------------------- */
function signToken(admin) {
  return jwt.sign({ sub: admin.id, username: admin.username }, JWT_SECRET, { expiresIn: '12h' });
}
function setSessionCookie(res, token) {
  res.cookie('session', token, {
    httpOnly: true,
    secure: NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 12 * 60 * 60 * 1000
  });
}
function requireAuth(req, res, next) {
  const token = req.cookies && req.cookies.session;
  if (!token) return res.status(401).json({ error: 'Not logged in.' });
  try {
    req.admin = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Session expired. Please log in again.' });
  }
}

/* ---------------------------------------------------------------------- */
/* Auth routes                                                             */
/* ---------------------------------------------------------------------- */
app.post('/api/login', loginLimiter, (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Username and password required.' });
  const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);
  if (!admin || !bcrypt.compareSync(password, admin.password_hash)) {
    return res.status(401).json({ error: 'Incorrect username or password.' });
  }
  setSessionCookie(res, signToken(admin));
  res.json({ ok: true, username: admin.username });
});
app.post('/api/logout', (req, res) => {
  res.clearCookie('session');
  res.json({ ok: true });
});
app.get('/api/me', (req, res) => {
  const token = req.cookies && req.cookies.session;
  if (!token) return res.json({ loggedIn: false });
  try {
    const data = jwt.verify(token, JWT_SECRET);
    res.json({ loggedIn: true, username: data.username });
  } catch (e) {
    res.json({ loggedIn: false });
  }
});

/* ---------------------------------------------------------------------- */
/* Public read routes                                                      */
/* ---------------------------------------------------------------------- */
app.get('/api/public/all', (req, res) => {
  const ann = db.prepare('SELECT text, link_nav AS linkNav, link_label AS linkLabel, enabled FROM announcements WHERE id = 1').get();
  const disc = db.prepare('SELECT affiliation_no AS affiliationNo, school_code AS schoolCode, udise_code AS udiseCode, principal_name AS principalName, affiliation_period AS affiliationPeriod, pass_x_recent AS passXRecent, pass_xii_recent AS passXiiRecent, teaching_staff_count AS teachingStaffCount FROM school_disclosure WHERE id = 1').get();
  res.json({
    banners: db.prepare('SELECT id, img_path AS img, caption FROM banners ORDER BY id ASC').all(),
    gallery: db.prepare('SELECT id, category, type, src_path AS src, caption FROM gallery ORDER BY id DESC').all(),
    achievements: db.prepare('SELECT id, title, meta, description AS desc, img_path AS img FROM achievements ORDER BY id DESC').all(),
    notices: db.prepare("SELECT id, title, COALESCE(NULLIF(TRIM(category), ''), 'General') AS category, notice_date AS date, body AS text FROM notices ORDER BY id DESC").all(),
    announcement: ann || { text: '', linkNav: 'admissions', linkLabel: 'Apply Now', enabled: 0 },
    disclosure: disc || {},
    disclosureDocs: db.prepare('SELECT id, doc_type AS docType, title, authority, valid_till AS validTill, file_path AS filePath FROM disclosure_docs ORDER BY id ASC').all()
  });
});

/* ---------------------------------------------------------------------- */
/* Transfer Certificate (TC) Public Lookup & Admin Management              */
/* ---------------------------------------------------------------------- */
app.get('/api/tc/verify', formLimiter, (req, res) => {
  const q = String(req.query.tc || '').trim().slice(0, 50);
  const dob = String(req.query.dob || '').trim().slice(0, 20);
  if (!q || !dob) {
    return res.status(400).json({ found: false, error: 'Please provide both TC/Admission Number and Date of Birth.' });
  }
  const rec = db.prepare(
    'SELECT tc_number AS tcNumber, admission_no AS admissionNo, student_name AS studentName, father_name AS fatherName, class_last AS classLast, issue_date AS issueDate, leaving_reason AS leavingReason, conduct FROM transfer_certificates WHERE (LOWER(tc_number) = LOWER(?) OR LOWER(admission_no) = LOWER(?)) AND dob = ?'
  ).get(q, q, dob);
  if (!rec) {
    return res.status(404).json({ found: false, error: 'No matching Transfer Certificate found. Verify TC/Admission No. and DOB or contact the school office.' });
  }
  res.json({ found: true, record: rec });
});

app.get('/api/tc', requireAuth, (req, res) => {
  res.json(db.prepare('SELECT id, tc_number AS tcNumber, admission_no AS admissionNo, student_name AS studentName, father_name AS fatherName, dob, class_last AS classLast, issue_date AS issueDate, leaving_reason AS leavingReason, conduct FROM transfer_certificates ORDER BY id DESC').all());
});

app.post('/api/tc', requireAuth, (req, res) => {
  const b = req.body || {};
  const tcNumber = String(b.tcNumber || '').trim().slice(0, 40);
  const admissionNo = String(b.admissionNo || '').trim().slice(0, 40);
  const studentName = String(b.studentName || '').trim().slice(0, 120);
  const fatherName = String(b.fatherName || '').trim().slice(0, 120);
  const dob = String(b.dob || '').trim().slice(0, 20);
  const classLast = String(b.classLast || '').trim().slice(0, 40);
  const issueDate = String(b.issueDate || '').trim().slice(0, 20) || new Date().toISOString().slice(0, 10);
  const leavingReason = String(b.leavingReason || '').trim().slice(0, 180);
  const conduct = String(b.conduct || 'Good').trim().slice(0, 60);
  if (!tcNumber || !admissionNo || !studentName || !dob || !classLast) {
    return res.status(400).json({ error: 'TC Number, Admission No., Student Name, DOB, and Class Last Studied are required.' });
  }
  try {
    const info = db.prepare('INSERT INTO transfer_certificates (tc_number, admission_no, student_name, father_name, dob, class_last, issue_date, leaving_reason, conduct) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(tcNumber, admissionNo, studentName, fatherName, dob, classLast, issueDate, leavingReason, conduct);
    res.json({ id: info.lastInsertRowid, tcNumber, admissionNo, studentName });
  } catch (err) {
    if (String(err.message).includes('UNIQUE')) {
      return res.status(400).json({ error: 'A certificate with that TC Number already exists.' });
    }
    throw err;
  }
});

app.delete('/api/tc/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM transfer_certificates WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

/* ---------------------------------------------------------------------- */
/* CBSE Mandatory Disclosure (admin)                                       */
/* ---------------------------------------------------------------------- */
app.put('/api/disclosure', requireAuth, (req, res) => {
  const b = req.body || {};
  db.prepare('INSERT OR REPLACE INTO school_disclosure (id, affiliation_no, school_code, udise_code, principal_name, affiliation_period, pass_x_recent, pass_xii_recent, teaching_staff_count, updated_at) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)')
    .run(
      String(b.affiliationNo || '').trim().slice(0, 80) || 'Available at School Office',
      String(b.schoolCode || '').trim().slice(0, 80) || 'Available at School Office',
      String(b.udiseCode || '').trim().slice(0, 80) || 'Available at School Office',
      String(b.principalName || '').trim().slice(0, 120) || 'Principal (M.A., B.Ed.)',
      String(b.affiliationPeriod || '').trim().slice(0, 80) || 'Senior Secondary (CBSE)',
      String(b.passXRecent || '').trim().slice(0, 80) || '100% Pass Record',
      String(b.passXiiRecent || '').trim().slice(0, 80) || '100% Pass Record',
      String(b.teachingStaffCount || '').trim().slice(0, 80) || 'Qualified Wing Faculty'
    );
  res.json({ ok: true });
});

app.post('/api/disclosure-docs', requireAuth, uploadDocOrImage.single('file'), (req, res) => {
  const b = req.body || {};
  const title = String(b.title || '').trim().slice(0, 160);
  if (!title) return res.status(400).json({ error: 'Document title is required.' });
  const docType = String(b.docType || 'Certificate').trim().slice(0, 40);
  const authority = String(b.authority || '').trim().slice(0, 120);
  const validTill = String(b.validTill || 'Active').trim().slice(0, 60);
  const filePath = req.file ? '/uploads/' + req.file.filename : null;
  const info = db.prepare('INSERT INTO disclosure_docs (doc_type, title, authority, valid_till, file_path) VALUES (?, ?, ?, ?, ?)')
    .run(docType, title, authority, validTill, filePath);
  res.json({ id: info.lastInsertRowid, docType, title, authority, validTill, filePath });
});

app.delete('/api/disclosure-docs/:id', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM disclosure_docs WHERE id = ?').get(req.params.id);
  if (row) {
    db.prepare('DELETE FROM disclosure_docs WHERE id = ?').run(req.params.id);
    if (row.file_path) removeUploadedFile(row.file_path);
  }
  res.json({ ok: true });
});

/* ---------------------------------------------------------------------- */
/* Banners (admin)                                                         */
/* ---------------------------------------------------------------------- */
app.post('/api/banners', requireAuth, uploadImageOnly.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'An image file is required.' });
  const imgPath = '/uploads/' + req.file.filename;
  const info = db.prepare('INSERT INTO banners (img_path, caption) VALUES (?, ?)').run(imgPath, req.body.caption || '');
  res.json({ id: info.lastInsertRowid, img: imgPath, caption: req.body.caption || '' });
});
app.delete('/api/banners/:id', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM banners WHERE id = ?').get(req.params.id);
  if (row) {
    db.prepare('DELETE FROM banners WHERE id = ?').run(req.params.id);
    removeUploadedFile(row.img_path);
  }
  res.json({ ok: true });
});

/* ---------------------------------------------------------------------- */
/* Gallery (admin)                                                         */
/* ---------------------------------------------------------------------- */
app.post('/api/gallery', requireAuth, uploadImageOrVideo.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'A photo or video file is required.' });
  const type = req.file.mimetype.startsWith('video') ? 'video' : 'image';
  const srcPath = '/uploads/' + req.file.filename;
  const category = req.body.category || 'Campus';
  const info = db.prepare('INSERT INTO gallery (category, type, src_path, caption) VALUES (?, ?, ?, ?)')
    .run(category, type, srcPath, req.body.caption || '');
  res.json({ id: info.lastInsertRowid, category, type, src: srcPath, caption: req.body.caption || '' });
});
app.delete('/api/gallery/:id', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM gallery WHERE id = ?').get(req.params.id);
  if (row) {
    db.prepare('DELETE FROM gallery WHERE id = ?').run(req.params.id);
    removeUploadedFile(row.src_path);
  }
  res.json({ ok: true });
});

/* ---------------------------------------------------------------------- */
/* Achievements (admin)                                                    */
/* ---------------------------------------------------------------------- */
app.post('/api/achievements', requireAuth, uploadImageOnly.single('file'), (req, res) => {
  const title = (req.body.title || '').trim();
  if (!title) return res.status(400).json({ error: 'A title is required.' });
  const imgPath = req.file ? '/uploads/' + req.file.filename : null;
  const info = db.prepare('INSERT INTO achievements (title, meta, description, img_path) VALUES (?, ?, ?, ?)')
    .run(title, req.body.meta || '', req.body.description || '', imgPath);
  res.json({ id: info.lastInsertRowid, title, meta: req.body.meta || '', desc: req.body.description || '', img: imgPath });
});
app.delete('/api/achievements/:id', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM achievements WHERE id = ?').get(req.params.id);
  if (row) {
    db.prepare('DELETE FROM achievements WHERE id = ?').run(req.params.id);
    if (row.img_path) removeUploadedFile(row.img_path);
  }
  res.json({ ok: true });
});

/* ---------------------------------------------------------------------- */
/* Notices & Announcement Ribbon (admin)                                   */
/* ---------------------------------------------------------------------- */
const VALID_NOTICE_CATS = ['General', 'Admissions', 'Exams', 'Holidays'];
const VALID_NAV_TARGETS = ['home', 'about', 'academics', 'admissions', 'facilities', 'achievements', 'gallery', 'contact'];

app.post('/api/notices', requireAuth, (req, res) => {
  const title = (req.body.title || '').trim().slice(0, 180);
  if (!title) return res.status(400).json({ error: 'A title is required.' });
  const rawCat = String(req.body.category || 'General').trim();
  const category = VALID_NOTICE_CATS.includes(rawCat) ? rawCat : 'General';
  const date = new Date().toLocaleDateString('en-IN');
  const text = String(req.body.text || '').trim().slice(0, 1000);
  const info = db.prepare('INSERT INTO notices (title, category, notice_date, body) VALUES (?, ?, ?, ?)')
    .run(title, category, date, text);
  res.json({ id: info.lastInsertRowid, title, category, date, text });
});
app.delete('/api/notices/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM notices WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});
app.put('/api/announcement', requireAuth, (req, res) => {
  const b = req.body || {};
  const text = String(b.text || '').trim().slice(0, 240);
  const enabled = b.enabled ? 1 : 0;
  if (enabled && !text) return res.status(400).json({ error: 'Announcement text is required when enabled.' });
  const rawNav = String(b.linkNav || 'admissions').trim();
  const linkNav = VALID_NAV_TARGETS.includes(rawNav) ? rawNav : 'admissions';
  const linkLabel = String(b.linkLabel || 'Learn More').trim().slice(0, 32) || 'Learn More';
  db.prepare('INSERT OR REPLACE INTO announcements (id, text, link_nav, link_label, enabled, updated_at) VALUES (1, ?, ?, ?, ?, CURRENT_TIMESTAMP)')
    .run(text, linkNav, linkLabel, enabled);
  res.json({ text, linkNav, linkLabel, enabled });
});

/* ---------------------------------------------------------------------- */
/* Admissions & contact messages                                           */
/* ---------------------------------------------------------------------- */
app.post('/api/admissions', formLimiter, (req, res) => {
  const b = req.body || {};
  if (b.hp || b.bot_check_field) {
    // Silent drop for automated spam bots
    return res.json({ ok: true });
  }
  if (!b.student || !b.parent || !b.phone) return res.status(400).json({ error: 'Student name, parent name and phone are required.' });
  const student = String(b.student).trim().slice(0, 100);
  const cls = String(b.cls || '').trim().slice(0, 50);
  const parent = String(b.parent).trim().slice(0, 100);
  const phone = String(b.phone).trim().slice(0, 25);
  const email = String(b.email || '').trim().slice(0, 100);
  const msg = String(b.msg || '').trim().slice(0, 1000);
  db.prepare('INSERT INTO admissions (student, class_applied, parent, phone, email, message) VALUES (?, ?, ?, ?, ?, ?)')
    .run(student, cls, parent, phone, email, msg);
  res.json({ ok: true });
});
app.get('/api/admissions', requireAuth, (req, res) => {
  res.json(db.prepare('SELECT * FROM admissions ORDER BY id DESC').all());
});

app.post('/api/messages', formLimiter, (req, res) => {
  const b = req.body || {};
  if (b.hp || b.bot_check_field) {
    // Silent drop for automated spam bots
    return res.json({ ok: true });
  }
  if (!b.name || !b.phone || !b.msg) return res.status(400).json({ error: 'Name, phone and message are required.' });
  const name = String(b.name).trim().slice(0, 100);
  const phone = String(b.phone).trim().slice(0, 25);
  const email = String(b.email || '').trim().slice(0, 100);
  const msg = String(b.msg).trim().slice(0, 1000);
  db.prepare('INSERT INTO messages (name, phone, email, message) VALUES (?, ?, ?, ?)')
    .run(name, phone, email, msg);
  res.json({ ok: true });
});
app.get('/api/messages', requireAuth, (req, res) => {
  res.json(db.prepare('SELECT * FROM messages ORDER BY id DESC').all());
});

/* ---------------------------------------------------------------------- */
/* Helpers                                                                 */
/* ---------------------------------------------------------------------- */
function removeUploadedFile(publicPath) {
  if (!publicPath || typeof publicPath !== 'string') return;
  // Use basename to prevent directory traversal
  const safeFilename = path.basename(publicPath);
  const full = path.resolve(UPLOAD_DIR, safeFilename);
  if (full.startsWith(UPLOAD_DIR)) {
    fs.unlink(full, () => {});
  }
}

app.use((err, req, res, next) => {
  if (err) {
    console.error(err.message);
    return res.status(400).json({ error: err.message || 'Something went wrong.' });
  }
  next();
});

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api/')) return next();
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`First Step School server running on port ${PORT} (${NODE_ENV})`);
});
