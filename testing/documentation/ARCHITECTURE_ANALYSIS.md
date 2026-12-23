# ARCHITECTURE_ANALYSIS.md — Inkverse Data Flow & Architecture

```text
[Android App (Java/Retrofit)] --(ngrok HTTPS)--> [Legacy PHP API (XAMPP)] --> [MySQL inkverse_db]
                                                       └── Python (recommend.py / top_picks.py)

[Web Browser SPA (JS)] --(HTTP/JSON + Cookie/Bearer)--> [Node.js 22 Server (server.js)] --> [SQLite inkverse.sqlite]
                                                               └── Built-in media (/uploads/covers, /stories, /profile)
```

## Cross-Platform Parity
The Node.js Web application implements full data parity with `inkverse_db` (exact 18 users, 8 genres, 52 stories, 21 deduplicated chapters, 32 story_genres, 10 user_genres, 15 library items including `current`, `saved`, and `completed`), while upgrading security on the web backend (parameterized SQL queries, salted `scrypt` password hashing, HttpOnly SameSite cookies, ownership authorization checks).
