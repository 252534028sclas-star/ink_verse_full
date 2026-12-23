'use strict';

const axios = require('axios');
const { expect } = require('chai');
const FormData = require('form-data');
const { config } = require('../../config/env');
const { uniqueId, createTinyPngBuffer, saveEvidence } = require('../../utilities/helpers');

const api = axios.create({
  baseURL: config.apiBaseUrl,
  timeout: 15000,
  validateStatus: () => true,
});

const authHeaders = (token) => ({ Authorization: `Bearer ${token}` });

describe('Backend API Testing Suite', function () {
  this.timeout(25000);
  let readerToken = '';
  let authorToken = '';
  let createdStoryId = null;
  let createdDraftId = null;
  let createdLibraryId = null;
  let uploadedCoverPath = '';

  before(async function () {
    const r1 = await api.post('/api/auth/login', {
      username: config.users.reader.username,
      password: config.users.reader.password,
    });
    expect(r1.status).to.equal(200);
    readerToken = r1.data.token;

    const r2 = await api.post('/api/auth/login', {
      username: config.users.author.username,
      password: config.users.author.password,
    });
    expect(r2.status).to.equal(200);
    authorToken = r2.data.token;
  });

  // --- Health & Core ---
  it('[API-001] Health endpoint returns 200 and ok=true', async function () {
    const r = await api.get('/api/health');
    expect(r.status).to.equal(200);
    expect(r.data).to.include({ ok: true, app: 'Inkverse', db: 'sqlite' });
    this.evidence = saveEvidence('json', 'API-001-response.json', r.data);
  });

  it('[API-002] Health endpoint sets JSON content-type header', async function () {
    const r = await api.get('/api/health');
    expect(r.headers['content-type']).to.include('application/json');
  });

  it('[API-003] Health endpoint sets Cache-Control no-store', async function () {
    const r = await api.get('/api/health');
    expect(r.headers['cache-control']).to.include('no-store');
  });

  it('[API-004] Unknown API route returns 404 JSON error', async function () {
    const r = await api.get('/api/does-not-exist');
    expect(r.status).to.equal(404);
    expect(r.data.success).to.equal(false);
  });

  it('[API-005] Unknown POST API route returns 404', async function () {
    const r = await api.post('/api/unknown/action', {});
    expect(r.status).to.equal(404);
  });

  // --- Genres ---
  it('[API-006] GET /api/genres returns all 8 genres sorted alphabetically', async function () {
    const r = await api.get('/api/genres');
    expect(r.status).to.equal(200);
    expect(r.data.success).to.equal(true);
    expect(r.data.genres).to.have.lengthOf(8);
    const names = r.data.genres.map((g) => g.name);
    expect(names).to.deep.equal([...names].sort());
  });

  it('[API-007] Each genre object contains numeric id and string name', async function () {
    const r = await api.get('/api/genres');
    for (const g of r.data.genres) {
      expect(g.id).to.be.a('number');
      expect(g.name).to.be.a('string').and.not.empty;
    }
  });

  it('[API-008] GET /api/user/genres requires authentication', async function () {
    const r = await api.get('/api/user/genres');
    expect(r.status).to.equal(401);
  });

  it('[API-009] GET /api/user/genres returns seeded genres for qa_reader', async function () {
    const r = await api.get('/api/user/genres', { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.genres.length).to.be.greaterThan(0);
  });

  it('[API-010] POST /api/user/genres accepts up to 4 genre IDs', async function () {
    const r = await api.post('/api/user/genres', { genre_ids: [1, 3, 6] }, { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.success).to.equal(true);
    expect(r.data.genres).to.have.lengthOf(3);
  });

  it('[API-011] POST /api/user/genres rejects more than 4 genres', async function () {
    const r = await api.post('/api/user/genres', { genre_ids: [1, 2, 3, 4, 5] }, { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(400);
    expect(r.data.message).to.match(/max 4/i);
  });

  it('[API-012] POST /api/user/genres accepts genre names as strings', async function () {
    const r = await api.post('/api/user/genres', { genres: ['Fantasy', 'Mystery', 'Thriller'] }, { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.genres).to.have.lengthOf(3);
  });

  it('[API-013] POST /api/user/genres rejects empty genres array', async function () {
    const r = await api.post('/api/user/genres', { genre_ids: [] }, { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(400);
  });

  it('[API-014] POST /api/user/genres rejects completely invalid genre names', async function () {
    const r = await api.post('/api/user/genres', { genres: ['NonExistentGenreXYZ'] }, { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(400);
  });

  // --- Covers Gallery ---
  it('[API-015] GET /api/covers returns cover gallery list', async function () {
    const r = await api.get('/api/covers');
    expect(r.status).to.equal(200);
    expect(r.data.covers).to.be.an('array').and.not.empty;
    expect(r.data.covers[0]).to.have.all.keys('filename', 'path', 'url');
  });

  it('[API-016] First gallery cover URL is reachable with HTTP 200', async function () {
    const r = await api.get('/api/covers');
    const img = await api.get(r.data.covers[0].url, { responseType: 'arraybuffer' });
    expect(img.status).to.equal(200);
    expect(img.headers['content-type']).to.match(/^image\//);
  });

  // --- Homepage / Top Picks / Recommendations / Continue Reading ---
  it('[API-017] GET /api/homepage returns top_picks, continue_reading, recommended, latest', async function () {
    const r = await api.get('/api/homepage', { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.homepage).to.include.keys('top_picks', 'continue_reading', 'recommended', 'latest', 'user_genres');
  });

  it('[API-018] GET /api/homepage unauthenticated returns empty continue_reading', async function () {
    const r = await api.get('/api/homepage');
    expect(r.status).to.equal(200);
    expect(r.data.homepage.continue_reading).to.deep.equal([]);
  });

  it('[API-019] GET /api/top-picks orders stories by reads+likes descending', async function () {
    const r = await api.get('/api/top-picks?limit=10');
    expect(r.status).to.equal(200);
    const scores = r.data.top_picks.map((s) => s.reads + s.likes);
    expect(scores).to.deep.equal([...scores].sort((a, b) => b - a));
  });

  it('[API-020] GET /api/top-picks respects limit query parameter', async function () {
    const r = await api.get('/api/top-picks?limit=3');
    expect(r.status).to.equal(200);
    expect(r.data.top_picks).to.have.lengthOf(3);
  });

  it('[API-021] GET /api/top-picks caps limit at 50', async function () {
    const r = await api.get('/api/top-picks?limit=999');
    expect(r.status).to.equal(200);
    expect(r.data.top_picks.length).to.be.at.most(50);
  });

  it('[API-022] GET /api/top-picks only returns published stories', async function () {
    const r = await api.get('/api/top-picks?limit=50');
    expect(r.data.top_picks.every((s) => s.status === 'published')).to.equal(true);
  });

  it('[API-023] GET /api/recommendations returns personalized source for user with genres', async function () {
    const r = await api.get('/api/recommendations', { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.source).to.equal('personalized');
    expect(r.data.recommendations.length).to.be.greaterThan(0);
  });

  it('[API-024] GET /api/recommendations falls back gracefully when unauthenticated', async function () {
    const r = await api.get('/api/recommendations');
    expect(r.status).to.equal(200);
    expect(r.data.source).to.equal('fallback');
    expect(r.data.recommendations).to.be.an('array').and.not.empty;
  });

  it('[API-025] GET /api/recommendations accepts optional user_id query parameter', async function () {
    const r = await api.get('/api/recommendations?user_id=2&limit=5');
    expect(r.status).to.equal(200);
    expect(r.data.recommendations.length).to.be.at.most(5);
  });

  it('[API-026] GET /api/continue-reading returns empty array when unauthenticated', async function () {
    const r = await api.get('/api/continue-reading');
    expect(r.status).to.equal(200);
    expect(r.data.continue_reading).to.deep.equal([]);
  });

  it('[API-027] GET /api/continue-reading returns current reading items for authenticated user', async function () {
    const r = await api.get('/api/continue-reading', { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.continue_reading.length).to.be.greaterThan(0);
  });

  // --- Stories List / Search / Pagination / Sorting ---
  it('[API-028] GET /api/stories returns paginated published stories with metadata', async function () {
    const r = await api.get('/api/stories?page=1&per_page=5');
    expect(r.status).to.equal(200);
    expect(r.data).to.include.keys('page', 'per_page', 'total', 'total_pages', 'stories', 'data');
    expect(r.data.stories).to.have.lengthOf(5);
  });

  it('[API-029] GET /api/stories page 2 returns different records than page 1', async function () {
    const p1 = await api.get('/api/stories?page=1&per_page=5');
    const p2 = await api.get('/api/stories?page=2&per_page=5');
    const ids1 = new Set(p1.data.stories.map((s) => s.id));
    expect(p2.data.stories.some((s) => ids1.has(s.id))).to.equal(false);
  });

  it('[API-030] GET /api/stories beyond last page returns empty stories array', async function () {
    const r = await api.get('/api/stories?page=99&per_page=10');
    expect(r.status).to.equal(200);
    expect(r.data.stories).to.deep.equal([]);
  });

  it('[API-031] GET /api/stories/search filters by title keyword', async function () {
    const r = await api.get('/api/stories/search?q=Shadow');
    expect(r.status).to.equal(200);
    expect(r.data.count).to.be.greaterThan(0);
    expect(r.data.books[0].title).to.include('Shadow');
  });

  it('[API-032] GET /api/stories/search filters by author username', async function () {
    const r = await api.get('/api/stories/search?q=qa_author');
    expect(r.status).to.equal(200);
    expect(r.data.books.length).to.be.greaterThan(0);
  });

  it('[API-033] GET /api/stories/search filters by subtitle', async function () {
    const r = await api.get('/api/stories/search?q=cursed+throne');
    expect(r.status).to.equal(200);
    expect(r.data.count).to.be.greaterThan(0);
  });

  it('[API-034] GET /api/stories/search filters by genre name', async function () {
    const r = await api.get('/api/stories/search?genre=Horror');
    expect(r.status).to.equal(200);
    expect(r.data.count).to.be.greaterThan(0);
    expect(r.data.books.every((b) => b.genre === 'Horror' || b.genres.some((g) => g.name === 'Horror'))).to.equal(true);
  });

  it('[API-035] GET /api/stories/search combines keyword and genre', async function () {
    const r = await api.get('/api/stories/search?q=Dark&genre=Horror');
    expect(r.status).to.equal(200);
    expect(r.data.count).to.be.greaterThan(0);
  });

  it('[API-036] GET /api/stories/search supports sort=likes', async function () {
    const r = await api.get('/api/stories/search?sort=likes');
    const likes = r.data.books.map((b) => b.likes);
    expect(likes).to.deep.equal([...likes].sort((a, b) => b - a));
  });

  it('[API-037] GET /api/stories/search supports sort=reads', async function () {
    const r = await api.get('/api/stories/search?sort=reads');
    const reads = r.data.books.map((b) => b.reads);
    expect(reads).to.deep.equal([...reads].sort((a, b) => b - a));
  });

  it('[API-038] GET /api/stories/search supports sort=newest', async function () {
    const r = await api.get('/api/stories/search?sort=newest');
    expect(r.status).to.equal(200);
    expect(r.data.books.length).to.be.greaterThan(0);
  });

  it('[API-039] GET /api/stories/search returns empty list for unmatched query', async function () {
    const r = await api.get('/api/stories/search?q=ZZZZZZ_NONEXISTENT_999');
    expect(r.status).to.equal(200);
    expect(r.data.count).to.equal(0);
    expect(r.data.books).to.deep.equal([]);
  });

  it('[API-040] GET /api/stories/search handles Tamil Unicode keyword', async function () {
    const r = await api.get(`/api/stories/search?q=${encodeURIComponent('இருள்')}`);
    expect(r.status).to.equal(200);
    expect(r.data.count).to.be.greaterThan(0);
  });

  it('[API-041] GET /api/stories/search excludes draft stories', async function () {
    const r = await api.get('/api/stories/search?q=Draft');
    expect(r.status).to.equal(200);
    expect(r.data.books.every((b) => b.status === 'published')).to.equal(true);
  });

  // --- Story Detail & Lifecycle CRUD ---
  it('[API-042] GET /api/stories/:id returns full story detail with chapters', async function () {
    const r = await api.get('/api/stories/1', { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.story).to.include.keys('id', 'title', 'author', 'reads', 'likes', 'cover_url', 'is_owner', 'library_status', 'liked');
    expect(r.data.chapters).to.be.an('array').and.not.empty;
  });

  it('[API-043] GET /api/stories/:id returns 404 for nonexistent story', async function () {
    const r = await api.get('/api/stories/999999');
    expect(r.status).to.equal(404);
  });

  it('[API-044] GET /api/stories/:id denies access to another user private draft', async function () {
    const r = await api.get('/api/stories/16', { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(403);
  });

  it('[API-045] GET /api/stories/:id allows owner to read own draft', async function () {
    const r = await api.get('/api/stories/16', { headers: authHeaders(authorToken) });
    expect(r.status).to.equal(200);
    expect(r.data.story.status).to.equal('draft');
  });

  it('[API-046] POST /api/stories requires authentication', async function () {
    const r = await api.post('/api/stories', { title: 'Unauth', content: 'Text' });
    expect(r.status).to.equal(401);
  });

  it('[API-047] POST /api/stories creates a new draft story', async function () {
    const r = await api.post(
      '/api/stories',
      {
        title: uniqueId('Draft'),
        subtitle: 'API subtitle',
        description: 'API description',
        content: 'Draft body paragraph for API test.',
        genre_ids: [1, 3],
        status: 'draft',
      },
      { headers: authHeaders(readerToken) }
    );
    expect(r.status).to.equal(201);
    expect(r.data.success).to.equal(true);
    createdDraftId = r.data.story_id;
  });

  it('[API-048] POST /api/stories creates a published story with auto Chapter 1', async function () {
    const r = await api.post(
      '/api/stories',
      {
        title: uniqueId('Published'),
        content: 'Opening chapter text created via API.',
        genre_ids: [6],
        status: 'published',
      },
      { headers: authHeaders(readerToken) }
    );
    expect(r.status).to.equal(201);
    createdStoryId = r.data.story_id;
    const ch = await api.get(`/api/stories/${createdStoryId}/chapters`);
    expect(ch.data.chapters).to.have.lengthOf(1);
  });

  it('[API-049] GET /api/user/drafts returns newly created draft', async function () {
    const r = await api.get('/api/user/drafts', { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.drafts.some((d) => d.id === createdDraftId)).to.equal(true);
  });

  it('[API-050] GET /api/user/stories returns newly published story', async function () {
    const r = await api.get('/api/user/stories', { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.stories.some((s) => s.id === createdStoryId)).to.equal(true);
  });

  it('[API-051] PUT /api/stories/:id updates title, description, and genre', async function () {
    const r = await api.put(
      `/api/stories/${createdDraftId}`,
      { title: 'Updated API Draft', description: 'Updated synopsis', content: 'Updated content', genre_ids: [4] },
      { headers: authHeaders(readerToken) }
    );
    expect(r.status).to.equal(200);
    const det = await api.get(`/api/stories/${createdDraftId}`, { headers: authHeaders(readerToken) });
    expect(det.data.story.title).to.equal('Updated API Draft');
    expect(det.data.story.genre).to.equal('Horror');
  });

  it('[API-052] PUT /api/stories/:id rejects non-owner update', async function () {
    const r = await api.put(
      `/api/stories/${createdDraftId}`,
      { title: 'Hijack Attempt', content: 'Nope' },
      { headers: authHeaders(authorToken) }
    );
    expect(r.status).to.equal(404);
  });

  it('[API-053] POST /api/stories/:id/publish publishes draft and creates Chapter 1', async function () {
    const r = await api.post(`/api/stories/${createdDraftId}/publish`, {}, { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    const det = await api.get(`/api/stories/${createdDraftId}`, { headers: authHeaders(readerToken) });
    expect(det.data.story.status).to.equal('published');
    expect(det.data.chapters.length).to.be.greaterThan(0);
  });

  // --- Chapters ---
  it('[API-054] POST /api/stories/:id/chapters adds Chapter 2', async function () {
    const r = await api.post(
      `/api/stories/${createdStoryId}/chapters`,
      { chapter_number: 2, title: 'Chapter Two API', content: 'Second chapter prose.' },
      { headers: authHeaders(readerToken) }
    );
    expect(r.status).to.equal(201);
  });

  it('[API-055] POST /api/stories/:id/chapters updates existing chapter number', async function () {
    const r = await api.post(
      `/api/stories/${createdStoryId}/chapters`,
      { chapter_number: 2, title: 'Chapter Two Revised', content: 'Revised second chapter.' },
      { headers: authHeaders(readerToken) }
    );
    expect(r.status).to.equal(200);
    expect(r.data.message).to.match(/updated/i);
  });

  it('[API-056] GET /api/stories/:id/chapters returns chapters in ascending order', async function () {
    const r = await api.get(`/api/stories/${createdStoryId}/chapters`);
    expect(r.status).to.equal(200);
    const nums = r.data.chapters.map((c) => c.chapter_number);
    expect(nums).to.deep.equal([...nums].sort((a, b) => a - b));
  });

  it('[API-057] GET /api/chapters/:id returns single chapter content', async function () {
    const list = await api.get(`/api/stories/${createdStoryId}/chapters`);
    const cid = list.data.chapters[0].id;
    const r = await api.get(`/api/chapters/${cid}`);
    expect(r.status).to.equal(200);
    expect(r.data.chapter).to.include.keys('id', 'story_id', 'chapter_number', 'title', 'content');
  });

  it('[API-058] GET /api/chapters/:id returns 404 for unknown chapter', async function () {
    const r = await api.get('/api/chapters/999999');
    expect(r.status).to.equal(404);
  });

  // --- Reads & Likes ---
  it('[API-059] POST /api/stories/:id/read increments reads atomically', async function () {
    const before = await api.get(`/api/stories/${createdStoryId}`);
    const r = await api.post(`/api/stories/${createdStoryId}/read`, { chapter_number: 1 }, { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.reads).to.equal(before.data.story.reads + 1);
  });

  it('[API-060] POST /api/stories/:id/read honors increment=false', async function () {
    const before = await api.get(`/api/stories/${createdStoryId}`);
    const r = await api.post(`/api/stories/${createdStoryId}/read`, { increment: false, mark_current: false });
    expect(r.status).to.equal(200);
    expect(r.data.reads).to.equal(before.data.story.reads);
  });

  it('[API-061] POST /api/stories/:id/read returns 404 for nonexistent story', async function () {
    const r = await api.post('/api/stories/999999/read', {});
    expect(r.status).to.equal(404);
  });

  it('[API-062] POST /api/stories/:id/like requires authentication', async function () {
    const r = await api.post(`/api/stories/${createdStoryId}/like`, {});
    expect(r.status).to.equal(401);
  });

  it('[API-063] POST /api/stories/:id/like toggles like ON then OFF', async function () {
    const on = await api.post(`/api/stories/${createdStoryId}/like`, {}, { headers: authHeaders(readerToken) });
    expect(on.status).to.equal(200);
    expect(on.data.liked).to.equal(true);
    const off = await api.post(`/api/stories/${createdStoryId}/like`, {}, { headers: authHeaders(readerToken) });
    expect(off.status).to.equal(200);
    expect(off.data.liked).to.equal(false);
  });

  // --- Library ---
  it('[API-064] POST /api/library saves story with status saved', async function () {
    const r = await api.post('/api/library', { story_id: createdStoryId, status: 'saved', last_chapter: 1 }, { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.status).to.equal('saved');
    createdLibraryId = r.data.library_id;
  });

  it('[API-065] POST /api/library updates status to completed', async function () {
    const r = await api.post('/api/library', { story_id: createdStoryId, status: 'completed', last_chapter: 2 }, { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.status).to.equal('completed');
  });

  it('[API-066] GET /api/library?status=completed returns completed items', async function () {
    const r = await api.get('/api/library?status=completed', { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.items.some((x) => x.story_id === createdStoryId)).to.equal(true);
  });

  it('[API-067] DELETE /api/library/:id removes entry cleanly', async function () {
    const r = await api.delete(`/api/library/${createdLibraryId}`, { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.success).to.equal(true);
  });

  // --- Profile & Uploads ---
  it('[API-068] GET /api/profile returns user profile, genres, and stats', async function () {
    const r = await api.get('/api/profile', { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    expect(r.data.data).to.not.have.property('password');
    expect(r.data.stats).to.include.keys('published_count', 'drafts_count', 'total_reads', 'total_likes', 'library_count');
  });

  it('[API-069] PUT /api/profile updates username/email and syncs story author', async function () {
    const tempEmail = `${uniqueId('prof')}@inkverse.local`;
    const r = await api.put('/api/profile', { username: config.users.reader.username, email: tempEmail }, { headers: authHeaders(readerToken) });
    expect(r.status).to.equal(200);
    // Restore original email
    await api.put('/api/profile', { username: config.users.reader.username, email: config.users.reader.email }, { headers: authHeaders(readerToken) });
  });

  it('[API-070] POST /api/upload/cover uploads valid PNG image', async function () {
    const fd = new FormData();
    fd.append('image', createTinyPngBuffer(), { filename: 'qa_test_cover.png', contentType: 'image/png' });
    fd.append('story_id', String(createdStoryId));
    const r = await api.post('/api/upload/cover', fd, {
      headers: { ...authHeaders(readerToken), ...fd.getHeaders() },
    });
    expect(r.status).to.equal(200);
    expect(r.data.success).to.equal(true);
    uploadedCoverPath = r.data.image_path;
  });

  it('[API-071] Uploaded cover image is retrievable via HTTP GET', async function () {
    const img = await api.get(`/${uploadedCoverPath}`, { responseType: 'arraybuffer' });
    expect(img.status).to.equal(200);
  });

  it('[API-072] POST /api/profile/image uploads valid PNG avatar', async function () {
    const fd = new FormData();
    fd.append('profile_image', createTinyPngBuffer(), { filename: 'qa_test_avatar.png', contentType: 'image/png' });
    const r = await api.post('/api/profile/image', fd, {
      headers: { ...authHeaders(readerToken), ...fd.getHeaders() },
    });
    expect(r.status).to.equal(200);
    expect(r.data.image_url).to.match(/^\/uploads\/profile\//);
  });

  it('[API-073] DELETE /api/stories/:id rejects non-owner deletion', async function () {
    const r = await api.delete(`/api/stories/${createdStoryId}`, { headers: authHeaders(authorToken) });
    expect(r.status).to.equal(404);
  });

  it('[API-074] DELETE /api/stories/:id deletes owner created stories', async function () {
    const r1 = await api.delete(`/api/stories/${createdStoryId}`, { headers: authHeaders(readerToken) });
    const r2 = await api.delete(`/api/stories/${createdDraftId}`, { headers: authHeaders(readerToken) });
    expect(r1.status).to.equal(200);
    expect(r2.status).to.equal(200);
  });

  it('[API-075] GET /api/stories responds within 500ms on local test server', async function () {
    const start = Date.now();
    const r = await api.get('/api/stories?page=1&per_page=12');
    const ms = Date.now() - start;
    expect(r.status).to.equal(200);
    expect(ms).to.be.below(500);
    this.actual = `HTTP 200 in ${ms}ms`;
  });
});
