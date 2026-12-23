# Inkverse Centralized Testing Framework (`testing/`)

Complete Node.js + JavaScript QA, SDET, Security, Performance, Accessibility & CI/CD testing framework covering **447 unique test cases** for both the **Inkverse Web Application** and **Inkverse Android App (`com.example.inkverse`)**.

## Quick Start
```bash
cd testing
npm run setup            # Install dependencies & run preflight check
npm run verify:coverage  # Verify >= 400 unique test cases and 0 duplicates
npm run seed             # Create isolated synthetic SQLite test DB
npm run test:all         # Execute all 12 suites & generate Excel + HTML + JUnit reports
```

## Individual Suites
- `npm run test:smoke` — Fast API + DB sanity check
- `npm run test:web` — 85 Selenium WebDriver (Chrome headless) POM tests
- `npm run test:android` — 85 Appium UiAutomator2 tests (auto-marks `BLOCKED` if no AVD/device/Appium)
- `npm run test:api` — 75 Axios backend REST API tests
- `npm run test:database` — 30 SQLite schema, FK, constraint, cascade & transaction tests
- `npm run test:integration` — 32 cross-platform sync & Android↔Web contract parity tests
- `npm run test:validation` — 34 boundary, whitespace, Unicode/Tamil & upload validation tests
- `npm run test:auth` — 24 authentication, session & resource ownership tests
- `npm run test:security` — 28 defensive security checks across Web, legacy PHP & Android
- `npm run test:performance` — 16 bounded local Autocannon benchmarks
- `npm run test:accessibility` — 18 responsive viewports (`1920x1080`..`360x800`) + `axe-core` WCAG checks
- `npm run test:reliability` — 12 timeout, malformed JSON, recovery & concurrency tests
- `npm run test:ai` — 8 recommendation & popularity scoring engine tests

## Reports Generated
- **Excel (21 Worksheets):** `reports/excel/MASTER_SOFTWARE_TEST_REPORT.xlsx`
- **HTML Dashboard:** `reports/html/index.html`
- **JUnit XML:** `reports/junit/test-results.xml`
- **JSON Master Results:** `reports/json/master-results.json`
- **Security Findings:** `reports/security/security-findings.json` & `documentation/SECURITY_ASSESSMENT.md`
- **Performance Metrics:** `reports/performance/performance-summary.json`
- **Defect Register:** `documentation/DEFECT_REPORT.md`
- **Web Screenshots:** `reports/screenshots/web/`
- **GitHub Actions Workflows:** `../.github/workflows/`

## Running Android Appium Tests Locally
1. Open Android Studio → **Device Manager** → Create & start an AVD (Android 34/36).
2. Confirm device appears: `adb devices`.
3. Install & start Appium: `npx appium` (with `appium driver install uiautomator2`).
4. Run `npm run test:android`.

## Safety Guarantees
- Always runs against an **isolated synthetic database** (`testing/data/test_inkverse.sqlite`) and local test server (`http://127.0.0.1:3100`).
- Aborts automatically if `TEST_ENV=production` or target URL is non-local.
- Never fabricates Android or security results: missing emulator tests report `BLOCKED`; real security weaknesses report `FAILED` with documented remediation.
