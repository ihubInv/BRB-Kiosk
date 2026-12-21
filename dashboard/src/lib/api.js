// Small API client. The token lives in sessionStorage, so closing the browser logs out.
const KEY = 'brb-dashboard-token'

export const session = {
  get token() {
    return sessionStorage.getItem(KEY)
  },
  set(token, user) {
    sessionStorage.setItem(KEY, token)
    sessionStorage.setItem(`${KEY}-user`, JSON.stringify(user))
  },
  get user() {
    try {
      return JSON.parse(sessionStorage.getItem(`${KEY}-user`))
    } catch {
      return null
    }
  },
  clear() {
    sessionStorage.removeItem(KEY)
    sessionStorage.removeItem(`${KEY}-user`)
  }
}

export class ApiError extends Error {
  constructor(message, status, body) {
    super(message)
    this.status = status
    this.body = body
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(path, {
    method,
    headers: {
      ...(body ? { 'content-type': 'application/json' } : {}),
      ...(session.token ? { authorization: `Bearer ${session.token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  })
  if (res.status === 401 && path !== '/api/auth/login') {
    session.clear()
    window.location.hash = '#/login'
  }
  const isJson = res.headers.get('content-type')?.includes('json')
  const data = isJson ? await res.json() : await res.text()
  if (!res.ok) throw new ApiError(data?.error ?? `HTTP ${res.status}`, res.status, data)
  return data
}

export function query(filters) {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(filters)) if (v) p.set(k, v)
  const s = p.toString()
  return s ? `?${s}` : ''
}

export const canEdit = (user) => user && ['admin', 'editor'].includes(user.role)
export const isAdmin = (user) => user?.role === 'admin'

export function fmt(n) {
  if (n == null) return '–'
  return Number(n).toLocaleString('en-IN')
}

export function pct(part, whole) {
  if (!whole) return '–'
  return `${Math.round((100 * part) / whole)}%`
}

export function duration(seconds) {
  if (seconds == null) return '–'
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m ? `${m}m ${s}s` : `${s}s`
}

export function when(ts) {
  if (!ts) return 'never'
  return new Date(ts).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
}
