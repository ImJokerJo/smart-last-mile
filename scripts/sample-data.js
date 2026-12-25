// Made-up records for building and testing. Not real timetable or bus data.
// Returns { 'collection/docId': fields }. Field names follow CONTRACT.md.
import { Timestamp } from 'firebase-admin/firestore'

export function sampleData(now = Date.now()) {
  const ago = (min) => Timestamp.fromMillis(now - min * 60000)
  const malaysia = (min = 0) => new Date(now + 8 * 3600000 + min * 60000).toISOString()
  const day = malaysia().slice(0, 10).replaceAll('-', '')
  // Timetable style: a trip that runs past midnight continues as 24:05, not 00:05.
  const time = (min, tripStart) => {
    const [date, clock] = malaysia(min).split('T')
    return (date === malaysia(tripStart).slice(0, 10) ? clock.slice(0, 2) : 24 + Number(clock.slice(0, 2))) + clock.slice(2, 8)
  }
  const out = {}

  const stops = [['SAMPLE_S1', 'Sample LRT Station', 3.114, 101.661], ['SAMPLE_S2', 'Sample Campus Gate', 3.118, 101.656], ['SAMPLE_S3', 'Sample Faculty Stop', 3.122, 101.653]]
  const [T1, T2, T3] = ['SAMPLE_T789_1', 'SAMPLE_T789_2', 'SAMPLE_T815_1']

  for (const r of ['T789', 'T815'])
    out[`f1_routes/SAMPLE_${r}`] = { RTE_ID: `SAMPLE_${r}`, OPR_ID: 'SAMPLE_OPR', RTE_ShortName: r, RTE_LongName: `Sample route ${r}`, RTE_IsMonitored: true }

  // [trip, route, minutes from now that it leaves the first stop]
  for (const [TRP_ID, RTE_ID, start] of [[T1, 'SAMPLE_T789', -20], [T2, 'SAMPLE_T789', -5], [T3, 'SAMPLE_T815', -10]]) {
    out[`f1_trips/${TRP_ID}`] = { TRP_ID, RTE_ID, TRP_ServiceID: 'SAMPLE_DAILY', TRP_DirectionID: 0, TRP_Headsign: 'Sample Faculty Stop', TRP_HeadwayMin: RTE_ID === 'SAMPLE_T789' ? 15 : null }
    stops.forEach(([ST_StopID, ST_StopName, ST_StopLat, ST_StopLon], i) => {
      out[`f1_trips/${TRP_ID}/stopTimes/${i + 1}`] = {
        TRP_ID, ST_Sequence: i + 1, ST_StopID, ST_StopName, ST_StopLat, ST_StopLon,
        ST_ArrivalTime: time(start + i * 7, start), ST_DepartureTime: time(start + i * 7 + 1, start),
      }
    })
  }

  // One late bus, one on time, one with no matching trip, one with an old position.
  for (const [VEH_ID, TRP_ID, stop, min, VP_MatchStatus] of [
    ['SAMPLE_BUS1', T1, 0, 1, 'matched'], ['SAMPLE_BUS2', T2, 0, 1, 'matched'],
    ['SAMPLE_BUS3', 'SAMPLE_UNKNOWN', 1, 1, 'unmatched trip'], ['SAMPLE_BUS4', T3, 1, 15, 'matched'],
  ]) {
    // Fixed id (not VEH_ID_VP_FeedTimestamp) so reseeding overwrites.
    out[`f1_vehiclePositions/${VEH_ID}`] = {
      VEH_ID, VP_FeedTimestamp: ago(min), FP_ID: 'SAMPLE_POLL', TRP_ID, RTE_ID: out[`f1_trips/${TRP_ID}`]?.RTE_ID ?? 'SAMPLE_T789', VP_Latitude: stops[stop][2], VP_Longitude: stops[stop][3],
      VP_Bearing: 90, VP_Speed: 22, VP_ReceivedAt: ago(min), VP_SourceLabel: 'sample', VP_MatchStatus,
    }
  }

  // Two people report the same late bus (F3 can confirm it); one report disagrees with the live position (F2 conflict).
  for (const [n, who, RTE_ID, TRP_ID, Problem_Type, Source_Type] of [
    [1, 'A', 'SAMPLE_T789', T1, 'late', 'commuter'], [2, 'B', 'SAMPLE_T789', T1, 'late', 'commuter'], [3, 'C', 'SAMPLE_T789', T2, 'not running', 'dispatcher'],
  ]) {
    const Report_ID = `SAMPLE_R${n}`
    out[`f1_serviceReports/${Report_ID}`] = {
      Report_ID, Reporter_ID: `SAMPLE_USER_${who}`, RTE_ID, STP_ID: 'SAMPLE_S2', TRP_ID, Problem_Type, Source_Type,
      Observed_At: ago(5 + n), Received_At: ago(4 + n), Verification: 'unverified', Comment: 'Sample report',
    }
  }

  const status = `${T1}_SAMPLE_BUS1_${day}`
  out[`f2_validatedServiceStatuses/${status}`] = {
    Status_ID: status, Service_Key: status, RTE_ID: 'SAMPLE_T789', TRP_ID: T1, VEH_ID: 'SAMPLE_BUS1', Last_Stop_Seq: 1, Observed_At: ago(1),
    Status_Label: 'single-source', Selected_Source_Type: 'vehicle position', Confidence_Band: 'high', Effective_At: ago(1), Published_At: ago(0), Resolution_ID: null,
  }
  out['f2_sourceTrustRules/SAMPLE_RULE1'] = {
    Rule_ID: 'SAMPLE_RULE1', Source_Type: 'vehicle position', Priority_Rank: 1, Reliability_Weight: 0.9, Freshness_Window: 120,
    Effective_From: ago(1440), Effective_To: null, Rule_Status: 'active',
  }

  out['f3_disruptionTypes/SAMPLE_DELAY'] = { DT_ID: 'SAMPLE_DELAY', DT_Name: 'Delay', DT_Description: 'Bus running later than its timetable' }
  out['f3_confirmationRules/SAMPLE_RULE1'] = { RUL_ID: 'SAMPLE_RULE1', RUL_MinReporters: 2, RUL_WindowMinutes: 15, RUL_DefaultDurationMin: 30 }
  const dis = `SAMPLE_T789_SAMPLE_S2_SAMPLE_DELAY_${day}`
  out[`f3_disruptions/${dis}`] = {
    DIS_ID: dis, RTE_ID: 'SAMPLE_T789', STP_ID: 'SAMPLE_S2', DT_ID: 'SAMPLE_DELAY', DIS_Severity: 'moderate', DIS_Source: 'live vs schedule', DIS_Status: 'active',
    DIS_CurrentDelayMin: 12, DIS_EstDurationMin: 30, DIS_FirstBreachAt: ago(6), DIS_DetectedAt: ago(5), DIS_LastUpdatedAt: ago(1), DIS_ClearedAt: null,
  }

  out[`f5_disruptionAlerts/${dis}`] = {
    ALERT_ID: dis, DISRUPTION_ID: dis, STATUS_ID: status, WHAT_IS_DISRUPTED: 'T789 is running about 12 minutes late at Sample Campus Gate', DURATION_TEXT: 'Expected to last about 30 minutes',
    ACTION_GUIDANCE_TEXT: 'Take T815 from Sample LRT Station instead', M06_COMPLETE_FLAG: true, ALERT_STATE: 'ACTIVE', CREATED_AT: ago(1),
  }

  out['f4_campusPlaces/SAMPLE_FAC'] = { CPL_ID: 'SAMPLE_FAC', CPL_Name: 'Sample Faculty', CPL_Type: 'faculty' }
  for (const [STP_ID, WLK_Metres, WLK_StepFree] of [['SAMPLE_S2', 650, false], ['SAMPLE_S3', 120, true]])
    out[`f4_walkingLinks/${STP_ID}_SAMPLE_FAC`] = {
      STP_ID, CPL_ID: 'SAMPLE_FAC', WLK_Metres, WLK_StepFree, WLK_StepFreeFrom: WLK_StepFree ? '07:00' : null, WLK_StepFreeTo: WLK_StepFree ? '22:00' : null,
    }
  return out
}
