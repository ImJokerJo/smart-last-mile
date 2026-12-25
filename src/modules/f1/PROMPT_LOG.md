# Prompt log: f1

See docs/AI-GUIDE.md for the template.

## 2026-12-25 Timetable screens (UC-1.2), Claude
Prompt: Desmond asked Claude what it could do alone for two hours, and Claude proposed "F1 timetable screens (UC-1.2) working on sample data". There was no detailed prompt; the inputs were CONTRACT.md, the Part 2 ERDs and the draft wireframes.
Result: view, add, edit and delete stop times, edit history, CSV export, admin-only editing.
Refinement: none yet. Desmond to review and record changes here.

## 2026-12-25 Live feed job with replay (UC-1.1), Claude
Prompt: same session; Claude proposed "F1 feed job with replay mode, tested on saved sample data only". Inputs were the Part 2 UC-1.1 steps, FR1.1-FR1.11 and the data.gov.my API documentation.
Result: a job that polls every 30 s, checks records, logs completeness and outages, plus a made-up feed that walks through Alt 1.1, Alt 2.1, E1 and E2. Not yet run against the real feed.
Refinement: the API documentation allows 4 requests a minute, so two feeds every 30 s is the maximum. Retries were left out for that reason.
