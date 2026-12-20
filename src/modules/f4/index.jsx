// F4 Generate Journey Plan - owned by 8d Xu Mingyue, Sun Manjia.
// Build this module's pages here only. Use { db } from '../../shared/firebase', useAuth/RequireRole from '../../shared/auth',
// exportCsv from '../../shared/exportCsv'. Collections must start with 'f4_' (see CONTRACT.md).
// Sub-pages: add <Routes> inside this component (the shell routes /f4/* here).

export default function Module() {
  return (
    <section className="card">
      <h2>F4 Generate Journey Plan</h2>
      <p className="muted">Owner: 8d Xu Mingyue, Sun Manjia</p>
      <p>Use cases: UC-4.1 Plan a journey, UC-4.2 Offer fallback journey</p>
    </section>
  )
}
