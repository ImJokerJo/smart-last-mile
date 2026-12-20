// F3 Detect Disruption - owned by 8c Liu Ruiying, Xie Qinsheng.
// Build this module's pages here only. Use { db } from '../../shared/firebase', useAuth/RequireRole from '../../shared/auth',
// exportCsv from '../../shared/exportCsv'. Collections must start with 'f3_' (see CONTRACT.md).
// Sub-pages: add <Routes> inside this component (the shell routes /f3/* here).

export default function Module() {
  return (
    <section className="card">
      <h2>F3 Detect Disruption</h2>
      <p className="muted">Owner: 8c Liu Ruiying, Xie Qinsheng</p>
      <p>Use cases: UC-3.1 Detect delay from live vs schedule, UC-3.2 Confirm human-reported disruption</p>
    </section>
  )
}
