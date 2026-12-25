// F1 Acquire Transport Data - owned by 8a Kan Yip Phang, Ruan Xinyi. Collections: see CONTRACT.md.
import { Link, Route, Routes } from 'react-router-dom'
import { useAuth } from '../../shared/auth'
import Timetable from './Timetable.jsx' // with .jsx: on Windows './Timetable' also matches timetable.js

export default function Module() {
  const { user, loading } = useAuth()
  if (loading) return <p className="muted">Loading…</p>
  if (!user) return <p className="card">Please <Link to="/login">sign in</Link> to see transport data.</p>
  return (
    <Routes>
      <Route path="timetable" element={<Timetable />} />
      <Route path="*" element={
        <section className="card">
          <h2>F1 Acquire Transport Data</h2>
          <p><Link to="/f1/timetable">Timetable</Link> (UC-1.2)</p>
          <p className="muted">Still to build: live buses and feed quality (UC-1.1), report a problem (UC-1.3).</p>
        </section>} />
    </Routes>
  )
}
