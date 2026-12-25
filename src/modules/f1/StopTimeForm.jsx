import { useState } from 'react'
import { db } from '../../shared/firebase'
import { RequireRole, useAuth } from '../../shared/auth'
import { checkStopTime, ConflictError, saveStopTime } from './timetable'

const FIELDS = [
  ['ST_StopID', 'Stop ID'], ['ST_StopName', 'Stop name'], ['ST_StopLat', 'Latitude', 'decimal'], ['ST_StopLon', 'Longitude', 'decimal'],
  ['ST_ArrivalTime', 'Arrival time (HH:MM)'], ['ST_DepartureTime', 'Departure time (HH:MM)'],
]
const TIMES = ['ST_ArrivalTime', 'ST_DepartureTime']

export default function StopTimeForm({ trip, stop, nextSequence, onClose }) {
  const { user } = useAuth()
  // Kept from when the form opened: a new stop saved by someone else must not shift our number.
  const [ST_Sequence] = useState(stop?.ST_Sequence ?? nextSequence)
  const [form, setForm] = useState(() => Object.fromEntries(FIELDS.map(([k]) => [k, TIMES.includes(k) ? stop?.[k].slice(0, 5) ?? '' : String(stop?.[k] ?? '')])))
  const [errors, setErrors] = useState({})
  const [problem, setProblem] = useState('')
  const [conflict, setConflict] = useState(false)
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)

  const write = async (after, done) => {
    setBusy(true); setProblem('')
    try {
      await saveStopTime(db, { TRP_ID: trip, ST_Sequence, uid: user.uid, before: stop, after })
      onClose(done)
    } catch (err) {
      if (err instanceof ConflictError) setConflict(true)
      else setProblem(err.message)
      setBusy(false)
    }
  }

  const submit = (e) => {
    e.preventDefault()
    const found = checkStopTime(form)
    setErrors(found)
    if (Object.keys(found).length) return
    // Keep the stored seconds when the minute did not change.
    const time = (k) => (stop?.[k].slice(0, 5) === form[k] ? stop[k] : `${form[k]}:00`)
    write({
      TRP_ID: trip, ST_Sequence, ST_StopID: form.ST_StopID.trim(), ST_StopName: form.ST_StopName.trim(),
      ST_StopLat: Number(form.ST_StopLat), ST_StopLon: Number(form.ST_StopLon),
      ST_ArrivalTime: time('ST_ArrivalTime'), ST_DepartureTime: time('ST_DepartureTime'),
    }, stop ? 'Change saved.' : 'Stop time added.')
  }

  if (conflict) return (
    <section className="card" role="alert">
      <h2>This stop time was just changed</h2>
      <p>Someone else saved a change while you were editing. Your change was not saved.</p>
      <button onClick={() => onClose()}>See the latest timetable</button>
    </section>
  )

  return (
    <RequireRole roles={['admin']}>
      <form className="card" onSubmit={submit} noValidate>
        <h2>{stop ? 'Edit stop time' : 'Add stop time'}</h2>
        <p className="muted">Trip {trip}, stop {ST_Sequence}</p>
        {FIELDS.map(([k, label, inputMode]) => (
          <label key={k}>{label}
            <input value={form[k]} inputMode={inputMode} maxLength={80} aria-invalid={!!errors[k]}
              onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
            {errors[k] && <span className="error" role="alert">{errors[k]}</span>}
          </label>
        ))}
        {problem && <p className="error" role="alert">Not saved: {problem}</p>}
        <div className="row">
          <button disabled={busy}>{busy ? 'Saving…' : 'Save change'}</button>
          <button type="button" disabled={busy} onClick={() => onClose()}>Cancel</button>
          {stop && !confirming && <button type="button" disabled={busy} onClick={() => setConfirming(true)}>Delete stop time</button>}
        </div>
        {confirming && <div role="alert">
          <p>Delete stop {ST_Sequence}, {stop.ST_StopName}, from this trip?</p>
          <div className="row">
            <button type="button" disabled={busy} onClick={() => write(null, 'Stop time deleted.')}>Yes, delete</button>
            <button type="button" disabled={busy} onClick={() => setConfirming(false)}>Keep it</button>
          </div>
        </div>}
      </form>
    </RequireRole>
  )
}
