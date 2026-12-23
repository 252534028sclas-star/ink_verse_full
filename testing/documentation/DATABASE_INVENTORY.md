# DATABASE_INVENTORY.md — Schema & Relationships

| Table | Purpose | Key Constraints |
| --- | --- | --- |
| `users` | Account records | `PK(id)`, `UNIQUE(username)`, `UNIQUE(email)` |
| `sessions` | Web auth tokens | `PK(token)`, `FK(user_id -> users.id CASCADE)` |
| `genres` | Master genre lookup (8 rows) | `PK(id)`, `UNIQUE(name)` |
| `stories` | Published stories & private drafts | `PK(id)`, `FK(user_id -> users.id CASCADE)`, `CHECK(status IN ('draft','published'))` |
| `chapters` | Ordered story chapters | `PK(id)`, `UNIQUE(story_id, chapter_number)`, `FK(story_id -> stories.id CASCADE)` |
| `story_genres` | Story-to-genre M:N | `PK(story_id, genre_id)` |
| `user_genres` | User preferences (max 4) | `PK(user_id, genre_id)` |
| `library` | User reading shelf | `PK(id)`, `UNIQUE(user_id, story_id)`, `CHECK(status IN ('saved','current','completed'))` |
| `story_likes` | User likes toggle M:N | `PK(user_id, story_id)` |
| `user_interactions` | Click/read/time telemetry for ML | `PK(id)`, `FK(story_id -> stories.id CASCADE)` |
