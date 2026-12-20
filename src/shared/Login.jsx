import { useState } from 'react'
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth } from './firebase'
import { useAuth } from './auth'

export default function Login() {
  const { user, role } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  if (user) return (
    <section className="card">
      <p>Signed in as <b>{user.email}</b> ({role})</p>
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
