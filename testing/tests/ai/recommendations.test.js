'use strict';

const fs = require('node:fs');
const path = require('node:path');
const axios = require('axios');
const { expect } = require('chai');
const { config } = require('../../config/env');

const api = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 15000,
  validateStatus: () => true,
});

describe('Recommendation & Popularity ML Engine Suite', function () {
  this.timeout(15000);
  let readerToken = '';
  let authorToken = '';

  before(async function () {
    readerToken = (await api.post('/api/auth/login', { username: config.users.reader.username, password: config.users.reader.password })).data.token;
    authorToken = (await api.post('/api/auth/login', { username: config.users.author.username, password: config.users.author.password })).data.token;
  });

  it('[AI-001] Recommendation engine returns personalized stories matching user genres', async function () {
    const r = await api.get('/api/recommendations', { headers: { Authorization: `Bearer ${readerToken}` } });
    expect(r.status).to.equal(200);
    expect(r.data.source).to.equal('personalized');
    const userG = new Set(r.data.user_genres.map((g) => g.name));
    for (const s of r.data.recommendations) {
      const matched = userG.has(s.genre) || (s.genres || []).some((g) => userG.has(g.name));
      expect(matched).to.equal(true);
    }
  });

  it('[AI-002] Recommendation output differs appropriately for users with different genres', async function () {
    const r1 = await api.get('/api/recommendations', { headers: { Authorization: `Bearer ${readerToken}` } });
    const r2 = await api.get('/api/recommendations', { headers: { Authorization: `Bearer ${authorToken}` } });
    const top1 = r1.data.recommendations.map((s) => s.id);
    const top2 = r2.data.recommendations.map((s) => s.id);
    expect(top1).to.not.deep.equal(top2);
  });

  it('[AI-003] Recommendations rank matched stories deterministically by engagement_score', async function () {
    const r = await api.get('/api/recommendations', { headers: { Authorization: `Bearer ${readerToken}` } });
    const scores = r.data.recommendations.map((s) => s.engagement_score);
    expect(scores).to.deep.equal([...scores].sort((a, b) => b - a));
  });

  it('[AI-004] Fallback recommendations return valid published stories for guest users', async function () {
    const r = await api.get('/api/recommendations');
    expect(r.data.source).to.equal('fallback');
    expect(r.data.recommendations.every((s) => s.status === 'published')).to.equal(true);
  });

  it('[AI-005] Recommendations never leak private draft stories', async function () {
    const r = await api.get('/api/recommendations?limit=30', { headers: { Authorization: `Bearer ${readerToken}` } });
    expect(r.data.recommendations.every((s) => s.status === 'published')).to.equal(true);
  });

  it('[AI-006] Top Picks popularity_score equals reads + likes strictly', async function () {
    const r = await api.get('/api/top-picks?limit=10');
    for (const s of r.data.top_picks) {
      expect(s.popularity_score).to.equal(Number(s.reads) + Number(s.likes));
    }
  });

  it('[AI-007] Recommendations handles invalid user_id gracefully via fallback', async function () {
    const r = await api.get('/api/recommendations?user_id=99999');
    expect(r.status).to.equal(200);
    expect(r.data.source).to.equal('fallback');
    expect(r.data.recommendations.length).to.be.greaterThan(0);
  });

  it('[AI-008] Legacy Python recommend.py and top_picks.py source files exist in PHP backend', function () {
    const recPy = path.join(config.phpBackendPath, 'python', 'recommend.py');
    const topPy = path.join(config.phpBackendPath, 'python', 'top_picks.py');
    expect(fs.existsSync(recPy)).to.equal(true);
    expect(fs.existsSync(topPy)).to.equal(true);
    this.remarks = 'Note: Inkverse uses content-based genre filtering & popularity scoring (recommend.py / top_picks.py), not an LLM/RAG chatbot.';
  });
});
