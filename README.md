# InkVerse Full-Stack Frontend Repository

This repository contains both frontend clients for **InkVerse**, sharing the same PHP REST APIs and MySQL database (`inkverse_db`):

- `android/` — InkVerse Android Application (`com.example.inkverse`, Java/XML, Retrofit 2, Glide)
- `web-app/` — InkVerse Web Application (React + Vite + TypeScript + Tailwind CSS, Axios, React Router)

## Running the Web App (`web-app/`)

```bash
cd web-app
cp .env.example .env
npm install
npm run dev
```

## Building the Android App (`android/`)

Open `android/` in Android Studio or run:

```bash
cd android
./gradlew :app:assembleDebug
```
