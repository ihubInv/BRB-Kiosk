// Endpoints the kiosks call. Uploads are idempotent: a kiosk can resend a batch safely.
const UUID = /^[0-9a-f-]{36}$/i
const EVENT_TYPES = new Set(['screen', 'module_start', 'answer', 'retry', 'module_complete', 'challenge_shown', 'reward'])

export default async function kioskRoutes(app, { pool, auth }) {
  app.post(
    '/api/kiosk/sync',
    { preHandler: auth.requireKiosk, bodyLimit: 5 * 1024 * 1024 },
    async (req) => {
      const kioskId = req.kiosk.id
      const { sessions = [], events = [], appVersion = null, contentVersion = null } = req.body ?? {}
      const client = await pool.connect()
      const sessionIds = []
      const eventIds = []
      try {
        await client.query('BEGIN')
        for (const s of sessions.slice(0, 1000)) {
          if (!UUID.test(s.id ?? '') || !s.started_at) continue
          await client.query(
            `INSERT INTO sessions (id, kiosk_id, started_at, ended_at, language, completed, end_reason)
             VALUES ($1, $2, $3, $4, $5, $6, $7)
             ON CONFLICT (id) DO UPDATE SET ended_at = EXCLUDED.ended_at, completed = EXCLUDED.completed,
               end_reason = EXCLUDED.end_reason, received_at = now()
             WHERE sessions.kiosk_id = EXCLUDED.kiosk_id`,
            [s.id, kioskId, s.started_at, s.ended_at ?? null, String(s.language).slice(0, 8), !!s.completed, s.end_reason ?? null]
          )
          sessionIds.push(s.id)
        }
        for (const e of events.slice(0, 5000)) {
          if (!Number.isInteger(e.id) || !UUID.test(e.session_id ?? '') || !EVENT_TYPES.has(e.type)) continue
          await client.query(
            `INSERT INTO events (kiosk_id, local_id, session_id, ts, type, module, data)
             VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT DO NOTHING`,
            [kioskId, e.id, e.session_id, e.ts, e.type, e.module ?? null, e.data ?? null]
          )
          eventIds.push(e.id)
        }
        await client.query(
          'UPDATE kiosks SET last_seen_at = now(), app_version = $2, content_version = $3 WHERE id = $1',
          [kioskId, appVersion ? String(appVersion).slice(0, 20) : null, Number.isInteger(contentVersion) ? contentVersion : null]
        )
        await client.query('COMMIT')
      } catch (err) {
        await client.query('ROLLBACK')
        throw err
      } finally {
        client.release()
      }
      const { rows } = await pool.query('SELECT coalesce(max(version), 0)::int AS v FROM content_versions')
      return { sessionIds, eventIds, latestContentVersion: rows[0].v }
    }
  )

  app.get('/api/kiosk/content/:version', { preHandler: auth.requireKiosk }, async (req, reply) => {
    const { rows } = await pool.query('SELECT pack FROM content_versions WHERE version = $1', [
      Number(req.params.version)
    ])
    if (!rows.length) return reply.code(404).send({ error: 'No such version' })
    return rows[0].pack
  })
}
