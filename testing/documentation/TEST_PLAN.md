# TEST_PLAN.md — Inkverse Full-Stack Testing Plan

## Objective
Validate functional correctness, data integrity, cross-platform API parity, input boundaries, authentication/authorization, defensive security posture, bounded performance, responsive/accessibility compliance, and reliability across **Inkverse Web** and **Inkverse Android (`com.example.inkverse`)**.

## Scope & Distribution (447 Unique Test Cases)
| Category | Prefix | Planned | Min Required | Tooling |
| --- | --- | ---: | ---: | --- |
| Web Functional | `WEB` | 85 | 80 | Selenium WebDriver 4 + Chrome Headless (POM) |
| Android Functional | `AND` | 85 | 80 | Appium + UiAutomator2 + WebdriverIO 9 |
| Backend API | `API` | 75 | 70 | Axios + Mocha + Chai |
| Database | `DB` | 30 | 25 | Node 22 `node:sqlite` (isolated test DB) |
| Integration | `INT` | 32 | 30 | API + DB + Android `ApiService.java` parity |
| Validation & Boundary | `VAL` | 34 | 30 | Boundary, Unicode/Tamil, MIME/5MB |
| Auth & Authorization | `AUTH` | 24 | 20 | Session, ownership, reset, logout |
| Defensive Security | `SEC` | 28 | 25 | Static source/config review + functional probes |
| Performance & Load | `PERF` | 16 | 15 | Autocannon bounded local runs |
| Responsive & Accessibility | `ACC` | 18 | 15 | 6 viewports + `axe-core` WCAG 2.0/2.1 A/AA |
| Reliability & Recovery | `REL` | 12 | 10 | Timeouts, malformed JSON, concurrency |
| Recommendation / ML | `AI` | 8 | 0 | Personalized ranking & fallback checks |
| **Total** | | **447** | **400** | |

## Environment Isolation
- Dedicated local port: `http://127.0.0.1:3100`
- Dedicated SQLite database: `testing/data/test_inkverse.sqlite`
- Synthetic accounts only: `qa_reader@inkverse.local`, `qa_author@inkverse.local`, `qa_third@inkverse.local`
- Automatic abort if target URL is non-local or `TEST_ENV=production`.
