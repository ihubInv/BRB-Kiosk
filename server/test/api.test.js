// End-to-end API test against a real PostgreSQL. Set TEST_DATABASE_URL to run, e.g.
// TEST_DATABASE_URL=postgres://postgres@localhost:5433/brb_test npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import pg from 'pg'
import { buildServer } from '../src/index.js'

const url = process.env.TEST_DATABASE_URL

test('kiosk sync, analytics and content publishing', { skip: !url && 'TEST_DATABASE_URL not set' }, async () => {
  // Fresh schema each run.
  const admin = new pg.Client({ connectionString: url })
  await admin.connect()
  await admin.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;')
  await admin.end()

  const app = await buildServer({
    DATABASE_URL: url,
    JWT_SECRET: 'x'.repeat(40),
    ADMIN_EMAIL: 'admin@example.org',
    ADMIN_PASSWORD: 'correct horse battery',
    PUBLIC_URL: 'https://brb.example.in',
    LOG_LEVEL: 'warn',
    DASHBOARD_DIR: '/nonexistent'
  })
  const call = async (method, path, { token, body, kiosk } = {}) => {
    const res = await app.inject({
      method,
      url: path,
      payload: body,
      headers: token ? { authorization: `Bearer ${token}` } : kiosk ? { authorization: `Bearer ${kiosk}` } : {}
    })
    return { status: res.statusCode, body: res.headers['content-type']?.includes('json') ? res.json() : res.body }
  }

  // Login
  assert.equal((await call('POST', '/api/auth/login', { body: { email: 'admin@example.org', password: 'nope' } })).status, 401)
  const login = await call('POST', '/api/auth/login', { body: { email: 'admin@example.org', password: 'correct horse battery' } })
  assert.equal(login.status, 200)
  const token = login.body.token
  assert.equal((await call('GET', '/api/stats/overview')).status, 401)

  // Register a kiosk; the config carries the secret once.
  const reg = await call('POST', '/api/kiosks', { token, body: { name: 'Centre 1', location: 'Delhi' } })
  assert.equal(reg.status, 200)
  const { kioskId, secret, serverUrl } = reg.body.config
  assert.equal(serverUrl, 'https://brb.example.in')
  const kioskAuth = `${kioskId}.${secret}`
  assert.equal((await call('POST', '/api/kiosk/sync', { kiosk: `${kioskId}.wrong`, body: {} })).status, 401)

  // Upload a session with thali and rounds events.
  const sid = randomUUID()
  const t0 = new Date('2026-12-20T05:00:00Z')
  const at = (s) => new Date(t0.getTime() + s * 1000).toISOString()
  const events = [
    { id: 1, session_id: sid, ts: at(1), type: 'screen', module: null, data: { step: 'menu' } },
    { id: 2, session_id: sid, ts: at(2), type: 'module_start', module: 'thali', data: null },
    { id: 3, session_id: sid, ts: at(3), type: 'answer', module: 'thali', data: { food: 'roti', group: 'grains', accepted: true } },
    { id: 4, session_id: sid, ts: at(4), type: 'answer', module: 'thali', data: { food: 'chips', accepted: false, reason: 'treat' } },
    { id: 5, session_id: sid, ts: at(5), type: 'module_complete', module: 'thali', data: { groups: 4, treatsTried: 1 } },
    { id: 6, session_id: sid, ts: at(6), type: 'answer', module: 'know-food', data: { round: 'origin-milk', option: 'tree', correct: false, attempt: 1 } },
    { id: 7, session_id: sid, ts: at(7), type: 'answer', module: 'know-food', data: { round: 'origin-milk', option: 'cow', correct: true, attempt: 2 } },
    { id: 8, session_id: sid, ts: at(8), type: 'bogus', module: null, data: null }
  ]
  const session = { id: sid, started_at: at(0), ended_at: at(90), language: 'hi', completed: 1, end_reason: 'finished' }
  const sync = await call('POST', '/api/kiosk/sync', { kiosk: kioskAuth, body: { appVersion: '0.1.0', contentVersion: 0, sessions: [session], events } })
  assert.equal(sync.status, 200)
  assert.deepEqual(sync.body.sessionIds, [sid])
  assert.deepEqual(sync.body.eventIds, [1, 2, 3, 4, 5, 6, 7])
  assert.equal(sync.body.latestContentVersion, 0)
  // Resending is harmless.
  assert.equal((await call('POST', '/api/kiosk/sync', { kiosk: kioskAuth, body: { sessions: [session], events } })).status, 200)

  const overview = (await call('GET', '/api/stats/overview?from=2026-12-20&to=2026-12-20', { token })).body
  assert.equal(overview.sessions.total, 1)
  assert.equal(overview.sessions.completed, 1)
  assert.equal(overview.sessions.hindi, 1)
  assert.equal(overview.sessions.avg_seconds, 90)
  assert.equal(overview.kiosks.seen_24h, 1)
  assert.equal((await call('GET', '/api/stats/overview?from=2026-12-21', { token })).body.sessions.total, 0)

  const modules = (await call('GET', '/api/stats/modules', { token })).body
  const kf = modules.find((m) => m.module === 'know-food')
  assert.equal(kf.first_attempts, 1)
  assert.equal(kf.first_correct, 0)
  const thali = (await call('GET', '/api/stats/thali', { token })).body
  assert.equal(thali.summary.avg_groups, 4)
  assert.equal(thali.foods.find((f) => f.food === 'chips').treat_tries, 1)
  assert.equal((await call('GET', '/api/stats/daily', { token })).body[0].day, '2026-12-20')
  assert.equal((await call('GET', '/api/stats/rounds', { token })).body[0].round, 'origin-milk')
  const csv = await call('GET', '/api/stats/export.csv', { token })
  assert.match(csv.body, /Centre 1/)

  // Content: an invalid draft cannot be published; a valid one can and reaches kiosks.
  const draft = (await call('GET', '/api/content/draft', { token })).body.pack
  const broken = structuredClone(draft)
  broken.modules[1].rounds[0].options.forEach((o) => (o.correct = false))
  assert.ok((await call('PUT', '/api/content/draft', { token, body: { pack: broken } })).body.problems.length)
  assert.equal((await call('POST', '/api/content/publish', { token, body: { note: 'bad' } })).status, 400)

  draft.strings.en.welcomeTitle = 'Hello from the server!'
  assert.deepEqual((await call('PUT', '/api/content/draft', { token, body: { pack: draft } })).body.problems, [])
  const pub = await call('POST', '/api/content/publish', { token, body: { note: 'First edit' } })
  assert.equal(pub.body.version, 1)
  const sync2 = await call('POST', '/api/kiosk/sync', { kiosk: kioskAuth, body: { sessions: [], events: [] } })
  assert.equal(sync2.body.latestContentVersion, 1)
  const pack = (await call('GET', '/api/kiosk/content/1', { kiosk: kioskAuth })).body
  assert.equal(pack.version, 1)
  assert.equal(pack.strings.en.welcomeTitle, 'Hello from the server!')

  // Viewers can read but not edit.
  await call('POST', '/api/users', { token, body: { email: 'v@example.org', password: 'viewer-password', role: 'viewer' } })
  const vt = (await call('POST', '/api/auth/login', { body: { email: 'v@example.org', password: 'viewer-password' } })).body.token
  assert.equal((await call('GET', '/api/stats/overview', { token: vt })).status, 200)
  assert.equal((await call('POST', '/api/content/publish', { token: vt, body: {} })).status, 403)

  await app.close()
})
