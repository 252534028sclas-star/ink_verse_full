'use strict';

const { expect } = require('chai');
const { getTestDb, hashPassword, uniqueId } = require('../../utilities/helpers');

describe('Database Testing Suite (Isolated SQLite)', function () {
  let db;

  before(function () {
    db = getTestDb();
  });

  after(function () {
    if (db) db.close();
  });

  it('[DB-001] Database connection opens successfully', function () {
    const row = db.prepare('SELECT 1 AS ok').get();
    expect(row.ok).to.equal(1);
  });

  it('[DB-002] Foreign keys PRAGMA is enabled', function () {
    const row = db.prepare('PRAGMA foreign_keys').get();
    expect(row.foreign_keys).to.equal(1);
  });

  it('[DB-003] All 9 required tables exist', function () {
    const rows = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all();
    const names = rows.map((r) => r.name);
    for (const tbl of ['users', 'sessions', 'genres', 'stories', 'chapters', 'story_genres', 'user_genres', 'library', 'story_likes', 'user_interactions']) {
      expect(names).to.include(tbl);
    }
  });

  it('[DB-004] users table enforces required columns', function () {
    const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
    expect(cols).to.include.members(['id', 'username', 'email', 'password', 'profile_image', 'created_at']);
  });

  it('[DB-005] stories table enforces required columns', function () {
    const cols = db.prepare('PRAGMA table_info(stories)').all().map((c) => c.name);
    expect(cols).to.include.members(['id', 'user_id', 'title', 'subtitle', 'description', 'content', 'author', 'genre', 'cover_image', 'status', 'reads', 'likes']);
  });

  it('[DB-006] chapters table has UNIQUE(story_id, chapter_number)', function () {
    const idx = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='chapters'").get();
    expect(idx.sql).to.match(/UNIQUE\s*\(\s*story_id\s*,\s*chapter_number\s*\)/i);
  });

  it('[DB-007] library status CHECK allows saved, current, completed', function () {
    const row = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='library'").get();
    expect(row.sql).to.include("'saved'").and.include("'current'").and.include("'completed'");
  });

  it('[DB-008] Zero foreign key integrity violations exist', function () {
    const violations = db.prepare('PRAGMA foreign_key_check').all();
    expect(violations).to.have.lengthOf(0);
  });

  it('[DB-009] Seeded genres table contains exactly 8 genres', function () {
    const cnt = db.prepare('SELECT COUNT(*) AS c FROM genres').get().c;
    expect(cnt).to.equal(8);
  });

  it('[DB-010] Seeded synthetic users exist and contain no real emails', function () {
    const rows = db.prepare('SELECT email FROM users').all();
    expect(rows.length).to.be.at.least(3);
    expect(rows.every((r) => r.email.endsWith('@inkverse.local'))).to.equal(true);
  });

  it('[DB-011] Passwords are stored as salted scrypt hashes, never plaintext', function () {
    const rows = db.prepare('SELECT password FROM users').all();
    for (const r of rows) {
      expect(r.password).to.include(':');
      expect(r.password.length).to.be.greaterThan(100);
    }
  });

  it('[DB-012] Duplicate username insert is rejected by UNIQUE constraint', function () {
    expect(() => {
      db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)').run('qa_reader', 'dup@inkverse.local', hashPassword('abc123'));
    }).to.throw(/UNIQUE/i);
  });

  it('[DB-013] Duplicate email insert is rejected by UNIQUE constraint', function () {
    expect(() => {
      db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)').run('unique_u', 'qa_reader@inkverse.local', hashPassword('abc123'));
    }).to.throw(/UNIQUE/i);
  });

  it('[DB-014] Duplicate genre name insert is rejected', function () {
    expect(() => {
      db.prepare('INSERT INTO genres (name) VALUES (?)').run('Fantasy');
    }).to.throw(/UNIQUE/i);
  });

  it('[DB-015] NOT NULL constraint rejects story without title', function () {
    expect(() => {
      db.prepare('INSERT INTO stories (user_id, title, status) VALUES (1, NULL, ?)').run('draft');
    }).to.throw(/NOT NULL/i);
  });

  it('[DB-016] Invalid story status enum value is rejected by CHECK', function () {
    expect(() => {
      db.prepare('INSERT INTO stories (user_id, title, status) VALUES (1, ?, ?)').run('Bad Status', 'archived');
    }).to.throw(/CHECK/i);
  });

  it('[DB-017] Invalid library status enum value is rejected by CHECK', function () {
    expect(() => {
      db.prepare('INSERT INTO library (user_id, story_id, status) VALUES (1, 4, ?)').run('unknown');
    }).to.throw(/CHECK/i);
  });

  it('[DB-018] Foreign key rejects story referencing nonexistent user_id', function () {
    expect(() => {
      db.prepare('INSERT INTO stories (user_id, title, status) VALUES (99999, ?, ?)').run('Orphan', 'draft');
    }).to.throw(/FOREIGN KEY/i);
  });

  it('[DB-019] Foreign key rejects chapter referencing nonexistent story_id', function () {
    expect(() => {
      db.prepare('INSERT INTO chapters (story_id, chapter_number, title, content) VALUES (99999, 1, ?, ?)').run('Ch1', 'Body');
    }).to.throw(/FOREIGN KEY/i);
  });

  it('[DB-020] Default reads and likes initialize to 0', function () {
    const r = db.prepare('INSERT INTO stories (user_id, title) VALUES (1, ?)').run(uniqueId('Defaults'));
    const row = db.prepare('SELECT reads, likes, status FROM stories WHERE id = ?').get(r.lastInsertRowid);
    expect(row.reads).to.equal(0);
    expect(row.likes).to.equal(0);
    expect(row.status).to.equal('draft');
    db.prepare('DELETE FROM stories WHERE id = ?').run(r.lastInsertRowid);
  });

  it('[DB-021] created_at default timestamp populates automatically', function () {
    const r = db.prepare('INSERT INTO stories (user_id, title) VALUES (1, ?)').run(uniqueId('TS'));
    const row = db.prepare('SELECT created_at, updated_at FROM stories WHERE id = ?').get(r.lastInsertRowid);
    expect(row.created_at).to.be.a('string').and.not.empty;
    expect(row.updated_at).to.be.a('string').and.not.empty;
    db.prepare('DELETE FROM stories WHERE id = ?').run(r.lastInsertRowid);
  });

  it('[DB-022] Story CRUD insert, read, update, delete persist accurately', function () {
    const ins = db.prepare('INSERT INTO stories (user_id, title, content) VALUES (1, ?, ?)').run('DB CRUD', 'Initial');
    const id = ins.lastInsertRowid;
    db.prepare('UPDATE stories SET title = ?, reads = 5 WHERE id = ?').run('DB CRUD Updated', id);
    const updated = db.prepare('SELECT title, reads FROM stories WHERE id = ?').get(id);
    expect(updated.title).to.equal('DB CRUD Updated');
    expect(updated.reads).to.equal(5);
    db.prepare('DELETE FROM stories WHERE id = ?').run(id);
    expect(db.prepare('SELECT id FROM stories WHERE id = ?').get(id)).to.be.undefined;
  });

  it('[DB-023] ON DELETE CASCADE removes chapters when story is deleted', function () {
    const s = db.prepare('INSERT INTO stories (user_id, title) VALUES (1, ?)').run('Cascade Story');
    db.prepare('INSERT INTO chapters (story_id, chapter_number, title, content) VALUES (?, 1, ?, ?)').run(s.lastInsertRowid, 'Ch1', 'Body');
    db.prepare('DELETE FROM stories WHERE id = ?').run(s.lastInsertRowid);
    const left = db.prepare('SELECT COUNT(*) AS c FROM chapters WHERE story_id = ?').get(s.lastInsertRowid).c;
    expect(left).to.equal(0);
  });

  it('[DB-024] ON DELETE CASCADE removes library rows when story is deleted', function () {
    const s = db.prepare('INSERT INTO stories (user_id, title) VALUES (1, ?)').run('Cascade Lib');
    db.prepare('INSERT INTO library (user_id, story_id, status) VALUES (1, ?, ?)').run(s.lastInsertRowid, 'saved');
    db.prepare('DELETE FROM stories WHERE id = ?').run(s.lastInsertRowid);
    const left = db.prepare('SELECT COUNT(*) AS c FROM library WHERE story_id = ?').get(s.lastInsertRowid).c;
    expect(left).to.equal(0);
  });

  it('[DB-025] ON DELETE CASCADE removes story_genres when story is deleted', function () {
    const s = db.prepare('INSERT INTO stories (user_id, title) VALUES (1, ?)').run('Cascade SG');
    db.prepare('INSERT INTO story_genres (story_id, genre_id) VALUES (?, 1)').run(s.lastInsertRowid);
    db.prepare('DELETE FROM stories WHERE id = ?').run(s.lastInsertRowid);
    const left = db.prepare('SELECT COUNT(*) AS c FROM story_genres WHERE story_id = ?').get(s.lastInsertRowid).c;
    expect(left).to.equal(0);
  });

  it('[DB-026] Transaction COMMIT persists inserted record', function () {
    const name = uniqueId('tx_commit');
    db.exec('BEGIN');
    db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)').run(name, `${name}@inkverse.local`, hashPassword('pw1234'));
    db.exec('COMMIT');
    const row = db.prepare('SELECT id FROM users WHERE username = ?').get(name);
    expect(row).to.exist;
    db.prepare('DELETE FROM users WHERE id = ?').run(row.id);
  });

  it('[DB-027] Transaction ROLLBACK discards uncommitted changes', function () {
    const name = uniqueId('tx_roll');
    db.exec('BEGIN');
    db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)').run(name, `${name}@inkverse.local`, hashPassword('pw1234'));
    db.exec('ROLLBACK');
    const row = db.prepare('SELECT id FROM users WHERE username = ?').get(name);
    expect(row).to.be.undefined;
  });

  it('[DB-028] Duplicate (user_id, story_id) in library is rejected by UNIQUE constraint', function () {
    expect(() => {
      db.prepare('INSERT INTO library (user_id, story_id, status) VALUES (1, 1, ?)').run('saved');
    }).to.throw(/UNIQUE/i);
  });

  it('[DB-029] Indexes exist for stories(user_id), stories(status), chapters(story_id), library(user_id, status)', function () {
    const idx = db.prepare("SELECT name FROM sqlite_master WHERE type='index'").all().map((r) => r.name);
    expect(idx).to.include.members(['idx_stories_user', 'idx_stories_status', 'idx_chapters_story', 'idx_library_user']);
  });

  it('[DB-030] Unicode Tamil text persists and retrieves losslessly', function () {
    const title = 'தமிழ் கதை — நிழல் ராஜ்யம்';
    const s = db.prepare('INSERT INTO stories (user_id, title, content) VALUES (1, ?, ?)').run(title, 'உள்ளடக்கம் சோதனை');
    const got = db.prepare('SELECT title, content FROM stories WHERE id = ?').get(s.lastInsertRowid);
    expect(got.title).to.equal(title);
    expect(got.content).to.equal('உள்ளடக்கம் சோதனை');
    db.prepare('DELETE FROM stories WHERE id = ?').run(s.lastInsertRowid);
  });
});
