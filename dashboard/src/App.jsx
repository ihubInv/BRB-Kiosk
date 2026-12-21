import { useEffect, useState } from 'react'
import { isAdmin, session } from '@/lib/api'
import Login from '@/pages/Login'
import Overview from '@/pages/Overview'
import Learning from '@/pages/Learning'
import Kiosks from '@/pages/Kiosks'
import Content from '@/pages/Content'
import Users from '@/pages/Users'

const PAGES = [
  { id: 'overview', label: 'Overview', icon: '📊', component: Overview },
  { id: 'learning', label: 'Learning & behaviour', icon: '🧠', component: Learning },
  { id: 'kiosks', label: 'Kiosks', icon: '🖥️', component: Kiosks },
  { id: 'content', label: 'Content', icon: '📝', component: Content },
  { id: 'users', label: 'Users', icon: '👥', component: Users, admin: true }
]

function useHash() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const on = () => setHash(window.location.hash)
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return hash.replace(/^#\/?/, '') || 'overview'
}

export default function App() {
  const route = useHash()
  const [user, setUser] = useState(session.user)

  if (!session.token || !user || route === 'login') {
    return (
      <Login
        onLogin={(u) => {
          setUser(u)
          window.location.hash = '#/overview'
        }}
      />
    )
  }

  const pages = PAGES.filter((p) => !p.admin || isAdmin(user))
  const page = pages.find((p) => p.id === route) ?? pages[0]
  const Page = page.component

  return (
    <div className="flex min-h-screen">
      <aside
        className="sticky top-0 flex h-screen w-60 shrink-0 flex-col border-r"
        style={{ background: 'var(--surface-1)', borderColor: 'var(--border)' }}
      >
        <div className="px-5 py-5 text-lg font-bold">🍛 BRB Kiosks</div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {pages.map((p) => (
            <a
              key={p.id}
              href={`#/${p.id}`}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium"
              style={
                p.id === page.id
                  ? { background: 'var(--surface-0)', color: 'var(--accent)' }
                  : { color: 'var(--text-secondary)' }
              }
            >
              <span className="w-5 text-center text-base">{p.icon}</span>
              {p.label}
            </a>
          ))}
        </nav>
        <div className="border-t px-5 py-4" style={{ borderColor: 'var(--border)' }}>
          <div className="truncate text-sm font-medium" title={user.email}>
            {user.email}
          </div>
          <div className="muted mb-3 text-xs capitalize">{user.role}</div>
          <button
            type="button"
            className="btn w-full text-sm"
            onClick={() => {
              session.clear()
              setUser(null)
            }}
          >
            Log out
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-8 py-6">
        <div className="mx-auto max-w-7xl">
          <Page user={user} />
        </div>
      </main>
    </div>
  )
}
