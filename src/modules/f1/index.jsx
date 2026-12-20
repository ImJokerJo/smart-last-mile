// F1 Acquire Transport Data - owned by 8a Kan Yip Phang, Ruan Xinyi.
// Build this module's pages here only. Use { db } from '../../shared/firebase', useAuth/RequireRole from '../../shared/auth',
// exportCsv from '../../shared/exportCsv'. Collections must start with 'f1_' (see CONTRACT.md).
// Sub-pages: add <Routes> inside this component (the shell routes /f1/* here).

export default function Module() {
  return (
    <section className="card">
      <h2>F1 Acquire Transport Data</h2>
      <p className="muted">Owner: 8a Kan Yip Phang, Ruan Xinyi</p>
      <p>Use cases: UC-1.1 Ingest live bus positions, UC-1.2 Update timetable, UC-1.3 Submit commuter report</p>
    </section>
  )
}
