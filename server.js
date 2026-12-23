'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { URL } = require('node:url');
const { createDatabase, hashPassword, verifyPassword } = require('./db');
const { seedDatabase } = require('./seed');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');
const UPLOADS_DIR = path.join(PUBLIC_DIR, 'uploads');
const PROFILE_UPLOADS = path.join(UPLOADS_DIR, 'profile');
const STORY_UPLOADS = path.join(UPLOADS_DIR, 'stories');
const COVERS_DIR = path.join(UPLOADS_DIR, 'covers');

fs.mkdirSync(PROFILE_UPLOADS, { recursive: true });
fs.mkdirSync(STORY_UPLOADS, { recursive: true });

const db = createDatabase();
seedDatabase(db);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const ALLOWED_IMAGE_EXT = new Set(['.jpg', '.jpeg', '.png', '.gif', '.webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB (matches upload_image.php)

const SESSION_ABSOLUTE_TTL_DAYS = 7;
const SESSION_IDLE_TTL_MINUTES = 120;
const RESET_TOKEN_TTL_MINUTES = 15;
const RESET_OUTBOX_PATH = path.join(__dirname, 'data', 'password_reset_outbox.log');

function isHttpsRequest(req) {
  if (!req) return false;
  return Boolean((req.socket && req.socket.encrypted) || String(req.headers['x-forwarded-proto'] || '').toLowerCase() === 'https');
}

function getSecurityHeaders(req) {
  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy':
      "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  };
  if (isHttpsRequest(req)) {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  }
  return headers;
}

function buildSessionCookie(token, req, maxAgeSeconds = SESSION_ABSOLUTE_TTL_DAYS * 86400) {
  const secureFlag = isHttpsRequest(req) ? '; Secure' : '';
  return `inkverse_token=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secureFlag}`;
}

function hashResetToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function sendJson(res, status, payload, extraHeaders = {}, req = null) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...getSecurityHeaders(req),
    ...extraHeaders,
  });
  res.end(body);
}

function parseCookies(header) {
  const cookies = {};
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    cookies[k] = decodeURIComponent(v);
  }
  return cookies;
}

function getAuthUser(req) {
  let token = '';
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }
  if (!token) {
    const cookies = parseCookies(req.headers.cookie);
    token = cookies.inkverse_token || '';
  }
  if (!token) return null;

  const row = db.prepare(`
    SELECT u.id, u.username, u.email, u.profile_image, u.created_at,
           s.expires_at, s.last_activity,
           (s.expires_at IS NOT NULL AND s.expires_at <= datetime('now')) AS is_expired,
           (s.last_activity IS NOT NULL AND s.last_activity <= datetime('now', ?)) AS is_idle
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token = ?
  `).get(`-${SESSION_IDLE_TTL_MINUTES} minutes`, token);

  if (!row) return null;
  if (row.is_expired || row.is_idle) {
    db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
    return null;
  }

  db.prepare("UPDATE sessions SET last_activity = datetime('now') WHERE token = ?").run(token);
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    profile_image: row.profile_image,
    created_at: row.created_at,
    token,
  };
}

function createSession(userId) {
  // Purge expired/idle sessions opportunistically
  db.prepare(
    "DELETE FROM sessions WHERE (expires_at IS NOT NULL AND expires_at <= datetime('now')) OR (last_activity IS NOT NULL AND last_activity <= datetime('now', ?))"
  ).run(`-${SESSION_IDLE_TTL_MINUTES} minutes`);

  const token = crypto.randomBytes(32).toString('hex');
  db.prepare(
    "INSERT INTO sessions (token, user_id, created_at, last_activity, expires_at) VALUES (?, ?, datetime('now'), datetime('now'), datetime('now', ?))"
  ).run(token, userId, `+${SESSION_ABSOLUTE_TTL_DAYS} days`);
  return token;
}

function readRawBody(req, maxBytes = 8 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJsonBody(req) {
  const buf = await readRawBody(req, 2 * 1024 * 1024);
  if (!buf.length) return {};
  try {
    return JSON.parse(buf.toString('utf-8'));
  } catch {
    return {};
  }
}

function parseMultipart(buffer, contentType) {
  const match = /boundary=(?:"([^"]+)"|([^;]+))/i.exec(contentType || '');
  if (!match) return { fields: {}, files: {} };
  const boundary = `--${match[1] || match[2]}`.trim();
  const boundaryBuf = Buffer.from(boundary);
  const fields = {};
  const files = {};

  let start = buffer.indexOf(boundaryBuf);
  while (start !== -1) {
    start += boundaryBuf.length;
    if (buffer[start] === 0x2d && buffer[start + 1] === 0x2d) break; // --
    if (buffer[start] === 0x0d && buffer[start + 1] === 0x0a) start += 2;
    const nextBoundary = buffer.indexOf(boundaryBuf, start);
    if (nextBoundary === -1) break;

    let part = buffer.subarray(start, nextBoundary);
    if (part.length >= 2 && part[part.length - 2] === 0x0d && part[part.length - 1] === 0x0a) {
      part = part.subarray(0, part.length - 2);
    }

    const headerEnd = part.indexOf(Buffer.from('\r\n\r\n'));
    if (headerEnd === -1) {
      start = nextBoundary;
      continue;
    }

    const headerStr = part.subarray(0, headerEnd).toString('utf-8');
    const body = part.subarray(headerEnd + 4);
    const dispMatch = /name="([^"]+)"/i.exec(headerStr);
    const fileMatch = /filename="([^"]*)"/i.exec(headerStr);
    const typeMatch = /Content-Type:\s*([^\r\n]+)/i.exec(headerStr);

    if (dispMatch) {
      const fieldName = dispMatch[1];
      if (fileMatch && fileMatch[1]) {
        files[fieldName] = {
          filename: path.basename(fileMatch[1]),
          contentType: (typeMatch ? typeMatch[1] : 'application/octet-stream').trim().toLowerCase(),
          data: body,
        };
      } else {
        fields[fieldName] = body.toString('utf-8');
      }
    }

    start = nextBoundary;
  }

  return { fields, files };
}

function formatUser(user) {
  if (!user) return null;
  const profileUrl = user.profile_image
    ? (user.profile_image.startsWith('http') || user.profile_image.startsWith('/')
      ? user.profile_image
      : `/uploads/profile/${user.profile_image}`)
    : '';
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    profile_image: user.profile_image || '',
    profile_image_url: profileUrl,
    created_at: user.created_at,
  };
}

function normalizeCoverUrl(coverPath) {
  if (!coverPath) return '/uploads/covers/default_cover1.jpg';
  if (coverPath.startsWith('http') || coverPath.startsWith('/')) return coverPath;
  if (!coverPath.includes('/')) return `/uploads/stories/${coverPath}`;
  return `/${coverPath}`;
}

function attachGenresToStories(stories) {
  if (!stories.length) return stories;
  const stmt = db.prepare(`
    SELECT g.id, g.name
    FROM genres g
    JOIN story_genres sg ON sg.genre_id = g.id
    WHERE sg.story_id = ?
    ORDER BY g.name ASC
  `);
  const chStmt = db.prepare('SELECT COUNT(*) AS count FROM chapters WHERE story_id = ?');

  return stories.map((s) => {
    const genres = stmt.all(s.id);
    const chapterCount = chStmt.get(s.id).count;
    return {
      ...s,
      cover_image: s.cover_image || 'uploads/covers/default_cover1.jpg',
      cover_url: normalizeCoverUrl(s.cover_image),
      popularity_score: Number(s.reads || 0) + Number(s.likes || 0),
      genres,
      chapter_count: chapterCount,
    };
  });
}

function getUserGenres(userId) {
  if (!userId) return [];
  return db.prepare(`
    SELECT g.id, g.name
    FROM user_genres ug
    JOIN genres g ON g.id = ug.genre_id
    WHERE ug.user_id = ?
    ORDER BY g.name ASC
  `).all(userId);
}

function getTopPicks(limit = 10) {
  const rows = db.prepare(`
    SELECT s.id, s.user_id, s.title, s.subtitle, s.description, s.author, s.genre,
           s.cover_image, s.status, s.reads, s.likes, s.created_at,
           (s.reads + s.likes) AS popularity_score
    FROM stories s
    WHERE s.status = 'published'
    ORDER BY (s.reads + s.likes) DESC, s.id DESC
    LIMIT ?
  `).all(limit);
  return attachGenresToStories(rows);
}

function getRecommendations(userId, limit = 10) {
  const userGenres = getUserGenres(userId);
  if (userGenres.length > 0) {
    const ids = userGenres.map((g) => g.id);
    const names = userGenres.map((g) => g.name.toLowerCase());
    const idPh = ids.map(() => '?').join(',');
    const namePh = names.map(() => '?').join(',');
    const rows = db.prepare(`
      SELECT DISTINCT s.id, s.user_id, s.title, s.subtitle, s.description, s.author, s.genre,
             s.cover_image, s.status, s.reads, s.likes, s.created_at,
             (s.reads + s.likes) AS engagement_score
      FROM stories s
      LEFT JOIN story_genres sg ON sg.story_id = s.id
      WHERE s.status = 'published' AND (sg.genre_id IN (${idPh}) OR LOWER(s.genre) IN (${namePh}))
      ORDER BY (s.reads + s.likes) DESC, s.created_at DESC
      LIMIT ?
    `).all(...ids, ...names, limit);

    if (rows.length > 0) {
      return {
        user_genres: userGenres,
        source: 'personalized',
        recommendations: attachGenresToStories(rows),
      };
    }
  }

  // Fallback matching get_homepage.php when no user genres exist
  const rows = db.prepare(`
    SELECT s.id, s.user_id, s.title, s.subtitle, s.description, s.author, s.genre,
           s.cover_image, s.status, s.reads, s.likes, s.created_at,
           (s.reads + s.likes) AS engagement_score
    FROM stories s
    WHERE s.status = 'published'
    ORDER BY s.created_at DESC, (s.reads + s.likes) DESC
    LIMIT ?
  `).all(limit);

  return {
    user_genres: userGenres,
    source: 'fallback',
    recommendations: attachGenresToStories(rows),
  };
}

function getContinueReading(userId, limit = 6) {
  if (!userId) return [];
  const rows = db.prepare(`
    SELECT l.id AS library_id, l.last_chapter, l.updated_at AS read_at,
           s.id, s.id AS story_id, s.user_id, s.title, s.subtitle, s.author,
           s.genre, s.cover_image, s.reads, s.likes, s.status
    FROM library l
    JOIN stories s ON s.id = l.story_id
    WHERE l.user_id = ? AND l.status = 'current' AND s.status = 'published'
    ORDER BY l.updated_at DESC, l.id DESC
    LIMIT ?
  `).all(userId, limit);
  return attachGenresToStories(rows);
}

function saveStoryGenres(storyId, genreIds) {
  if (!Array.isArray(genreIds)) return;
  db.prepare('DELETE FROM story_genres WHERE story_id = ?').run(storyId);
  const ins = db.prepare('INSERT OR IGNORE INTO story_genres (story_id, genre_id) VALUES (?, ?)');
  for (const rawId of genreIds) {
    const gid = Number(rawId);
    if (Number.isInteger(gid) && gid > 0) {
      ins.run(storyId, gid);
    }
  }
}

function resolveGenreIds(input) {
  if (!Array.isArray(input) || !input.length) return [];
  const allGenres = db.prepare('SELECT id, name FROM genres').all();
  const byId = new Set(allGenres.map((g) => g.id));
  const byName = new Map(allGenres.map((g) => [g.name.toLowerCase(), g.id]));
  const resolved = [];
  for (const item of input) {
    const num = Number(item);
    if (Number.isInteger(num) && byId.has(num)) {
      if (!resolved.includes(num)) resolved.push(num);
    } else if (typeof item === 'string') {
      const gid = byName.get(item.trim().toLowerCase());
      if (gid && !resolved.includes(gid)) resolved.push(gid);
    }
  }
  return resolved;
}

function isValidImageFile(file) {
  if (!file || !file.data || file.data.length === 0) {
    return { ok: false, message: 'No image file received' };
  }
  if (file.data.length > MAX_UPLOAD_BYTES) {
    return { ok: false, message: 'File too large. Maximum size is 5MB' };
  }
  const ext = path.extname(file.filename || '').toLowerCase();
  const isImageMime = file.contentType.startsWith('image/');
  if (!isImageMime || !ALLOWED_IMAGE_EXT.has(ext)) {
    return { ok: false, message: 'Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed' };
  }
  return { ok: true, ext };
}

function serveStatic(req, res, pathname) {
  let target = pathname === '/' ? '/index.html' : pathname;
  let decoded;
  try {
    decoded = decodeURIComponent(target);
  } catch {
    res.writeHead(400);
    return res.end('Bad Request');
  }
  const safePath = path.normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '');
  const fullPath = path.join(PUBLIC_DIR, safePath);

  if (!fullPath.startsWith(PUBLIC_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  const secHeaders = getSecurityHeaders(req);
  fs.stat(fullPath, (err, stat) => {
    if (err || !stat.isFile()) {
      // Fallback to SPA index.html for non-API routes without file extension
      if (!pathname.startsWith('/api/') && !path.extname(pathname)) {
        const indexFile = path.join(PUBLIC_DIR, 'index.html');
        fs.readFile(indexFile, (e, data) => {
          if (e) {
            res.writeHead(404, secHeaders);
            return res.end('Not found');
          }
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', ...secHeaders });
          res.end(data);
        });
        return;
      }
      res.writeHead(404, secHeaders);
      return res.end('Not found');
    }

    const ext = path.extname(fullPath).toLowerCase();
    const mime = MIME_TYPES[ext] || 'application/octet-stream';
    const isMedia = pathname.startsWith('/uploads/');
    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Length': stat.size,
      'Cache-Control': isMedia ? 'public, max-age=3600' : 'no-cache',
      ...secHeaders,
    });
    fs.createReadStream(fullPath).pipe(res);
  });
}

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;
  const method = req.method;
  const authUser = getAuthUser(req);

  // ---------- HEALTH ----------
  if (method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, app: 'Inkverse', db: 'sqlite' });
  }

  // ---------- AUTH ----------
  if (method === 'POST' && pathname === '/api/auth/signup') {
    const body = await readJsonBody(req);
    const username = String(body.username || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!username || !email || !password) {
      return sendJson(res, 400, { status: 'error', success: false, message: 'Missing fields' });
    }
    if (username.length < 2) {
      return sendJson(res, 400, { status: 'error', success: false, message: 'Username must be at least 2 characters' });
    }
    if (password.length < 4) {
      return sendJson(res, 400, { status: 'error', success: false, message: 'Password must be at least 4 characters' });
    }

    const dupEmail = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (dupEmail) {
      return sendJson(res, 409, { status: 'error', success: false, message: 'Email already exists' });
    }
    const dupUser = db.prepare('SELECT id FROM users WHERE username = ?').get(username);
    if (dupUser) {
      return sendJson(res, 409, { status: 'error', success: false, message: 'Username already taken' });
    }

    const result = db.prepare(
      'INSERT INTO users (username, email, password) VALUES (?, ?, ?)'
    ).run(username, email, hashPassword(password));
    const userId = Number(result.lastInsertRowid);
    const token = createSession(userId);
    const user = db.prepare('SELECT id, username, email, profile_image, created_at FROM users WHERE id = ?').get(userId);

    return sendJson(res, 201, {
      status: 'success',
      success: true,
      message: 'Signup successful',
      user_id: userId,
      token,
      user: formatUser(user),
      genres: [],
    }, {
      'Set-Cookie': buildSessionCookie(token, req),
    }, req);
  }

  if (method === 'POST' && pathname === '/api/auth/login') {
    const body = await readJsonBody(req);
    const username = String(body.username || body.email || '').trim();
    const password = String(body.password || '');

    if (!username || !password) {
      return sendJson(res, 400, { status: 'error', success: false, message: 'Missing fields' }, {}, req);
    }

    const user = db.prepare(
      'SELECT id, username, email, password, profile_image, created_at FROM users WHERE username = ? OR email = ?'
    ).get(username, username.toLowerCase());

    if (!user || !verifyPassword(password, user.password)) {
      return sendJson(res, 401, { status: 'error', success: false, message: 'Invalid username or password' }, {}, req);
    }

    // Transparently upgrade legacy plaintext password hashes to salted scrypt
    if (!String(user.password || '').includes(':')) {
      db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashPassword(password), user.id);
    }

    const token = createSession(user.id);
    return sendJson(res, 200, {
      status: 'success',
      success: true,
      message: 'Login successful',
      user_id: user.id,
      username: user.username,
      token,
      user: formatUser(user),
      genres: getUserGenres(user.id),
    }, {
      'Set-Cookie': buildSessionCookie(token, req),
    }, req);
  }

  if (method === 'POST' && pathname === '/api/auth/logout') {
    if (authUser && authUser.token) {
      db.prepare('DELETE FROM sessions WHERE token = ?').run(authUser.token);
    }
    return sendJson(res, 200, { success: true, message: 'Signed out' }, {
      'Set-Cookie': buildSessionCookie('', req, 0),
    }, req);
  }

  if (method === 'GET' && pathname === '/api/auth/me') {
    if (!authUser) {
      return sendJson(res, 200, { success: false, user: null, genres: [] }, {}, req);
    }
    return sendJson(res, 200, {
      success: true,
      user: formatUser(authUser),
      genres: getUserGenres(authUser.id),
    }, {}, req);
  }

  // Step 1 & Step 2: Secure tokenized password reset (15-min TTL, single-use, no email enumeration)
  if (method === 'POST' && (pathname === '/api/auth/request-reset' || pathname === '/api/auth/reset-password' || pathname === '/api/auth/forgot-password')) {
    const body = await readJsonBody(req);
    const email = String(body.email || '').trim().toLowerCase();
    const resetToken = String(body.reset_token || body.token || body.otp || '').trim();
    const newPassword = String(body.newPassword || body.new_password || '');

    // Step 1: Request reset token (email only, no newPassword or explicit /request-reset)
    if (pathname === '/api/auth/request-reset' || (pathname === '/api/auth/forgot-password' && email && !newPassword && !resetToken)) {
      if (!email || !email.includes('@')) {
        return sendJson(res, 400, { status: 'error', success: false, message: 'Valid email is required' }, {}, req);
      }

      // Always return the same generic response to prevent email enumeration
      const genericMsg = 'If an account matches that email, a single-use password reset token has been generated (valid for 15 minutes).';
      const existing = db.prepare('SELECT id, email FROM users WHERE email = ?').get(email);
      if (existing) {
        db.prepare('DELETE FROM password_reset_tokens WHERE user_id = ?').run(existing.id);
        const rawToken = crypto.randomBytes(32).toString('hex');
        const tokenHash = hashResetToken(rawToken);
        db.prepare(
          "INSERT INTO password_reset_tokens (token_hash, user_id, expires_at, created_at) VALUES (?, ?, datetime('now', ?), datetime('now'))"
        ).run(tokenHash, existing.id, `+${RESET_TOKEN_TTL_MINUTES} minutes`);

        // Local sandbox delivery outbox (never returned in public API responses unless explicitly enabled for local test harness)
        try {
          fs.mkdirSync(path.dirname(RESET_OUTBOX_PATH), { recursive: true });
          fs.appendFileSync(
            RESET_OUTBOX_PATH,
            `${new Date().toISOString()} | email=${existing.email} | token=${rawToken} | ttl=${RESET_TOKEN_TTL_MINUTES}m\n`,
            'utf-8'
          );
        } catch {}
      }

      return sendJson(res, 200, { status: 'success', success: true, message: genericMsg }, {}, req);
    }

    // Step 2: Verify single-use time-limited reset token and change password
    if (!resetToken) {
      return sendJson(res, 400, {
        status: 'error',
        success: false,
        message: 'A valid reset_token is required to reset the password. Request one first via /api/auth/request-reset.',
      }, {}, req);
    }
    if (!newPassword || newPassword.length < 4) {
      return sendJson(res, 400, { status: 'error', success: false, message: 'New password must be at least 4 characters' }, {}, req);
    }

    const tokenHash = hashResetToken(resetToken);
    const tokenRow = db.prepare(`
      SELECT t.token_hash, t.user_id, t.used_at,
             (t.expires_at <= datetime('now')) AS is_expired
      FROM password_reset_tokens t
      WHERE t.token_hash = ?
    `).get(tokenHash);

    if (!tokenRow || tokenRow.used_at || tokenRow.is_expired) {
      return sendJson(res, 400, {
        status: 'error',
        success: false,
        message: 'Invalid, expired, or already used reset token',
      }, {}, req);
    }

    // Consume token atomically, update password hash, and revoke all existing user sessions
    db.exec('BEGIN');
    try {
      db.prepare("UPDATE password_reset_tokens SET used_at = datetime('now') WHERE token_hash = ?").run(tokenHash);
      db.prepare('UPDATE users SET password = ? WHERE id = ?').run(hashPassword(newPassword), tokenRow.user_id);
      db.prepare('DELETE FROM sessions WHERE user_id = ?').run(tokenRow.user_id);
      db.exec('COMMIT');
    } catch (e) {
      db.exec('ROLLBACK');
      throw e;
    }

    return sendJson(res, 200, {
      status: 'success',
      success: true,
      message: 'Password updated successfully. Please sign in with your new password.',
    }, {}, req);
  }

  // ---------- GENRES ----------
  if (method === 'GET' && pathname === '/api/genres') {
    const genres = db.prepare('SELECT id, name FROM genres ORDER BY name ASC').all();
    return sendJson(res, 200, { success: true, genres });
  }

  if (method === 'GET' && pathname === '/api/user/genres') {
    if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
    return sendJson(res, 200, { success: true, genres: getUserGenres(authUser.id) });
  }

  if (method === 'POST' && pathname === '/api/user/genres') {
    if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
    const body = await readJsonBody(req);
    const raw = body.genre_ids || body.genres || [];
    if (!Array.isArray(raw) || raw.length === 0) {
      return sendJson(res, 400, { success: false, message: 'User ID and genres required' });
    }
    if (raw.length > 4) {
      return sendJson(res, 400, { success: false, message: 'Max 4 genres allowed' });
    }
    const resolved = resolveGenreIds(raw);
    if (resolved.length === 0) {
      return sendJson(res, 400, { success: false, message: 'No valid genres provided' });
    }

    db.prepare('DELETE FROM user_genres WHERE user_id = ?').run(authUser.id);
    const ins = db.prepare('INSERT OR IGNORE INTO user_genres (user_id, genre_id) VALUES (?, ?)');
    for (const gid of resolved) ins.run(authUser.id, gid);

    return sendJson(res, 200, {
      success: true,
      message: 'Genres saved successfully',
      genres: getUserGenres(authUser.id),
    });
  }

  // ---------- COVERS GALLERY ----------
  if (method === 'GET' && pathname === '/api/covers') {
    const files = fs.readdirSync(COVERS_DIR)
      .filter((f) => ALLOWED_IMAGE_EXT.has(path.extname(f).toLowerCase()))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
      .map((f) => ({
        filename: f,
        path: `uploads/covers/${f}`,
        url: `/uploads/covers/${f}`,
      }));
    return sendJson(res, 200, { success: true, covers: files });
  }

  // ---------- HOMEPAGE & RECOMMENDATIONS ----------
  if (method === 'GET' && pathname === '/api/homepage') {
    const topPicks = getTopPicks(10);
    const continueReading = authUser ? getContinueReading(authUser.id, 6) : [];
    const recResult = getRecommendations(authUser ? authUser.id : null, 8);
    const latestRows = db.prepare(`
      SELECT s.id, s.user_id, s.title, s.subtitle, s.description, s.author, s.genre,
             s.cover_image, s.status, s.reads, s.likes, s.created_at
      FROM stories s
      WHERE s.status = 'published'
      ORDER BY s.created_at DESC, s.id DESC
      LIMIT 12
    `).all();
    const latest = attachGenresToStories(latestRows);

    return sendJson(res, 200, {
      success: true,
      homepage: {
        top_picks: topPicks,
        continue_reading: continueReading,
        recommended: recResult.recommendations,
        recommended_source: recResult.source,
        user_genres: recResult.user_genres,
        latest,
      },
    });
  }

  if (method === 'GET' && pathname === '/api/top-picks') {
    const limit = Math.min(50, Math.max(1, Number(urlObj.searchParams.get('limit') || 10)));
    const topPicks = getTopPicks(limit);
    return sendJson(res, 200, {
      success: true,
      top_picks: topPicks,
      count: topPicks.length,
    });
  }

  if (method === 'GET' && pathname === '/api/recommendations') {
    const userId = authUser ? authUser.id : Number(urlObj.searchParams.get('user_id') || 0) || null;
    const limit = Math.min(30, Math.max(1, Number(urlObj.searchParams.get('limit') || 10)));
    const rec = getRecommendations(userId, limit);
    return sendJson(res, 200, {
      success: true,
      user_id: userId,
      user_genres: rec.user_genres,
      source: rec.source,
      recommendations: rec.recommendations,
    });
  }

  if (method === 'GET' && pathname === '/api/continue-reading') {
    if (!authUser) return sendJson(res, 200, { success: true, continue_reading: [] });
    return sendJson(res, 200, {
      success: true,
      continue_reading: getContinueReading(authUser.id, 12),
    });
  }

  // ---------- STORIES: SEARCH & LIST ----------
  if (method === 'GET' && pathname === '/api/stories/search') {
    const q = String(urlObj.searchParams.get('q') || urlObj.searchParams.get('search') || '').trim();
    const genre = String(urlObj.searchParams.get('genre') || 'All').trim();
    const sort = String(urlObj.searchParams.get('sort') || 'popular').trim();

    let sql = `
      SELECT DISTINCT s.id, s.user_id, s.title, s.subtitle, s.description, s.author, s.genre,
             s.cover_image, s.status, s.reads, s.likes, s.created_at
      FROM stories s
      LEFT JOIN story_genres sg ON sg.story_id = s.id
      LEFT JOIN genres g ON g.id = sg.genre_id
      WHERE s.status = 'published'
    `;
    const params = [];

    if (q) {
      const like = `%${q}%`;
      sql += ` AND (s.title LIKE ? OR s.author LIKE ? OR s.subtitle LIKE ? OR s.description LIKE ?)`;
      params.push(like, like, like, like);
    }
    if (genre && genre.toLowerCase() !== 'all') {
      sql += ` AND (LOWER(g.name) = LOWER(?) OR LOWER(s.genre) = LOWER(?))`;
      params.push(genre, genre);
    }

    switch (sort) {
      case 'newest':
        sql += ' ORDER BY s.created_at DESC, s.id DESC';
        break;
      case 'likes':
        sql += ' ORDER BY s.likes DESC, s.reads DESC';
        break;
      case 'reads':
        sql += ' ORDER BY s.reads DESC, s.likes DESC';
        break;
      default:
        sql += ' ORDER BY (s.reads + s.likes) DESC, s.created_at DESC';
    }
    sql += ' LIMIT 60';

    const rows = db.prepare(sql).all(...params);
    const books = attachGenresToStories(rows);
    return sendJson(res, 200, {
      success: true,
      count: books.length,
      books,
      results: books,
    });
  }

  if (method === 'GET' && pathname === '/api/stories') {
    const page = Math.max(1, Number(urlObj.searchParams.get('page') || 1));
    const perPage = Math.min(100, Math.max(1, Number(urlObj.searchParams.get('per_page') || 12)));
    const offset = (page - 1) * perPage;

    const total = db.prepare("SELECT COUNT(*) AS count FROM stories WHERE status = 'published'").get().count;
    const rows = db.prepare(`
      SELECT s.id, s.user_id, s.title, s.subtitle, s.description, s.author, s.genre,
             s.cover_image, s.status, s.reads, s.likes, s.created_at
      FROM stories s
      WHERE s.status = 'published'
      ORDER BY s.created_at DESC, s.id DESC
      LIMIT ? OFFSET ?
    `).all(perPage, offset);

    const stories = attachGenresToStories(rows);
    return sendJson(res, 200, {
      success: true,
      page,
      per_page: perPage,
      total,
      total_pages: Math.ceil(total / perPage),
      stories,
      data: stories,
    });
  }

  // ---------- CREATE STORY / DRAFT ----------
  if (method === 'POST' && pathname === '/api/stories') {
    if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
    const body = await readJsonBody(req);
    const title = String(body.title || '').trim();
    const subtitle = String(body.subtitle || '').trim();
    const description = String(body.description || '').trim();
    const content = String(body.content || '').trim();
    const status = body.status === 'published' ? 'published' : 'draft';
    const coverImage = String(body.cover_image || body.image_path || 'uploads/covers/default_cover1.jpg').trim();
    const genreIds = resolveGenreIds(body.genre_ids || body.genres || []);

    if (!title || !content) {
      return sendJson(res, 400, { success: false, message: 'Title and content are required' });
    }

    let primaryGenre = '';
    if (genreIds.length > 0) {
      const gRow = db.prepare('SELECT name FROM genres WHERE id = ?').get(genreIds[0]);
      if (gRow) primaryGenre = gRow.name;
    }

    const resInsert = db.prepare(`
      INSERT INTO stories (user_id, title, subtitle, description, content, author, genre, cover_image, status, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `).run(
      authUser.id,
      title,
      subtitle,
      description,
      content,
      authUser.username,
      primaryGenre,
      coverImage,
      status
    );
    const storyId = Number(resInsert.lastInsertRowid);
    saveStoryGenres(storyId, genreIds);

    // Ensure published story has at least Chapter 1 so reader works seamlessly
    if (status === 'published') {
      db.prepare(`
        INSERT OR IGNORE INTO chapters (story_id, chapter_number, title, content)
        VALUES (?, 1, ?, ?)
      `).run(storyId, body.chapter_title || 'Chapter 1', content);
    }

    return sendJson(res, 201, {
      success: true,
      message: status === 'published' ? 'Story published!' : 'Draft saved',
      story_id: storyId,
      draft_id: storyId,
    });
  }

  // ---------- USER STORIES & DRAFTS ----------
  if (method === 'GET' && pathname === '/api/user/stories') {
    if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
    const rows = db.prepare(`
      SELECT id, user_id, title, subtitle, description, content, author, genre,
             cover_image, status, reads, likes, created_at, updated_at
      FROM stories
      WHERE user_id = ? AND status = 'published'
      ORDER BY updated_at DESC, id DESC
    `).all(authUser.id);
    const stories = attachGenresToStories(rows);
    return sendJson(res, 200, { success: true, stories, count: stories.length });
  }

  if (method === 'GET' && pathname === '/api/user/drafts') {
    if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
    const rows = db.prepare(`
      SELECT id, user_id, title, subtitle, description, content, author, genre,
             cover_image, status, reads, likes, created_at, updated_at
      FROM stories
      WHERE user_id = ? AND status = 'draft'
      ORDER BY updated_at DESC, id DESC
    `).all(authUser.id);
    const drafts = attachGenresToStories(rows);
    return sendJson(res, 200, { success: true, drafts, count: drafts.length });
  }

  // ---------- STORY DETAIL / UPDATE / DELETE / PUBLISH / READ / LIKE / CHAPTERS ----------
  const storyMatch = /^\/api\/stories\/(\d+)(\/[a-z-]+)?$/.exec(pathname);
  if (storyMatch) {
    const storyId = Number(storyMatch[1]);
    const action = storyMatch[2] || '';

    if (method === 'GET' && action === '') {
      const story = db.prepare(`
        SELECT s.id, s.user_id, s.title, s.subtitle, s.description, s.content,
               s.author, s.genre, s.cover_image, s.status, s.reads, s.likes,
               s.created_at, s.updated_at
        FROM stories s
        WHERE s.id = ?
      `).get(storyId);

      if (!story) {
        return sendJson(res, 404, { success: false, message: 'Story not found' });
      }
      if (story.status === 'draft' && (!authUser || authUser.id !== story.user_id)) {
        return sendJson(res, 403, { success: false, message: 'This draft is private' });
      }

      const [enriched] = attachGenresToStories([story]);
      const chapters = db.prepare(`
        SELECT id, story_id, chapter_number, title, created_at, updated_at
        FROM chapters
        WHERE story_id = ?
        ORDER BY chapter_number ASC
      `).all(storyId);

      let libraryEntry = null;
      let liked = false;
      if (authUser) {
        libraryEntry = db.prepare(
          'SELECT id, status, last_chapter FROM library WHERE user_id = ? AND story_id = ?'
        ).get(authUser.id, storyId) || null;
        liked = !!db.prepare(
          'SELECT 1 FROM story_likes WHERE user_id = ? AND story_id = ?'
        ).get(authUser.id, storyId);
      }

      return sendJson(res, 200, {
        success: true,
        story: {
          ...enriched,
          is_owner: !!authUser && authUser.id === story.user_id,
          library_status: libraryEntry ? libraryEntry.status : null,
          library_id: libraryEntry ? libraryEntry.id : null,
          last_chapter: libraryEntry ? libraryEntry.last_chapter : 1,
          liked,
        },
        chapters,
      });
    }

    if (method === 'PUT' && action === '') {
      if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
      const existing = db.prepare('SELECT * FROM stories WHERE id = ?').get(storyId);
      if (!existing || existing.user_id !== authUser.id) {
        return sendJson(res, 404, { success: false, message: 'Story not found or not owned by user.' });
      }
      const body = await readJsonBody(req);
      const title = body.title !== undefined ? String(body.title).trim() : existing.title;
      const subtitle = body.subtitle !== undefined ? String(body.subtitle).trim() : existing.subtitle;
      const description = body.description !== undefined ? String(body.description).trim() : existing.description;
      const content = body.content !== undefined ? String(body.content) : existing.content;
      const coverImage = body.cover_image !== undefined ? String(body.cover_image).trim() : existing.cover_image;
      const status = body.status === 'published' || body.status === 'draft' ? body.status : existing.status;

      if (!title || !content) {
        return sendJson(res, 400, { success: false, message: 'Missing required fields' });
      }

      let primaryGenre = existing.genre;
      if (Array.isArray(body.genre_ids) || Array.isArray(body.genres)) {
        const gids = resolveGenreIds(body.genre_ids || body.genres);
        saveStoryGenres(storyId, gids);
        if (gids.length > 0) {
          const gRow = db.prepare('SELECT name FROM genres WHERE id = ?').get(gids[0]);
          primaryGenre = gRow ? gRow.name : '';
        } else {
          primaryGenre = '';
        }
      }

      db.prepare(`
        UPDATE stories
        SET title = ?, subtitle = ?, description = ?, content = ?, cover_image = ?,
            genre = ?, status = ?, updated_at = datetime('now')
        WHERE id = ? AND user_id = ?
      `).run(title, subtitle, description, content, coverImage, primaryGenre, status, storyId, authUser.id);

      // If transitioning to published and no chapters yet, create Chapter 1
      if (status === 'published') {
        const chCount = db.prepare('SELECT COUNT(*) AS count FROM chapters WHERE story_id = ?').get(storyId).count;
        if (chCount === 0) {
          db.prepare('INSERT INTO chapters (story_id, chapter_number, title, content) VALUES (?, 1, ?, ?)')
            .run(storyId, 'Chapter 1', content);
        }
      }

      return sendJson(res, 200, { success: true, message: 'Story updated successfully' });
    }

    if (method === 'POST' && action === '/publish') {
      if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
      const existing = db.prepare('SELECT * FROM stories WHERE id = ? AND user_id = ?').get(storyId, authUser.id);
      if (!existing) {
        return sendJson(res, 404, { success: false, message: 'Story not found or not owned by user.' });
      }
      db.prepare("UPDATE stories SET status = 'published', updated_at = datetime('now') WHERE id = ?").run(storyId);
      const chCount = db.prepare('SELECT COUNT(*) AS count FROM chapters WHERE story_id = ?').get(storyId).count;
      if (chCount === 0) {
        db.prepare('INSERT INTO chapters (story_id, chapter_number, title, content) VALUES (?, 1, ?, ?)')
          .run(storyId, 'Chapter 1', existing.content || existing.description || '');
      }
      return sendJson(res, 200, { success: true, message: 'Story published' });
    }

    if (method === 'DELETE' && action === '') {
      if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
      const existing = db.prepare('SELECT id FROM stories WHERE id = ? AND user_id = ?').get(storyId, authUser.id);
      if (!existing) {
        return sendJson(res, 404, { success: false, message: 'Story not found or not owned by user.' });
      }
      db.prepare('DELETE FROM stories WHERE id = ? AND user_id = ?').run(storyId, authUser.id);
      return sendJson(res, 200, { success: true, message: 'Story deleted successfully.' });
    }

    if (method === 'POST' && action === '/read') {
      const body = await readJsonBody(req);
      const story = db.prepare('SELECT id, reads FROM stories WHERE id = ?').get(storyId);
      if (!story) return sendJson(res, 404, { success: false, message: 'Story not found' });

      const shouldIncrement = body.increment !== false;
      if (shouldIncrement) {
        db.prepare('UPDATE stories SET reads = reads + 1 WHERE id = ?').run(storyId);
      }
      const updated = db.prepare('SELECT reads FROM stories WHERE id = ?').get(storyId);

      // Track continue reading if signed in
      if (authUser && body.mark_current !== false) {
        const chapterNum = Math.max(1, Number(body.chapter_number || 1));
        db.prepare(`
          INSERT INTO library (user_id, story_id, status, last_chapter, updated_at)
          VALUES (?, ?, 'current', ?, datetime('now'))
          ON CONFLICT(user_id, story_id)
          DO UPDATE SET status = 'current', last_chapter = excluded.last_chapter, updated_at = datetime('now')
        `).run(authUser.id, storyId, chapterNum);
      }

      // Log interaction for recommendation ML table
      db.prepare(`
        INSERT INTO user_interactions (user_id, story_id, reads, likes, time_spent, clicked)
        VALUES (?, ?, ?, 0, ?, 1)
      `).run(authUser ? authUser.id : null, storyId, shouldIncrement ? 1 : 0, Number(body.time_spent || 0));

      return sendJson(res, 200, { success: true, story_id: storyId, reads: updated.reads });
    }

    if (method === 'POST' && action === '/like') {
      if (!authUser) return sendJson(res, 401, { success: false, message: 'Sign in to like stories' });
      const story = db.prepare('SELECT id, likes FROM stories WHERE id = ?').get(storyId);
      if (!story) return sendJson(res, 404, { success: false, message: 'Story not found' });

      const existing = db.prepare('SELECT 1 FROM story_likes WHERE user_id = ? AND story_id = ?').get(authUser.id, storyId);
      let liked;
      if (existing) {
        db.prepare('DELETE FROM story_likes WHERE user_id = ? AND story_id = ?').run(authUser.id, storyId);
        db.prepare('UPDATE stories SET likes = MAX(0, likes - 1) WHERE id = ?').run(storyId);
        liked = false;
      } else {
        db.prepare('INSERT INTO story_likes (user_id, story_id) VALUES (?, ?)').run(authUser.id, storyId);
        db.prepare('UPDATE stories SET likes = likes + 1 WHERE id = ?').run(storyId);
        liked = true;
      }
      const updated = db.prepare('SELECT reads, likes FROM stories WHERE id = ?').get(storyId);
      return sendJson(res, 200, {
        success: true,
        liked,
        likes: updated.likes,
        popularity_score: updated.reads + updated.likes,
      });
    }

    if (method === 'GET' && action === '/chapters') {
      const story = db.prepare('SELECT id, status, user_id FROM stories WHERE id = ?').get(storyId);
      if (!story) return sendJson(res, 404, { success: false, message: 'Story not found' });
      if (story.status === 'draft' && (!authUser || authUser.id !== story.user_id)) {
        return sendJson(res, 403, { success: false, message: 'Private draft' });
      }
      const chapters = db.prepare(`
        SELECT id, story_id, chapter_number, title, content, created_at, updated_at
        FROM chapters
        WHERE story_id = ?
        ORDER BY chapter_number ASC
      `).all(storyId);
      return sendJson(res, 200, { success: true, chapters });
    }

    if (method === 'POST' && action === '/chapters') {
      if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
      const story = db.prepare('SELECT id, user_id FROM stories WHERE id = ?').get(storyId);
      if (!story || story.user_id !== authUser.id) {
        return sendJson(res, 404, { success: false, message: 'Story not found or not owned by user.' });
      }
      const body = await readJsonBody(req);
      const chapterNumber = Math.max(1, Number(body.chapter_number || 1));
      const title = String(body.title || `Chapter ${chapterNumber}`).trim();
      const content = String(body.content || '').trim();
      if (!content) {
        return sendJson(res, 400, { success: false, message: 'Missing story_id or content' });
      }

      const existing = db.prepare('SELECT id FROM chapters WHERE story_id = ? AND chapter_number = ?').get(storyId, chapterNumber);
      if (existing) {
        db.prepare(`
          UPDATE chapters SET title = ?, content = ?, updated_at = datetime('now')
          WHERE story_id = ? AND chapter_number = ?
        `).run(title, content, storyId, chapterNumber);
        return sendJson(res, 200, { success: true, message: 'Chapter updated successfully', chapter_id: existing.id });
      }

      const r = db.prepare(`
        INSERT INTO chapters (story_id, chapter_number, title, content, created_at, updated_at)
        VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))
      `).run(storyId, chapterNumber, title, content);
      return sendJson(res, 201, { success: true, message: 'Chapter saved successfully', chapter_id: Number(r.lastInsertRowid) });
    }
  }

  // ---------- SINGLE CHAPTER ----------
  const chapterMatch = /^\/api\/chapters\/(\d+)$/.exec(pathname);
  if (method === 'GET' && chapterMatch) {
    const chapterId = Number(chapterMatch[1]);
    const ch = db.prepare('SELECT id, story_id, chapter_number, title, content, created_at, updated_at FROM chapters WHERE id = ?').get(chapterId);
    if (!ch) return sendJson(res, 404, { success: false, message: 'Chapter not found' });
    return sendJson(res, 200, { success: true, chapter: ch });
  }

  // ---------- LIBRARY ----------
  if (method === 'GET' && pathname === '/api/library') {
    if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
    const status = String(urlObj.searchParams.get('status') || 'all').trim();
    let sql = `
      SELECT l.id AS library_id, l.status AS library_status, l.last_chapter, l.created_at AS added_at,
             l.updated_at, s.id, s.id AS story_id, s.title, s.subtitle, s.author, s.genre,
             s.cover_image, s.reads, s.likes, s.status AS story_status, s.created_at
      FROM library l
      JOIN stories s ON s.id = l.story_id
      WHERE l.user_id = ?
    `;
    const params = [authUser.id];
    if (status === 'saved' || status === 'current' || status === 'completed') {
      sql += ' AND l.status = ?';
      params.push(status);
    }
    sql += ' ORDER BY l.updated_at DESC, l.id DESC';
    const items = attachGenresToStories(db.prepare(sql).all(...params));
    return sendJson(res, 200, { success: true, status, items });
  }

  if (method === 'POST' && pathname === '/api/library') {
    if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
    const body = await readJsonBody(req);
    const storyId = Number(body.story_id || 0);
    const status = ['saved', 'current', 'completed'].includes(body.status) ? body.status : 'saved';
    const lastChapter = Math.max(1, Number(body.last_chapter || 1));

    if (!storyId) return sendJson(res, 400, { success: false, message: 'Missing user_id or story_id' });
    const story = db.prepare('SELECT id FROM stories WHERE id = ?').get(storyId);
    if (!story) return sendJson(res, 404, { success: false, message: 'Story not found' });

    db.prepare(`
      INSERT INTO library (user_id, story_id, status, last_chapter, updated_at)
      VALUES (?, ?, ?, ?, datetime('now'))
      ON CONFLICT(user_id, story_id)
      DO UPDATE SET status = excluded.status, last_chapter = excluded.last_chapter, updated_at = datetime('now')
    `).run(authUser.id, storyId, status, lastChapter);

    const row = db.prepare('SELECT id FROM library WHERE user_id = ? AND story_id = ?').get(authUser.id, storyId);
    return sendJson(res, 200, {
      success: true,
      message: status === 'current' ? 'Added to Currently Reading' : status === 'completed' ? 'Marked as Completed' : 'Story added to library',
      status,
      library_id: row.id,
    });
  }

  const libMatch = /^\/api\/library\/(\d+)$/.exec(pathname);
  if (method === 'DELETE' && libMatch) {
    if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
    const id = Number(libMatch[1]);
    const byStory = urlObj.searchParams.get('by') === 'story';
    if (byStory) {
      db.prepare('DELETE FROM library WHERE user_id = ? AND story_id = ?').run(authUser.id, id);
    } else {
      const del = db.prepare('DELETE FROM library WHERE id = ? AND user_id = ?').run(id, authUser.id);
      if (del.changes === 0) {
        db.prepare('DELETE FROM library WHERE user_id = ? AND story_id = ?').run(authUser.id, id);
      }
    }
    return sendJson(res, 200, { success: true, message: 'Removed from library' });
  }

  // ---------- PROFILE ----------
  if (method === 'GET' && pathname === '/api/profile') {
    if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
    const stats = db.prepare(`
      SELECT
        (SELECT COUNT(*) FROM stories WHERE user_id = ? AND status = 'published') AS published_count,
        (SELECT COUNT(*) FROM stories WHERE user_id = ? AND status = 'draft') AS drafts_count,
        (SELECT COALESCE(SUM(reads), 0) FROM stories WHERE user_id = ?) AS total_reads,
        (SELECT COALESCE(SUM(likes), 0) FROM stories WHERE user_id = ?) AS total_likes,
        (SELECT COUNT(*) FROM library WHERE user_id = ?) AS library_count
    `).get(authUser.id, authUser.id, authUser.id, authUser.id, authUser.id);

    return sendJson(res, 200, {
      success: true,
      data: formatUser(authUser),
      genres: getUserGenres(authUser.id),
      stats,
    });
  }

  if (method === 'PUT' && pathname === '/api/profile') {
    if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
    const body = await readJsonBody(req);
    const username = String(body.username || '').trim();
    const email = String(body.email || '').trim().toLowerCase();

    if (!username || !email) {
      return sendJson(res, 400, { success: false, message: 'User ID, username, and email are required' });
    }
    const dupEmail = db.prepare('SELECT id FROM users WHERE email = ? AND id != ?').get(email, authUser.id);
    if (dupEmail) {
      return sendJson(res, 409, { success: false, message: 'Email is already in use' });
    }
    const dupUser = db.prepare('SELECT id FROM users WHERE username = ? AND id != ?').get(username, authUser.id);
    if (dupUser) {
      return sendJson(res, 409, { success: false, message: 'Username is already in use' });
    }

    db.prepare('UPDATE users SET username = ?, email = ? WHERE id = ?').run(username, email, authUser.id);
    // Keep author field in sync on user's stories
    db.prepare('UPDATE stories SET author = ? WHERE user_id = ?').run(username, authUser.id);

    const updated = db.prepare('SELECT id, username, email, profile_image, created_at FROM users WHERE id = ?').get(authUser.id);
    return sendJson(res, 200, {
      success: true,
      message: 'Profile updated successfully',
      data: formatUser(updated),
    });
  }

  // ---------- FILE UPLOADS ----------
  if (method === 'POST' && pathname === '/api/profile/image') {
    if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
    const raw = await readRawBody(req, 7 * 1024 * 1024);
    const { files } = parseMultipart(raw, req.headers['content-type']);
    const image = files.profile_image || files.image;
    const check = isValidImageFile(image);
    if (!check.ok) {
      return sendJson(res, 400, { success: false, message: check.message });
    }
    const filename = `IMG_${authUser.id}_${Date.now()}_${crypto.randomInt(10000, 99999)}${check.ext}`;
    fs.writeFileSync(path.join(PROFILE_UPLOADS, filename), image.data);
    db.prepare('UPDATE users SET profile_image = ? WHERE id = ?').run(filename, authUser.id);

    return sendJson(res, 200, {
      success: true,
      message: 'Profile image updated successfully',
      profile_image: filename,
      image_url: `/uploads/profile/${filename}`,
    });
  }

  if (method === 'POST' && pathname === '/api/upload/cover') {
    if (!authUser) return sendJson(res, 401, { success: false, message: 'Authentication required' });
    const raw = await readRawBody(req, 7 * 1024 * 1024);
    const { fields, files } = parseMultipart(raw, req.headers['content-type']);
    const image = files.image || files.cover_image;
    const check = isValidImageFile(image);
    if (!check.ok) {
      return sendJson(res, 400, { success: false, message: check.message });
    }
    const filename = `story_cover_${crypto.randomBytes(8).toString('hex')}${check.ext}`;
    fs.writeFileSync(path.join(STORY_UPLOADS, filename), image.data);
    const relativePath = `uploads/stories/${filename}`;

    if (fields.story_id) {
      const sid = Number(fields.story_id);
      const story = db.prepare('SELECT id, user_id FROM stories WHERE id = ?').get(sid);
      if (story && story.user_id === authUser.id) {
        db.prepare('UPDATE stories SET cover_image = ? WHERE id = ?').run(relativePath, sid);
      }
    }

    return sendJson(res, 200, {
      success: true,
      message: 'Cover image uploaded successfully',
      image_path: relativePath,
      full_url: `/${relativePath}`,
    });
  }

  return sendJson(res, 404, { success: false, message: `Endpoint not found: ${method} ${pathname}` });
}

const server = http.createServer(async (req, res) => {
  try {
    const urlObj = new URL(req.url || '/', `http://${req.headers.host || `${HOST}:${PORT}`}`);
    if (urlObj.pathname.startsWith('/api/')) {
      await handleApi(req, res, urlObj);
      return;
    }
    serveStatic(req, res, urlObj.pathname);
  } catch (err) {
    console.error('Server error:', err);
    if (!res.headersSent) {
      sendJson(res, 500, { success: false, message: 'Internal server error' });
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Inkverse web server running at http://${HOST}:${PORT}`);
});
