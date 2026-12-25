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

## 2026-12-25 Live buses and feed quality screens (UC-1.1), Claude
Prompt: Desmond wrote "you may deploy subagents and orchestrate their work". Claude gave one subagent the live buses screen, one the feed quality screen, and one a review of the open pull requests. Inputs were CONTRACT.md, the draft wireframes 1 and 4, and the feed job code.
Result: live bus map and list with route filter; admin page with feed status, polls and problem records. The review found 14 issues: 13 fixed in pull requests 5, 6 and 8, one noted as a limit in the feed code.
Refinement: the first version of live buses loaded every trip to find each bus's route, up to 500 reads a visit. The feed job now saves RTE_ID with each position instead. The replay's missing-field case changed from longitude to vehicle ID, because longitude cannot be missing in the real format.

## 2026-12-25 Real feed fixes and home screen, Claude
Prompt: Desmond asked Claude to "inspect if the progress so far would make the website work like waze but for public transport", then chose "Fix F1 bugs and add home screen".
Result: a home screen with alerts, links to every module and the live map.
Refinement: checking the real feed showed two bugs that made-up data had hidden. T815 has a different id in the feed and in the timetable, so its buses were skipped. Speed was already in km/h but was converted again, so 40 km/h showed as 144 km/h.
