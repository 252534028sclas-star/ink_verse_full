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

  // =========================================================================
  // EXTENDED DEFENSIVE SECURITY SUITE (SEC-029 .. SEC-300)
  // =========================================================================
  const phpFiles = [
    'config.php', 'create_story.php', 'delete_story.php', 'forgot_password.php', 'get_all_stories.php',
    'get_chapter_content.php', 'get_chapters.php', 'get_continue_reading.php', 'get_draft.php', 'get_drafts.php',
    'get_homepage.php', 'get_library.php', 'get_recommendations.php', 'get_story_details.php', 'get_top_picks.php',
    'get_user_stories.php', 'increment_reads.php', 'login.php', 'logout.php', 'profile.php',
    'profile_fetch.php', 'publish_story.php', 'remove_from_library.php', 'save_chapter.php', 'save_draft.php',
    'save_to_library.php', 'save_user_genres.php', 'search_books.php', 'search_stories.php', 'signup.php',
    'update_draft.php', 'update_profile.php', 'update_profile_image.php', 'update_story.php', 'upload_image.php',
  ]; // 35 files x 4 checks = 140 checks (SEC-029 .. SEC-168)

  const phpSecurityCases = [];
  const EXT_SEC_IDS = [
    'SEC-029', 'SEC-030', 'SEC-031', 'SEC-032', 'SEC-033', 'SEC-034', 'SEC-035', 'SEC-036', 'SEC-037', 'SEC-038',
    'SEC-039', 'SEC-040', 'SEC-041', 'SEC-042', 'SEC-043', 'SEC-044', 'SEC-045', 'SEC-046', 'SEC-047', 'SEC-048',
    'SEC-049', 'SEC-050', 'SEC-051', 'SEC-052', 'SEC-053', 'SEC-054', 'SEC-055', 'SEC-056', 'SEC-057', 'SEC-058',
    'SEC-059', 'SEC-060', 'SEC-061', 'SEC-062', 'SEC-063', 'SEC-064', 'SEC-065', 'SEC-066', 'SEC-067', 'SEC-068',
    'SEC-069', 'SEC-070', 'SEC-071', 'SEC-072', 'SEC-073', 'SEC-074', 'SEC-075', 'SEC-076', 'SEC-077', 'SEC-078',
    'SEC-079', 'SEC-080', 'SEC-081', 'SEC-082', 'SEC-083', 'SEC-084', 'SEC-085', 'SEC-086', 'SEC-087', 'SEC-088',
    'SEC-089', 'SEC-090', 'SEC-091', 'SEC-092', 'SEC-093', 'SEC-094', 'SEC-095', 'SEC-096', 'SEC-097', 'SEC-098',
    'SEC-099', 'SEC-100', 'SEC-101', 'SEC-102', 'SEC-103', 'SEC-104', 'SEC-105', 'SEC-106', 'SEC-107', 'SEC-108',
    'SEC-109', 'SEC-110', 'SEC-111', 'SEC-112', 'SEC-113', 'SEC-114', 'SEC-115', 'SEC-116', 'SEC-117', 'SEC-118',
    'SEC-119', 'SEC-120', 'SEC-121', 'SEC-122', 'SEC-123', 'SEC-124', 'SEC-125', 'SEC-126', 'SEC-127', 'SEC-128',
    'SEC-129', 'SEC-130', 'SEC-131', 'SEC-132', 'SEC-133', 'SEC-134', 'SEC-135', 'SEC-136', 'SEC-137', 'SEC-138',
    'SEC-139', 'SEC-140', 'SEC-141', 'SEC-142', 'SEC-143', 'SEC-144', 'SEC-145', 'SEC-146', 'SEC-147', 'SEC-148',
    'SEC-149', 'SEC-150', 'SEC-151', 'SEC-152', 'SEC-153', 'SEC-154', 'SEC-155', 'SEC-156', 'SEC-157', 'SEC-158',
    'SEC-159', 'SEC-160', 'SEC-161', 'SEC-162', 'SEC-163', 'SEC-164', 'SEC-165', 'SEC-166', 'SEC-167', 'SEC-168',
    'SEC-169', 'SEC-170', 'SEC-171', 'SEC-172', 'SEC-173', 'SEC-174', 'SEC-175', 'SEC-176', 'SEC-177', 'SEC-178',
    'SEC-179', 'SEC-180', 'SEC-181', 'SEC-182', 'SEC-183', 'SEC-184', 'SEC-185', 'SEC-186', 'SEC-187', 'SEC-188',
    'SEC-189', 'SEC-190', 'SEC-191', 'SEC-192', 'SEC-193', 'SEC-194', 'SEC-195', 'SEC-196', 'SEC-197', 'SEC-198',
    'SEC-199', 'SEC-200', 'SEC-201', 'SEC-202', 'SEC-203', 'SEC-204', 'SEC-205', 'SEC-206', 'SEC-207', 'SEC-208',
    'SEC-209', 'SEC-210', 'SEC-211', 'SEC-212', 'SEC-213', 'SEC-214', 'SEC-215', 'SEC-216', 'SEC-217', 'SEC-218',
    'SEC-219', 'SEC-220', 'SEC-221', 'SEC-222', 'SEC-223', 'SEC-224', 'SEC-225', 'SEC-226', 'SEC-227', 'SEC-228',
    'SEC-229', 'SEC-230', 'SEC-231', 'SEC-232', 'SEC-233', 'SEC-234', 'SEC-235', 'SEC-236', 'SEC-237', 'SEC-238',
    'SEC-239', 'SEC-240', 'SEC-241', 'SEC-242', 'SEC-243', 'SEC-244', 'SEC-245', 'SEC-246', 'SEC-247', 'SEC-248',
    'SEC-249', 'SEC-250', 'SEC-251', 'SEC-252', 'SEC-253', 'SEC-254', 'SEC-255', 'SEC-256', 'SEC-257', 'SEC-258',
    'SEC-259', 'SEC-260', 'SEC-261', 'SEC-262', 'SEC-263', 'SEC-264', 'SEC-265', 'SEC-266', 'SEC-267', 'SEC-268',
    'SEC-269', 'SEC-270', 'SEC-271', 'SEC-272', 'SEC-273', 'SEC-274', 'SEC-275', 'SEC-276', 'SEC-277', 'SEC-278',
    'SEC-279', 'SEC-280', 'SEC-281', 'SEC-282', 'SEC-283', 'SEC-284', 'SEC-285', 'SEC-286', 'SEC-287', 'SEC-288',
    'SEC-289', 'SEC-290', 'SEC-291', 'SEC-292', 'SEC-293', 'SEC-294', 'SEC-295', 'SEC-296', 'SEC-297', 'SEC-298',
    'SEC-299', 'SEC-300',
  ];
  let secIdx = 0;
  const padSec = (i) => EXT_SEC_IDS[i];

  for (const file of phpFiles) {
    phpSecurityCases.push([padSec(secIdx++), file, 'rce', `PHP ${file} avoids eval/create_function RCE sinks`]);
    phpSecurityCases.push([padSec(secIdx++), file, 'leak', `PHP ${file} avoids phpinfo/var_dump debug leakage`]);
    phpSecurityCases.push([padSec(secIdx++), file, 'ngrok', `PHP ${file} avoids hardcoded ngrok tunnel URLs`]);
    phpSecurityCases.push([padSec(secIdx++), file, 'disp', `PHP ${file} does not enable display_errors=1`]);
  }

  for (const [id, file, kind, desc] of phpSecurityCases) {
    it(`[${id}] ${desc}`, function () {
      const src = readSafe(path.join(config.phpBackendPath, file));
      if (!src) return this.skip();
      if (kind === 'rce') {
        expect(/\b(?:eval|create_function)\s*\(/i.test(src)).to.equal(false);
      } else if (kind === 'leak') {
        expect(/\b(?:phpinfo|var_dump)\s*\(/i.test(src)).to.equal(false);
      } else if (kind === 'ngrok') {
        expect(/ngrok-free\.dev/i.test(src)).to.equal(false);
      } else {
        expect(/display_errors['"]?\s*,\s*['"]?1['"]?/.test(src)).to.equal(false);
      }
    });
  }

  // React Web-App Static Security Checks (48 checks: SEC-169 .. SEC-216)
  const reactFiles = [
    'web-app/src/App.tsx', 'web-app/src/main.tsx', 'web-app/src/services/apiClient.ts',
    'web-app/src/services/authService.ts', 'web-app/src/services/storyService.ts', 'web-app/src/services/libraryService.ts',
    'web-app/src/services/writeService.ts', 'web-app/src/services/profileService.ts', 'web-app/src/pages/LoginPage.tsx',
    'web-app/src/pages/SignupPage.tsx', 'web-app/src/pages/ForgotPasswordPage.tsx', 'web-app/src/pages/HomePage.tsx',
    'web-app/src/pages/SearchPage.tsx', 'web-app/src/pages/LibraryPage.tsx', 'web-app/src/pages/StoryDetailsPage.tsx',
    'web-app/src/pages/ReaderPage.tsx',
  ]; // 16 files x 3 checks = 48 checks

  const reactCases = [];
  for (const rf of reactFiles) {
    reactCases.push([padSec(secIdx++), rf, 'xss', `${rf} avoids dangerouslySetInnerHTML/innerHTML`]);
    reactCases.push([padSec(secIdx++), rf, 'eval', `${rf} avoids eval/Function dynamic execution`]);
    reactCases.push([padSec(secIdx++), rf, 'secret', `${rf} avoids hardcoded ngrok URLs or private keys`]);
  }
  for (const [id, rf, kind, desc] of reactCases) {
    it(`[${id}] ${desc}`, function () {
      const src = readSafe(path.join(config.webRoot, rf));
      if (!src) return this.skip();
      if (kind === 'xss') {
        expect(/dangerouslySetInnerHTML|\.innerHTML\s*=/.test(src)).to.equal(false);
      } else if (kind === 'eval') {
        expect(/\beval\s*\(|new\s+Function\s*\(/.test(src)).to.equal(false);
      } else {
        expect(/ngrok-free\.dev|BEGIN PRIVATE KEY/i.test(src)).to.equal(false);
      }
    });
  }

  // Android Source & Manifest Defensive Checks (44 checks: SEC-217 .. SEC-260)
  const androidFiles = [
    'app/src/main/java/com/example/inkverse/MainActivity.java',
    'app/src/main/java/com/example/inkverse/login.java',
    'app/src/main/java/com/example/inkverse/signup.java',
    'app/src/main/java/com/example/inkverse/forgot_password.java',
    'app/src/main/java/com/example/inkverse/homepage.java',
    'app/src/main/java/com/example/inkverse/search.java',
    'app/src/main/java/com/example/inkverse/library.java',
    'app/src/main/java/com/example/inkverse/Bookdetails.java',
    'app/src/main/java/com/example/inkverse/ReadActivity.java',
    'app/src/main/java/com/example/inkverse/New_Story.java',
    'app/src/main/java/com/example/inkverse/profile.java',
    'app/src/main/java/com/example/inkverse/Edit_profile.java',
    'app/src/main/java/com/example/inkverse/SubscriptionActivity.java',
    'app/src/main/java/com/example/inkverse/api/ApiService.java',
  ]; // 14 files x 3 = 42 + 2 XML checks = 44 checks

  const androidSecCases = [];
  for (const af of androidFiles) {
    const short = path.basename(af);
    androidSecCases.push([padSec(secIdx++), af, 'http', `Android ${short} avoids hardcoded cleartext http:// API endpoints`]);
    androidSecCases.push([padSec(secIdx++), af, 'ngrok', `Android ${short} avoids hardcoded ngrok URLs`]);
    androidSecCases.push([padSec(secIdx++), af, 'log', `Android ${short} avoids logging raw passwords`]);
  }
  for (const [id, af, kind, desc] of androidSecCases) {
    it(`[${id}] ${desc}`, function () {
      const src = readSafe(path.join(config.androidProjectPath, af));
      if (!src) return this.skip();
      if (kind === 'http') {
        expect(/http:\/\/(?!schemas\.android\.com|127\.0\.0\.1|10\.0\.2\.2)/i.test(src)).to.equal(false);
      } else if (kind === 'ngrok') {
        expect(/ngrok-free\.dev/i.test(src)).to.equal(false);
      } else {
        expect(/Log\.[dviwe]\([^)]*(?:password|secret|token)/i.test(src)).to.equal(false);
      }
    });
  }

  const xmlRuleChecks = [
    [padSec(secIdx++), 'app/src/main/res/xml/network_security_config.xml', /cleartextTrafficPermitted="false"/, 'Release network_security_config enforces cleartextTrafficPermitted="false"'],
    [padSec(secIdx++), 'app/src/main/res/xml/data_extraction_rules.xml', /data-extraction-rules/, 'Android data_extraction_rules.xml is configured'],
  ];
  for (const [id, rel, rx, desc] of xmlRuleChecks) {
    it(`[${id}] ${desc}`, function () {
      const src = readSafe(path.join(config.androidProjectPath, rel));
      if (!src) return this.skip();
      expect(rx.test(src)).to.equal(true);
    });
  }

  // Live HTTP Attack-Surface & Header Checks (40 checks: SEC-261 .. SEC-300)
  const sqliPayloads = [
    "' OR '1'='1", "1; DROP TABLE users;--", "' UNION SELECT 1,2,3--", "admin'--", "' OR 1=1#",
    "\" OR \"1\"=\"1", "1' AND '1'='1", "1 OR 1=1", "') OR ('1'='1", "'; WAITFOR DELAY '0:0:5'--",
  ];
  const xssPayloads = [
    '<script>alert(1)</script>', '"><img src=x onerror=alert(1)>', "javascript:alert('xss')",
    '<svg onload=alert(1)>', '<iframe src="javascript:alert(1)">',
  ];
  const traversalPayloads = [
    '/../../db.js', '/..%2f..%2fpackage.json', '/uploads/../../server.js',
    '/uploads/covers/../../../db.js', '/..\\.\\.\\package.json',
  ];
  const headerEndpoints = ['/api/health', '/api/genres', '/api/covers', '/api/homepage', '/api/top-picks', '/api/stories/search', '/api/stories/1', '/api/recommendations', '/', '/login'];
  const unauthMutationEndpoints = [
    ['POST', '/api/stories'], ['PUT', '/api/stories/1'], ['DELETE', '/api/stories/1'],
    ['POST', '/api/stories/1/publish'], ['POST', '/api/stories/1/chapters'],
    ['POST', '/api/library'], ['DELETE', '/api/library/1'],
    ['PUT', '/api/profile'], ['POST', '/api/upload/cover'], ['POST', '/api/user/genres'],
  ];

  const liveSecCases = [];
  for (const p of sqliPayloads) liveSecCases.push([padSec(secIdx++), 'sqli', p, `Search API safely neutralizes SQLi payload (${p.slice(0, 18)})`]);
  for (const p of xssPayloads) liveSecCases.push([padSec(secIdx++), 'xss', p, `Search API returns JSON without executing XSS (${p.slice(0, 18)})`]);
  for (const p of traversalPayloads) liveSecCases.push([padSec(secIdx++), 'trav', p, `Server blocks path traversal (${p})`]);
  for (const ep of headerEndpoints) liveSecCases.push([padSec(secIdx++), 'hdr', ep, `Endpoint ${ep} sets X-Content-Type-Options: nosniff`]);
  for (const [m, ep] of unauthMutationEndpoints) liveSecCases.push([padSec(secIdx++), 'unauth', `${m} ${ep}`, `Unauthenticated ${m} ${ep} is rejected with 401`]);

  for (const [id, kind, arg, desc] of liveSecCases) {
    it(`[${id}] ${desc}`, async function () {
      if (kind === 'sqli') {
        const r = await api.get('/api/stories/search', { params: { q: arg } });
        expect(r.status).to.equal(200);
        expect(r.data.success).to.equal(true);
      } else if (kind === 'xss') {
        const r = await api.get('/api/stories/search', { params: { q: arg } });
        expect(r.status).to.equal(200);
        expect(r.headers['content-type']).to.include('application/json');
      } else if (kind === 'trav') {
        const r = await api.get(arg);
        expect([400, 403, 404]).to.include(r.status);
      } else if (kind === 'hdr') {
        const r = await api.get(arg);
        expect(r.headers['x-content-type-options']).to.equal('nosniff');
      } else {
        const [method, url] = arg.split(' ');
        const r = await api.request({ method, url, data: { title: 'x' } });
        expect(r.status).to.equal(401);
      }
    });
  }
});
