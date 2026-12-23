# API_INVENTORY.md — Inkverse Endpoints Inventory

| Method | Web Node API | Legacy PHP Equivalent | Auth | Purpose |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | — | No | Liveness check |
| POST | `/api/auth/signup` | `signup.php` | No | Register user |
| POST | `/api/auth/login` | `login.php` | No | Authenticate user |
| POST | `/api/auth/logout` | — | Optional | Invalidate session |
| GET | `/api/auth/me` | — | Optional | Current session info |
| POST | `/api/auth/forgot-password` | `forgot_password.php` | No | Reset password |
| GET | `/api/genres` | — | No | List 8 genres |
| GET/POST | `/api/user/genres` | `save_user_genres.php` | Yes | Get/Save max 4 genres |
| GET | `/api/covers` | — | No | 47 built-in covers |
| GET | `/api/homepage` | `get_homepage.php` | Optional | Composite home shelves |
| GET | `/api/top-picks` | `get_top_picks.php` | No | Popularity ranked picks |
| GET | `/api/recommendations` | `get_recommendations.php` | Optional | Genre-filtered recommendations |
| GET | `/api/continue-reading` | `get_continue_reading.php` | Optional | Current reading list |
| GET | `/api/stories` | `get_all_stories.php` | No | Paginated stories |
| GET | `/api/stories/search` | `search_books.php` | No | Search/filter/sort |
| POST | `/api/stories` | `create_story.php` / `save_draft.php` | Yes | Create story/draft |
| GET/PUT/DELETE | `/api/stories/:id` | `get_story_details.php` / `update_story.php` / `delete_story.php` | Read=Opt, Write=Owner | Story CRUD |
| POST | `/api/stories/:id/publish` | `publish_story.php` | Owner | Publish draft |
| POST | `/api/stories/:id/read` | `increment_reads.php` | Optional | Increment reads & log |
| POST | `/api/stories/:id/like` | — | Yes | Toggle like |
| GET/POST | `/api/stories/:id/chapters` | `get_chapters.php` / `save_chapter.php` | Read=Opt, Write=Owner | List/upsert chapters |
| GET | `/api/chapters/:id` | `get_chapter_content.php` | No | Single chapter |
| GET/POST/DELETE | `/api/library` / `/:id` | `get_library.php` / `save_to_library.php` / `remove_from_library.php` | Yes | Library CRUD (`current`/`saved`/`completed`) |
| GET | `/api/user/stories` | `get_user_stories.php` | Yes | Owner published stories |
| GET | `/api/user/drafts` | `get_drafts.php` | Yes | Owner drafts |
| GET/PUT | `/api/profile` | `profile.php` / `update_profile.php` | Yes | Profile & stats |
| POST | `/api/profile/image` | `update_profile_image.php` | Yes | Upload avatar (<=5MB) |
| POST | `/api/upload/cover` | `upload_image.php` | Yes | Upload cover (<=5MB) |
