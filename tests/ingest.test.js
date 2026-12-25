import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { execFileSync } from 'node:child_process'
import gtfs from 'gtfs-realtime-bindings'
import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { checkFeed, fetchFeed, onlyNew } from '../scripts/feed.js'

const now = Date.now(), t = Math.floor(now / 1000)
const known = { routes: new Map([['R1', 'R1']]), trips: new Map([['T1', 'R1']]), now }

test('reads a real protobuf feed over HTTP and keeps only monitored routes', async () => {
  const { FeedMessage } = gtfs.transit_realtime
  const vehicle = (id, trip) => ({ id, vehicle: { trip, vehicle: { id }, position: { latitude: 3.1, longitude: 101.6 }, timestamp: t } })
  const bytes = FeedMessage.encode(FeedMessage.fromObject({
    header: { gtfsRealtimeVersion: '2.0', timestamp: t },
    entity: [vehicle('A', { tripId: 'T1' }), vehicle('B', { tripId: 'X', routeId: 'R1' }), vehicle('C', { tripId: 'Y', routeId: 'R2' })],
  })).finish()
  const server = createServer((req, res) => (req.url === '/ok' ? res.end(bytes) : res.writeHead(429).end())).listen(0)
  const base = `http://127.0.0.1:${server.address().port}`
  try {
    const r = checkFeed(await fetchFeed(`${base}/ok`), known)
    assert.deepEqual(r.positions.map((p) => [p.VEH_ID, p.RTE_ID, p.VP_MatchStatus]), [['A', 'R1', 'matched'], ['B', 'R1', 'unmatched trip']])
    assert.equal(r.positions[0].VP_FeedTimestamp, t)
    assert.equal(r.completeness, 100)
    await assert.rejects(fetchFeed(`${base}/busy`), /429/)
  } finally { server.close() }
})

test('T815: the feed uses the short name, the timetable a number, and the timetable id is stored', () => {
  const bus = (id, tripId) => ({ vehicle: { trip: { tripId, routeId: 'T815' }, vehicle: { id }, position: { latitude: 3.1, longitude: 101.6 }, timestamp: t } })
  const r = checkFeed({ header: { timestamp: t }, entity: [bus('A', '261218020072S13'), bus('B', 'new trip')] },
    { routes: new Map([['T815', '30000016'], ['30000016', '30000016']]), trips: new Map([['261218020072S13', '30000016']]), now })
  assert.deepEqual(r.positions.map((p) => [p.VEH_ID, p.RTE_ID, p.VP_MatchStatus]), [['A', '30000016', 'matched'], ['B', '30000016', 'unmatched trip']])
})

test('out-of-date feed is an outage; missing fields are named', () => {
  assert.ok(checkFeed({ header: { timestamp: t - 121 } }, known).outage)
  const r = checkFeed({ header: { timestamp: t }, entity: [{ vehicle: { trip: { routeId: 'R1' }, position: { latitude: 0 } } }] }, known)
  assert.equal(r.issues[0].II_MissingFields, 'vehicle ID, trip ID, longitude, timestamp')
  assert.equal(r.completeness, 0)
})

test('a bus that has not reported again is not written twice; a rejected record always is', () => {
  const positions = [{ VEH_ID: 'A', VP_FeedTimestamp: 1 }, { VEH_ID: 'B', VP_FeedTimestamp: 2 }]
  const issues = [...['A', 'B'].map((v) => ({ II_VehicleRef: v, II_IssueType: 'unmatched trip' })), { II_VehicleRef: 'A', II_IssueType: 'missing field' }]
  const r = onlyNew({ positions, issues }, { A: 1, B: 1 })
  assert.deepEqual(r.positions.map((p) => p.VEH_ID), ['B'])
  assert.deepEqual(r.issues, issues.slice(1))
})

test('replay walks every path and writes D1 and D8 (emulator)', async () => {
  const run = (script, ...args) => execFileSync('node', [script, ...args], { encoding: 'utf8' })
  run('scripts/seed.js')
  const out = run('scripts/ingest.js', '--replay', '--interval=1')
  assert.match(out, /completeness is below 95%/)
  assert.match(out, /feed is down/)

  initializeApp({ projectId: process.env.GCLOUD_PROJECT })
  const db = getFirestore()
  const polls = (await db.collection('f1_feedPolls').where('FP_FeedCategory', '==', 'replay').get()).docs
    .map((d) => d.data()).sort((a, b) => a.FP_StartedAt.toMillis() - b.FP_StartedAt.toMillis())
  assert.deepEqual(polls.map((p) => p.FP_Status), ['ok', 'ok', 'low completeness', 'outage', 'outage', 'outage', 'ok'])
  const issue = (await db.doc(`f1_feedPolls/${polls[2].FP_ID}/ingestionIssues/1`).get()).data()
  assert.equal(issue.II_MissingFields, 'vehicle ID')
  const stored = await db.collection('f1_vehiclePositions').where('VP_SourceLabel', '==', 'replay').get()
  assert.equal(stored.size, 7) // 2 + 2 + 1 + 0 + 2
})
