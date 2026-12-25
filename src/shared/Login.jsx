import { useState } from 'react'
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth'
import { app, auth } from './firebase'
import { useAuth } from './auth'

export default function Login() {
  const { user, role, error: profileError } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (app.options.apiKey === 'REPLACE_ME') return (
    <p className="card error">Firebase is not set up yet, so nobody can sign in. Integrator: see README, One-time setup.</p>
  )
  if (user) return (
    <section className="card">
      <p>Signed in as <b>{user.email}</b> ({role ?? 'no role'})</p>
      {profileError && <p className="error" role="alert">Could not load your profile: {profileError}</p>}
      <button onClick={() => signOut(auth)}>Sign out</button>
    </section>
  )

  const run = (fn) => async (e) => {
    e.preventDefault(); setError('')
    try { await fn(auth, email, password) } catch (err) { setError(err.message) }
  }

  return (
    <form className="card" onSubmit={run(signInWithEmailAndPassword)}>
      <h2>Sign in</h2>
      <label>Email <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label>Password <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="row">
        <button type="submit">Sign in</button>
        <button type="button" onClick={run(createUserWithEmailAndPassword)}>Create account</button>
      </div>
    </form>
  )
}
