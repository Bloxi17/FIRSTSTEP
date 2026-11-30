/**
 * First Step Senior Secondary School, Chhindwara
 * Cloudflare Workers + D1 (+ optional R2) API & Static Assets Backend
 */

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

const VALID_NOTICE_CATS = ['General', 'Admissions', 'Exams', 'Holidays'];
const VALID_NAV_TARGETS = [
  'home', 'about', 'academics', 'admissions', 'facilities',
  'achievements', 'gallery', 'contact', 'disclosure', 'tc-verify'
];

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin'
};

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return Response.json(data, {
    status,
    headers: { ...SECURITY_HEADERS, ...extraHeaders }
  });
}

function parseCookies(cookieHeader) {
  const map = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const k = part.slice(0, eq).trim();
    const v = part.slice(eq + 1).trim();
    if (k) {
      try {
        map[k] = decodeURIComponent(v);
      } catch {
        map[k] = v;
      }
    }
  }
  return map;
}

function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(padded);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesToHex(bytes) {
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

async function constantTimeStringEqual(a, b) {
  const encoder = new TextEncoder();
  const [hashA, hashB] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(String(a || ''))),
    crypto.subtle.digest('SHA-256', encoder.encode(String(b || '')))
  ]);
  return crypto.subtle.timingSafeEqual(hashA, hashB);
}

async function hashPassword(password) {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const iterations = 100000;
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      keyMaterial,
      256
    )
  );
  return `pbkdf2_sha256$${iterations}$${bytesToHex(salt)}$${bytesToHex(derived)}`;
}

async function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = parseInt(parts[1], 10);
  if (!Number.isFinite(iterations) || iterations < 10000) return false;
  const salt = hexToBytes(parts[2]);
  const expected = hexToBytes(parts[3]);
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const actual = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
      keyMaterial,
      expected.length * 8
    )
  );
  if (actual.length !== expected.length) return false;
  return crypto.subtle.timingSafeEqual(actual, expected);
}

async function signJwt(payload, secret) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const enc = new TextEncoder();
  const headerB64 = toBase64Url(enc.encode(JSON.stringify(header)));
  const payloadB64 = toBase64Url(enc.encode(JSON.stringify(payload)));
  const signingInput = `${headerB64}.${payloadB64}`;
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(signingInput)));
  return `${signingInput}.${toBase64Url(sig)}`;
}

async function verifyJwt(token, secret) {
  if (!token || typeof token !== 'string' || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  );
  let sigBytes;
  try {
    sigBytes = fromBase64Url(sigB64);
  } catch {
    return null;
  }
  const ok = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes,
    enc.encode(`${headerB64}.${payloadB64}`)
  );
  if (!ok) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(payloadB64)));
    if (payload.exp && Date.now() / 1000 > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

async function getAuthUser(request, env) {
  const secret = env.JWT_SECRET;
  if (!secret) return null;
  const cookies = parseCookies(request.headers.get('Cookie'));
  return verifyJwt(cookies.session, secret);
}

function buildSessionCookie(token, request, clear = false) {
  const isHttps = new URL(request.url).protocol === 'https:';
  const attrs = [
    `session=${clear ? '' : encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    clear ? 'Max-Age=0' : 'Max-Age=43200'
  ];
  if (isHttps) attrs.push('Secure');
  return attrs.join('; ');
}

function validateFile(file, { allowVideo = false, allowPdf = false } = {}, hasR2 = false) {
  if (!file || typeof file === 'string' || !file.size) {
    return 'A valid file is required.';
  }
  const mime = file.type || '';
  const okImg = /^image\/(jpeg|png|webp|gif)$/.test(mime);
  const okVid = allowVideo && /^video\/(mp4|webm|quicktime)$/.test(mime);
  const okPdf = allowPdf && mime === 'application/pdf';
  if (!okImg && !okVid && !okPdf) {
    return 'Unsupported file format uploaded.';
  }
  const maxBytes = hasR2 ? (allowVideo ? 40 * 1024 * 1024 : 10 * 1024 * 1024) : 1500 * 1024;
  if (file.size > maxBytes) {
    return hasR2
      ? `File exceeds maximum allowed size (${Math.round(maxBytes / (1024 * 1024))} MB).`
      : 'File exceeds 1.5 MB D1 storage limit. Compress the file or enable Cloudflare R2 in wrangler.jsonc for large uploads.';
  }
  return null;
}

async function storeUploadedFile(env, file) {
  const ext = MIME_TO_EXT[file.type] || '.bin';
  const key = `${crypto.randomUUID()}${ext}`;
  const publicPath = `/uploads/${key}`;

  if (env.MEDIA_BUCKET) {
    await env.MEDIA_BUCKET.put(key, file.stream(), {
      httpMetadata: { contentType: file.type || 'application/octet-stream' }
    });
    return publicPath;
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  await env.DB.prepare(
    'INSERT INTO media_files (id, content_type, data, size_bytes) VALUES (?, ?, ?, ?)'
  ).bind(key, file.type || 'application/octet-stream', bytes, bytes.byteLength).run();

  return publicPath;
}

async function deleteStoredFile(env, publicPath) {
  if (!publicPath || typeof publicPath !== 'string' || !publicPath.startsWith('/uploads/')) return;
  const key = publicPath.slice('/uploads/'.length);
  if (!key || key.includes('/')) return;
  if (env.MEDIA_BUCKET) {
    try {
      await env.MEDIA_BUCKET.delete(key);
    } catch (e) {
      console.error(JSON.stringify({ message: 'r2 delete failed', key, error: String(e) }));
    }
  }
  try {
    await env.DB.prepare('DELETE FROM media_files WHERE id = ?').bind(key).run();
  } catch (e) {
    console.error(JSON.stringify({ message: 'd1 media delete failed', key, error: String(e) }));
  }
}

async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function handleApi(request, env, ctx, url) {
  const path = url.pathname;
  const method = request.method;

  // Authentication: Login / Logout / Me
  if (path === '/api/login' && method === 'POST') {
    if (!env.JWT_SECRET) {
      return jsonResponse({ error: 'Server auth secret is not configured.' }, 500);
    }
    const body = await readJsonBody(request);
    const username = String(body?.username || '').trim();
    const password = String(body?.password || '');
    if (!username || !password) {
      return jsonResponse({ error: 'Username and password required.' }, 400);
    }

    // Bootstrap first admin from Wrangler secrets/dev vars if admins table is empty
    const countRow = await env.DB.prepare('SELECT COUNT(*) AS c FROM admins').first();
    if (countRow && countRow.c === 0 && env.ADMIN_USERNAME && env.ADMIN_PASSWORD) {
      const hash = await hashPassword(env.ADMIN_PASSWORD);
      await env.DB.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)')
        .bind(env.ADMIN_USERNAME, hash)
        .run();
    }

    const admin = await env.DB.prepare('SELECT id, username, password_hash FROM admins WHERE username = ?')
      .bind(username)
      .first();

    let valid = false;
    if (admin) {
      valid = await verifyPassword(password, admin.password_hash);
    } else if (env.ADMIN_USERNAME && env.ADMIN_PASSWORD) {
      const userMatch = await constantTimeStringEqual(username, env.ADMIN_USERNAME);
      const passMatch = await constantTimeStringEqual(password, env.ADMIN_PASSWORD);
      if (userMatch && passMatch) {
        const hash = await hashPassword(password);
        const ins = await env.DB.prepare('INSERT INTO admins (username, password_hash) VALUES (?, ?)')
          .bind(username, hash)
          .run();
        valid = true;
        const token = await signJwt({ sub: ins.meta?.last_row_id || 1, username, exp: Math.floor(Date.now() / 1000) + 43200 }, env.JWT_SECRET);
        return jsonResponse({ ok: true, username }, 200, { 'Set-Cookie': buildSessionCookie(token, request) });
      }
    }

    if (!valid || !admin) {
      return jsonResponse({ error: 'Incorrect username or password.' }, 401);
    }

    const token = await signJwt(
      { sub: admin.id, username: admin.username, exp: Math.floor(Date.now() / 1000) + 43200 },
      env.JWT_SECRET
    );
    return jsonResponse({ ok: true, username: admin.username }, 200, {
      'Set-Cookie': buildSessionCookie(token, request)
    });
  }

  if (path === '/api/logout' && method === 'POST') {
    return jsonResponse({ ok: true }, 200, {
      'Set-Cookie': buildSessionCookie('', request, true)
    });
  }

  if (path === '/api/me' && method === 'GET') {
    const user = await getAuthUser(request, env);
    if (!user) return jsonResponse({ loggedIn: false });
    return jsonResponse({ loggedIn: true, username: user.username });
  }

  // Public combined endpoint
  if (path === '/api/public/all' && method === 'GET') {
    const [bannersRes, galleryRes, achRes, noticesRes, annRow, discRow, docsRes] = await env.DB.batch([
      env.DB.prepare('SELECT id, img_path AS img, caption FROM banners ORDER BY id ASC'),
      env.DB.prepare('SELECT id, category, type, src_path AS src, caption FROM gallery ORDER BY id DESC'),
      env.DB.prepare('SELECT id, title, meta, description AS desc, img_path AS img FROM achievements ORDER BY id DESC'),
      env.DB.prepare("SELECT id, title, COALESCE(NULLIF(TRIM(category), ''), 'General') AS category, notice_date AS date, body AS text FROM notices ORDER BY id DESC"),
      env.DB.prepare('SELECT text, link_nav AS linkNav, link_label AS linkLabel, enabled FROM announcements WHERE id = 1'),
      env.DB.prepare('SELECT affiliation_no AS affiliationNo, school_code AS schoolCode, udise_code AS udiseCode, principal_name AS principalName, affiliation_period AS affiliationPeriod, pass_x_recent AS passXRecent, pass_xii_recent AS passXiiRecent, teaching_staff_count AS teachingStaffCount FROM school_disclosure WHERE id = 1'),
      env.DB.prepare('SELECT id, doc_type AS docType, title, authority, valid_till AS validTill, file_path AS filePath FROM disclosure_docs ORDER BY id ASC')
    ]);

    return jsonResponse({
      banners: bannersRes.results || [],
      gallery: galleryRes.results || [],
      achievements: achRes.results || [],
      notices: noticesRes.results || [],
      announcement: (annRow.results && annRow.results[0]) || { text: '', linkNav: 'admissions', linkLabel: 'Apply Now', enabled: 0 },
      disclosure: (discRow.results && discRow.results[0]) || {},
      disclosureDocs: docsRes.results || []
    });
  }

  // Public Transfer Certificate verification
  if (path === '/api/tc/verify' && method === 'GET') {
    const q = String(url.searchParams.get('tc') || '').trim().slice(0, 50);
    const dob = String(url.searchParams.get('dob') || '').trim().slice(0, 20);
    if (!q || !dob) {
      return jsonResponse({ found: false, error: 'Please provide both TC/Admission Number and Date of Birth.' }, 400);
    }
    const rec = await env.DB.prepare(
      'SELECT tc_number AS tcNumber, admission_no AS admissionNo, student_name AS studentName, father_name AS fatherName, class_last AS classLast, issue_date AS issueDate, leaving_reason AS leavingReason, conduct FROM transfer_certificates WHERE (LOWER(tc_number) = LOWER(?) OR LOWER(admission_no) = LOWER(?)) AND dob = ?'
    ).bind(q, q, dob).first();

    if (!rec) {
      return jsonResponse({ found: false, error: 'No matching Transfer Certificate found. Verify TC/Admission No. and DOB or contact the school office.' }, 404);
    }
    return jsonResponse({ found: true, record: rec });
  }

  // Public Form Submissions
  if (path === '/api/admissions' && method === 'POST') {
    const b = await readJsonBody(request);
    if (!b) return jsonResponse({ error: 'Invalid JSON request.' }, 400);
    if (b.hp || b.bot_check_field) return jsonResponse({ ok: true });
    if (!b.student || !b.parent || !b.phone) {
      return jsonResponse({ error: 'Student name, parent name and phone are required.' }, 400);
    }
    await env.DB.prepare(
      'INSERT INTO admissions (student, class_applied, parent, phone, email, message) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(
      String(b.student).trim().slice(0, 100),
      String(b.cls || '').trim().slice(0, 50),
      String(b.parent).trim().slice(0, 100),
      String(b.phone).trim().slice(0, 25),
      String(b.email || '').trim().slice(0, 100),
      String(b.msg || '').trim().slice(0, 1000)
    ).run();
    return jsonResponse({ ok: true });
  }

  if (path === '/api/messages' && method === 'POST') {
    const b = await readJsonBody(request);
    if (!b) return jsonResponse({ error: 'Invalid JSON request.' }, 400);
    if (b.hp || b.bot_check_field) return jsonResponse({ ok: true });
    if (!b.name || !b.phone || !b.msg) {
      return jsonResponse({ error: 'Name, phone and message are required.' }, 400);
    }
    await env.DB.prepare(
      'INSERT INTO messages (name, phone, email, message) VALUES (?, ?, ?, ?)'
    ).bind(
      String(b.name).trim().slice(0, 100),
      String(b.phone).trim().slice(0, 25),
      String(b.email || '').trim().slice(0, 100),
      String(b.msg).trim().slice(0, 1000)
    ).run();
    return jsonResponse({ ok: true });
  }

  // Protected Admin Endpoints
  const user = await getAuthUser(request, env);
  if (!user) return jsonResponse({ error: 'Authentication required' }, 401);

  if (path === '/api/admissions' && method === 'GET') {
    const res = await env.DB.prepare('SELECT * FROM admissions ORDER BY id DESC').all();
    return jsonResponse(res.results || []);
  }

  if (path === '/api/messages' && method === 'GET') {
    const res = await env.DB.prepare('SELECT * FROM messages ORDER BY id DESC').all();
    return jsonResponse(res.results || []);
  }

  // Banners
  if (path === '/api/banners' && method === 'POST') {
    const fd = await request.formData();
    const file = fd.get('file');
    const errMsg = validateFile(file, {}, Boolean(env.MEDIA_BUCKET));
    if (errMsg) return jsonResponse({ error: errMsg }, 400);
    const imgPath = await storeUploadedFile(env, file);
    const caption = String(fd.get('caption') || '').trim().slice(0, 240);
    const info = await env.DB.prepare('INSERT INTO banners (img_path, caption) VALUES (?, ?)').bind(imgPath, caption).run();
    return jsonResponse({ id: info.meta?.last_row_id, img: imgPath, caption });
  }

  if (path.startsWith('/api/banners/') && method === 'DELETE') {
    const id = parseInt(path.slice('/api/banners/'.length), 10);
    const row = await env.DB.prepare('SELECT * FROM banners WHERE id = ?').bind(id).first();
    if (row) {
      await env.DB.prepare('DELETE FROM banners WHERE id = ?').bind(id).run();
      ctx.waitUntil(deleteStoredFile(env, row.img_path));
    }
    return jsonResponse({ ok: true });
  }

  // Gallery
  if (path === '/api/gallery' && method === 'POST') {
    const fd = await request.formData();
    const file = fd.get('file');
    const errMsg = validateFile(file, { allowVideo: true }, Boolean(env.MEDIA_BUCKET));
    if (errMsg) return jsonResponse({ error: errMsg }, 400);
    const type = String(file.type || '').startsWith('video') ? 'video' : 'image';
    const srcPath = await storeUploadedFile(env, file);
    const category = String(fd.get('category') || 'Campus').trim().slice(0, 60);
    const caption = String(fd.get('caption') || '').trim().slice(0, 240);
    const info = await env.DB.prepare('INSERT INTO gallery (category, type, src_path, caption) VALUES (?, ?, ?, ?)')
      .bind(category, type, srcPath, caption).run();
    return jsonResponse({ id: info.meta?.last_row_id, category, type, src: srcPath, caption });
  }

  if (path.startsWith('/api/gallery/') && method === 'DELETE') {
    const id = parseInt(path.slice('/api/gallery/'.length), 10);
    const row = await env.DB.prepare('SELECT * FROM gallery WHERE id = ?').bind(id).first();
    if (row) {
      await env.DB.prepare('DELETE FROM gallery WHERE id = ?').bind(id).run();
      ctx.waitUntil(deleteStoredFile(env, row.src_path));
    }
    return jsonResponse({ ok: true });
  }

  // Achievements
  if (path === '/api/achievements' && method === 'POST') {
    const fd = await request.formData();
    const title = String(fd.get('title') || '').trim().slice(0, 180);
    if (!title) return jsonResponse({ error: 'A title is required.' }, 400);
    const file = fd.get('file');
    let imgPath = null;
    if (file && typeof file !== 'string' && file.size > 0) {
      const errMsg = validateFile(file, {}, Boolean(env.MEDIA_BUCKET));
      if (errMsg) return jsonResponse({ error: errMsg }, 400);
      imgPath = await storeUploadedFile(env, file);
    }
    const meta = String(fd.get('meta') || '').trim().slice(0, 120);
    const description = String(fd.get('description') || '').trim().slice(0, 600);
    const info = await env.DB.prepare('INSERT INTO achievements (title, meta, description, img_path) VALUES (?, ?, ?, ?)')
      .bind(title, meta, description, imgPath).run();
    return jsonResponse({ id: info.meta?.last_row_id, title, meta, desc: description, img: imgPath });
  }

  if (path.startsWith('/api/achievements/') && method === 'DELETE') {
    const id = parseInt(path.slice('/api/achievements/'.length), 10);
    const row = await env.DB.prepare('SELECT * FROM achievements WHERE id = ?').bind(id).first();
    if (row) {
      await env.DB.prepare('DELETE FROM achievements WHERE id = ?').bind(id).run();
      if (row.img_path) ctx.waitUntil(deleteStoredFile(env, row.img_path));
    }
    return jsonResponse({ ok: true });
  }

  // Notices & Announcement Ribbon
  if (path === '/api/notices' && method === 'POST') {
    const b = await readJsonBody(request);
    const title = String(b?.title || '').trim().slice(0, 180);
    if (!title) return jsonResponse({ error: 'A title is required.' }, 400);
    const rawCat = String(b?.category || 'General').trim();
    const category = VALID_NOTICE_CATS.includes(rawCat) ? rawCat : 'General';
    const date = new Date().toLocaleDateString('en-IN');
    const text = String(b?.text || '').trim().slice(0, 1000);
    const info = await env.DB.prepare('INSERT INTO notices (title, category, notice_date, body) VALUES (?, ?, ?, ?)')
      .bind(title, category, date, text).run();
    return jsonResponse({ id: info.meta?.last_row_id, title, category, date, text });
  }

  if (path.startsWith('/api/notices/') && method === 'DELETE') {
    const id = parseInt(path.slice('/api/notices/'.length), 10);
    await env.DB.prepare('DELETE FROM notices WHERE id = ?').bind(id).run();
    return jsonResponse({ ok: true });
  }

  if (path === '/api/announcement' && method === 'PUT') {
    const b = await readJsonBody(request);
    const text = String(b?.text || '').trim().slice(0, 240);
    const enabled = b?.enabled ? 1 : 0;
    if (enabled && !text) return jsonResponse({ error: 'Announcement text is required when enabled.' }, 400);
    const rawNav = String(b?.linkNav || 'admissions').trim();
    const linkNav = VALID_NAV_TARGETS.includes(rawNav) ? rawNav : 'admissions';
    const linkLabel = String(b?.linkLabel || 'Learn More').trim().slice(0, 32) || 'Learn More';
    await env.DB.prepare(
      'INSERT OR REPLACE INTO announcements (id, text, link_nav, link_label, enabled, updated_at) VALUES (1, ?, ?, ?, ?, CURRENT_TIMESTAMP)'
    ).bind(text, linkNav, linkLabel, enabled).run();
    return jsonResponse({ text, linkNav, linkLabel, enabled });
  }

  // Transfer Certificates Admin
  if (path === '/api/tc' && method === 'GET') {
    const res = await env.DB.prepare(
      'SELECT id, tc_number AS tcNumber, admission_no AS admissionNo, student_name AS studentName, father_name AS fatherName, dob, class_last AS classLast, issue_date AS issueDate, leaving_reason AS leavingReason, conduct FROM transfer_certificates ORDER BY id DESC'
    ).all();
    return jsonResponse(res.results || []);
  }

  if (path === '/api/tc' && method === 'POST') {
    const b = await readJsonBody(request);
    const tcNumber = String(b?.tcNumber || '').trim().slice(0, 40);
    const admissionNo = String(b?.admissionNo || '').trim().slice(0, 40);
    const studentName = String(b?.studentName || '').trim().slice(0, 120);
    const fatherName = String(b?.fatherName || '').trim().slice(0, 120);
    const dob = String(b?.dob || '').trim().slice(0, 20);
    const classLast = String(b?.classLast || '').trim().slice(0, 40);
    const issueDate = String(b?.issueDate || '').trim().slice(0, 20) || new Date().toISOString().slice(0, 10);
    const leavingReason = String(b?.leavingReason || '').trim().slice(0, 180);
    const conduct = String(b?.conduct || 'Good').trim().slice(0, 60);
    if (!tcNumber || !admissionNo || !studentName || !dob || !classLast) {
      return jsonResponse({ error: 'TC Number, Admission No., Student Name, DOB, and Class Last Studied are required.' }, 400);
    }
    try {
      const info = await env.DB.prepare(
        'INSERT INTO transfer_certificates (tc_number, admission_no, student_name, father_name, dob, class_last, issue_date, leaving_reason, conduct) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(tcNumber, admissionNo, studentName, fatherName, dob, classLast, issueDate, leavingReason, conduct).run();
      return jsonResponse({ id: info.meta?.last_row_id, tcNumber, admissionNo, studentName });
    } catch (err) {
      if (String(err?.message || '').includes('UNIQUE')) {
        return jsonResponse({ error: 'A certificate with that TC Number already exists.' }, 400);
      }
      throw err;
    }
  }

  if (path.startsWith('/api/tc/') && method === 'DELETE') {
    const id = parseInt(path.slice('/api/tc/'.length), 10);
    await env.DB.prepare('DELETE FROM transfer_certificates WHERE id = ?').bind(id).run();
    return jsonResponse({ ok: true });
  }

  // CBSE Mandatory Disclosure Admin
  if (path === '/api/disclosure' && method === 'PUT') {
    const b = await readJsonBody(request);
    await env.DB.prepare(
      'INSERT OR REPLACE INTO school_disclosure (id, affiliation_no, school_code, udise_code, principal_name, affiliation_period, pass_x_recent, pass_xii_recent, teaching_staff_count, updated_at) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)'
    ).bind(
      String(b?.affiliationNo || '').trim().slice(0, 80) || 'Available at School Office',
      String(b?.schoolCode || '').trim().slice(0, 80) || 'Available at School Office',
      String(b?.udiseCode || '').trim().slice(0, 80) || 'Available at School Office',
      String(b?.principalName || '').trim().slice(0, 120) || 'Principal (M.A., B.Ed.)',
      String(b?.affiliationPeriod || '').trim().slice(0, 80) || 'Senior Secondary (CBSE)',
      String(b?.passXRecent || '').trim().slice(0, 80) || '100% Pass Record',
      String(b?.passXiiRecent || '').trim().slice(0, 80) || '100% Pass Record',
      String(b?.teachingStaffCount || '').trim().slice(0, 80) || 'Qualified Wing Faculty'
    ).run();
    return jsonResponse({ ok: true });
  }

  if (path === '/api/disclosure-docs' && method === 'POST') {
    const fd = await request.formData();
    const title = String(fd.get('title') || '').trim().slice(0, 160);
    if (!title) return jsonResponse({ error: 'Document title is required.' }, 400);
    const file = fd.get('file');
    let filePath = null;
    if (file && typeof file !== 'string' && file.size > 0) {
      const errMsg = validateFile(file, { allowPdf: true }, Boolean(env.MEDIA_BUCKET));
      if (errMsg) return jsonResponse({ error: errMsg }, 400);
      filePath = await storeUploadedFile(env, file);
    }
    const docType = String(fd.get('docType') || 'Certificate').trim().slice(0, 40);
    const authority = String(fd.get('authority') || '').trim().slice(0, 120);
    const validTill = String(fd.get('validTill') || 'Active').trim().slice(0, 60);
    const info = await env.DB.prepare(
      'INSERT INTO disclosure_docs (doc_type, title, authority, valid_till, file_path) VALUES (?, ?, ?, ?, ?)'
    ).bind(docType, title, authority, validTill, filePath).run();
    return jsonResponse({ id: info.meta?.last_row_id, docType, title, authority, validTill, filePath });
  }

  if (path.startsWith('/api/disclosure-docs/') && method === 'DELETE') {
    const id = parseInt(path.slice('/api/disclosure-docs/'.length), 10);
    const row = await env.DB.prepare('SELECT * FROM disclosure_docs WHERE id = ?').bind(id).first();
    if (row) {
      await env.DB.prepare('DELETE FROM disclosure_docs WHERE id = ?').bind(id).run();
      if (row.file_path) ctx.waitUntil(deleteStoredFile(env, row.file_path));
    }
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: 'API route not found' }, 404);
}

async function handleUploads(request, env, url) {
  const key = url.pathname.slice('/uploads/'.length);
  if (!key || key.includes('/')) {
    return new Response('Not found', { status: 404 });
  }

  if (env.MEDIA_BUCKET) {
    const obj = await env.MEDIA_BUCKET.get(key);
    if (obj) {
      const headers = new Headers(SECURITY_HEADERS);
      obj.writeHttpMetadata(headers);
      headers.set('ETag', obj.httpEtag);
      headers.set('Cache-Control', 'public, max-age=31536000, immutable');
      return new Response(obj.body, { headers });
    }
  }

  const row = await env.DB.prepare('SELECT content_type, data FROM media_files WHERE id = ?').bind(key).first();
  if (!row) {
    return new Response('Not found', { status: 404 });
  }

  const bytes = row.data instanceof Uint8Array ? row.data : new Uint8Array(row.data);
  return new Response(bytes, {
    headers: {
      ...SECURITY_HEADERS,
      'Content-Type': row.content_type || 'application/octet-stream',
      'Cache-Control': 'public, max-age=31536000, immutable'
    }
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    try {
      if (url.pathname.startsWith('/api/')) {
        return await handleApi(request, env, ctx, url);
      }
      if (url.pathname.startsWith('/uploads/') && request.method === 'GET') {
        return await handleUploads(request, env, url);
      }

      const assetRes = await env.ASSETS.fetch(request);
      if (assetRes.status === 404 && request.method === 'GET' && !url.pathname.includes('.')) {
        return env.ASSETS.fetch(new Request(new URL('/index.html', url.origin), request));
      }
      return assetRes;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(JSON.stringify({ message: 'worker request error', path: url.pathname, error: message }));
      return jsonResponse({ error: 'Internal server error' }, 500);
    }
  }
};
