'use strict';

const fs = require('node:fs');
const path = require('node:path');
const axios = require('axios');
const { startTestServer } = require('./test-server');
const { getTestDb } = require('../utilities/helpers');
const { config } = require('../config/env');

async function main() {
  const outbox = path.join(config.webRoot, 'data', 'password_reset_outbox.log');
  if (fs.existsSync(outbox)) fs.unlinkSync(outbox);

  const srv = await startTestServer({ reseed: true });
  const api = axios.create({ baseURL: config.apiBaseUrl, validateStatus: () => true });
  const db = getTestDb();
  const checks = [];
  const check = (id, name, ok, detail) => {
    checks.push({ id, name, status: ok ? 'PASSED' : 'FAILED', detail });
    console.log(`${ok ? 'PASS' : 'FAIL'} | [${id}] ${name} | ${detail}`);
  };

  try {
    // 1. Security headers (HTTP)
    const home = await api.get('/');
    check('FIX-01', 'X-Content-Type-Options: nosniff', home.headers['x-content-type-options'] === 'nosniff', String(home.headers['x-content-type-options']));
    check('FIX-02', 'X-Frame-Options: DENY', home.headers['x-frame-options'] === 'DENY', String(home.headers['x-frame-options']));
    check('FIX-03', 'Referrer-Policy set', Boolean(home.headers['referrer-policy']), String(home.headers['referrer-policy']));
    check('FIX-04', "CSP strict script-src 'self'", (home.headers['content-security-policy'] || '').includes("script-src 'self'"), String(home.headers['content-security-policy']));
    check('FIX-05', 'No HSTS over plain HTTP', !home.headers['strict-transport-security'], `hsts=${home.headers['strict-transport-security']}`);

    // 2. Security headers (HTTPS proxy)
    const httpsHome = await api.get('/', { headers: { 'X-Forwarded-Proto': 'https' } });
    check('FIX-06', 'HSTS enabled over HTTPS', (httpsHome.headers['strict-transport-security'] || '').includes('max-age=31536000'), String(httpsHome.headers['strict-transport-security']));

    // 3. Unauthenticated password reset blocked
    const bypass = await api.post('/api/auth/forgot-password', { email: config.users.reader.email, newPassword: 'HackedPassword!' });
    check('FIX-07', 'Unauthenticated password reset blocked (400)', bypass.status === 400, `${bypass.status} ${bypass.data.message}`);

    // 4. Generic response prevents email enumeration
    const reqKnown = await api.post('/api/auth/request-reset', { email: config.users.reader.email });
    const reqUnknown = await api.post('/api/auth/request-reset', { email: 'nobody_xyz@inkverse.local' });
    check(
      'FIX-08',
      'No email enumeration on request-reset',
      reqKnown.status === 200 && reqUnknown.status === 200 && reqKnown.data.message === reqUnknown.data.message,
      reqKnown.data.message
    );

    // 5. Token hashed at rest
    const lines = fs.readFileSync(outbox, 'utf-8').trim().split(/\r?\n/);
    const rawToken = /token=([0-9a-f]{64})/.exec(lines[lines.length - 1])[1];
    const dbTok = db.prepare('SELECT token_hash FROM password_reset_tokens LIMIT 1').get();
    check('FIX-09', 'Reset token stored as SHA-256 hash (not plaintext)', rawToken.length === 64 && dbTok && dbTok.token_hash !== rawToken, `hash_len=${dbTok ? dbTok.token_hash.length : 0}`);

    // 6. Session cookie Max-Age
    const preLogin = await api.post('/api/auth/login', { username: config.users.reader.username, password: config.users.reader.password });
    const oldSession = preLogin.data.token;
    const sc = (preLogin.headers['set-cookie'] || []).join(';');
    check('FIX-10', 'Session cookie sets HttpOnly, SameSite=Lax, Max-Age', sc.includes('HttpOnly') && sc.includes('SameSite=Lax') && sc.includes('Max-Age='), sc);

    // 7. Reset token succeeds & revokes existing sessions
    const okReset = await api.post('/api/auth/reset-password', { email: config.users.reader.email, reset_token: rawToken, newPassword: 'NewSecurePassword#9' });
    check('FIX-11', 'Valid single-use reset token updates password', okReset.status === 200, okReset.data.message);
    const oldSessAfter = await api.get('/api/profile', { headers: { Authorization: `Bearer ${oldSession}` } });
    check('FIX-12', 'Existing sessions revoked after password reset', oldSessAfter.status === 401, `HTTP ${oldSessAfter.status}`);

    // 8. Reused token rejected
    const replay = await api.post('/api/auth/reset-password', { email: config.users.reader.email, reset_token: rawToken, newPassword: 'ReplayPassword#9' });
    check('FIX-13', 'Reused reset token rejected (400)', replay.status === 400, `${replay.status} ${replay.data.message}`);

    // 9. Expired token rejected
    await api.post('/api/auth/request-reset', { email: config.users.reader.email });
    const lines2 = fs.readFileSync(outbox, 'utf-8').trim().split(/\r?\n/);
    const expToken = /token=([0-9a-f]{64})/.exec(lines2[lines2.length - 1])[1];
    db.prepare("UPDATE password_reset_tokens SET expires_at = datetime('now', '-5 minutes')").run();
    const expRes = await api.post('/api/auth/reset-password', { email: config.users.reader.email, reset_token: expToken, newPassword: 'ExpiredPassword#9' });
    check('FIX-14', 'Expired reset token rejected (400)', expRes.status === 400, `${expRes.status} ${expRes.data.message}`);

    // 10. Absolute session TTL enforced
    const login2 = await api.post('/api/auth/login', { username: config.users.reader.username, password: 'NewSecurePassword#9' });
    db.prepare("UPDATE sessions SET expires_at = datetime('now', '-1 minute') WHERE token = ?").run(login2.data.token);
    const expSess = await api.get('/api/profile', { headers: { Authorization: `Bearer ${login2.data.token}` } });
    check('FIX-15', 'Absolute expired session rejected (401)', expSess.status === 401, `HTTP ${expSess.status}`);

    // 11. Idle session TTL enforced
    const login3 = await api.post('/api/auth/login', { username: config.users.reader.username, password: 'NewSecurePassword#9' });
    db.prepare("UPDATE sessions SET last_activity = datetime('now', '-150 minutes') WHERE token = ?").run(login3.data.token);
    const idleSess = await api.get('/api/profile', { headers: { Authorization: `Bearer ${login3.data.token}` } });
    check('FIX-16', 'Idle session timeout rejected (401)', idleSess.status === 401, `HTTP ${idleSess.status}`);

    // 12. SQLi probes safely rejected
    const sqliLogin = await api.post('/api/auth/login', { username: "' OR 1=1 --", password: 'x' });
    check('FIX-17', 'SQLi login payload safely rejected (401)', sqliLogin.status === 401, `HTTP ${sqliLogin.status}`);

    const sqliSearch = await api.get(`/api/stories/search?q=${encodeURIComponent("' UNION SELECT 1,2,3 --")}`);
    check('FIX-18', 'SQLi search payload returns 0 rows safely', sqliSearch.status === 200 && sqliSearch.data.count === 0, `HTTP ${sqliSearch.status}, count=${sqliSearch.data.count}`);

    // 13. Static file check: Android Manifest, RetrofitClient, PHP files
    const manifest = fs.readFileSync(path.join(config.androidProjectPath, 'app/src/main/AndroidManifest.xml'), 'utf-8');
    check('FIX-19', 'AndroidManifest disables cleartext & allowBackup', manifest.includes('usesCleartextTraffic="false"') && manifest.includes('allowBackup="false"') && manifest.includes('networkSecurityConfig'), 'Manifest verified');

    const retrofit = fs.readFileSync(path.join(config.androidProjectPath, 'app/src/main/java/com/example/inkverse/api/RetrofitClient.java'), 'utf-8');
    check('FIX-20', 'RetrofitClient gates logging & uses BuildConfig.API_BASE_URL', retrofit.includes('BuildConfig.DEBUG') && retrofit.includes('BuildConfig.API_BASE_URL') && !retrofit.includes('Level.BODY') && !/ngrok-free\.dev/.test(retrofit.replace(/\/\/.*$/gm, '')), 'RetrofitClient verified');

    const phpLogin = fs.readFileSync(path.join(config.phpBackendPath, 'login.php'), 'utf-8');
    const phpSignup = fs.readFileSync(path.join(config.phpBackendPath, 'signup.php'), 'utf-8');
    const phpLib = fs.readFileSync(path.join(config.phpBackendPath, 'save_to_library.php'), 'utf-8');
    const phpGenres = fs.readFileSync(path.join(config.phpBackendPath, 'save_user_genres.php'), 'utf-8');
    const phpConfig = fs.readFileSync(path.join(config.phpBackendPath, 'config.php'), 'utf-8');
    check('FIX-21', 'PHP login.php uses password_verify()', phpLogin.includes('password_verify('), 'password_verify present');
    check('FIX-22', 'PHP signup.php uses password_hash()', phpSignup.includes('password_hash(') && phpSignup.includes('PASSWORD_DEFAULT'), 'password_hash present');
    check('FIX-23', 'PHP save_to_library.php uses prepared DELETE', phpLib.includes('prepare(\'DELETE FROM library WHERE user_id = ? AND story_id = ?\')') && !/DELETE FROM library WHERE user_id=\$user_id/.test(phpLib), 'Prepared statement verified');
    check('FIX-24', 'PHP save_user_genres.php disables display_errors', /ini_set\('display_errors',\s*'0'\)/.test(phpGenres), 'display_errors=0 verified');
    check('FIX-25', 'PHP config.php uses env vars, not empty-password root', phpConfig.includes("getenv('DB_USER')") && !/\$db_user\s*=\s*'root'/.test(phpConfig), 'Env DB credentials verified');

    fs.mkdirSync(config.dirs.security, { recursive: true });
    fs.writeFileSync(path.join(config.dirs.security, 'security-fix-verification.json'), JSON.stringify(checks, null, 2), 'utf-8');

    const failed = checks.filter((c) => c.status !== 'PASSED').length;
    console.log(`\nSECURITY FIX VERIFICATION SUMMARY: ${checks.length - failed}/${checks.length} PASSED`);
    if (failed > 0) process.exitCode = 1;
  } finally {
    db.close();
    if (fs.existsSync(outbox)) fs.unlinkSync(outbox);
    await srv.stop();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
