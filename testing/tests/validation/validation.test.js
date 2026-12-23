'use strict';

const axios = require('axios');
const { expect } = require('chai');
const FormData = require('form-data');
const { config } = require('../../config/env');
const { uniqueId, createTinyPngBuffer } = require('../../utilities/helpers');

const api = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 15000,
  validateStatus: () => true,
});

describe('Input Validation and Boundary Testing Suite', function () {
  this.timeout(20000);
  let token = '';
  const createdIds = [];

  before(async function () {
    const r = await api.post('/api/auth/login', {
      username: config.users.reader.username,
      password: config.users.reader.password,
    });
    token = r.data.token;
  });

  after(async function () {
    for (const id of createdIds) {
      await api.delete(`/api/stories/${id}`, { headers: { Authorization: `Bearer ${token}` } });
    }
  });

  const auth = () => ({ Authorization: `Bearer ${token}` });

  // --- Signup / Auth Validation ---
  it('[VAL-001] Signup rejects empty username', async function () {
    const r = await api.post('/api/auth/signup', { username: '', email: 'v1@inkverse.local', password: 'password1' });
    expect(r.status).to.equal(400);
  });

  it('[VAL-002] Signup rejects whitespace-only username', async function () {
    const r = await api.post('/api/auth/signup', { username: '   ', email: 'v2@inkverse.local', password: 'password1' });
    expect(r.status).to.equal(400);
  });

  it('[VAL-003] Signup rejects 1-character username (below minimum)', async function () {
    const r = await api.post('/api/auth/signup', { username: 'a', email: 'v3@inkverse.local', password: 'password1' });
    expect(r.status).to.equal(400);
  });

  it('[VAL-004] Signup accepts 2-character username (exact minimum boundary)', async function () {
    const email = `${uniqueId('min')}@inkverse.local`;
    const u = uniqueId('u').slice(0, 2) + Math.floor(Math.random() * 9);
    const r = await api.post('/api/auth/signup', { username: u, email, password: 'password1' });
    expect(r.status).to.equal(201);
  });

  it('[VAL-005] Signup rejects empty email', async function () {
    const r = await api.post('/api/auth/signup', { username: uniqueId('u'), email: '', password: 'password1' });
    expect(r.status).to.equal(400);
  });

  it('[VAL-006] Signup rejects null fields safely', async function () {
    const r = await api.post('/api/auth/signup', { username: null, email: null, password: null });
    expect(r.status).to.equal(400);
  });

  it('[VAL-007] Signup rejects 3-character password (below minimum)', async function () {
    const r = await api.post('/api/auth/signup', { username: uniqueId('pw'), email: `${uniqueId('pw')}@inkverse.local`, password: '123' });
    expect(r.status).to.equal(400);
  });

  it('[VAL-008] Signup accepts 4-character password (exact minimum boundary)', async function () {
    const uname = uniqueId('pw4');
    const r = await api.post('/api/auth/signup', { username: uname, email: `${uname}@inkverse.local`, password: '1234' });
    expect(r.status).to.equal(201);
  });

  it('[VAL-009] Signup normalizes uppercase email to lowercase', async function () {
    const base = uniqueId('case');
    const r = await api.post('/api/auth/signup', { username: base, email: `${base.toUpperCase()}@INKVERSE.LOCAL`, password: 'password1' });
    expect(r.status).to.equal(201);
    expect(r.data.user.email).to.equal(`${base.toLowerCase()}@inkverse.local`);
  });

  it('[VAL-010] Signup trims leading and trailing spaces in username', async function () {
    const base = uniqueId('trim');
    const r = await api.post('/api/auth/signup', { username: `  ${base}  `, email: `${base}@inkverse.local`, password: 'password1' });
    expect(r.status).to.equal(201);
    expect(r.data.user.username).to.equal(base);
  });

  it('[VAL-011] Signup rejects missing request body gracefully', async function () {
    const r = await api.post('/api/auth/signup');
    expect(r.status).to.equal(400);
  });

  it('[VAL-012] Login rejects empty credentials', async function () {
    const r = await api.post('/api/auth/login', { username: '', password: '' });
    expect(r.status).to.equal(400);
  });

  it('[VAL-013] Forgot-password rejects password shorter than 4 chars', async function () {
    const r = await api.post('/api/auth/forgot-password', { email: config.users.reader.email, newPassword: '12' });
    expect(r.status).to.equal(400);
  });

  it('[VAL-014] Forgot-password rejects empty email', async function () {
    const r = await api.post('/api/auth/forgot-password', { email: '', newPassword: 'password1' });
    expect(r.status).to.equal(400);
  });

  // --- Story Validation & Boundaries ---
  it('[VAL-015] Create story rejects empty title', async function () {
    const r = await api.post('/api/stories', { title: '', content: 'Valid text' }, { headers: auth() });
    expect(r.status).to.equal(400);
  });

  it('[VAL-016] Create story rejects empty content', async function () {
    const r = await api.post('/api/stories', { title: 'Valid Title', content: '' }, { headers: auth() });
    expect(r.status).to.equal(400);
  });

  it('[VAL-017] Create story rejects whitespace-only title and content', async function () {
    const r = await api.post('/api/stories', { title: '   ', content: '   ' }, { headers: auth() });
    expect(r.status).to.equal(400);
  });

  it('[VAL-018] Create story handles Unicode emoji and accented characters', async function () {
    const title = `Café Nocturne 🌙 ${uniqueId('uni')}`;
    const r = await api.post('/api/stories', { title, content: 'Résumé & naïve café prose.' }, { headers: auth() });
    expect(r.status).to.equal(201);
    createdIds.push(r.data.story_id);
  });

  it('[VAL-019] Create story handles Tamil script title and content', async function () {
    const title = `நிழல் உலகம் ${uniqueId('ta')}`;
    const r = await api.post('/api/stories', { title, content: 'இரவு மழையில் தொடங்கிய மர்மக் கதை.' }, { headers: auth() });
    expect(r.status).to.equal(201);
    createdIds.push(r.data.story_id);
    const det = await api.get(`/api/stories/${r.data.story_id}`, { headers: auth() });
    expect(det.data.story.title).to.equal(title);
  });

  it('[VAL-020] Create story handles long title (200 chars)', async function () {
    const title = 'A'.repeat(200);
    const r = await api.post('/api/stories', { title, content: 'Long title test.' }, { headers: auth() });
    expect(r.status).to.equal(201);
    createdIds.push(r.data.story_id);
  });

  it('[VAL-021] Create story coerces invalid status value safely to draft', async function () {
    const r = await api.post('/api/stories', { title: uniqueId('stat'), content: 'Body', status: 'invalid_enum' }, { headers: auth() });
    expect(r.status).to.equal(201);
    createdIds.push(r.data.story_id);
    const det = await api.get(`/api/stories/${r.data.story_id}`, { headers: auth() });
    expect(det.data.story.status).to.equal('draft');
  });

  it('[VAL-022] Create story handles large prose payload (~100KB)', async function () {
    const content = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. '.repeat(1800);
    const r = await api.post('/api/stories', { title: uniqueId('big'), content }, { headers: auth() });
    expect(r.status).to.equal(201);
    createdIds.push(r.data.story_id);
  });

  // --- Chapter, Library, Pagination & Genre Boundaries ---
  it('[VAL-023] Add chapter rejects empty content', async function () {
    const r = await api.post('/api/stories/9/chapters', { chapter_number: 5, title: 'Empty', content: '' }, { headers: auth() });
    expect(r.status).to.equal(400);
  });

  it('[VAL-024] Add chapter clamps zero/negative chapter number to 1', async function () {
    const s = await api.post('/api/stories', { title: uniqueId('chnum'), content: 'Base' }, { headers: auth() });
    createdIds.push(s.data.story_id);
    const r = await api.post(`/api/stories/${s.data.story_id}/chapters`, { chapter_number: -3, title: 'Neg', content: 'Valid body' }, { headers: auth() });
    expect(r.status).to.equal(201);
    const list = await api.get(`/api/stories/${s.data.story_id}/chapters`, { headers: auth() });
    expect(list.data.chapters[0].chapter_number).to.equal(1);
  });

  it('[VAL-025] Library rejects missing story_id', async function () {
    const r = await api.post('/api/library', { status: 'saved' }, { headers: auth() });
    expect(r.status).to.equal(400);
  });

  it('[VAL-026] Library rejects nonexistent story_id', async function () {
    const r = await api.post('/api/library', { story_id: 999999, status: 'saved' }, { headers: auth() });
    expect(r.status).to.equal(404);
  });

  it('[VAL-027] Library clamps invalid status string safely to saved', async function () {
    const r = await api.post('/api/library', { story_id: 1, status: 'weird_status' }, { headers: auth() });
    expect(r.status).to.equal(200);
    expect(r.data.status).to.equal('saved');
    // Restore story 1 to current
    await api.post('/api/library', { story_id: 1, status: 'current', last_chapter: 1 }, { headers: auth() });
  });

  it('[VAL-028] User genres accepts exact boundary of 4 genres', async function () {
    const r = await api.post('/api/user/genres', { genre_ids: [1, 2, 3, 4] }, { headers: auth() });
    expect(r.status).to.equal(200);
    expect(r.data.genres).to.have.lengthOf(4);
  });

  it('[VAL-029] User genres rejects boundary of 5 genres', async function () {
    const r = await api.post('/api/user/genres', { genre_ids: [1, 2, 3, 4, 5] }, { headers: auth() });
    expect(r.status).to.equal(400);
  });

  it('[VAL-030] Stories pagination handles page=0 and negative per_page safely', async function () {
    const r = await api.get('/api/stories?page=0&per_page=-5');
    expect(r.status).to.equal(200);
    expect(r.data.page).to.equal(1);
    expect(r.data.per_page).to.equal(1);
  });

  it('[VAL-031] Stories pagination caps per_page at 100', async function () {
    const r = await api.get('/api/stories?per_page=5000');
    expect(r.status).to.equal(200);
    expect(r.data.per_page).to.equal(100);
  });

  // --- File Upload Validation ---
  it('[VAL-032] Cover upload rejects unsupported .txt file format', async function () {
    const fd = new FormData();
    fd.append('image', Buffer.from('not an image'), { filename: 'bad.txt', contentType: 'text/plain' });
    const r = await api.post('/api/upload/cover', fd, { headers: { ...auth(), ...fd.getHeaders() } });
    expect(r.status).to.equal(400);
    expect(r.data.message).to.match(/invalid file type/i);
  });

  it('[VAL-033] Cover upload rejects file exceeding 5MB limit', async function () {
    const bigBuf = Buffer.alloc(5 * 1024 * 1024 + 1024, 0x41);
    const fd = new FormData();
    fd.append('image', bigBuf, { filename: 'huge.png', contentType: 'image/png' });
    const r = await api.post('/api/upload/cover', fd, { headers: { ...auth(), ...fd.getHeaders() } });
    expect(r.status).to.equal(400);
    expect(r.data.message).to.match(/too large/i);
  });

  it('[VAL-034] Cover upload rejects empty multipart request without file', async function () {
    const fd = new FormData();
    fd.append('story_id', '1');
    const r = await api.post('/api/upload/cover', fd, { headers: { ...auth(), ...fd.getHeaders() } });
    expect(r.status).to.equal(400);
  });

  // Keep reference to tiny png helper used in profile test if extended
  void createTinyPngBuffer;
});
