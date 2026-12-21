// Store-and-forward sync with the central server.
// Learn offline -> store locally -> sync when connected -> analyse centrally.
// Nothing here blocks the children: failures are logged and retried later.
import { app } from 'electron'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getUnsynced, markSynced } from './db'
import { currentContentVersion, saveContent } from './content'

const FIRST_DELAY_MS = Number(process.env.BRB_SYNC_DELAY_MS) || 30_000
const INTERVAL_MS = 5 * 60_000
const TIMEOUT_MS = 20_000

// kiosk-config.json in the app's user-data folder, e.g.
// { "serverUrl": "https://brb.example.in", "kioskId": "...", "secret": "..." }
// The dashboard shows this file when a kiosk is registered.
function readConfig() {
  const file = join(app.getPath('userData'), 'kiosk-config.json')
  if (!existsSync(file)) return null
  try {
    const cfg = JSON.parse(readFileSync(file, 'utf8'))
    if (!cfg.serverUrl || !cfg.kioskId || !cfg.secret) return null
    return { ...cfg, serverUrl: cfg.serverUrl.replace(/\/+$/, '') }
  } catch {
    return null
  }
}

let state = { lastAttempt: null, lastSuccess: null, lastError: null, running: false }
let onContentUpdated = () => {}

export function syncStatus() {
  return { ...state, configured: !!readConfig(), contentVersion: currentContentVersion() }
}

async function call(cfg, path, init = {}) {
  const res = await fetch(`${cfg.serverUrl}${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${cfg.kioskId}.${cfg.secret}`,
      ...(init.headers ?? {})
    },
    signal: AbortSignal.timeout(TIMEOUT_MS)
  })
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`)
  return res.json()
}

export async function syncOnce() {
  const cfg = readConfig()
  if (!cfg || state.running) return syncStatus()
  state = { ...state, running: true, lastAttempt: new Date().toISOString() }
  try {
    // 1. Upload, in batches, until nothing is left.
    let reply
    for (let batch = 0; batch < 20; batch++) {
      const { sessions, events } = getUnsynced()
      reply = await call(cfg, '/api/kiosk/sync', {
        method: 'POST',
        body: JSON.stringify({
          appVersion: app.getVersion(),
          contentVersion: currentContentVersion(),
          sessions,
          events
        })
      })
      markSynced({ sessionIds: reply.sessionIds ?? [], eventIds: reply.eventIds ?? [] })
      if (events.length < 2000 && sessions.length < 500) break
    }

    // 2. Download newer content, if any.
    const latest = reply?.latestContentVersion ?? 0
    if (latest > currentContentVersion()) {
      const pack = await call(cfg, `/api/kiosk/content/${latest}`)
      saveContent(pack)
      onContentUpdated(pack.version)
    }
    state = { ...state, lastSuccess: new Date().toISOString(), lastError: null }
  } catch (err) {
    state = { ...state, lastError: String(err.message ?? err) }
    console.warn('[sync]', state.lastError)
  } finally {
    state = { ...state, running: false }
  }
  return syncStatus()
}

export function startSync({ onContent } = {}) {
  if (onContent) onContentUpdated = onContent
  setTimeout(syncOnce, FIRST_DELAY_MS)
  setInterval(syncOnce, INTERVAL_MS)
}
