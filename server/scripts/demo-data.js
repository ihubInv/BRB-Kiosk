// Fills a server with SYNTHETIC sessions from a "Demo kiosk", so the dashboard can be
// tried before real kiosks report in. Never run this against the production server.
//
//   node scripts/demo-data.js http://localhost:8080 admin@example.org 'password' [sessions]
import { randomUUID } from 'node:crypto'

const [base, email, password, count = '300'] = process.argv.slice(2)
if (!base || !email || !password) {
  console.error('Usage: node scripts/demo-data.js <server-url> <admin-email> <password> [sessions]')
  process.exit(1)
}

const call = async (path, { token, body, method = body ? 'POST' : 'GET' } = {}) => {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { 'content-type': 'application/json', authorization: token ? `Bearer ${token}` : undefined },
    body: body ? JSON.stringify(body) : undefined
  })
  if (!res.ok) throw new Error(`${path}: ${res.status} ${await res.text()}`)
  return res.json()
}

const rand = (n) => Math.floor(Math.random() * n)
const chance = (p) => Math.random() < p
const pick = (list) => list[rand(list.length)]

const { token } = await call('/api/auth/login', { body: { email, password } })
const { config } = await call('/api/kiosks', { token, body: { name: 'Demo kiosk (synthetic data)', location: 'Not a real kiosk' } })
const kioskAuth = `${config.kioskId}.${config.secret}`
const { pack } = await call('/api/content/draft', { token })

const foods = pack.thali.foods
const roundsByModule = Object.fromEntries(pack.modules.filter((m) => Array.isArray(m.rounds)).map((m) => [m.id, m.rounds]))
roundsByModule.quiz = [...Object.values(roundsByModule).flat(), ...pack.quiz.extraRounds]

let localId = 1
const sessions = []
const events = []
for (let i = 0; i < Number(count); i++) {
  const id = randomUUID()
  // Weekdays, 9am-5pm India time, over the last 30 days.
  const day = new Date(Date.now() - rand(30) * 86400_000)
  const start = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 3 + rand(8), rand(60)))
  let t = start.getTime()
  const ev = (type, module = null, data = null) => {
    t += 3000 + rand(9000)
    events.push({ id: localId++, session_id: id, ts: new Date(t).toISOString(), type, module, data })
  }
  const lang = chance(0.72) ? 'hi' : 'en'
  ev('screen', null, { step: 'menu' })
  let completed = 0
  const walkAway = chance(0.18)
  for (const m of pack.modules.filter(() => chance(0.55)).slice(0, 1 + rand(3))) {
    ev('module_start', m.id)
    ev('screen', m.id, { step: 'game' })
    if (walkAway && chance(0.5)) break
    if (m.game === 'thali') {
      const placed = new Set()
      let treats = 0
      for (let k = 0; k < 7 && placed.size < 5; k++) {
        const f = pick(foods)
        if (!f.group) {
          treats++
          ev('answer', m.id, { food: f.id, accepted: false, reason: 'treat' })
        } else if (placed.has(f.group)) {
          ev('answer', m.id, { food: f.id, accepted: false, reason: 'same_group' })
        } else {
          placed.add(f.group)
          ev('answer', m.id, { food: f.id, group: f.group, accepted: true })
        }
      }
      if (placed.size < 3) continue
      ev('module_complete', m.id, { groups: placed.size, treatsTried: treats, sameGroupTries: 0, removed: 0 })
    } else {
      const rounds = roundsByModule[m.id].slice(0, m.id === 'quiz' ? 5 : 99)
      let first = 0
      for (const r of rounds) {
        const right = r.options.find((o) => o.correct)
        // Harder questions (sugar/salt) are more often missed first time.
        const pFirst = /sugar|salt/.test(r.id) ? 0.5 : 0.78
        let attempt = 1
        if (!chance(pFirst)) {
          ev('answer', m.id, { round: r.id, option: pick(r.options.filter((o) => !o.correct)).id, correct: false, attempt: attempt++ })
        } else first++
        ev('answer', m.id, { round: r.id, option: right.id, correct: true, attempt })
      }
      ev('module_complete', m.id, { rounds: rounds.length, firstTry: first })
    }
    completed++
    ev('challenge_shown', m.id)
    ev('screen', m.id, { step: 'challenge' })
    if (chance(0.9)) ev('reward', m.id)
    ev('screen', m.id, { step: 'conclude' })
  }
  sessions.push({
    id,
    started_at: start.toISOString(),
    ended_at: new Date(t + 5000).toISOString(),
    language: lang,
    completed: completed > 0 ? 1 : 0,
    end_reason: walkAway || !completed ? 'idle' : 'finished'
  })
}

for (let i = 0; i < sessions.length; i += 200) {
  const batchSessions = sessions.slice(i, i + 200)
  const ids = new Set(batchSessions.map((s) => s.id))
  await call('/api/kiosk/sync', {
    token: kioskAuth,
    body: { appVersion: 'demo', contentVersion: 0, sessions: batchSessions, events: events.filter((e) => ids.has(e.session_id)) }
  })
}
console.log(`Added ${sessions.length} synthetic sessions and ${events.length} events from "Demo kiosk (synthetic data)".`)
console.log('Disable or ignore that kiosk in the dashboard once real kiosks report in.')
