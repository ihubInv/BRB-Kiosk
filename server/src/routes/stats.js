// Analytics for the dashboard. Aggregates only: no per-child data leaves these queries.
// Filters (all optional): from, to (YYYY-MM-DD, India time, inclusive), kiosk (uuid).
const TZ = 'Asia/Kolkata'
const DATE = /^\d{4}-\d{2}-\d{2}$/
const UUID = /^[0-9a-f-]{36}$/i

// Builds a WHERE clause over a timestamp column and a kiosk column.
function filters(query, tsCol, kioskCol, params = []) {
  const where = []
  if (DATE.test(query.from ?? '')) {
    params.push(query.from)
    where.push(`${tsCol} >= ($${params.length}::date)::timestamp AT TIME ZONE '${TZ}'`)
  }
  if (DATE.test(query.to ?? '')) {
    params.push(query.to)
    where.push(`${tsCol} < (($${params.length}::date) + 1)::timestamp AT TIME ZONE '${TZ}'`)
  }
  if (UUID.test(query.kiosk ?? '')) {
    params.push(query.kiosk)
    where.push(`${kioskCol} = $${params.length}`)
  }
  return { sql: where.length ? `WHERE ${where.join(' AND ')}` : '', params }
}

export default async function statsRoutes(app, { pool, auth }) {
  const viewer = { preHandler: auth.requireRole('viewer') }

  app.get('/api/stats/overview', viewer, async (req) => {
    const s = filters(req.query, 'started_at', 'kiosk_id')
    const e = filters(req.query, 'ts', 'kiosk_id')
    const [sessions, modules, kiosks] = await Promise.all([
      pool.query(
        `SELECT count(*)::int AS total,
                count(*) FILTER (WHERE completed)::int AS completed,
                count(*) FILTER (WHERE language = 'hi')::int AS hindi,
                count(*) FILTER (WHERE language = 'en')::int AS english,
                count(*) FILTER (WHERE end_reason = 'idle')::int AS idle,
                round(avg(extract(epoch FROM ended_at - started_at)) FILTER (WHERE ended_at IS NOT NULL))::int AS avg_seconds
         FROM sessions ${s.sql}`,
        s.params
      ),
      pool.query(
        `SELECT count(*) FILTER (WHERE type = 'module_complete')::int AS modules_completed,
                count(*) FILTER (WHERE type = 'reward')::int AS challenges_accepted
         FROM events ${e.sql}`,
        e.params
      ),
      pool.query(
        `SELECT count(*)::int AS total,
                count(*) FILTER (WHERE last_seen_at > now() - interval '24 hours')::int AS seen_24h
         FROM kiosks WHERE active`
      )
    ])
    return { sessions: sessions.rows[0], activity: modules.rows[0], kiosks: kiosks.rows[0] }
  })

  app.get('/api/stats/daily', viewer, async (req) => {
    const s = filters(req.query, 'started_at', 'kiosk_id')
    const { rows } = await pool.query(
      `SELECT to_char((started_at AT TIME ZONE '${TZ}')::date, 'YYYY-MM-DD') AS day,
              count(*)::int AS sessions,
              count(*) FILTER (WHERE completed)::int AS completed
       FROM sessions ${s.sql} GROUP BY 1 ORDER BY 1`,
      s.params
    )
    return rows
  })

  app.get('/api/stats/hours', viewer, async (req) => {
    const s = filters(req.query, 'started_at', 'kiosk_id')
    const { rows } = await pool.query(
      `SELECT extract(hour FROM started_at AT TIME ZONE '${TZ}')::int AS hour, count(*)::int AS sessions
       FROM sessions ${s.sql} GROUP BY 1 ORDER BY 1`,
      s.params
    )
    return rows
  })

  // Per module: reach, completion and decision accuracy (right on the first try).
  app.get('/api/stats/modules', viewer, async (req) => {
    const e = filters(req.query, 'ts', 'kiosk_id')
    const { rows } = await pool.query(
      `SELECT module,
              count(*) FILTER (WHERE type = 'module_start')::int AS started,
              count(*) FILTER (WHERE type = 'module_complete')::int AS completed,
              count(*) FILTER (WHERE type = 'answer')::int AS answers,
              count(*) FILTER (WHERE type = 'answer' AND (data->>'attempt')::int = 1)::int AS first_attempts,
              count(*) FILTER (WHERE type = 'answer' AND (data->>'attempt')::int = 1
                                 AND (data->>'correct')::boolean)::int AS first_correct,
              count(*) FILTER (WHERE type = 'answer' AND (data->>'accepted')::boolean)::int AS thali_accepted,
              count(*) FILTER (WHERE type = 'answer' AND data ? 'accepted')::int AS thali_placements,
              count(*) FILTER (WHERE type = 'reward')::int AS challenges_accepted
       FROM events ${e.sql ? `${e.sql} AND module IS NOT NULL` : 'WHERE module IS NOT NULL'}
       GROUP BY module ORDER BY module`,
      e.params
    )
    return rows
  })

  // Which questions are hardest: first-try accuracy per round.
  app.get('/api/stats/rounds', viewer, async (req) => {
    const e = filters(req.query, 'ts', 'kiosk_id')
    const { rows } = await pool.query(
      `SELECT module, data->>'round' AS round,
              count(*)::int AS first_attempts,
              count(*) FILTER (WHERE (data->>'correct')::boolean)::int AS first_correct
       FROM events ${e.sql ? `${e.sql} AND` : 'WHERE'} type = 'answer' AND data ? 'round'
         AND (data->>'attempt')::int = 1
       GROUP BY 1, 2 ORDER BY 1, 2`,
      e.params
    )
    return rows
  })

  // Build My Thali: plate diversity and the foods children reach for.
  app.get('/api/stats/thali', viewer, async (req) => {
    const e = filters(req.query, 'ts', 'kiosk_id')
    const and = e.sql ? `${e.sql} AND` : 'WHERE'
    const [diversity, foods, summary] = await Promise.all([
      pool.query(
        `SELECT (data->>'groups')::int AS groups, count(*)::int AS plates
         FROM events ${and} type = 'module_complete' AND module = 'thali' GROUP BY 1 ORDER BY 1`,
        e.params
      ),
      pool.query(
        `SELECT data->>'food' AS food,
                count(*) FILTER (WHERE (data->>'accepted')::boolean)::int AS placed,
                count(*) FILTER (WHERE data->>'reason' = 'treat')::int AS treat_tries,
                count(*) FILTER (WHERE data->>'reason' = 'same_group')::int AS same_group_tries
         FROM events ${and} type = 'answer' AND module = 'thali' GROUP BY 1 ORDER BY 2 DESC, 3 DESC`,
        e.params
      ),
      pool.query(
        `SELECT count(*)::int AS plates,
                round(avg((data->>'groups')::numeric), 2)::float AS avg_groups,
                round(avg((data->>'treatsTried')::numeric), 2)::float AS avg_treats_tried,
                count(*) FILTER (WHERE (data->>'treatsTried')::int > 0)::int AS plates_with_swap
         FROM events ${and} type = 'module_complete' AND module = 'thali'`,
        e.params
      )
    ])
    return { summary: summary.rows[0], diversity: diversity.rows, foods: foods.rows }
  })

  // Where unfinished sessions stopped: the last screen each one reached.
  app.get('/api/stats/dropoff', viewer, async (req) => {
    const s = filters(req.query, 's.started_at', 's.kiosk_id')
    const { rows } = await pool.query(
      `SELECT step, count(*)::int AS sessions FROM (
         SELECT DISTINCT ON (s.id) s.id, coalesce(e.data->>'step', 'language') AS step
         FROM sessions s LEFT JOIN events e ON e.session_id = s.id AND e.type = 'screen'
         ${s.sql ? `${s.sql} AND` : 'WHERE'} NOT s.completed AND s.ended_at IS NOT NULL
         ORDER BY s.id, e.ts DESC
       ) last GROUP BY step ORDER BY sessions DESC`,
      s.params
    )
    return rows
  })

  app.get('/api/stats/export.csv', viewer, async (req, reply) => {
    const s = filters(req.query, 's.started_at', 's.kiosk_id')
    const { rows } = await pool.query(
      `SELECT s.id, k.name AS kiosk, s.started_at AT TIME ZONE '${TZ}' AS started_ist,
              s.ended_at AT TIME ZONE '${TZ}' AS ended_ist, s.language, s.completed, s.end_reason,
              (SELECT count(*) FROM events e WHERE e.session_id = s.id AND e.type = 'module_complete') AS modules_completed
       FROM sessions s JOIN kiosks k ON k.id = s.kiosk_id ${s.sql} ORDER BY s.started_at`,
      s.params
    )
    const cols = ['id', 'kiosk', 'started_ist', 'ended_ist', 'language', 'completed', 'end_reason', 'modules_completed']
    const esc = (v) => {
      const t = v == null ? '' : v instanceof Date ? v.toISOString() : String(v)
      return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
    }
    const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n')
    reply.header('content-type', 'text/csv; charset=utf-8')
    reply.header('content-disposition', 'attachment; filename="brb-kiosk-sessions.csv"')
    return csv
  })
}
