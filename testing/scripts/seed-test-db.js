'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { config, assertSafeTestEnvironment } = require('../config/env');
const { hashPassword } = require('../utilities/helpers');

function seedTestDb() {
  assertSafeTestEnvironment();
  // Ensure db.js uses the isolated test SQLite database
  process.env.INKVERSE_DB_PATH = config.testSqlitePath;

  fs.mkdirSync(path.dirname(config.testSqlitePath), { recursive: true });
  for (const suffix of ['', '-wal', '-shm']) {
    const f = `${config.testSqlitePath}${suffix}`;
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }

  // Clear require cache so DB_PATH picks up INKVERSE_DB_PATH
  delete require.cache[require.resolve('../../db')];
  const { createDatabase } = require('../../db');
  const db = createDatabase();

  const genres = ['Fantasy', 'Romance', 'Mystery', 'Horror', 'Sci-Fi', 'Thriller', 'Adventure', 'Drama'];
  const insGenre = db.prepare('INSERT INTO genres (id, name) VALUES (?, ?)');
  genres.forEach((g, idx) => insGenre.run(idx + 1, g));

  const insUser = db.prepare(
    'INSERT INTO users (id, username, email, password, profile_image) VALUES (?, ?, ?, ?, ?)'
  );
  // Synthetic QA accounts only — zero real customer/production data
  insUser.run(1, config.users.reader.username, config.users.reader.email, hashPassword(config.users.reader.password), null);
  insUser.run(2, config.users.author.username, config.users.author.email, hashPassword(config.users.author.password), null);
  insUser.run(3, 'qa_third', 'qa_third@inkverse.local', hashPassword('QaThird@2026!'), null);

  const insStory = db.prepare(`
    INSERT INTO stories (id, user_id, title, subtitle, description, content, author, genre, cover_image, status, reads, likes, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))
  `);
  const insCh = db.prepare('INSERT INTO chapters (story_id, chapter_number, title, content) VALUES (?, ?, ?, ?)');
  const insSG = db.prepare('INSERT INTO story_genres (story_id, genre_id) VALUES (?, ?)');

  const catalog = [
    ['Synthetic Shadow Realm', 'A cursed throne', 'Fantasy', 1, 200, 80, 'published', 2, 'default_cover3.png'],
    ['Moonlight QA Romance', 'Love under stars', 'Romance', 2, 160, 62, 'published', 2, 'default_cover4.png'],
    ['The Last Test Mystery', 'Truth beneath logs', 'Mystery', 3, 145, 55, 'published', 2, 'default_cover5.png'],
    ['Dark Whispers Suite', 'Echoes after midnight', 'Horror', 4, 130, 50, 'published', 2, 'default_cover6.png'],
    ['Stars Beyond Sandbox', 'Deep space voyage', 'Sci-Fi', 5, 118, 42, 'published', 2, 'default_cover7.jpg'],
    ['Edge of Timeout', 'No escape from latency', 'Thriller', 6, 175, 70, 'published', 2, 'default_cover8.jpg'],
    ['The Lost Fixture', 'Beyond the schema', 'Adventure', 7, 92, 30, 'published', 2, 'default_cover9.jpg'],
    ['Broken Strings Story', 'Resilience in code', 'Drama', 8, 84, 28, 'published', 2, 'default_cover10.jpg'],
    ['Crimson Trace', 'Follow the evidence', 'Thriller', 6, 124, 48, 'published', 1, 'default_cover18.jpg'],
    ['Realm of Ice Tests', 'Frozen assertions', 'Fantasy', 1, 108, 39, 'published', 1, 'default_cover19.jpg'],
    ['Midnight Assertion', 'Secrets revealed', 'Romance', 2, 95, 33, 'published', 1, 'default_cover20.jpg'],
    ['Quantum Mock', 'Reality bends', 'Sci-Fi', 5, 112, 41, 'published', 1, 'default_cover21.jpg'],
    ['The Final Doorway', 'One choice remains', 'Thriller', 6, 140, 58, 'published', 1, 'default_cover22.jpg'],
    ['Tamil Tale இருள்', 'சோதனைக் கதை', 'Drama', 8, 70, 22, 'published', 1, 'default_cover17.jpg'],
    ['QA Author Published One', 'Owned by qa_author', 'Sci-Fi', 5, 45, 15, 'published', 1, 'default_cover14.jpg'],
    ['QA Author Draft One', 'Private draft fixture', 'Mystery', 3, 0, 0, 'draft', 2, 'default_cover15.jpg'],
    ['QA Reader Draft One', 'Private reader draft', 'Fantasy', 1, 0, 0, 'draft', 1, 'default_cover16.jpg'],
  ];

  catalog.forEach((row, i) => {
    const [title, subtitle, genre, gid, reads, likes, status, ownerId, coverFile] = row;
    const sid = i + 1;
    const author = ownerId === 1 ? config.users.reader.username : ownerId === 2 ? config.users.author.username : 'qa_third';
    const content = `Paragraph one for ${title}. Synthetic prose crafted for automated full-stack QA verification.\n\nParagraph two validates multi-paragraph rendering inside the Inkverse reader room.`;
    const offset = `-${(catalog.length - i) * 2} days`;
    insStory.run(sid, ownerId, title, subtitle, `Synopsis for ${title}`, content, author, genre, `uploads/covers/${coverFile}`, status, reads, likes, offset, offset);
    insSG.run(sid, gid);
    insCh.run(sid, 1, `${title} - Chapter 1`, content);
    if (status === 'published' && i < 6) {
      insCh.run(sid, 2, `${title} - Chapter 2`, `Chapter two continuation for ${title}.\n\nClosing scene paragraph for pagination and navigation verification.`);
    }
  });

  // User genre preferences
  const insUG = db.prepare('INSERT INTO user_genres (user_id, genre_id) VALUES (?, ?)');
  insUG.run(1, 1); // Fantasy
  insUG.run(1, 6); // Thriller
  insUG.run(1, 3); // Mystery
  insUG.run(2, 5); // Sci-Fi
  insUG.run(2, 4); // Horror

  // Library fixtures: current, saved, completed
  const insLib = db.prepare(
    'INSERT INTO library (user_id, story_id, status, last_chapter) VALUES (?, ?, ?, ?)'
  );
  insLib.run(1, 1, 'current', 1);
  insLib.run(1, 2, 'saved', 1);
  insLib.run(1, 3, 'completed', 2);
  insLib.run(2, 6, 'current', 1);

  db.close();
  console.log(`Seeded isolated test database: ${config.testSqlitePath} (3 synthetic users, 8 genres, ${catalog.length} stories)`);
}

if (require.main === module) {
  seedTestDb();
}

module.exports = { seedTestDb };
