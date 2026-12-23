# InkVerse Web Application (`web-app`)

React + Vite + TypeScript + Tailwind CSS web frontend connected directly to the existing **XAMPP PHP REST APIs** (`C:\xampp\htdocs\inkverse\inkverse\`) and shared **MySQL/MariaDB database** (`inkverse_db`) used by the InkVerse Android application (`com.example.inkverse`).

## Architecture

```
InkVerse Android App (Retrofit) ──┐
                                  ├──▶ XAMPP PHP REST APIs (/inkverse/inkverse/*.php) ──▶ MySQL/MariaDB (inkverse_db)
InkVerse React + Vite Web App ────┘
```

## Tech Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v3, React Router DOM, Axios, Lucide React
- **Backend (unchanged):** PHP 8.1 (`C:\xampp\htdocs\inkverse\inkverse\`)
- **Database (unchanged):** XAMPP MariaDB/MySQL (`inkverse_db` on `127.0.0.1:3306`)

## Folder Structure
- `src/components/` — Reusable UI primitives (`Button`, `Input`, `Card`, `Dialog`, `Skeleton`, `ToastContainer`) and `StoryCard`
- `src/layouts/` — Responsive `AppLayout` (desktop sidebar + mobile bottom navigation) and `AuthLayout`
- `src/pages/` — `LandingPage`, `LoginPage`, `SignupPage`, `ForgotPasswordPage`, `GenreSelectionPage`, `HomePage`, `SearchPage`, `LibraryPage`, `StoryDetailsPage`, `ReaderPage`, `WritePage`, `NewStoryPage`, `DraftsPage`, `ProfilePage`, `EditProfilePage`, `SubscriptionPage`
- `src/services/` — Modular Axios services (`apiClient`, `authService`, `storyService`, `libraryService`, `writeService`, `profileService`)
- `src/store/` & `src/hooks/` — `AuthContext`, `ToastContext`, `useAuth`, `useToast`, `useDebounce`
- `src/routes/` — `ProtectedRoute`
- `src/types/` & `src/utilities/` — TypeScript interfaces, media URL resolver, and form validators

## Android ↔ Web Feature Mapping
| Android Activity | Web Route | PHP Endpoint(s) |
| --- | --- | --- |
| `MainActivity` | `/` | — |
| `login` | `/login` | `login.php` |
| `signup` | `/signup` | `signup.php` |
| `forgotpassword` | `/forgot-password` | `forgot_password.php` |
| `activity_genre_selection` | `/genres` | `save_user_genres.php` |
| `homepage` | `/home` | `get_homepage.php` |
| `search` | `/search` | `search_books.php` |
| `library` | `/library` | `get_library.php`, `remove_from_library.php` |
| `Bookdetails` | `/story/:id` | `get_story_details.php`, `get_chapters.php`, `save_to_library.php` |
| `ReadActivity` | `/read/:storyId` | `get_chapter_content.php`, `increment_reads.php` |
| `write` / `New_Story` / `drafts` | `/write`, `/write/new`, `/write/drafts` | `save_draft.php`, `get_drafts.php`, `get_draft.php`, `update_draft.php`, `publish_story.php`, `save_chapter.php`, `upload_image.php` |
| `profile` / `Edit_profile` | `/profile`, `/profile/edit` | `profile.php`, `get_user_stories.php`, `update_profile.php`, `update_profile_image.php`, `delete_story.php` |
| `SubscriptionActivity` | `/subscription` | — |

## Environment Variables
Configured in `.env` (see `.env.example`):
- `VITE_API_BASE_URL=/inkverse/inkverse` (proxied in `vite.config.ts` to `http://127.0.0.1:80`)
- `VITE_MEDIA_BASE_URL=`

## Running Locally
1. Ensure **XAMPP Apache** (port 80) and **XAMPP MySQL/MariaDB** (port 3306) are running.
2. Start the React + Vite dev server:
   ```bash
   cd web-app
   npm install
   npm run dev
   ```
3. Production build:
   ```bash
   npm run build
   ```
