# REQUIREMENTS_TRACEABILITY.md — Inkverse RTM

| Req ID | Requirement / Module | Web Tests | Android Tests | API / DB / INT Tests | Non-Functional |
| --- | --- | --- | --- | --- | --- |
| REQ-01 | User Auth (Signup, Login, Reset, Logout) | WEB-033..044 | AND-011..028 | API-001..005, AUTH-001..024, INT-001..002, INT-018 | SEC-001,003,006,012,013,020,021 |
| REQ-02 | Genre Preferences (Max 4 rule) | WEB-079..081 | AND-029..032 | API-006..014, VAL-028..029, INT-003..004 | SEC-023 |
| REQ-03 | Home Shelves, Top Picks & Recommendations | WEB-001..013,043 | AND-036..046 | API-017..027, INT-014, INT-016 | AI-001..008, PERF-005..008 |
| REQ-04 | Search, Genre Filter, Sort & Pagination | WEB-016,021..032 | AND-047..052 | API-028..041, VAL-030..031 | PERF-009..012, SEC-015,017 |
| REQ-05 | Story Details, Chapters & Reader | WEB-045..058 | AND-059..068 | API-042..063, DB-006, INT-007..011 | PERF-013, REL-007,010 |
| REQ-06 | Library (`current` / `saved` / `completed`) | WEB-059..064 | AND-053..058 | API-064..067, DB-007,017,028, INT-012 | REL-006 |
| REQ-07 | Writer Studio (Drafts, Publish, Edit, Delete) | WEB-065..077 | AND-069..076 | API-046..056,073..074, VAL-015..024, INT-005..006,017 | SEC-008 |
| REQ-08 | Cover & Avatar Image Uploads (5MB/MIME) | WEB-068..069 | AND-075,081 | API-015..016,070..072, VAL-032..034 | SEC-005, PERF-004,015 |
| REQ-09 | Profile Editing & Stats Sync | WEB-078,082..083 | AND-077..082 | API-068..069, AUTH-024, INT-013,015 | SEC-007 |
| REQ-10 | Security, Responsive, Accessibility & Recovery | WEB-019..020,084..085 | AND-083..085 | DB-001..030 | SEC-001..028, ACC-001..018, PERF-001..016, REL-001..012 |
