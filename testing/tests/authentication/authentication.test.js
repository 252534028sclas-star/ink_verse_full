'use strict';

const fs = require('node:fs');
const path = require('node:path');
const axios = require('axios');
const { expect } = require('chai');
const { config } = require('../../config/env');
const { uniqueId } = require('../../utilities/helpers');

const api = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 15000,
  validateStatus: () => true,
});

describe('Authentication and Authorization Testing Suite', function () {
  this.timeout(20000);
  let readerToken = '';
  let authorToken = '';
  const tempUser = { username: uniqueId('authu'), email: `${uniqueId('authu')}@inkverse.local`, password: 'OldPassword#1' };

  before(async function () {
    const r1 = await api.post('/api/auth/login', { username: config.users.reader.username, password: config.users.reader.password });
    readerToken = r1.data.token;
    const r2 = await api.post('/api/auth/login', { username: config.users.author.username, password: config.users.author.password });
    authorToken = r2.data.token;
  });

  it('[AUTH-001] Valid username login succeeds and issues session token', async function () {
    const r = await api.post('/api/auth/login', { username: config.users.reader.username, password: config.users.reader.password });
    expect(r.status).to.equal(200);
    expect(r.data.success).to.equal(true);
    expect(r.data.token).to.be.a('string').with.length.greaterThan(32);
  });

  it('[AUTH-002] Valid email login succeeds case-insensitively', async function () {
    const r = await api.post('/api/auth/login', { username: config.users.reader.email.toUpperCase(), password: config.users.reader.password });
    expect(r.status).to.equal(200);
    expect(r.data.user.username).to.equal(config.users.reader.username);
  });

  it('[AUTH-003] Login response sets HttpOnly SameSite=Lax cookie', async function () {
    const r = await api.post('/api/auth/login', { username: config.users.reader.username, password: config.users.reader.password });
    const sc = (r.headers['set-cookie'] || []).join('; ');
    expect(sc).to.include('HttpOnly').and.include('SameSite=Lax');
  });

  it('[AUTH-004] Login rejects wrong password with 401', async function () {
    const r = await api.post('/api/auth/login', { username: config.users.reader.username, password: 'WrongPassword999' });
    expect(r.status).to.equal(401);
    expect(r.data.success).to.equal(false);
  });

  it('[AUTH-005] Login rejects nonexistent username with 401', async function () {
    const r = await api.post('/api/auth/login', { username: 'no_such_user_xyz', password: 'password123' });
    expect(r.status).to.equal(401);
  });

  it('[AUTH-006] Login response never exposes password hash', async function () {
    const r = await api.post('/api/auth/login', { username: config.users.reader.username, password: config.users.reader.password });
    expect(r.data.user).to.not.have.property('password');
  });

  it('[AUTH-007] Signup creates account and authenticates immediately', async function () {
    const r = await api.post('/api/auth/signup', tempUser);
    expect(r.status).to.equal(201);
    expect(r.data.token).to.be.a('string').and.not.empty;
  });

  it('[AUTH-008] Duplicate email signup is rejected with 409', async function () {
    const r = await api.post('/api/auth/signup', { ...tempUser, username: uniqueId('other') });
    expect(r.status).to.equal(409);
  });

  it('[AUTH-009] Duplicate username signup is rejected with 409', async function () {
    const r = await api.post('/api/auth/signup', { ...tempUser, email: `${uniqueId('other')}@inkverse.local` });
    expect(r.status).to.equal(409);
  });

  it('[AUTH-010] /api/auth/me returns user for valid Bearer token', async function () {
    const r = await api.get('/api/auth/me', { headers: { Authorization: `Bearer ${readerToken}` } });
    expect(r.status).to.equal(200);
    expect(r.data.success).to.equal(true);
    expect(r.data.user.username).to.equal(config.users.reader.username);
  });

  it('[AUTH-011] /api/auth/me returns null user for invalid token', async function () {
    const r = await api.get('/api/auth/me', { headers: { Authorization: 'Bearer invalid_fake_token_123' } });
    expect(r.status).to.equal(200);
    expect(r.data.user).to.equal(null);
  });

  it('[AUTH-012] Logout invalidates session token permanently', async function () {
    const login = await api.post('/api/auth/login', { username: tempUser.username, password: tempUser.password });
    const tok = login.data.token;
    await api.post('/api/auth/logout', {}, { headers: { Authorization: `Bearer ${tok}` } });
    const after = await api.get('/api/profile', { headers: { Authorization: `Bearer ${tok}` } });
    expect(after.status).to.equal(401);
  });

  it('[AUTH-013] Tokenized password reset updates password, prevents token reuse, and allows login with new password', async function () {
    const reqReset = await api.post('/api/auth/request-reset', { email: tempUser.email });
    expect(reqReset.status).to.equal(200);
    expect(reqReset.data.success).to.equal(true);
    expect(reqReset.data).to.not.have.property('reset_token');

    const outboxPath = path.join(config.webRoot, 'data', 'password_reset_outbox.log');
    const lines = fs.readFileSync(outboxPath, 'utf-8').trim().split(/\r?\n/).reverse();
    const matchLine = lines.find((l) => l.includes(`email=${tempUser.email.toLowerCase()}`));
    expect(matchLine, 'Expected reset token in local sandbox outbox').to.be.a('string');
    const tokenMatch = /token=([a-f0-9]+)/i.exec(matchLine);
    expect(tokenMatch).to.not.equal(null);
    const resetToken = tokenMatch[1];

    const reset = await api.post('/api/auth/forgot-password', {
      email: tempUser.email,
      reset_token: resetToken,
      newPassword: 'NewPassword#2',
    });
    expect(reset.status).to.equal(200);

    // Single-use token cannot be replayed
    const replay = await api.post('/api/auth/forgot-password', {
      email: tempUser.email,
      reset_token: resetToken,
      newPassword: 'NewPassword#3',
    });
    expect(replay.status).to.equal(400);

    const oldTry = await api.post('/api/auth/login', { username: tempUser.username, password: tempUser.password });
    expect(oldTry.status).to.equal(401);
    const newTry = await api.post('/api/auth/login', { username: tempUser.username, password: 'NewPassword#2' });
    expect(newTry.status).to.equal(200);
  });

  it('[AUTH-014] Password reset prevents email enumeration and rejects missing/invalid reset_token (400)', async function () {
    const reqUnknown = await api.post('/api/auth/request-reset', { email: 'ghost@inkverse.local' });
    expect(reqUnknown.status).to.equal(200);
    expect(reqUnknown.data.message).to.match(/If an account matches/i);

    const missingTok = await api.post('/api/auth/forgot-password', {
      email: 'ghost@inkverse.local',
      newPassword: 'Password123',
    });
    expect(missingTok.status).to.equal(400);

    const invalidTok = await api.post('/api/auth/forgot-password', {
      email: 'ghost@inkverse.local',
      reset_token: 'invalid_token_000',
      newPassword: 'Password123',
    });
    expect(invalidTok.status).to.equal(400);
  });

  // --- Protected API Authorization ---
  it('[AUTH-015] Unauthenticated GET /api/profile returns 401', async function () {
    expect((await api.get('/api/profile')).status).to.equal(401);
  });

  it('[AUTH-016] Unauthenticated PUT /api/profile returns 401', async function () {
    expect((await api.put('/api/profile', { username: 'x', email: 'x@y.com' })).status).to.equal(401);
  });

  it('[AUTH-017] Unauthenticated GET /api/library returns 401', async function () {
    expect((await api.get('/api/library')).status).to.equal(401);
  });

  it('[AUTH-018] Unauthenticated GET /api/user/drafts returns 401', async function () {
    expect((await api.get('/api/user/drafts')).status).to.equal(401);
  });

  it('[AUTH-019] Unauthenticated GET /api/user/stories returns 401', async function () {
    expect((await api.get('/api/user/stories')).status).to.equal(401);
  });

  it('[AUTH-020] Unauthenticated POST /api/upload/cover returns 401', async function () {
    expect((await api.post('/api/upload/cover', {})).status).to.equal(401);
  });

  // --- Resource Ownership Checks ---
  it('[AUTH-021] User cannot view another user private draft (403)', async function () {
    const r = await api.get('/api/stories/16', { headers: { Authorization: `Bearer ${readerToken}` } });
    expect(r.status).to.equal(403);
  });

  it('[AUTH-022] User cannot publish another user draft', async function () {
    const r = await api.post('/api/stories/16/publish', {}, { headers: { Authorization: `Bearer ${readerToken}` } });
    expect(r.status).to.equal(404);
  });

  it('[AUTH-023] User cannot add chapters to another user story', async function () {
    const r = await api.post('/api/stories/1/chapters', { chapter_number: 99, title: 'Intrude', content: 'No' }, { headers: { Authorization: `Bearer ${readerToken}` } });
    expect(r.status).to.equal(404);
  });

  it('[AUTH-024] Profile update rejects email already owned by another account', async function () {
    const r = await api.put(
      '/api/profile',
      { username: config.users.reader.username, email: config.users.author.email },
      { headers: { Authorization: `Bearer ${readerToken}` } }
    );
    expect(r.status).to.equal(409);
  });
});
