# CONTRACT.md: who writes and who reads which data

Mirrors the Group 8 Level 0 DFD (Part 2). Each data store becomes one or more Firestore collections, prefixed by the module that **writes** it. A module may read another module's collection only if listed here.

## Rules
1. **The writer owns the schema.** Readers use the writer's field names. Change a field only after telling its readers.
2. **Shared identifiers have one name everywhere** (they come from F1's D2): `RTE_ID` route, `TRP_ID` trip, `ST_Sequence` stop order within a trip, `STP_ID` stop (same value as `ST_StopID` in `stopTimes`), `VEH_ID` vehicle.
3. **A person's ID is the Firebase `uid`.** Role lives only in `users/{uid}`; do not store a second copy.
4. **D1-D8 are the group's stores.** D9 and above are local to one module, so write them as F2-D9, F3-D9 and so on. Nobody renumbers their Part 2 report.
5. **Processing (F2 validation, F3 detection, F4 fallback statistics, F5 alerts) runs in the browser on an admin's open page**: automatically when new data arrives, plus a "Run now" button. So its output is written by `admin`. Keep only one admin page processing at a time, build document ids from the input (never random), and show "last updated" so stale results are visible.
6. **Rules and settings are edited by `admin`.** Bus Operator and Shuttle Dispatcher both map to the `dispatcher` role.
7. **The free plan is shared: 20,000 writes and 50,000 reads a day for the whole team.** The live feed runs only for tests and demos. Overwrite current records instead of adding new ones, and put `where` and `limit` on every listener.
8. **Where this file and AGENTS.md differ, this file wins.** Logs and audit trails (`f1_feedPolls`, `f1_timetableEdits`, `f2_conflictResolutions`, `f2_validationCycles`, `f2_qualityReports`, `f3_detectionCycles`, `f5_alertDispatchLogs`) are exempt from "update/delete".

`+` marks a field or change added to what the subgroup sent, usually because another module needs it. Timestamps are Firestore timestamps. In a report, an admin sets Disposition, Reason, Freshness and any Verification other than `unverified`; the reporter cannot. `Source_Type` in a report is `commuter`, `dispatcher` or `official`, and must match the role of the person filing it; `Verification` starts as `unverified`.

## Collections

### F1 (8a)
| Store | Collection | Fields | Document id | Written by | Read by |
|---|---|---|---|---|---|
| D1 Vehicle Positions | `f1_vehiclePositions` | VEH_ID, VP_FeedTimestamp, FP_ID, TRP_ID, RTE_ID+, VP_Latitude, VP_Longitude, VP_Bearing, VP_Speed, VP_ReceivedAt, VP_SourceLabel, VP_MatchStatus | `VEH_ID_VP_FeedTimestamp` | ingest job | F2 |
| D2 Timetables | `f1_routes` | RTE_ID, OPR_ID, RTE_ShortName, RTE_LongName, RTE_IsMonitored | `RTE_ID` | admin | all modules |
| D2 | `f1_trips` | TRP_ID, RTE_ID, TRP_ServiceID, TRP_DirectionID, TRP_Headsign, TRP_HeadwayMin+ | `TRP_ID` | admin | all modules |
| D2 | `f1_trips/{TRP_ID}/stopTimes` | TRP_ID, ST_Sequence, ST_StopID, ST_StopName, ST_StopLat, ST_StopLon, ST_ArrivalTime, ST_DepartureTime | `ST_Sequence` | admin | all modules |
| D2 | `f1_timetableEdits` | TRP_ID, ST_Sequence+, ADM_ID, TE_EditedAt, TE_FieldChanged, TE_OldValue, TE_NewValue | `TRP_ID_ADM_ID_TE_EditedAt` | admin | F1 admin |
| D8 Feed Ingestion Log | `f1_feedPolls` (+ `ingestionIssues`) | FP_ID, FP_FeedCategory, FP_StartedAt, FP_HeaderTimestamp, FP_RecordsReceived, FP_RecordsAccepted, FP_RecordsRejected, FP_CompletenessPct, FP_Status (`ok`, `low completeness`, `outage`); issues: FP_ID, II_Seq, II_VehicleRef, II_IssueType, II_MissingFields, II_LoggedAt | `FP_ID`; `II_Seq` | ingest job | F1 admin |
| D3 Service Reports | `f1_serviceReports` | Report_ID, Reporter_ID, RTE_ID+, STP_ID+, TRP_ID+, Raw_Reference, Location, Problem_Type, Observed_At, Received_At, Disposition, Reason, Freshness, Verification, Comment, Event_Status, Event_At, Delay_Band, Event_Reason, Source_Type | `Report_ID` | commuter, dispatcher | F2, F3 (UC-3.2); own reports for the reporter |
| D7 Trip Logs | `f1_tripLogs` | Log_ID, Commuter_ID, Start_Time, End_Time, Origin_Zone, Destination_Zone, Mode, Consent_Status, Notice_Version, Consent_Time, Received_At, Retain_Until | `Log_ID` | commuter (own) | the same commuter only, in F1 and F4 |
| D7 | `f1_tripLogs/{Log_ID}/points`+ | Log_ID, Commuter_ID+, Sequence_No, Latitude, Longitude, Recorded_At | `Sequence_No` | commuter (own) | the same commuter only, in F1 and F4 |

`VP_Speed` is in km/h, as the bus feed sends it (real feed checked 25 Dec).

`TRP_HeadwayMin` is the planned number of minutes between buses, for a trip with no fixed times. It is `null` for a trip with fixed times. T789 has no fixed times in the official timetable, only a bus about every 15 minutes. For such a trip, use `stopTimes` for the stop order and the travel time between stops, not as clock times.

### F2 (8b)
| Store | Collection | Fields | Document id | Written by | Read by |
|---|---|---|---|---|---|
| D4 Validated Service Status | `f2_validatedServiceStatuses` | Status_ID, Service_Key, RTE_ID+, TRP_ID+, VEH_ID+, Last_Stop_Seq+, Observed_At+, Status_Label, Selected_Source_Type, Confidence_Band, Effective_At, Published_At, Resolution_ID | `Status_ID` = `TRP_ID_VEH_ID_yyyymmdd`+ (one current record per bus on a trip, overwritten) | admin (UC-2.2) | F3, F4, F5 |
| F2-D9 | `f2_conflictResolutions` | Resolution_ID, Service_Key, Conflict_Type, Outcome_Label, Decision_Basis, Confidence_Band, Resolved_At, Audit_Sample_Flag | `Resolution_ID` | admin (UC-2.2) | F2 |
| F2-D9 | `f2_conflictEvidences` | Resolution_ID, Evidence_No, VEH_ID+, Position_Timestamp, Report_ID, TRP_ID+, Rule_ID, Observed_Value, Observed_At, Evidence_Weight, Freshness_Flag | `Resolution_ID_Evidence_No` | admin (UC-2.2) | F2 |
| F2-D10 | `f2_sourceTrustRules` | Rule_ID, Source_Type, Priority_Rank, Reliability_Weight, Freshness_Window, Effective_From, Effective_To, Rule_Status | `Rule_ID` | admin | F2 |
| F2-D11+ | `f2_validationCycles` | Cycle_ID, Checked_At | `Cycle_ID` = start time, `yyyymmdd_HHmmss`+ | admin (UC-2.1) | F2 |
| F2-D11+ | `f2_qualityFindings` | Finding_ID, Service_ID, Cycle_ID, Provisional_Label, Source_Reference, Age_Seconds, Reason_Code, Movement_Result | `Finding_ID` = `Service_ID`+ (one current finding per bus on a trip, overwritten) | admin (UC-2.1) | F2 (UC-2.2) |
| F2-D11+ | `f2_qualityReports` | Quality_Report_ID+, Cycle_ID, Admin_ID, Present_Count, Applicable_Count, Rejected_Count, Failure_Reason, Affected_Service | `Quality_Report_ID` = `Cycle_ID`+ (one per cycle) | admin (UC-2.1) | F2 admin |

F2-D11 holds the UC-2.1 results. They were flows, not a store, in Gefei's Part 2 DFD, so the report must state this as a design change. `Service_ID` holds the same value as `Service_Key`. `Provisional_Label` is `Live`, `Scheduled` or `Unavailable`. Gefei's Report_ID is `Quality_Report_ID` here, because `Report_ID` already means a service report (D3).

`Service_Key` = `TRP_ID_VEH_ID_yyyymmdd`, the same value as `Status_ID`. The bus is in the key because a trip with no fixed times can have several buses on the same `TRP_ID` at once. Use `NONE` for VEH_ID when no bus is seen, and delete that record when one appears. The date is the Malaysia date on which the trip starts, so a trip that runs past midnight keeps one key.

`Status_Label` says how well the sources agree, not whether the bus is late: `consistent` (several sources agree), `single-source` (only one valid source), `resolved` (a conflict was settled by source reliability and evidence) or `unresolved` (not enough evidence).

The bus feed has no stop sequence (real feed checked once, 25 Dec), so F2 works out `Last_Stop_Seq` from the bus position and the trip's `stopTimes`. `TRP_ID` is always filled, because it is part of the id. Any other `+` field F2 cannot fill reliably is `null`, so readers must handle `null`. F3 skips that bus when `Last_Stop_Seq` is `null`.

### F3 (8c)
| Store | Collection | Fields | Document id | Written by | Read by |
|---|---|---|---|---|---|
| D5 Disruption Records | `f3_disruptions` | DIS_ID, RTE_ID, STP_ID, DT_ID, DIS_Severity+, DIS_Source, DIS_Status, DIS_CurrentDelayMin, DIS_EstDurationMin, DIS_FirstBreachAt, DIS_DetectedAt, DIS_LastUpdatedAt, DIS_ClearedAt | `DIS_ID` = `RTE_ID_STP_ID_DT_ID_yyyymmdd`+ (`ALL` when no single stop; Malaysia date) | admin (UC-3.1, UC-3.2, 3.3) | F4, F5 |
| D5 | `f3_disruptionTypes` | DT_ID, DT_Name, DT_Description | `DT_ID` | admin | F4, F5 |
| F3-D9 | `f3_externalEvents` | EVT_ID, EVT_Source, EVT_Type, EVT_Description, EVT_StartAt, EVT_EndAt, EVT_Severity | `EVT_ID` | admin | F3 |
| F3-D9 | `f3_eventRouteImpacts` | EVT_ID, RTE_ID, ERI_DelayThresholdMin, ERI_GapFactor, ERI_AdvanceNotice | `EVT_ID_RTE_ID` | admin | F3 |
| F3-D10 | `f3_detectionCycles` | DC_ID, DC_StartedAt, DC_InputAgeSec, DC_Status, DC_TripsChecked, DC_UnmatchedTrips | `DC_ID` | admin (UC-3.1) | F3 |
| F3-D10 | `f3_deviationObservations` | DC_ID, TRP_ID, VEH_ID+, DO_LastStopSeq, DO_DelayMin, DO_HeadwayGapMin, DO_DeviationType, DO_ThresholdMin, DO_BreachFlag | `DC_ID_TRP_ID_VEH_ID`+ | admin (UC-3.1) | F3 |
| F3-D11 | `f3_confirmationRules` | RUL_ID, RUL_MinReporters, RUL_WindowMinutes, RUL_DefaultDurationMin | `RUL_ID` | admin | F3 |
| F3-D11 | `f3_reportClusters` | CLU_ID, RUL_ID, RTE_ID, STP_ID, CLU_WindowStart, CLU_ReporterCount, CLU_NoticeFlag, CLU_Status | `CLU_ID` | admin (UC-3.2) | F3 |
| F3-D11 | `f3_clusterReports` | CLU_ID, CRP_ID, CRP_ReporterToken, CRP_ReportType, CRP_ReportedAt | `CRP_ID` = `Report_ID`+ | admin (UC-3.2) | F3 |

When `TRP_HeadwayMin` is set, UC-3.1 checks the gap between buses (`DO_HeadwayGapMin`) and leaves `DO_DelayMin` as `null`. Otherwise it checks lateness against `stopTimes`.

UC-3.1, UC-3.2 and 3.3 all write `f3_disruptions`. The shared document id means the same problem found twice updates one record. If it recurs the same day, reopen that record. Write it with `runTransaction`.

### F4 (8d)
| Store | Collection | Fields | Document id | Written by | Read by |
|---|---|---|---|---|---|
| D6 Campus Connections | `f4_campusPlaces` | CPL_ID, CPL_Name, CPL_Type | `CPL_ID` | admin | F4 |
| D6 | `f4_walkingLinks` | STP_ID, CPL_ID, WLK_Metres, WLK_StepFree, WLK_StepFreeFrom, WLK_StepFreeTo | `STP_ID_CPL_ID` | admin | F4 |
| D6 | `f4_campusUpdates` | CUP_ID, CUP_InfoType, CUP_SourceRef, CUP_ReceivedAt, CUP_ValidationStatus, CUP_RejectReason | `CUP_ID` | admin | F4 admin |
| F4-D9 | `f4_transportModes` | TM_ID, TM_Name, TM_EmissionGPerKm, TM_FareBaseRM, TM_FarePerKmRM, TM_AvgSpeedKmh, TM_IsLastResort | `TM_ID` | admin | F4 |
| F4-D9 | `f4_fallbackRules` | FR_ID, TM_ID, FR_RankOrder, FR_MaxWalkMin, FR_MinDisruptionMin, FR_StepFreeOK, FR_PoolFactor, FR_IsActive | `FR_ID` | admin | F4 |
| F4-D9 | `f4_fallbackStats` | FR_ID, FS_PeriodStart, FS_PeriodEnd, FS_OfferedCount, FS_TakenCount, FS_SuccessRate, FS_UpdatedAt | `FR_ID_FS_PeriodStart` | admin (UC-4.2) | F4 |
| F4-D10 | `f4_fallbackRequests` | RQ_ID, RQ_CommuterID, RQ_Origin, RQ_Destination, RQ_TravelTime, RQ_StepFreeRequired, RQ_Reason, RQ_ReceivedAt | `RQ_ID` | the signed-in user (own) | the same user and admin, in F4 |
| F4-D10 | `f4_journeyPlans` | JP_ID, JP_CommuterID, JP_Source, JP_Rank, JP_Label, JP_TotalTimeMin, JP_DirectRoadMin, JP_PooledVanMin, JP_CostRM, JP_EmissionG, JP_OfferedAt, JP_Status, RQ_ID, FR_ID, DIS_ID | `JP_ID` | the signed-in user (own): F4 creates, F5 sets JP_Status | the same user and admin, in F4 and F5 |
| F4-D10 | `f4_journeyPlans/{JP_ID}/offerLegs` | JP_ID, OL_Seq, OL_FromLabel, OL_ToLabel, OL_DistanceM, OL_DurationMin, TM_ID, OL_StopID, OL_PlaceID | `OL_Seq` | the signed-in user (own) | the same user and admin, in F4 and F5 |

F4 and F5 run in the user's own browser session, so owner-only access still lets F5 show the user their own plans. Every listener needs `where('JP_CommuterID', '==', uid)` (or `RQ_CommuterID`), or Firestore refuses it. The daily evaluation (4.2.7) runs on an admin's open page.

`JP_Source` is `plan` (UC-4.1) or `fallback` (UC-4.2). In a `plan`, RQ_ID, FR_ID and DIS_ID are empty text. `JP_Status` is `offered`, then F5 sets it to `taken` when the user picks that plan, which is what FS_TakenCount counts. That is the only change allowed after saving, and it cannot be undone. `OL_StopID` holds an `STP_ID` and `OL_PlaceID` holds a `CPL_ID`. Save JP_OfferedAt and RQ_ReceivedAt with `serverTimestamp()`. Leave JP_CommuterID and RQ_CommuterID out of CSV exports.

### F5 (8e)
| Store | Collection | Fields | Document id | Written by | Read by |
|---|---|---|---|---|---|
| F5-D9 | `f5_disruptionAlerts` | ALERT_ID, DISRUPTION_ID, STATUS_ID, WHAT_IS_DISRUPTED, DURATION_TEXT, ACTION_GUIDANCE_TEXT, M06_COMPLETE_FLAG, ALERT_STATE, CREATED_AT | `ALERT_ID` = `DIS_ID` (one current alert per disruption, overwritten) | admin (UC-5.1) | every signed-in user |
| F5-D9 | `f5_alertDispatchLogs` | ALERT_ID, CHANNEL_ID, ATTEMPT_SEQ, DISPATCHED_AT, ALERT_DELAY_SEC, DELIVERY_STATUS, ERROR_MESSAGE | `ALERT_ID_CHANNEL_ID_ATTEMPT_SEQ` (written once, after the attempt ends) | admin (UC-5.1) | F5, dispatcher |
| F5-D10 | `f5_deliveryRetryQueues` | ALERT_ID, CHANNEL_ID, ATTEMPT_SEQ, RETRY_COUNT, NEXT_RETRY_AT, QUEUE_STATUS, LAST_ERROR | `ALERT_ID_CHANNEL_ID_ATTEMPT_SEQ` | admin (UC-5.1) | F5, dispatcher |
| F5-D9 | `f5_deliveryChannels` | CHANNEL_ID, CHANNEL_NAME, CHANNEL_TYPE, IS_ACTIVE | `CHANNEL_ID` | admin | F5, dispatcher |

`DISRUPTION_ID` holds the `DIS_ID` from `f3_disruptions`, and `STATUS_ID` holds the `Status_ID` from `f2_validatedServiceStatuses`.

Allowed values: `ALERT_STATE` is `ACTIVE` or `RESOLVED`. `DELIVERY_STATUS` is `SUCCESS` or `FAILED`. `QUEUE_STATUS` is `PENDING`, `PROCESSING`, `COMPLETED` or `EXHAUSTED`.

`ATTEMPT_SEQ` keeps counting up per alert and channel, also when a changed or reopened alert is sent again, because an existing log cannot be overwritten. A retry queue record keeps the `ATTEMPT_SEQ` of the attempt that first failed.

### Shared
The home screen (`src/Home.jsx`, integrator) reads `f5_disruptionAlerts` where `ALERT_STATE` is `ACTIVE`, plus `f1_vehiclePositions` and `f1_routes` for the live map. It writes nothing.

`users/{uid}` = `{ email, role, createdAt }`, created at first login by `src/shared/auth.jsx`. It is the physical table for the REPORTER, COMMUTER and PLATFORM ADMIN entities.

## How Part 2 names map to D4 and D5
| Part 2 name | Use |
|---|---|
| F3 SS_Label | Status_Label |
| F3 SS_LastStopSeq | Last_Stop_Seq |
| F3 SS_ObservedAt | Observed_At |
| F3 SS_ValidatedAt | Published_At |
| F3 DIS_AffectedStopID (UC-3.1) | STP_ID |
| F3 DIS_Type (UC-3.2) | DT_ID |
| F5 SEVERITY_LEVEL | DIS_Severity |
| Route_ID, Stop_ID, Trip_ID, Vehicle_ID | RTE_ID, STP_ID, TRP_ID, VEH_ID |

## Still open
- **Ruiying and Qinsheng:** agree on the single `f3_disruptions` row above, and list the allowed `DIS_Severity` and `DIS_Status` values.
- **Xinyi:** `f1_reporters` and `f1_commuters` are replaced by `users`, and `f1_receipts` is dropped because its three fields are already in `f1_serviceReports` (D8 is the Feed Ingestion Log). Any objection?
- **Mingyue:** UC-4.1 saves its normal plans in `f4_journeyPlans` with the same `JP_` fields. OK?
- **Kaihua and Gefei:** `Service_Key` now includes the bus, so two buses on one trip do not overwrite each other. OK?
- **Ruiying:** for a trip with `TRP_HeadwayMin`, UC-3.1 checks the gap between buses, not lateness. OK? What does `DIS_CurrentDelayMin` hold then? Suggested: the gap minus `TRP_HeadwayMin`.
- **Gefei:** are the `+` ids and `Quality_Report_ID` OK? Is one report per cycle enough?
