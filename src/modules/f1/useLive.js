import { useEffect, useState } from 'react'
import { onSnapshot } from 'firebase/firestore'

// Realtime list. Pass null while there is nothing to load yet; key must change whenever the query does.
export function useLive(query, key) {
  const [state, setState] = useState({})
  useEffect(() => {
    if (!query) return
    return onSnapshot(query,
      (snap) => setState({ key, rows: snap.docs.map((d) => d.data()) }),
      (err) => setState({ key, rows: [], error: err.message }))
  }, [key]) // query is rebuilt on every render, so key stands in for it
  const ready = state.key === key
  return { rows: ready ? state.rows : [], error: ready ? state.error : undefined, loading: !ready }
}
