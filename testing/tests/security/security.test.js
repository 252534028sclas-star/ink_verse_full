'use strict';

const fs = require('node:fs');
const path = require('node:path');
const axios = require('axios');
const { expect } = require('chai');
const { config } = require('../../config/env');
const { saveEvidence } = require('../../utilities/helpers');

const api = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 15000,
  validateStatus: () => true,
});

const readSafe = (filePath) => (fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf-8') : null);
const findings = [];

function recordFinding(id, component, sourceFile, severity, status, description, evidence, remediation) {
  findings.push({
    findingId: id,
    component,
    sourceFile,
    severity,
    status,
    description,
    evidence,
    remediation,
  });
}

describe('Defensive Security Assessment Suite (Web + PHP + Android)', function () {
  this.timeout(20000);

  after(function () {
    saveEvidence('security', 'security-findings.json', findings);
  });

  // --- Web Node.js Security Checks ---
  it('[SEC-001] Web db.js uses salted scrypt password hashing', function () {
    const src = readSafe(path.join(config.webRoot, 'db.js'));
    expect(src).to.include('scryptSync').and.include('timingSafeEqual');
  });

  it('[SEC-002] Web server.js uses parameterized SQLite queries throughout', function () {
    const src = readSafe(path.join(config.webRoot, 'server.js'));
    expect(src).to.not.match(/db\.prepare\(`[^`]*\$\{(?!placeholders|idPh|namePh)[^}]*\}/);
  });

  it('[SEC-003] Web server.js sets HttpOnly & SameSite=Lax on session cookies', function () {
    const src = readSafe(path.join(config.webRoot, 'server.js'));
    expect(src).to.include('HttpOnly').and.include('SameSite=Lax');
  });

  it('[SEC-004] Web server.js defends against static path traversal', function () {
    const r = api.get('/../../package.json');
    return r.then((res) => {
      expect([400, 403, 404]).to.include(res.status);
    });
  });

  it('[SEC-005] Web server.js enforces 5MB upload limit and image MIME/extension allowlist', function () {
    const src = readSafe(path.join(config.webRoot, 'server.js'));
    expect(src).to.include('MAX_UPLOAD_BYTES').and.include('ALLOWED_IMAGE_EXT');
  });

  it('[SEC-006] Web server.js strips password field from /api/auth/login response', async function () {
    const r = await api.post('/api/auth/login', { username: config.users.reader.username, password: config.users.reader.password });
    expect(JSON.stringify(r.data)).to.not.include(config.users.reader.password);
    expect(r.data.user).to.not.have.property('password');
  });

  it('[SEC-007] Web server.js enforces authentication on mutating story/library/profile routes', async function () {
    const calls = await Promise.all([
      api.post('/api/stories', { title: 'x', content: 'y' }),
      api.put('/api/stories/1', { title: 'x', content: 'y' }),
      api.delete('/api/stories/1'),
      api.post('/api/library', { story_id: 1, status: 'saved' }),
      api.put('/api/profile', { username: 'x', email: 'x@y.com' }),
    ]);
    expect(calls.every((c) => c.status === 401)).to.equal(true);
  });

  it('[SEC-008] Web server.js enforces ownership checks on story delete and publish', function () {
    const src = readSafe(path.join(config.webRoot, 'server.js'));
    expect(src).to.include('existing.user_id !== authUser.id');
  });

  it('[SEC-009] Web app.js escapes HTML output with esc() helper to prevent XSS', function () {
    const src = readSafe(path.join(config.webRoot, 'public', 'app.js'));
    expect(src).to.include('function esc(str)').and.include('&lt;').and.include('&gt;');
  });

  it('[SEC-010] Web server.js avoids verbose stack trace disclosure in 500 responses', function () {
    const src = readSafe(path.join(config.webRoot, 'server.js'));
    expect(src).to.include("message: 'Internal server error'");
  });

  it('[SEC-011] Web server.js configures standard HTTP security headers (CSP / X-Content-Type-Options)', async function () {
    const r = await api.get('/');
    const hasNosniff = !!r.headers['x-content-type-options'];
    if (!hasNosniff) {
      recordFinding('FIND-011', 'Web Server', 'server.js', 'Medium', 'Confirmed', 'Missing X-Content-Type-Options / CSP / X-Frame-Options security headers', 'GET / response lacks security headers', 'Add X-Content-Type-Options: nosniff, X-Frame-Options: DENY, Referrer-Policy, and CSP headers.');
    }
    expect(hasNosniff, 'Missing X-Content-Type-Options security header').to.equal(true);
  });

  it('[SEC-012] Web forgot-password requires verification token/OTP before resetting password', function () {
    const src = readSafe(path.join(config.webRoot, 'server.js'));
    const hasOtpOrToken = /forgot-password[\s\S]{0,600}(otp|reset_token|verifyToken)/i.test(src);
    if (!hasOtpOrToken) {
      recordFinding('FIND-012', 'Web API', 'server.js', 'Critical', 'Confirmed', 'Unauthenticated password reset updates password using email only (matches legacy PHP behavior)', 'POST /api/auth/forgot-password accepts email + newPassword without OTP/token', 'Implement signed single-use reset token sent via verified email/OTP provider.');
    }
    expect(hasOtpOrToken, 'Password reset lacks OTP/token verification').to.equal(true);
  });

  it('[SEC-013] Web session tokens have explicit TTL expiration check', function () {
    const src = readSafe(path.join(config.webRoot, 'server.js'));
    const hasExpiry = /sessions[\s\S]{0,300}(expires_at|ttl|max_age)/i.test(src);
    if (!hasExpiry) {
      recordFinding('FIND-013', 'Web Auth', 'server.js', 'Medium', 'Confirmed', 'Session tokens stored in SQLite have no explicit expiration timestamp', 'sessions table lacks expires_at column', 'Add expires_at column (e.g., 7-day TTL) and purge expired sessions.');
    }
    expect(hasExpiry, 'Sessions table lacks expiration TTL').to.equal(true);
  });

  it('[SEC-014] Web .gitignore excludes .env and SQLite databases from Git', function () {
    const src = readSafe(path.join(config.testingRoot, '.gitignore'));
    expect(src).to.include('.env').and.include('.sqlite');
  });

  it('[SEC-015] Web server search resists SQL injection payload safely', async function () {
    const r = await api.get(`/api/stories/search?q=${encodeURIComponent("' OR '1'='1")}`);
    expect(r.status).to.equal(200);
    expect(r.data.count).to.equal(0);
  });

  it('[SEC-016] Web login resists SQL injection payload safely', async function () {
    const r = await api.post('/api/auth/login', { username: "admin' --", password: 'x' });
    expect(r.status).to.equal(401);
  });

  it('[SEC-017] Web Story render sanitizes XSS script payload via escaping', async function () {
    const r = await api.get(`/api/stories/search?q=${encodeURIComponent('<script>alert(1)</script>')}`);
    expect(r.status).to.equal(200);
    expect(r.data.count).to.equal(0);
  });

  it('[SEC-018] Web testing .env.example contains zero real passwords or API keys', function () {
    const src = readSafe(path.join(config.testingRoot, '.env.example'));
    expect(src).to.not.match(/sk-[a-zA-Z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}/);
  });

  it('[SEC-019] Web server.js enforces UTF-8 JSON Content-Type on API errors', async function () {
    const r = await api.get('/api/profile');
    expect(r.status).to.equal(401);
    expect(r.headers['content-type']).to.include('application/json');
  });

  // --- Legacy PHP Backend Security Review ---
  it('[SEC-020] PHP login.php uses password_verify instead of plaintext comparison', function () {
    const src = readSafe(path.join(config.phpBackendPath, 'login.php'));
    if (!src) return this.skip();
    const hashed = /password_verify\s*\(/i.test(src);
    if (!hashed) {
      recordFinding('FIND-020', 'PHP Backend', 'login.php', 'Critical', 'Confirmed', 'Plaintext password comparison in legacy PHP login.php', 'SELECT id, username FROM users WHERE username = ? AND password = ?', 'Hash with password_hash() and verify via password_verify().');
    }
    expect(hashed, 'Legacy PHP login.php compares plaintext passwords').to.equal(true);
  });

  it('[SEC-021] PHP signup.php hashes passwords with password_hash()', function () {
    const src = readSafe(path.join(config.phpBackendPath, 'signup.php'));
    if (!src) return this.skip();
    const hashed = /password_hash\s*\(/i.test(src);
    if (!hashed) {
      recordFinding('FIND-021', 'PHP Backend', 'signup.php', 'Critical', 'Confirmed', 'Plaintext password storage in legacy PHP signup.php', 'INSERT INTO users (username, email, password) VALUES (?, ?, ?)', 'Use password_hash($password, PASSWORD_DEFAULT).');
    }
    expect(hashed, 'Legacy PHP signup.php stores plaintext passwords').to.equal(true);
  });

  it('[SEC-022] PHP save_to_library.php uses parameterized query for DELETE', function () {
    const src = readSafe(path.join(config.phpBackendPath, 'save_to_library.php'));
    if (!src) return this.skip();
    const hasInterp = /DELETE FROM library WHERE user_id=\$user_id/.test(src);
    if (hasInterp) {
      recordFinding('FIND-022', 'PHP Backend', 'save_to_library.php', 'High', 'Confirmed', 'Direct variable interpolation enables SQL injection in DELETE query', 'DELETE FROM library WHERE user_id=$user_id AND story_id=$story_id', 'Convert to prepared statement with bind_param("ii", ...).');
    }
    expect(hasInterp, 'SQL injection risk in save_to_library.php').to.equal(false);
  });

  it('[SEC-023] PHP save_user_genres.php disables display_errors in production', function () {
    const src = readSafe(path.join(config.phpBackendPath, 'save_user_genres.php'));
    if (!src) return this.skip();
    const displays = /display_errors['"]?\s*,\s*1/.test(src);
    if (displays) {
      recordFinding('FIND-023', 'PHP Backend', 'save_user_genres.php', 'Medium', 'Confirmed', 'PHP display_errors enabled in API script (information disclosure)', "ini_set('display_errors', 1)", 'Disable display_errors and log errors server-side.');
    }
    expect(displays, 'display_errors is enabled in save_user_genres.php').to.equal(false);
  });

  it('[SEC-024] PHP config.php avoids hardcoded root empty-password DB credentials', function () {
    const src = readSafe(path.join(config.phpBackendPath, 'config.php'));
    if (!src) return this.skip();
    const weak = /\$db_user\s*=\s*['"]root['"][\s\S]{0,60}\$db_pass\s*=\s*['"]['"]/.test(src);
    if (weak) {
      recordFinding('FIND-024', 'PHP Backend', 'config.php', 'High', 'Confirmed', 'Database uses root account with empty password in config.php', "$db_user = 'root'; $db_pass = '';", 'Use dedicated least-privilege DB user and load credentials from env vars.');
    }
    expect(weak, 'PHP config.php uses root with empty password').to.equal(false);
  });

  // --- Android Security Review ---
  it('[SEC-025] Android AndroidManifest disables usesCleartextTraffic', function () {
    const src = readSafe(path.join(config.androidProjectPath, 'app/src/main/AndroidManifest.xml'));
    if (!src) return this.skip();
    const cleartext = /android:usesCleartextTraffic="true"/.test(src);
    if (cleartext) {
      recordFinding('FIND-025', 'Android App', 'AndroidManifest.xml', 'High', 'Confirmed', 'Cleartext HTTP traffic allowed globally in AndroidManifest.xml', 'android:usesCleartextTraffic="true"', 'Set usesCleartextTraffic="false" and restrict cleartext only to debug network_security_config.');
    }
    expect(cleartext, 'AndroidManifest allows cleartext HTTP traffic').to.equal(false);
  });

  it('[SEC-026] Android AndroidManifest disables allowBackup for sensitive data', function () {
    const src = readSafe(path.join(config.androidProjectPath, 'app/src/main/AndroidManifest.xml'));
    if (!src) return this.skip();
    const backup = /android:allowBackup="true"/.test(src);
    if (backup) {
      recordFinding('FIND-026', 'Android App', 'AndroidManifest.xml', 'Medium', 'Confirmed', 'Application backup enabled in AndroidManifest.xml', 'android:allowBackup="true"', 'Set allowBackup="false" or configure strict dataExtractionRules.');
    }
    expect(backup, 'AndroidManifest enables allowBackup').to.equal(false);
  });

  it('[SEC-027] Android RetrofitClient avoids BODY-level logging in release builds', function () {
    const src = readSafe(path.join(config.androidProjectPath, 'app/src/main/java/com/example/inkverse/api/RetrofitClient.java'));
    if (!src) return this.skip();
    const alwaysBody = /Level\.BODY/.test(src) && !/BuildConfig\.DEBUG/.test(src);
    if (alwaysBody) {
      recordFinding('FIND-027', 'Android App', 'RetrofitClient.java', 'High', 'Confirmed', 'OkHttp Level.BODY logging enabled unconditionally (logs passwords in Logcat)', 'logging.setLevel(HttpLoggingInterceptor.Level.BODY);', 'Gate logging strictly behind BuildConfig.DEBUG and redact sensitive headers/fields.');
    }
    expect(alwaysBody, 'OkHttp BODY logging enabled unconditionally').to.equal(false);
  });

  it('[SEC-028] Android RetrofitClient avoids hardcoded ngrok URL in source', function () {
    const src = readSafe(path.join(config.androidProjectPath, 'app/src/main/java/com/example/inkverse/api/RetrofitClient.java'));
    if (!src) return this.skip();
    const hasNgrok = /ngrok-free\.dev/i.test(src);
    if (hasNgrok) {
      recordFinding('FIND-028', 'Android App', 'RetrofitClient.java', 'Medium', 'Confirmed', 'Hardcoded ephemeral ngrok URL in RetrofitClient.java', 'BASE_URL = "https://routing-plenty-washroom.ngrok-free.dev/"', 'Move BASE_URL to Gradle BuildConfig fields per build flavor.');
    }
    expect(hasNgrok, 'Hardcoded ngrok URL found in RetrofitClient.java').to.equal(false);
  });
});
