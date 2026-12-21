import { useEffect, useState } from 'react'
import { isAdmin, session } from '@/lib/api'
import Login from '@/pages/Login'
import Overview from '@/pages/Overview'
import Learning from '@/pages/Learning'
import Kiosks from '@/pages/Kiosks'
import Content from '@/pages/Content'
import Users from '@/pages/Users'

const PAGES = [
  { id: 'overview', label: 'Overview', component: Overview },
  { id: 'learning', label: 'Learning & behaviour', component: Learning },
  { id: 'kiosks', label: 'Kiosks', component: Kiosks },
  { id: 'content', label: 'Content', component: Content },
  { id: 'users', label: 'Users', component: Users, admin: true }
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
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b" style={{ background: 'var(--surface-1)', borderColor: 'var(--border)' }}>
        <div className="mx-auto flex max-w-7xl items-center gap-6 px-6 py-3">
          <div className="font-bold">🍛 BRB Nutrition Kiosks</div>
          <nav className="flex flex-1 gap-1">
            {pages.map((p) => (
              <a
                key={p.id}
                href={`#/${p.id}`}
                className="rounded-lg px-3 py-1.5 text-sm font-medium"
                style={p.id === page.id ? { background: 'var(--surface-0)', color: 'var(--accent)' } : { color: 'var(--text-secondary)' }}
              >
                {p.label}
              </a>
            ))}
          </nav>
          <div className="muted text-sm">
            {user.email} · {user.role}
          </div>
          <button
            type="button"
            className="btn text-sm"
            onClick={() => {
              session.clear()
              setUser(null)
            }}
          >
            Log out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-6 py-6">
        <Page user={user} />
      </main>
    </div>
  )
}
