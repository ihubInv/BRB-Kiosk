import { useState } from 'react'
import { api, fmt, isAdmin, when } from '@/lib/api'
import { useData } from '@/lib/useData'

function status(k) {
  if (!k.active) return { label: 'Disabled', color: 'var(--text-secondary)' }
  if (!k.last_seen_at) return { label: 'Never connected', color: 'var(--text-secondary)' }
  const hours = (Date.now() - new Date(k.last_seen_at)) / 3600_000
  return hours < 24 ? { label: '● Online today', color: 'var(--good)' } : { label: `Offline ${Math.floor(hours / 24)} days`, color: 'var(--critical)' }
}

export default function Kiosks({ user }) {
  const [reload, setReload] = useState(0)
  const { data } = useData(['/api/kiosks', '/api/content/versions'], [reload])
  const [config, setConfig] = useState(null)
  const [name, setName] = useState('')
  const [location, setLocation] = useState('')
  const [error, setError] = useState(null)
  const latest = data?.[1]?.[0]?.version ?? 0

  async function register(e) {
    e.preventDefault()
    setError(null)
    try {
      const res = await api('/api/kiosks', { method: 'POST', body: { name, location } })
      setConfig(res)
      setName('')
      setLocation('')
      setReload(reload + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  async function patch(k, body) {
    await api(`/api/kiosks/${k.id}`, { method: 'PATCH', body })
    setReload(reload + 1)
  }

  async function rotate(k) {
    if (!window.confirm(`Make a new key for "${k.name}"? The kiosk stops syncing until its config file is replaced.`)) return
    setConfig({ kiosk: k, ...(await api(`/api/kiosks/${k.id}/rotate-key`, { method: 'POST' })) })
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold">Kiosks</h1>
      <section className="card p-5">
        <table className="data">
          <thead>
            <tr>
              <th>Kiosk</th>
              <th>Status</th>
              <th>Last sync</th>
              <th className="num">Sessions</th>
              <th>App</th>
              <th>Content</th>
              {isAdmin(user) ? <th /> : null}
            </tr>
          </thead>
          <tbody>
            {(data?.[0] ?? []).map((k) => {
              const st = status(k)
              return (
                <tr key={k.id}>
                  <td>
                    <div className="font-medium">{k.name}</div>
                    <div className="muted text-xs">{k.location}</div>
                  </td>
                  <td style={{ color: st.color }}>{st.label}</td>
                  <td>{when(k.last_seen_at)}</td>
                  <td className="num">{fmt(k.sessions)}</td>
                  <td>{k.app_version ?? '–'}</td>
                  <td>
                    {k.content_version ? `v${k.content_version}` : 'built-in'}
                    {latest && k.content_version !== latest && k.active ? <span className="muted"> (v{latest} waiting)</span> : null}
                  </td>
                  {isAdmin(user) ? (
                    <td className="whitespace-nowrap text-right">
                      <button type="button" className="btn mr-2 text-xs" onClick={() => rotate(k)}>
                        New key
                      </button>
                      <button type="button" className="btn text-xs" onClick={() => patch(k, { active: !k.active })}>
                        {k.active ? 'Disable' : 'Enable'}
                      </button>
                    </td>
                  ) : null}
                </tr>
              )
            })}
          </tbody>
        </table>
        {data && !data[0].length ? <p className="muted py-6 text-center text-sm">No kiosks registered yet.</p> : null}
      </section>

      {isAdmin(user) ? (
        <section className="card p-5">
          <h2 className="mb-3 font-semibold">Register a kiosk</h2>
          <form onSubmit={register} className="flex flex-wrap items-end gap-3">
            <label className="flex flex-col gap-1 text-sm">
              Name
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="BRB Centre, Kiosk 1" required />
            </label>
            <label className="flex flex-col gap-1 text-sm">
              Location
              <input className="input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Urban Program Centre, Delhi" />
            </label>
            <button className="btn btn-primary">Register</button>
          </form>
          {error ? <p className="mt-2 text-sm" style={{ color: 'var(--critical)' }}>{error}</p> : null}
        </section>
      ) : null}

      {config ? <ConfigPanel config={config} onClose={() => setConfig(null)} /> : null}
    </div>
  )
}

function ConfigPanel({ config, onClose }) {
  const json = JSON.stringify(config.config, null, 2)
  return (
    <section className="card p-5" style={{ borderColor: 'var(--accent)' }}>
      <h2 className="font-semibold">Set up “{config.kiosk.name}”</h2>
      <p className="muted mt-1 text-sm">
        This key is shown only once. On the kiosk, save the text below as
        <code className="mx-1">~/.config/BRB Nutrition Kiosk/kiosk-config.json</code>
        and restart the app. It syncs within 30 seconds whenever it is online.
      </p>
      <pre className="mt-3 overflow-x-auto rounded-lg p-3 text-sm" style={{ background: 'var(--surface-0)' }}>
        {json}
      </pre>
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn" onClick={() => navigator.clipboard.writeText(json)}>
          Copy
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            const a = document.createElement('a')
            a.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
            a.download = 'kiosk-config.json'
            a.click()
          }}
        >
          Download file
        </button>
        <button type="button" className="btn" onClick={onClose}>
          Done
        </button>
      </div>
    </section>
  )
}
