import { useState } from 'react'
import { api, when } from '@/lib/api'
import { useData } from '@/lib/useData'

const ROLES = {
  admin: 'Admin: everything, including users and kiosks',
  editor: 'Editor: edit and publish content, see analytics',
  viewer: 'Viewer: see analytics only'
}

export default function Users({ user }) {
  const [reload, setReload] = useState(0)
  const { data } = useData(['/api/users'], [reload])
  const [form, setForm] = useState({ email: '', name: '', password: '', role: 'viewer' })
  const [msg, setMsg] = useState(null)

  async function create(e) {
    e.preventDefault()
    setMsg(null)
    try {
      await api('/api/users', { method: 'POST', body: form })
      setForm({ email: '', name: '', password: '', role: 'viewer' })
      setReload(reload + 1)
      setMsg({ ok: true, text: 'User added. Share the password with them privately.' })
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    }
  }

  async function patch(u, body) {
    try {
      await api(`/api/users/${u.id}`, { method: 'PATCH', body })
      setReload(reload + 1)
    } catch (err) {
      setMsg({ ok: false, text: err.message })
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-2xl font-bold">Users</h1>
      <section className="card p-5">
        <table className="data">
          <thead>
            <tr>
              <th>Email</th>
              <th>Name</th>
              <th>Role</th>
              <th>Added</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {(data?.[0] ?? []).map((u) => (
              <tr key={u.id} style={{ opacity: u.active ? 1 : 0.5 }}>
                <td>{u.email}</td>
                <td>{u.name}</td>
                <td>
                  <select className="input" value={u.role} disabled={u.id === user.id} onChange={(e) => patch(u, { role: e.target.value })}>
                    {Object.keys(ROLES).map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </td>
                <td>{when(u.created_at)}</td>
                <td className="whitespace-nowrap text-right">
                  <button
                    type="button"
                    className="btn mr-2 text-xs"
                    onClick={() => {
                      const password = window.prompt(`New password for ${u.email} (10+ characters)`)
                      if (password) patch(u, { password })
                    }}
                  >
                    Reset password
                  </button>
                  {u.id !== user.id ? (
                    <button type="button" className="btn text-xs" onClick={() => patch(u, { active: !u.active })}>
                      {u.active ? 'Disable' : 'Enable'}
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card p-5">
        <h2 className="mb-3 font-semibold">Add a user</h2>
        <form onSubmit={create} className="grid gap-3 md:grid-cols-5 md:items-end">
          <input className="input" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input className="input" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input className="input" type="password" placeholder="Password (10+ characters)" minLength={10} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            {Object.keys(ROLES).map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
          <button className="btn btn-primary">Add user</button>
        </form>
        <ul className="muted mt-3 text-xs">
          {Object.values(ROLES).map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        {msg ? <p className="mt-2 text-sm" style={{ color: msg.ok ? 'var(--good)' : 'var(--critical)' }}>{msg.text}</p> : null}
      </section>
    </div>
  )
}
