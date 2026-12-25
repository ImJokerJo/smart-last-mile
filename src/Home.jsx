// The commuter's first screen: alerts, ways into every module, and the live map. Integrator owns this file.
import { Link } from 'react-router-dom'
import { collection, limit, query, where } from 'firebase/firestore'
import { db } from './shared/firebase'
import { useAuth } from './shared/auth'
import { useLive } from './modules/f1/useLive'
import LiveBuses from './modules/f1/LiveBuses.jsx'

const ACTIONS = [
  { to: '/f4', label: 'Plan a trip' },
  { to: '/f1/report', label: 'Report a problem' },
  { to: '/f5', label: 'Alerts and advice' },
  { to: '/f3', label: 'Disruptions' },
  { to: '/f2', label: 'Service status' },
  { to: '/f1/timetable', label: 'Timetable' },
]

export default function Home() {
  const { user, loading } = useAuth()
  if (loading) return <p className="muted">Loading…</p>
  if (!user) return (
    <section className="card">
      <h1>Smart Last Mile</h1>
      <p>Live buses, disruptions and backup routes for UM commuters between LRT stations and campus.</p>
      <p><Link to="/login">Sign in or create an account</Link> to see the live map.</p>
    </section>
  )
  return <>
    <Alerts />
    <nav className="row actions card" aria-label="What do you want to do?">
      {ACTIONS.map((a) => <Link key={a.to} to={a.to}>{a.label}</Link>)}
    </nav>
    <LiveBuses />
  </>
}

function Alerts() {
  const { rows, error, loading } = useLive(query(collection(db, 'f5_disruptionAlerts'), where('ALERT_STATE', '==', 'ACTIVE'), limit(10)), 'alerts')
  return (
    <section className="card" aria-live="polite">
      <h2>Alerts</h2>
      {error ? <p className="error" role="alert">Could not load alerts: {error}</p>
        : loading ? <p className="muted">Loading…</p>
        : !rows.length ? <p>No active alerts.</p>
        : rows.map((a) => (
          <p key={a.ALERT_ID}>
            <b>{a.WHAT_IS_DISRUPTED}</b><br />
            {a.DURATION_TEXT}<br />
            What to do: {a.ACTION_GUIDANCE_TEXT}
          </p>))}
    </section>
  )
}
