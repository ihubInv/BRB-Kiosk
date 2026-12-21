// Local, anonymous session store backed by SQLite (sql.js, no native build needed).
// Nothing here identifies a child: a session is a random id, a language and timestamps.
import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { randomUUID } from 'node:crypto'
import initSqlJs from 'sql.js'

const SCHEMA = `
CREATE TABLE IF NOT EXISTS sessions (
  id          TEXT PRIMARY KEY,
  started_at  TEXT NOT NULL,
  ended_at    TEXT,
  language    TEXT NOT NULL,
  completed   INTEGER NOT NULL DEFAULT 0,
  end_reason  TEXT,
  synced      INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id  TEXT NOT NULL REFERENCES sessions(id),
  ts          TEXT NOT NULL,
  type        TEXT NOT NULL,
  module      TEXT,
  data        TEXT,
  synced      INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_events_session ON events(session_id);
CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT);
`

// Only these event types are accepted from the UI, so nothing unexpected is stored.
const EVENT_TYPES = new Set([
  'screen',
  'module_start',
  'answer',
  'retry',
  'module_complete',
  'challenge_shown',
  'reward'
])

let db = null
let dbPath = null

export async function openDb() {
  dbPath = join(app.getPath('userData'), 'brb-kiosk.sqlite')
  mkdirSync(dirname(dbPath), { recursive: true })
  const SQL = await initSqlJs({
    locateFile: (file) => join(app.getAppPath(), 'node_modules', 'sql.js', 'dist', file)
  })
  db = existsSync(dbPath) ? new SQL.Database(readFileSync(dbPath)) : new SQL.Database()
  db.run(SCHEMA)
  migrate()
  // A session left open by a power cut or crash is closed on the next start.
  db.run(
    "UPDATE sessions SET ended_at = ?, end_reason = 'interrupted' WHERE ended_at IS NULL",
    [now()]
  )
  persist()
  return dbPath
}

// Columns added after the first release; older kiosk databases get them here.
function migrate() {
  for (const table of ['sessions', 'events']) {
    const cols = all(`PRAGMA table_info(${table})`).map((c) => c.name)
    if (!cols.includes('synced')) {
      db.run(`ALTER TABLE ${table} ADD COLUMN synced INTEGER NOT NULL DEFAULT 0`)
    }
  }
}

// Write to a temp file, then rename, so a power cut mid-write cannot corrupt the store.
function persist() {
  const tmp = `${dbPath}.tmp`
  writeFileSync(tmp, Buffer.from(db.export()))
  renameSync(tmp, dbPath)
}

function now() {
  return new Date().toISOString()
}

export function startSession(language) {
  const lang = language === 'hi' ? 'hi' : 'en'
  const id = randomUUID()
  db.run('INSERT INTO sessions (id, started_at, language) VALUES (?, ?, ?)', [id, now(), lang])
  persist()
  return id
}

export function logEvent({ sessionId, type, module = null, data = null }) {
  if (!sessionId || !EVENT_TYPES.has(type)) return false
  db.run('INSERT INTO events (session_id, ts, type, module, data) VALUES (?, ?, ?, ?, ?)', [
    String(sessionId),
    now(),
    type,
    module ? String(module).slice(0, 40) : null,
    data == null ? null : JSON.stringify(data).slice(0, 2000)
  ])
  persist()
  return true
}

export function endSession({ sessionId, completed = false, reason = 'finished' }) {
  if (!sessionId) return false
  db.run(
    'UPDATE sessions SET ended_at = ?, completed = ?, end_reason = ? WHERE id = ? AND ended_at IS NULL',
    [now(), completed ? 1 : 0, String(reason).slice(0, 20), String(sessionId)]
  )
  persist()
  return true
}

function one(sql, params = []) {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const row = stmt.step() ? stmt.getAsObject() : {}
  stmt.free()
  return row
}

function all(sql, params = []) {
  const stmt = db.prepare(sql)
  stmt.bind(params)
  const rows = []
  while (stmt.step()) rows.push(stmt.getAsObject())
  stmt.free()
  return rows
}

// --- Sync with the central server (store-and-forward) ---

// Rows not yet accepted by the server. A session stays unsynced until it has ended,
// so its final state is what the server keeps.
export function getUnsynced({ maxSessions = 500, maxEvents = 2000 } = {}) {
  const sessions = all(
    'SELECT id, started_at, ended_at, language, completed, end_reason FROM sessions ' +
      'WHERE synced = 0 ORDER BY started_at LIMIT ?',
    [maxSessions]
  )
  const events = all(
    'SELECT id, session_id, ts, type, module, data FROM events WHERE synced = 0 ORDER BY id LIMIT ?',
    [maxEvents]
  ).map((e) => ({ ...e, data: e.data ? JSON.parse(e.data) : null }))
  return { sessions, events }
}

export function markSynced({ sessionIds = [], eventIds = [] }) {
  for (const id of sessionIds) {
    db.run('UPDATE sessions SET synced = 1 WHERE id = ? AND ended_at IS NOT NULL', [id])
  }
  for (const id of eventIds) db.run('UPDATE events SET synced = 1 WHERE id = ?', [id])
  persist()
}

// Aggregate counts only, for the facilitator view.
export function getStats() {
  return {
    sessions: one(
      'SELECT COUNT(*) AS total, SUM(completed) AS completed, ' +
        "SUM(language = 'hi') AS hindi, SUM(language = 'en') AS english FROM sessions"
    ),
    modules: all(
      "SELECT module, SUM(type = 'module_start') AS started, " +
        "SUM(type = 'module_complete') AS completed FROM events " +
        'WHERE module IS NOT NULL GROUP BY module ORDER BY module'
    )
  }
}

export function closeDb() {
  if (db) {
    persist()
    db.close()
    db = null
  }
}
