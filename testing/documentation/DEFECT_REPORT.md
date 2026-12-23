# DEFECT_REPORT.md — Inkverse Full-Stack QA

Generated: 2026-12-22T04:13:33.965Z
Total Open Defects (from failed tests): **1**

| Defect ID | Test ID | Title | Platform | Severity | Source | Actual |
| --- | --- | --- | --- | --- | --- | --- |
| DEF-AND-035 | AND-035 | Render startPremiumButton and return via backButton | Android (Appium / UiAutomator2) | Medium | tests\android\android.test.js | backButton overlaps status bar and did not return to homepage (current activity: .SubscriptionActivity): expected '.SubscriptionActivity' to |

Note: Security audit failures represent real confirmed defensive findings in the Web server, legacy PHP backend, or Android app manifest/codebase. Application business logic was intentionally preserved without hiding defects.
