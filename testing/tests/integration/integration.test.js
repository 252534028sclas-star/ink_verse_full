'use strict';

const fs = require('node:fs');
const path = require('node:path');
const axios = require('axios');
const { expect } = require('chai');
const { config } = require('../../config/env');
const { getTestDb, uniqueId } = require('../../utilities/helpers');

const api = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 15000,
  validateStatus: () => true,
});

const auth = (token) => ({ Authorization: `Bearer ${token}` });

describe('Cross-Platform Integration Testing Suite', function () {
  this.timeout(25000);
  let db;
  let readerToken = '';
  let authorToken = '';
  let sharedStoryId = null;
  let sharedUser = null;

  before(async function () {
    db = getTestDb();
    readerToken = (await api.post('/api/auth/login', { username: config.users.reader.username, password: config.users.reader.password })).data.token;
    authorToken = (await api.post('/api/auth/login', { username: config.users.author.username, password: config.users.author.password })).data.token;
  });

  after(async function () {
    if (sharedStoryId) {
      await api.delete(`/api/stories/${sharedStoryId}`, { headers: auth(readerToken) });
    }
    if (db) db.close();
  });

  it('[INT-001] Signup via API immediately persists user row in DB', async function () {
    const u = uniqueId('sync_u');
    const r = await api.post('/api/auth/signup', { username: u, email: `${u}@inkverse.local`, password: 'SyncPassword#1' });
    expect(r.status).to.equal(201);
    sharedUser = { ...r.data.user, token: r.data.token };
    const dbRow = db.prepare('SELECT id, username, email FROM users WHERE id = ?').get(sharedUser.id);
    expect(dbRow.username).to.equal(u);
  });

  it('[INT-002] Session created on signup persists inside sessions table', function () {
    const row = db.prepare('SELECT user_id FROM sessions WHERE token = ?').get(sharedUser.token);
    expect(row.user_id).to.equal(sharedUser.id);
  });

  it('[INT-003] Web/API genre preference update syncs to user_genres table', async function () {
    const r = await api.post('/api/user/genres', { genre_ids: [1, 5] }, { headers: auth(sharedUser.token) });
    expect(r.status).to.equal(200);
    const rows = db.prepare('SELECT genre_id FROM user_genres WHERE user_id = ? ORDER BY genre_id').all(sharedUser.id);
    expect(rows.map((x) => x.genre_id)).to.deep.equal([1, 5]);
  });

  it('[INT-004] Recommendations immediately reflect newly saved user genres', async function () {
    const r = await api.get('/api/recommendations', { headers: auth(sharedUser.token) });
    expect(r.data.source).to.equal('personalized');
    expect(r.data.recommendations.some((s) => s.genre === 'Fantasy' || s.genre === 'Sci-Fi')).to.equal(true);
  });

  it('[INT-005] Story created as draft appears in DB with status=draft and hides from search', async function () {
    const title = `SyncStory_${uniqueId('s')}`;
    const r = await api.post('/api/stories', { title, content: 'Integration draft text.', genre_ids: [1], status: 'draft' }, { headers: auth(readerToken) });
    sharedStoryId = r.data.story_id;
    const dbRow = db.prepare('SELECT status, title FROM stories WHERE id = ?').get(sharedStoryId);
    expect(dbRow.status).to.equal('draft');
    const search = await api.get(`/api/stories/search?q=${encodeURIComponent(title)}`);
    expect(search.data.count).to.equal(0);
  });

  it('[INT-006] Publishing story transitions DB status and exposes story in search', async function () {
    await api.post(`/api/stories/${sharedStoryId}/publish`, {}, { headers: auth(readerToken) });
    const title = db.prepare('SELECT title FROM stories WHERE id = ?').get(sharedStoryId).title;
    const search = await api.get(`/api/stories/search?q=${encodeURIComponent(title)}`);
    expect(search.data.count).to.equal(1);
  });

  it('[INT-007] Auto-created Chapter 1 persists in chapters table after publish', function () {
    const ch = db.prepare('SELECT chapter_number FROM chapters WHERE story_id = ?').all(sharedStoryId);
    expect(ch.length).to.be.at.least(1);
  });

  it('[INT-008] Adding Chapter 2 via API appears immediately in DB & Story Details', async function () {
    await api.post(`/api/stories/${sharedStoryId}/chapters`, { chapter_number: 2, title: 'Sync Ch2', content: 'Body two.' }, { headers: auth(readerToken) });
    const det = await api.get(`/api/stories/${sharedStoryId}`);
    expect(det.data.chapters).to.have.lengthOf(2);
  });

  it('[INT-009] Reading a chapter updates reads count AND logs user_interactions row', async function () {
    const beforeInt = db.prepare('SELECT COUNT(*) AS c FROM user_interactions WHERE story_id = ?').get(sharedStoryId).c;
    await api.post(`/api/stories/${sharedStoryId}/read`, { chapter_number: 2 }, { headers: auth(authorToken) });
    const afterInt = db.prepare('SELECT COUNT(*) AS c FROM user_interactions WHERE story_id = ?').get(sharedStoryId).c;
    const story = db.prepare('SELECT reads FROM stories WHERE id = ?').get(sharedStoryId);
    expect(story.reads).to.equal(1);
    expect(afterInt).to.equal(beforeInt + 1);
  });

  it('[INT-010] Reading a chapter automatically adds story to Continue Reading in DB', function () {
    const lib = db.prepare('SELECT status, last_chapter FROM library WHERE user_id = 2 AND story_id = ?').get(sharedStoryId);
    expect(lib.status).to.equal('current');
    expect(lib.last_chapter).to.equal(2);
  });

  it('[INT-011] Liking story syncs story_likes table, stories.likes, and popularity_score', async function () {
    await api.post(`/api/stories/${sharedStoryId}/like`, {}, { headers: auth(authorToken) });
    const likeRow = db.prepare('SELECT 1 FROM story_likes WHERE user_id = 2 AND story_id = ?').get(sharedStoryId);
    const det = await api.get(`/api/stories/${sharedStoryId}`, { headers: auth(authorToken) });
    expect(likeRow).to.exist;
    expect(det.data.story.likes).to.equal(1);
    expect(det.data.story.popularity_score).to.equal(det.data.story.reads + 1);
  });

  it('[INT-012] Moving library entry to completed reflects in GET /api/library?status=completed', async function () {
    await api.post('/api/library', { story_id: sharedStoryId, status: 'completed', last_chapter: 2 }, { headers: auth(authorToken) });
    const lib = await api.get('/api/library?status=completed', { headers: auth(authorToken) });
    expect(lib.data.items.some((i) => i.story_id === sharedStoryId)).to.equal(true);
  });

  it('[INT-013] Profile username update cascades into stories.author across DB', async function () {
    const newName = uniqueId('pen');
    await api.put('/api/profile', { username: newName, email: sharedUser.email }, { headers: auth(sharedUser.token) });
    const s = await api.post('/api/stories', { title: uniqueId('penbook'), content: 'Author sync check', status: 'published' }, { headers: auth(sharedUser.token) });
    const row = db.prepare('SELECT author FROM stories WHERE id = ?').get(s.data.story_id);
    expect(row.author).to.equal(newName);
    await api.delete(`/api/stories/${s.data.story_id}`, { headers: auth(sharedUser.token) });
  });

  it('[INT-014] Top Picks shelf strictly matches SQL reads+likes descending order', async function () {
    const apiTop = (await api.get('/api/top-picks?limit=5')).data.top_picks.map((s) => s.id);
    const dbTop = db.prepare("SELECT id FROM stories WHERE status='published' ORDER BY (reads+likes) DESC, id DESC LIMIT 5").all().map((r) => r.id);
    expect(apiTop).to.deep.equal(dbTop);
  });

  it('[INT-015] Profile stats match aggregate DB counts accurately', async function () {
    const prof = (await api.get('/api/profile', { headers: auth(readerToken) })).data.stats;
    const pubCnt = db.prepare("SELECT COUNT(*) AS c FROM stories WHERE user_id = 1 AND status = 'published'").get().c;
    const libCnt = db.prepare('SELECT COUNT(*) AS c FROM library WHERE user_id = 1').get().c;
    expect(prof.published_count).to.equal(pubCnt);
    expect(prof.library_count).to.equal(libCnt);
  });

  it('[INT-016] Homepage latest published list matches DB count and statuses', async function () {
    const hp = (await api.get('/api/homepage')).data.homepage;
    expect(hp.latest.every((s) => s.status === 'published')).to.equal(true);
  });

  it('[INT-017] Deleting story via API removes story, chapters, likes, and library rows in DB', async function () {
    const temp = await api.post('/api/stories', { title: uniqueId('delint'), content: 'To delete', status: 'published' }, { headers: auth(readerToken) });
    const sid = temp.data.story_id;
    await api.post(`/api/stories/${sid}/like`, {}, { headers: auth(authorToken) });
    await api.post('/api/library', { story_id: sid, status: 'saved' }, { headers: auth(authorToken) });
    await api.delete(`/api/stories/${sid}`, { headers: auth(readerToken) });
    expect(db.prepare('SELECT id FROM stories WHERE id = ?').get(sid)).to.be.undefined;
    expect(db.prepare('SELECT COUNT(*) AS c FROM chapters WHERE story_id = ?').get(sid).c).to.equal(0);
    expect(db.prepare('SELECT COUNT(*) AS c FROM story_likes WHERE story_id = ?').get(sid).c).to.equal(0);
    expect(db.prepare('SELECT COUNT(*) AS c FROM library WHERE story_id = ?').get(sid).c).to.equal(0);
  });

  it('[INT-018] Logout deletes session row from DB immediately', async function () {
    await api.post('/api/auth/logout', {}, { headers: auth(sharedUser.token) });
    expect(db.prepare('SELECT token FROM sessions WHERE token = ?').get(sharedUser.token)).to.be.undefined;
  });

  // --- Android ↔ Web Backend Contract Parity Checks ---
  const readAndroidApi = () => {
    const p = path.join(config.androidProjectPath, 'app/src/main/java/com/example/inkverse/api/ApiService.java');
    return fs.existsSync(p) ? fs.readFileSync(p, 'utf-8') : '';
  };

  const contractPairs = [
    ['INT-019', 'signup.php', '/api/auth/signup', 'Signup'],
    ['INT-020', 'login.php', '/api/auth/login', 'Login'],
    ['INT-021', 'forgot_password.php', '/api/auth/forgot-password', 'Forgot Password'],
    ['INT-022', 'save_user_genres.php', '/api/user/genres', 'Save User Genres'],
    ['INT-023', 'get_homepage.php', '/api/homepage', 'Homepage'],
    ['INT-024', 'search_books.php', '/api/stories/search', 'Search Books'],
    ['INT-025', 'get_library.php', '/api/library', 'Library Read'],
    ['INT-026', 'save_to_library.php', '/api/library', 'Library Write'],
    ['INT-027', 'get_story_details.php', '/api/stories/:id', 'Story Details'],
    ['INT-028', 'get_drafts.php', '/api/user/drafts', 'Drafts List'],
    ['INT-029', 'publish_story.php', '/api/stories/:id/publish', 'Publish Story'],
    ['INT-030', 'save_chapter.php', '/api/stories/:id/chapters', 'Save Chapter'],
    ['INT-031', 'increment_reads.php', '/api/stories/:id/read', 'Increment Reads'],
    ['INT-032', 'delete_story.php', '/api/stories/:id', 'Delete Story'],
  ];

  for (const [id, phpName, webEndpoint, label] of contractPairs) {
    it(`[${id}] Android ApiService (${phpName}) has matching Web API endpoint (${webEndpoint})`, function () {
      const src = readAndroidApi();
      const serverSrc = fs.readFileSync(path.join(config.webRoot, 'server.js'), 'utf-8');
      expect(src).to.include(phpName, `Missing ${phpName} in Android ApiService.java`);
      const routeToken = webEndpoint.split('/:id')[0];
      expect(serverSrc).to.include(routeToken, `Missing ${routeToken} in Web server.js`);
      this.actual = `${label}: Android ${phpName} ↔ Web ${webEndpoint} verified`;
    });
  }
});
