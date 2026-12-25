import { useEffect, useReducer, useState } from 'react'
import { Link } from 'react-router-dom'
import { collection, limit, orderBy, query, where } from 'firebase/firestore'
import { db } from '../../shared/firebase'
import { exportCsv } from '../../shared/exportCsv'
import { useLive } from './useLive'
import { ageText, isMatched, liveView, speedText } from './live'
import BusMap from './BusMap'

export default function LiveBuses() {
  const [route, setRoute] = useState('')
  const [, refresh] = useReducer((n) => n + 1, 0)
  useEffect(() => {
    const timer = setInterval(refresh, 10000) // ages change even when no new position arrives
    return () => clearInterval(timer)
  }, [])

  const positions = useLive(query(collection(db, 'f1_vehiclePositions'), orderBy('VP_FeedTimestamp', 'desc'), limit(100)), 'positions')
  const routes = useLive(query(collection(db, 'f1_routes'), where('RTE_IsMonitored', '==', true), limit(50)), 'routes')

  const error = positions.error || routes.error
  const loading = positions.loading || routes.loading
  const now = Date.now()
  const { unavailable, lastUpdate, buses } = liveView(positions.rows, route, now)
  const nameOf = (id) => routes.rows.find((r) => r.RTE_ID === id)?.RTE_ShortName
  const label = (b) => `${nameOf(b.RTE_ID) ?? b.RTE_ID} · Bus ${b.VEH_ID}`

  return (
    <section className="card">
      <h2>Live buses</h2>
      <label>Route
        <select value={route} onChange={(e) => setRoute(e.target.value)}>
          <option value="">All monitored routes</option>
          {routes.rows.map((r) => <option key={r.RTE_ID} value={r.RTE_ID}>{r.RTE_ShortName}, {r.RTE_LongName}</option>)}
        </select>
      </label>

      {error ? <p className="error" role="alert">Could not load live buses: {error}</p>
        : loading ? <p className="muted">Loading…</p>
        : unavailable ? (
          <p role="status">
            Live positions are unavailable. {lastUpdate !== null && `The last update was ${Math.floor((now - lastUpdate) / 60000)} minutes ago. `}
            Use the <Link to="/f1/timetable">timetable</Link> for now. This page updates by itself when buses are back.
          </p>
        ) : !buses.length ? (
          <p role="status">No {route && `${nameOf(route)} `}buses are running now. <Link to="/f1/timetable">See the timetable</Link></p>
        ) : <>
          <BusMap buses={buses} route={route} label={label} />
          <ul style={{ overflowWrap: 'anywhere' }}>{buses.map((b) => (
            <li key={b.VEH_ID} style={{ marginBottom: '0.5rem' }}>
              <b>{label(b)}</b><br />
              {[
                isMatched(b) ? `Trip ${b.TRP_ID}` : 'Trip not found in timetable',
                speedText(b.VP_Speed),
                `Updated ${ageText(now - b.VP_FeedTimestamp.toMillis())}`,
                isMatched(b) ? 'Matched to timetable' : 'Unmatched trip',
              ].filter(Boolean).join(' · ')}
            </li>))}
          </ul>
          <button onClick={() => exportCsv('live_buses.csv', buses)}>Export CSV</button>
        </>}
    </section>
  )
}
