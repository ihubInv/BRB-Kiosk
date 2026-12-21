// Content editing: one shared draft, published as numbered versions that kiosks download.
import { audit } from '../db.js'
import { validatePack } from '../../../content/validate.mjs'

export default async function contentRoutes(app, { pool, auth }) {
  const viewer = { preHandler: auth.requireRole('viewer') }
  const editor = { preHandler: auth.requireRole('editor') }
  const admin = { preHandler: auth.requireRole('admin') }

  app.get('/api/content/draft', viewer, async () => {
    const { rows } = await pool.query(
      `SELECT d.pack, d.updated_at, u.email AS updated_by
       FROM content_draft d LEFT JOIN users u ON u.id = d.updated_by WHERE d.id = 1`
    )
    return rows[0]
  })

  // Saves the draft. Problems are returned so the editor can show them, but a draft
  // may be saved incomplete; only publishing requires a valid pack.
  app.put('/api/content/draft', { ...editor, bodyLimit: 10 * 1024 * 1024 }, async (req, reply) => {
    const pack = req.body?.pack
    if (!pack || typeof pack !== 'object') return reply.code(400).send({ error: 'pack is required' })
    await pool.query('UPDATE content_draft SET pack = $1, updated_by = $2, updated_at = now() WHERE id = 1', [
      pack,
      req.user.id
    ])
    await audit(pool, req.user.id, 'draft_save')
    return { ok: true, problems: validatePack({ ...pack, version: 1 }) }
  })

  app.post('/api/content/publish', editor, async (req, reply) => {
    const note = String(req.body?.note ?? '').slice(0, 500)
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      await client.query('LOCK TABLE content_versions IN EXCLUSIVE MODE')
      const { rows: d } = await client.query('SELECT pack FROM content_draft WHERE id = 1')
      const { rows: v } = await client.query('SELECT coalesce(max(version), 0)::int + 1 AS next FROM content_versions')
      const version = v[0].next
      const pack = { ...d[0].pack, format: 1, version, note, publishedAt: new Date().toISOString() }
      const problems = validatePack(pack)
      if (problems.length) {
        await client.query('ROLLBACK')
        return reply.code(400).send({ error: 'The content has problems', problems })
      }
      await client.query(
        'INSERT INTO content_versions (version, pack, note, published_by) VALUES ($1, $2, $3, $4)',
        [version, pack, note, req.user.id]
      )
      await client.query('COMMIT')
      await audit(pool, req.user.id, 'publish', { version, note })
      return { version }
    } catch (err) {
      await client.query('ROLLBACK').catch(() => {})
      throw err
    } finally {
      client.release()
    }
  })

  app.get('/api/content/versions', viewer, async () => {
    const { rows } = await pool.query(
      `SELECT v.version, v.note, v.published_at, u.email AS published_by,
              (SELECT count(*)::int FROM kiosks k WHERE k.active AND k.content_version = v.version) AS kiosks_on_it
       FROM content_versions v LEFT JOIN users u ON u.id = v.published_by ORDER BY v.version DESC`
    )
    return rows
  })

  app.get('/api/content/versions/:version', viewer, async (req, reply) => {
    const { rows } = await pool.query('SELECT pack FROM content_versions WHERE version = $1', [
      Number(req.params.version)
    ])
    if (!rows.length) return reply.code(404).send({ error: 'No such version' })
    return rows[0].pack
  })

  // Rollback = copy an old version into the draft, then publish it as a new version,
  // so kiosks always move forward and the history stays complete.
  app.post('/api/content/versions/:version/restore', admin, async (req, reply) => {
    const { rows } = await pool.query('SELECT pack FROM content_versions WHERE version = $1', [
      Number(req.params.version)
    ])
    if (!rows.length) return reply.code(404).send({ error: 'No such version' })
    await pool.query('UPDATE content_draft SET pack = $1, updated_by = $2, updated_at = now() WHERE id = 1', [
      rows[0].pack,
      req.user.id
    ])
    await audit(pool, req.user.id, 'restore_to_draft', { version: Number(req.params.version) })
    return { ok: true }
  })
}
