# CONTRACT.md: who writes and who reads which data

Mirrors the Group 8 Level 0 DFD (Part 2). Each data store becomes one or more Firestore collections, prefixed by the module that **writes** it. A module may read another module's collection only if listed here. Subgroups: fill in your collections and fields, then the integrator merges.

| DFD store | Collection(s) | Writer | Readers | Key (document id) |
|---|---|---|---|---|
| D1 Vehicle Positions | `f1_vehiclePositions` | F1 (ingest job) | F2, F3 | `VEH_ID_VP_FeedTimestamp` |
| D2 Timetables | `f1_routes`, `f1_trips` (+ `stopTimes` sub-collection), `f1_timetableEdits` | F1 (admin) | F2, F3 | `RTE_ID`; `TRP_ID`; `ST_Sequence`; `TRP_ID_ADM_ID_TE_EditedAt` |
| D8 Feed Ingestion Log | `f1_feedPolls` (+ `ingestionIssues`) | F1 (ingest job) | F1 admin | `FP_ID`; `II_Seq` |
| D3 Service Reports | `f1_serviceReports` | F1 (Xinyi: commuter reports, dispatcher check-ins) | F2 | TBC by 8a |
| D7 Trip Logs | `f1_tripLogs` | F1 (Xinyi) | F4 | TBC by 8a |
| D4 Service Status | `f2_serviceStatus` | F2 | F3, F4, F5 | TBC by 8b |
| D5 Disruption Records | `f3_disruptions` | F3 | F4, F5 | TBC by 8c |
| D6 Campus Connections | `f4_campusConnections` | F4 | F4 | TBC by 8d |
| (alerts sent) | `f5_alerts` | F5 | F5, admin | TBC by 8e |

Shared: `users/{uid}` = `{ email, role }`, written by the shell (auth.jsx).

Rule: change a collection's fields only after telling its readers.
