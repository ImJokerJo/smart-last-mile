import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ageText, liveView, speedText } from '../src/modules/f1/live.js'

const now = Date.now()
const ago = (s) => ({ toMillis: () => now - s * 1000 })
const ROUTE = { T1: 'T789', T2: 'T815' }
const pos = (VEH_ID, TRP_ID, age, extra) => ({ VEH_ID, TRP_ID, RTE_ID: ROUTE[TRP_ID], VP_FeedTimestamp: ago(age), VP_ReceivedAt: ago(age), VP_MatchStatus: 'matched', ...extra })
const ids = (view) => view.buses.map((b) => b.VEH_ID)

test('keeps only the newest position of each bus, in any input order', () => {
  const { buses } = liveView([pos('B', 'T2', 20), pos('A', 'T1', 60), pos('A', 'T2', 30), pos('A', 'T1', 90)], '', now)
  assert.deepEqual(buses.map((b) => [b.VEH_ID, b.RTE_ID, now - b.VP_FeedTimestamp.toMillis()]), [['A', 'T815', 30000], ['B', 'T815', 20000]])
})

test('hides a bus once its newest position is over 10 minutes old', () => {
  assert.deepEqual(ids(liveView([pos('A', 'T1', 5), pos('B', 'T1', 600), pos('C', 'T1', 601)], '', now)), ['A', 'B'])
})

test('unavailable: nothing received for over 120 s, or no positions at all', () => {
  assert.equal(liveView([pos('A', 'T1', 120)], '', now).unavailable, false)
  const old = liveView([pos('B', 'T1', 300), pos('A', 'T1', 121)], '', now)
  assert.deepEqual([old.unavailable, now - old.lastUpdate], [true, 121000])
  assert.deepEqual(liveView([], '', now), { unavailable: true, lastUpdate: null, buses: [] })
})

test('empty, not unavailable: the feed is fresh but the route has no bus, or every bus position is old', () => {
  const { unavailable, buses } = liveView([pos('A', 'T1', 5)], 'T815', now)
  assert.deepEqual([unavailable, buses], [false, []])
  const late = liveView([pos('A', 'T1', 900, { VP_ReceivedAt: ago(5) })], '', now)
  assert.deepEqual([late.unavailable, late.buses], [false, []])
})

test('route filter keeps a bus whose trip is unmatched, because the feed still names its route', () => {
  const rows = [pos('A', 'T1', 5), pos('B', 'T2', 5), pos('X', 'T1', 5, { TRP_ID: 'NOT_IN_TIMETABLE', VP_MatchStatus: 'unmatched trip' })]
  assert.deepEqual(ids(liveView(rows, '', now)), ['A', 'B', 'X'])
  assert.deepEqual(ids(liveView(rows, 'T789', now)), ['A', 'X'])
})

test('labels: speed in km/h or nothing, age never negative', () => {
  assert.deepEqual([speedText(10), speedText(0), speedText(null)], ['10 km/h', '0 km/h', null])
  assert.deepEqual([ageText(-3000), ageText(20000), ageText(59900), ageText(185000)], ['0 s ago', '20 s ago', '1 min ago', '3 min ago'])
})
