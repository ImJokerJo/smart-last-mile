// F1 Acquire Transport Data - owned by 8a Kan Yip Phang, Ruan Xinyi. Collections: see CONTRACT.md.
import { Link, Navigate, NavLink, Route, Routes } from 'react-router-dom'
import { useAuth } from '../../shared/auth'
// Extensions matter: on Windows './Timetable' also matches timetable.js.
import FeedQuality from './FeedQuality.jsx'
import LiveBuses from './LiveBuses.jsx'
import Timetable from './Timetable.jsx'

export default function Module() {
  const { user, role, loading } = useAuth()
  if (loading) return <p className="muted">Loading…</p>
  if (!user) return <p className="card">Please <Link to="/login">sign in</Link> to see transport data.</p>
  return <>
    <nav className="row card" aria-label="F1 screens">
      <NavLink to="/f1/live">Live buses</NavLink>
      <NavLink to="/f1/timetable">Timetable</NavLink>
      {role === 'admin' && <NavLink to="/f1/feed">Feed quality</NavLink>}
    </nav>
    <Routes>
      <Route path="live" element={<LiveBuses />} />
      <Route path="timetable" element={<Timetable />} />
      <Route path="feed" element={<FeedQuality />} />
      {/* Placeholder: Xinyi replaces this with the UC-1.3 screen. */}
      <Route path="report" element={<p className="card">Report a problem (UC-1.3) is not ready yet. Owner: Ruan Xinyi.</p>} />
      <Route path="*" element={<Navigate to="/f1/live" replace />} />
    </Routes>
  </>
}
