import { useState } from 'react'
import { collection, limit, orderBy, query, where } from 'firebase/firestore'
import { db } from '../../shared/firebase'
import { useAuth } from '../../shared/auth'
import { exportCsv } from '../../shared/exportCsv'
import { useLive } from './useLive'
import StopTimeForm from './StopTimeForm'

export default function Timetable() {
  const { role } = useAuth()
  const isAdmin = role === 'admin'
  const [route, setRoute] = useState('')
  const [trip, setTrip] = useState('')
  const [editing, setEditing] = useState(null) // { stop } or { stop: null } for a new one
  const [message, setMessage] = useState('')

  const routes = useLive(query(collection(db, 'f1_routes'), where('RTE_IsMonitored', '==', true), limit(50)), 'routes')
  const trips = useLive(route && query(collection(db, 'f1_trips'), where('RTE_ID', '==', route), limit(200)), `trips/${route}`)
  const stops = useLive(trip && query(collection(db, 'f1_trips', trip, 'stopTimes'), orderBy('ST_Sequence')), `stops/${trip}`)

  const pickRoute = (id) => { setRoute(id); pickTrip('') }
  const pickTrip = (id) => { setTrip(id); setEditing(null); setMessage('') }
  const open = (stop) => { setMessage(''); setEditing({ stop }) }
  const close = (text = '') => { setEditing(null); setMessage(text) }

  if (editing) return (
    <StopTimeForm trip={trip} stop={editing.stop} onClose={close}
      nextSequence={Math.max(0, ...stops.rows.map((s) => s.ST_Sequence)) + 1} />
  )

  const error = routes.error || (route && trips.error) || (trip && stops.error)
  return (
    <section className="card">
      <h2>Timetable</h2>
      {message && <p role="status"><b>{message}</b></p>}
      {error && <p className="error" role="alert">Could not load the timetable: {error}</p>}

      <label>Route
        <select value={route} onChange={(e) => pickRoute(e.target.value)}>
          <option value="">{routes.loading ? 'Loading…' : 'Choose a route'}</option>
          {routes.rows.map((r) => <option key={r.RTE_ID} value={r.RTE_ID}>{r.RTE_ShortName}, {r.RTE_LongName}</option>)}
        </select>
      </label>
      {!routes.loading && !error && !routes.rows.length && <p className="muted">No routes yet. An admin needs to load the timetable.</p>}

      {route && <label>Trip
        <select value={trip} onChange={(e) => pickTrip(e.target.value)}>
          <option value="">{trips.loading ? 'Loading…' : trips.rows.length ? 'Choose a trip' : 'This route has no trips'}</option>
          {trips.rows.map((t) => <option key={t.TRP_ID} value={t.TRP_ID}>{t.TRP_ID}, to {t.TRP_Headsign}</option>)}
        </select>
      </label>}

      {trip && (stops.loading ? <p className="muted">Loading…</p> : <>
        {stops.rows.length ? (
          <table>
            <thead><tr><th>No.</th><th>Stop</th><th>Arrive</th><th>Depart</th>{isAdmin && <th></th>}</tr></thead>
            <tbody>{stops.rows.map((s) => (
              <tr key={s.ST_Sequence}>
                <td>{s.ST_Sequence}</td><td>{s.ST_StopName}</td>
                <td>{s.ST_ArrivalTime.slice(0, 5)}</td><td>{s.ST_DepartureTime.slice(0, 5)}</td>
                {isAdmin && <td><button aria-label={`Edit stop ${s.ST_Sequence}, ${s.ST_StopName}`} onClick={() => open(s)}>Edit</button></td>}
              </tr>))}
            </tbody>
          </table>
        ) : <p className="muted">This trip has no stop times yet.</p>}
        <div className="row" style={{ marginTop: '1rem' }}>
          {isAdmin && <button onClick={() => open(null)}>Add stop time</button>}
          <button disabled={!stops.rows.length} onClick={() => exportCsv(`timetable_${trip}.csv`, stops.rows)}>Export CSV</button>
        </div>
        {isAdmin ? <EditHistory trip={trip} /> : <p className="muted">View only. Admins can edit.</p>}
      </>)}
    </section>
  )
}

function EditHistory({ trip }) {
  const edits = useLive(query(collection(db, 'f1_timetableEdits'), where('TRP_ID', '==', trip), limit(200)), `edits/${trip}`)
  // Sorted here, not in the query, so Firestore needs no extra index.
  const rows = [...edits.rows].sort((a, b) => b.TE_EditedAt.toMillis() - a.TE_EditedAt.toMillis())
  return <>
    <h3>Edit history</h3>
    {edits.error && <p className="error" role="alert">Could not load the history: {edits.error}</p>}
    {edits.loading ? <p className="muted">Loading…</p> : !rows.length ? <p className="muted">No changes yet.</p> : <>
      <ul>{rows.map((e) => (
        <li key={`${e.ADM_ID}_${e.TE_EditedAt.toMillis()}`}>
          Stop {e.ST_Sequence}, {e.TE_FieldChanged}: {e.TE_OldValue || 'none'} → {e.TE_NewValue || 'none'}{' '}
          <span className="muted">({e.TE_EditedAt.toDate().toLocaleString()}, admin {e.ADM_ID.slice(0, 6)})</span>
        </li>))}
      </ul>
      <button onClick={() => exportCsv(`timetable_edits_${trip}.csv`, rows)}>Export history CSV</button>
    </>}
  </>
}
