# PROJECT_ANALYSIS.md — Inkverse Full-Stack Workspace Analysis

## 1. Workspace Structure
- **Web Application:** `C:\Users\charu\.gemini\antigravity\scratch\inkverse-web` (Node.js 22 built-in HTTP + `node:sqlite`, responsive SPA in `public/index.html`, `public/styles.css`, `public/app.js`)
- **Android Application:** `C:\Users\charu\AndroidStudioProjects\inkverse` (Java 17, XML Views, Retrofit 2 + Gson + OkHttp logging + Glide, `compileSdk=36`, `minSdk=24`, `targetSdk=36`)
- **Legacy PHP Backend:** `C:\xampp\htdocs\inkverse\inkverse\` (PHP 8.x + MySQL `inkverse_db` + Python recommendation scripts)
- **Centralized QA Framework:** `C:\Users\charu\.gemini\antigravity\scratch\inkverse-web\testing\`

## 2. Android Application Metadata
- **Package Name (`applicationId`):** `com.example.inkverse`
- **Main Launcher Activity:** `.MainActivity` (`exported="true"`)
- **Debug APK Output:** `app/build/outputs/apk/debug/app-debug.apk` (present)
- **Permissions:** `INTERNET`, `READ_EXTERNAL_STORAGE`, `WRITE_EXTERNAL_STORAGE`, `ACCESS_MEDIA_LOCATION`
- **19 Registered Activities:** `MainActivity`, `login`, `signup`, `forgot_password`, `activity_genre_selection`, `homepage`, `search`, `library`, `Bookdetails`, `ReadActivity`, `write`, `New_Story`, `Edit_story`, `My_drafts`, `drafts`, `profile`, `Edit_profile`, `SubscriptionActivity`

## 3. Web Application Routes (Hash SPA)
- `#/` — Home (Hero Spotlight, Continue Reading, Top Picks, Recommended, Latest Published paginated)
- `#/discover` — Real-time Search, Genre Filter (8 genres), Sorting (Popular/Newest/Most Liked/Most Read)
- `#/story/:id` — Story Details, Reads/Likes/Score, Save/Remove Library, Chapters List, Owner Actions
- `#/read/:storyId/:chapterNum` — Distraction-free Reader (Obsidian/Parchment/Paper, Serif/Sans, A-/A+, Progress Bar)
- `#/library` — Personal Library (`Currently Reading`, `Saved for Later`, `Completed`, `All`)
- `#/write`, `#/write?edit=:id`, `#/write/chapters/:id` — Writer Studio (Drafts, Publish, Cover Gallery 47 covers, Upload, Chapters)
- `#/profile` — Profile, Stats, Edit Username/Email, Avatar Upload, Favorite Genres (max 4), Logout
- `#/login`, `#/signup`, `#/forgot-password` — Authentication Flows

## 4. User Roles & Authentication
- **Standard Registered User** (read, like, save library, manage own stories/drafts/chapters, edit own profile)
- **Guest User** (browse public stories, search, read public chapters; redirected to login for protected routes)
- **Web Auth:** Salted `scrypt` password hashing + random 256-bit Bearer/HttpOnly SameSite=Lax SQLite sessions
- **Android / Legacy PHP Auth:** Username/password POST to `login.php` (plaintext in legacy PHP; flagged in `SECURITY_ASSESSMENT.md`)

## 5. Git Repositories & Workflows
- Neither `inkverse-web` nor `C:\Users\charu\AndroidStudioProjects\inkverse` had an existing `.git` repository or `.github/workflows`.
- 9 GitHub Actions workflows were authored in `inkverse-web/.github/workflows/`.
