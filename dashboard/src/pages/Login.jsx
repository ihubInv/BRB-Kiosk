import { useState } from 'react'
import { api, session } from '@/lib/api'

export default function Login({ onLogin }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const { token, user } = await api('/api/auth/login', { method: 'POST', body: { email, password } })
      session.set(token, user)
      onLogin(user)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid min-h-screen place-items-center px-4">
      <form onSubmit={submit} className="card flex w-full max-w-sm flex-col gap-4 p-8">
        <div>
          <div className="text-3xl">🍛</div>
          <h1 className="mt-2 text-xl font-bold">BRB Nutrition Kiosks</h1>
          <p className="muted text-sm">Sign in to see learning insights and manage content.</p>
        </div>
        <label className="flex flex-col gap-1 text-sm">
          Email
          <input className="input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Password
          <input className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error ? <p className="text-sm" style={{ color: 'var(--critical)' }}>{error}</p> : null}
        <button className="btn btn-primary" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  )
}
