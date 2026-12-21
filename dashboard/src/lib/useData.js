import { useEffect, useState } from 'react'
import { api } from './api'

// Loads one or more API paths together; reloads when `deps` change.
export function useData(paths, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  useEffect(() => {
    let live = true
    setState((s) => ({ ...s, loading: true }))
    Promise.all(paths.map((p) => api(p)))
      .then((data) => live && setState({ data, error: null, loading: false }))
      .catch((error) => live && setState({ data: null, error, loading: false }))
    return () => {
      live = false
    }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps
  return state
}
