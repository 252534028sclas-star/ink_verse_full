'use strict';

const axios = require('axios');
const { expect } = require('chai');
const { config } = require('../../config/env');
const { uniqueId } = require('../../utilities/helpers');

const api = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 15000,
  validateStatus: () => true,
});

describe('Reliability and Recovery Testing Suite', function () {
  this.timeout(20000);
  let token = '';

  before(async function () {
    const r = await api.post('/api/auth/login', {
      username: config.users.reader.username,
      password: config.users.reader.password,
    });
    token = r.data.token;
  });

  it('[REL-001] Unreachable backend port returns network error without hanging', async function () {
    try {
      await axios.get('http://127.0.0.1:39999/api/health', { timeout: 1500 });
      expect.fail('Should have thrown connection error');
    } catch (err) {
      expect(err.code).to.match(/ECONNREFUSED|ECONNABORTED|ERR_NETWORK/);
    }
  });

  it('[REL-002] Client timeout triggers cleanly within configured threshold', async function () {
    const start = Date.now();
    try {
      await axios.get('http://127.0.0.1:39999/api/health', { timeout: 500 });
    } catch {
      expect(Date.now() - start).to.be.below(3000);
    }
  });

  it('[REL-003] Malformed JSON body does not crash server', async function () {
    const r = await axios.post(`${config.apiBaseUrl}/api/auth/login`, '{bad json', {
      headers: { 'Content-Type': 'application/json' },
      validateStatus: () => true,
    });
    expect(r.status).to.be.below(500);
    const health = await api.get('/api/health');
    expect(health.status).to.equal(200);
  });

  it('[REL-004] Invalid URL encoding on static route returns 400/404 without crash', async function () {
    const r = await api.get('/%E0%A4%A');
    expect([400, 404]).to.include(r.status);
    expect((await api.get('/api/health')).status).to.equal(200);
  });

  it('[REL-005] Non-numeric story ID falls through safely to 404', async function () {
    const r = await api.get('/api/stories/notanumber');
    expect(r.status).to.equal(404);
  });

  it('[REL-006] Duplicate library save requests remain idempotent (no duplicate rows)', async function () {
    const auth = { Authorization: `Bearer ${token}` };
    await api.post('/api/library', { story_id: 4, status: 'saved' }, { headers: auth });
    await api.post('/api/library', { story_id: 4, status: 'saved' }, { headers: auth });
    const lib = await api.get('/api/library?status=all', { headers: auth });
    const matches = lib.data.items.filter((i) => i.story_id === 4);
    expect(matches).to.have.lengthOf(1);
    await api.delete('/api/library/4?by=story', { headers: auth });
  });

  it('[REL-007] Concurrent read increments preserve every increment atomically', async function () {
    const before = (await api.get('/api/stories/5')).data.story.reads;
    await Promise.all(Array.from({ length: 5 }, () => api.post('/api/stories/5/read', { mark_current: false })));
    const after = (await api.get('/api/stories/5')).data.story.reads;
    expect(after).to.equal(before + 5);
  });

  it('[REL-008] Repeating logout on invalid token returns 200 idempotently', async function () {
    const r = await api.post('/api/auth/logout', {}, { headers: { Authorization: 'Bearer expired_tok' } });
    expect(r.status).to.equal(200);
  });

  it('[REL-009] Empty Bearer Authorization header handled cleanly as unauthenticated', async function () {
    const r = await api.get('/api/profile', { headers: { Authorization: 'Bearer ' } });
    expect(r.status).to.equal(401);
  });

  it('[REL-010] Deleted story returns 404 consistently across detail and chapters APIs', async function () {
    const auth = { Authorization: `Bearer ${token}` };
    const cr = await api.post('/api/stories', { title: uniqueId('rel_del'), content: 'Temporary', status: 'published' }, { headers: auth });
    const sid = cr.data.story_id;
    await api.delete(`/api/stories/${sid}`, { headers: auth });
    expect((await api.get(`/api/stories/${sid}`)).status).to.equal(404);
    expect((await api.get(`/api/stories/${sid}/chapters`)).status).to.equal(404);
  });

  it('[REL-011] SPA deep link route serves index.html cleanly for client-side recovery', async function () {
    const r = await api.get('/discover');
    expect(r.status).to.equal(200);
    expect(r.data).to.include('<div id="app"');
  });

  it('[REL-012] Server recovers immediately after burst of invalid 4xx requests', async function () {
    await Promise.all([
      api.get('/api/stories/999999'),
      api.post('/api/auth/login', {}),
      api.get('/api/profile'),
      api.get('/api/chapters/999999'),
    ]);
    const ok = await api.get('/api/health');
    expect(ok.status).to.equal(200);
    expect(ok.data.ok).to.equal(true);
  });
});
