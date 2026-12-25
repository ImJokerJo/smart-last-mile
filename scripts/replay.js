// Made-up feeds that walk through every UC-1.1 path, for tests and the demo video. Uses the sample trips from sample-data.js.
const bus = (n, trip, now, extra) => ({
  vehicle: {
    trip: { tripId: trip, routeId: 'SAMPLE_T789' }, vehicle: { id: `SAMPLE_BUS${n}` }, timestamp: Math.floor(now) - 5,
    position: { latitude: 3.114 + n / 1000, longitude: 101.661 - n / 1000, bearing: 90, speed: 6 }, ...extra,
  },
})
const T1 = 'SAMPLE_T789_1', T2 = 'SAMPLE_T789_2'
const feed = (now, ...entity) => ({ header: { timestamp: Math.floor(now) }, entity })

export const replayFeeds = [
  (now) => feed(now, bus(1, T1, now), bus(2, T2, now)), // main flow
  (now) => feed(now, bus(1, T1, now), bus(2, 'SAMPLE_UNKNOWN', now)), // E2: unmatched trip
  (now) => feed(now, bus(1, T1, now), bus(2, T2, now, { position: { latitude: 3.116 } })), // Alt 1.1 and 2.1: no longitude, 50% complete
  () => { throw new Error('replayed connection failure') }, // E1, three in a row
  (now) => feed(now - 300, bus(1, T1, now)),
  () => { throw new Error('replayed connection failure') },
  (now) => feed(now, bus(1, T1, now), bus(2, T2, now)), // recovery
]
