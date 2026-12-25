// UC-1.1 Ingest live bus positions: fetch one feed and check its records. No database code here.
import gtfs from 'gtfs-realtime-bindings'

const { FeedMessage } = gtfs.transit_realtime
const MAX_AGE_S = 120 // E1: an older feed counts as an outage

// shortcut: GTFS-Realtime requires latitude and longitude, so one record without them fails the whole decode and logs an outage; decode record by record if that ever shows up.
export async function fetchFeed(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return FeedMessage.toObject(FeedMessage.decode(new Uint8Array(await res.arrayBuffer())), { longs: Number })
}

// routes: Map of the names the feed may use for a monitored route to its RTE_ID. trips: Map of TRP_ID to RTE_ID. now: milliseconds.
export function checkFeed(feed, { routes, trips, now }) {
  const headerTime = feed.header?.timestamp
  if (!headerTime || now / 1000 - headerTime > MAX_AGE_S) return { outage: 'feed is out of date' }

  const positions = [], issues = []
  let received = 0
  for (const { vehicle: v } of feed.entity ?? []) {
    if (!v) continue
    const TRP_ID = v.trip?.tripId
    // A record whose route is in neither the feed nor our timetable cannot be tied to a monitored route, so it is skipped.
    const route = trips.get(TRP_ID) ?? routes.get(v.trip?.routeId)
    if (!route) continue
    received++

    const VEH_ID = v.vehicle?.id
    const missing = Object.entries({ 'vehicle ID': VEH_ID, 'trip ID': TRP_ID, latitude: v.position?.latitude, longitude: v.position?.longitude, timestamp: v.timestamp })
      .filter(([, value]) => value == null || value === '').map(([name]) => name)
    if (missing.length) { // Alt 1.1
      issues.push({ II_VehicleRef: VEH_ID || 'unknown', II_IssueType: 'missing field', II_MissingFields: missing.join(', ') })
      continue
    }
    const matched = trips.has(TRP_ID)
    if (!matched) issues.push({ II_VehicleRef: VEH_ID, II_IssueType: 'unmatched trip', II_MissingFields: '' }) // E2
    positions.push({
      VEH_ID, VP_FeedTimestamp: v.timestamp, TRP_ID, RTE_ID: route, VP_Latitude: v.position.latitude, VP_Longitude: v.position.longitude,
      VP_Bearing: v.position.bearing ?? null, VP_Speed: v.position.speed ?? null, VP_MatchStatus: matched ? 'matched' : 'unmatched trip',
    })
  }
  const completeness = received ? Math.round((positions.length / received) * 1000) / 10 : null
  return { headerTime, received, positions, issues, completeness }
}

// A bus that has not reported again since the last poll adds nothing: skip its position and its unmatched-trip issue to save writes.
export function onlyNew({ positions, issues }, lastSeen) {
  const fresh = positions.filter((p) => lastSeen[p.VEH_ID] !== p.VP_FeedTimestamp)
  const ids = new Set(fresh.map((p) => p.VEH_ID))
  return { positions: fresh, issues: issues.filter((i) => i.II_IssueType !== 'unmatched trip' || ids.has(i.II_VehicleRef)) }
}
