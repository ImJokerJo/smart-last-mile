// F2 Validate Information - owned by 8b Yu Gefei, Deng Kaihua.
// Build this module's pages here only. Use { db } from '../../shared/firebase', useAuth/RequireRole from '../../shared/auth',
// exportCsv from '../../shared/exportCsv'. Collections must start with 'f2_' (see CONTRACT.md).
// Sub-pages: add <Routes> inside this component (the shell routes /f2/* here).

export default function Module() {
  return (
    <section className="card">
      <h2>F2 Validate Information</h2>
      <p className="muted">Owner: 8b Yu Gefei, Deng Kaihua</p>
      <p>Use cases: UC-2.1 Run automated quality checks, UC-2.2 Resolve conflicting sources</p>
    </section>
  )
}
