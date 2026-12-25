// Runs UC-1.1: polls the bus feed every 30 s for a set time and writes D1 and D8. See README "Live feed job".
// Options: --minutes=10, --replay (made-up feed, no internet), --interval=30 (seconds), --live (real database).
import { Timestamp } from 'firebase-admin/firestore'
import { db } from './db.js'
import { checkFeed, fetchFeed } from './feed.js'
import { replayFeeds } from './replay.js'

const option = (name, fallback) => Number(process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1] ?? fallback)
const replay = process.argv.includes('--replay')
const interval = option('interval', 30) * 1000
const API = 'https://api.data.gov.my/gtfs-realtime/vehicle-position/prasarana?category='
// The API allows 4 requests a minute. Two categories every 30 s use all of it, so never add a retry or a third category.
const categories = replay ? ['replay'] : ['rapid-bus-mrtfeeder', 'rapid-bus-kl']
if (!replay && interval < 30000) throw new Error('The live feed allows 4 requests a minute. Keep --interval at 30 or more.')

const routes = new Set((await db.collection('f1_routes').where('RTE_IsMonitored', '==', true).get()).docs.map((d) => d.id))
if (!routes.size) throw new Error('No monitored routes in f1_routes. Load the timetable first.')
const trips = new Map((await db.collection('f1_trips').where('RTE_ID', 'in', [...routes]).get()).docs.map((d) => [d.id, d.data().RTE_ID]))
console.log(`Monitoring ${routes.size} routes and ${trips.size} trips.`)

const failures = {}, lastSeen = {}

async function poll(category, getFeed) {
  const now = Date.now()
  const FP_ID = `${category}_${now}`
  let result
  try { result = checkFeed(await getFeed(), { routes, trips, now }) }
  catch (err) { result = { outage: err.message } }

  const batch = db.batch()
  const ref = db.doc(`f1_feedPolls/${FP_ID}`)
  const log = { FP_ID, FP_FeedCategory: category, FP_StartedAt: Timestamp.fromMillis(now) }
  if (result.outage) { // E1: log it, store no positions, try again next time
    failures[category] = (failures[category] ?? 0) + 1
    batch.set(ref, { ...log, FP_HeaderTimestamp: null, FP_RecordsReceived: 0, FP_RecordsAccepted: 0, FP_RecordsRejected: 0, FP_CompletenessPct: null, FP_Status: 'outage' })
    console.log(`${category}: outage ${failures[category]} in a row, ${result.outage}`)
    if (failures[category] === 3) console.log(`ALERT ${category}: feed is down`)
  } else {
    failures[category] = 0
    const { positions, issues, received, completeness, headerTime } = result
    const low = completeness !== null && completeness < 95 // Alt 2.1
    batch.set(ref, {
      ...log, FP_HeaderTimestamp: Timestamp.fromMillis(headerTime * 1000), FP_RecordsReceived: received, FP_RecordsAccepted: positions.length,
      FP_RecordsRejected: received - positions.length, FP_CompletenessPct: completeness, FP_Status: low ? 'low completeness' : 'ok',
    })
    issues.forEach((issue, i) => batch.set(ref.collection('ingestionIssues').doc(String(i + 1)), { FP_ID, II_Seq: i + 1, ...issue, II_LoggedAt: Timestamp.fromMillis(now) }))
    for (const p of positions) {
      if (lastSeen[p.VEH_ID] === p.VP_FeedTimestamp) continue // bus has not reported again: save a write
      batch.set(db.doc(`f1_vehiclePositions/${`${p.VEH_ID}_${p.VP_FeedTimestamp}`.replaceAll('/', '-')}`), {
        ...p, FP_ID, VP_FeedTimestamp: Timestamp.fromMillis(p.VP_FeedTimestamp * 1000), VP_ReceivedAt: Timestamp.fromMillis(now),
        VP_SourceLabel: replay ? 'replay' : `GTFS-Realtime ${category}`,
      })
    }
    console.log(`${category}: ${received} received, ${positions.length} accepted, ${issues.length} issues, ${completeness ?? '-'}% complete`)
    if (low) console.log(`ALERT ${category}: completeness is below 95%`)
  }
  await batch.commit()
  // Only after the write succeeded, so a failed write is not skipped next time.
  result.positions?.forEach((p) => { lastSeen[p.VEH_ID] = p.VP_FeedTimestamp })
}

const steps = replay ? replayFeeds : null
const polls = steps ? steps.length : Math.floor((option('minutes', 10) * 60000) / interval)
for (let i = 0; i < polls; i++) {
  const started = Date.now()
  for (const c of categories)
    await poll(c, steps ? async () => steps[i](started / 1000) : () => fetchFeed(API + c)).catch((err) => console.error(`${c}: could not save, ${err.message}`))
  if (i < polls - 1) await new Promise((r) => setTimeout(r, Math.max(0, interval - (Date.now() - started))))
}
