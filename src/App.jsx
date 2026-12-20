// The shell: one nav for all five modules. Integrator owns this file.
// HashRouter because GitHub Pages cannot rewrite deep links to index.html.
import { HashRouter, NavLink, Route, Routes } from 'react-router-dom'
import Login from './shared/Login'
import F1 from './modules/f1'
import F2 from './modules/f2'
import F3 from './modules/f3'
import F4 from './modules/f4'
import F5 from './modules/f5'

const MODULES = [
  { path: 'f1', label: 'F1 Data', Page: F1 },
  { path: 'f2', label: 'F2 Validate', Page: F2 },
  { path: 'f3', label: 'F3 Disruption', Page: F3 },
  { path: 'f4', label: 'F4 Journey', Page: F4 },
  { path: 'f5', label: 'F5 Guidance', Page: F5 },
]

export default function App() {
  return (
    <HashRouter>
      <header>
        <span className="brand">Smart Last Mile</span>
        <nav className="row">
          {MODULES.map((m) => <NavLink key={m.path} to={`/${m.path}`}>{m.label}</NavLink>)}
          <NavLink to="/login">Account</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          {MODULES.map((m) => <Route key={m.path} path={`/${m.path}/*`} element={<m.Page />} />)}
        </Routes>
      </main>
    </HashRouter>
  )
}

function Home() {
  return (
    <section className="card">
      <h1>Smart Last Mile</h1>
      <p>Reliable, real-time last-mile information for UM commuters between LRT stations and campus.</p>
      <p className="muted">Data flows F1 Acquire → F2 Validate → F3 Detect → F4 Plan → F5 Guide.</p>
    </section>
  )
}
