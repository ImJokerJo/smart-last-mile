// UC-1.1 Live bus positions: works out what the screen shows. No React or Firebase here.
const MAX_BUS_AGE = 10 * 60000 // older buses are hidden
const MAX_FEED_AGE = 120000 // E1: nothing received for this long means the feed is down

// positions: f1_vehiclePositions rows (several per bus). route: RTE_ID, or '' for all. now: milliseconds.
export function liveView(positions, route, now) {
  const lastUpdate = positions.length ? Math.max(...positions.map((p) => p.VP_ReceivedAt.toMillis())) : null
  const unavailable = lastUpdate === null || now - lastUpdate > MAX_FEED_AGE

  const newest = new Map()
  for (const p of positions) {
    const seen = newest.get(p.VEH_ID)
    if (!seen || p.VP_FeedTimestamp.toMillis() > seen.VP_FeedTimestamp.toMillis()) newest.set(p.VEH_ID, p)
  }
  const buses = [...newest.values()]
    .filter((p) => now - p.VP_FeedTimestamp.toMillis() <= MAX_BUS_AGE)
    .filter((p) => !route || p.RTE_ID === route)
    .sort((a, b) => a.VEH_ID.localeCompare(b.VEH_ID)) // so the list does not jump around at every update
  return { unavailable, lastUpdate, buses }
}

export const isMatched = (p) => p.VP_MatchStatus !== 'unmatched trip'

// The GTFS standard says metres per second, but this feed sends km/h (checked against bus movement on 25 Dec 2026).
export const speedText = (speed) => (speed == null ? null : `${Math.round(speed)} km/h`)

export function ageText(ms) {
  const s = Math.max(0, Math.round(ms / 1000)) // a bus clock can run slightly ahead of ours
  return s < 60 ? `${s} s ago` : `${Math.floor(s / 60)} min ago`
}
