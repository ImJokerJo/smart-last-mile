// F5 Communicate Action Guidance - owned by 8e Peng Kan.
// Build this module's pages here only. Use { db } from '../../shared/firebase', useAuth/RequireRole from '../../shared/auth',
// exportCsv from '../../shared/exportCsv'. Collections must start with 'f5_' (see CONTRACT.md).
// Sub-pages: add <Routes> inside this component (the shell routes /f5/* here).

export default function Module() {
  return (
    <section className="card">
      <h2>F5 Communicate Action Guidance</h2>
      <p className="muted">Owner: 8e Peng Kan</p>
      <p>Use cases: UC-5.1 Send disruption alert</p>
    </section>
  )
}
