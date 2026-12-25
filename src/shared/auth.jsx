// Login state + role for every module: const { user, role } = useAuth()
import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, db } from './firebase'

export const ROLES = ['commuter', 'dispatcher', 'admin']
const AuthContext = createContext({ user: null, role: null, loading: true })

export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, role: null, loading: true })

  useEffect(() => onAuthStateChanged(auth, async (user) => {
    if (!user) return setState({ user: null, role: null, loading: false })
    try {
      const ref = doc(db, 'users', user.uid)
      let snap = await getDoc(ref)
      if (!snap.exists()) {
        // New accounts always start as commuter; only an admin can change a role (enforced in firestore.rules).
        await setDoc(ref, { email: user.email, role: 'commuter', createdAt: serverTimestamp() })
        snap = await getDoc(ref)
      }
      setState({ user, role: snap.data().role, loading: false })
    } catch (err) {
      setState({ user, role: null, loading: false, error: err.message })
    }
  }), [])

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)

// Wrap a page or button: <RequireRole roles={['admin']}>...</RequireRole>
export function RequireRole({ roles, children }) {
  const { role, loading } = useAuth()
  if (loading) return <p className="muted">Loading…</p>
  if (!roles.includes(role)) return <p className="error">You need the {roles.join(' or ')} role to see this.</p>
  return children
}
