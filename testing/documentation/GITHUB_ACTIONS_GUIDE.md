# GITHUB_ACTIONS_GUIDE.md — CI/CD Workflows Reference

All 9 GitHub Actions workflows live inside `inkverse-web/.github/workflows/`:

1. `smoke-tests.yml` — Runs fast API + DB smoke checks on push/PR.
2. `web-selenium-tests.yml` — Installs Chrome, runs Selenium Web (85) + Responsive/axe-core (18), uploads screenshots & JSON.
3. `android-appium-tests.yml` — Manual/weekly macOS runner with Android emulator + Appium UiAutomator2 for `com.example.inkverse`.
4. `backend-api-tests.yml` — Verifies >= 400 unique test count and runs API, DB, Validation, Auth, Integration, Reliability & AI suites.
5. `database-integration-tests.yml` — Runs DB integrity + cross-platform integration suites.
6. `security-assessment.yml` — Runs `npm audit` and defensive security checks, uploading sanitized reports.
7. `performance-tests.yml` — Controlled manual/scheduled bounded Autocannon local benchmarks.
8. `full-regression-tests.yml` — Scheduled/manual full run generating Excel, HTML, JUnit & Markdown reports.
9. `consolidated-report.yml` — Rebuilds reports from stored artifacts.

## Security & Safety
- All workflows use `permissions: contents: read` (least privilege).
- No production deployment steps or hardcoded secrets.
- Artifact uploads use `if: always()` so reports are preserved even when tests fail.
