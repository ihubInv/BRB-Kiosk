// Dashboard login, users and kiosk registration.
import bcrypt from 'bcryptjs'
import { audit } from '../db.js'
import { hashSecret, newKioskSecret } from '../auth.js'

export default async function adminRoutes(app, { pool, auth, publicUrl }) {
  app.post(
    '/api/auth/login',
    { config: { rateLimit: { max: 10, timeWindow: '1 minute' } } },
    async (req, reply) => {
      const { email = '', password = '' } = req.body ?? {}
      const { rows } = await pool.query('SELECT * FROM users WHERE email = $1 AND active', [
        String(email).toLowerCase().trim()
      ])
      const user = rows[0]
      if (!user || !(await bcrypt.compare(String(password), user.password_hash))) {
        await new Promise((r) => setTimeout(r, 500))
        return reply.code(401).send({ error: 'Wrong email or password' })
      }
      await audit(pool, user.id, 'login')
      return {
        token: await auth.issueToken(user),
        user: { id: user.id, email: user.email, name: user.name, role: user.role }
      }
    }
  )

  app.get('/api/me', { preHandler: auth.requireRole('viewer') }, async (req) => req.user)

  // --- Users (admin only) ---
  app.get('/api/users', { preHandler: auth.requireRole('admin') }, async () => {
    const { rows } = await pool.query('SELECT id, email, name, role, active, created_at FROM users ORDER BY id')
    return rows
  })

  app.post('/api/users', { preHandler: auth.requireRole('admin') }, async (req, reply) => {
    const { email, name = '', password, role } = req.body ?? {}
    if (!email || !password || password.length < 10 || !['admin', 'editor', 'viewer'].includes(role)) {
      return reply.code(400).send({ error: 'Email, a role and a password of 10+ characters are required' })
    }
    const { rows } = await pool.query(
      `INSERT INTO users (email, name, password_hash, role) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING RETURNING id, email, name, role, active`,
      [email.toLowerCase().trim(), name, await bcrypt.hash(password, 12), role]
    )
    if (!rows.length) return reply.code(409).send({ error: 'That email already has an account' })
    await audit(pool, req.user.id, 'user_create', { email, role })
    return rows[0]
  })

  app.patch('/api/users/:id', { preHandler: auth.requireRole('admin') }, async (req, reply) => {
    const id = Number(req.params.id)
    const { role, active, password } = req.body ?? {}
    if (id === req.user.id && (active === false || (role && role !== 'admin'))) {
      return reply.code(400).send({ error: 'You cannot lock yourself out' })
    }
    if (role) await pool.query('UPDATE users SET role = $2 WHERE id = $1', [id, role])
    if (typeof active === 'boolean') await pool.query('UPDATE users SET active = $2 WHERE id = $1', [id, active])
    if (password) {
      if (password.length < 10) return reply.code(400).send({ error: 'Password needs 10+ characters' })
      await pool.query('UPDATE users SET password_hash = $2 WHERE id = $1', [id, await bcrypt.hash(password, 12)])
    }
    await audit(pool, req.user.id, 'user_update', { id, role, active, password: password ? 'changed' : undefined })
    return { ok: true }
  })

  // --- Kiosks ---
  app.get('/api/kiosks', { preHandler: auth.requireRole('viewer') }, async () => {
    const { rows } = await pool.query(
      `SELECT k.id, k.name, k.location, k.active, k.created_at, k.last_seen_at, k.app_version, k.content_version,
              (SELECT count(*)::int FROM sessions s WHERE s.kiosk_id = k.id) AS sessions
       FROM kiosks k ORDER BY k.created_at`
    )
    return rows
  })

  // Returns the kiosk's secret ONCE, inside the config file the kiosk needs.
  app.post('/api/kiosks', { preHandler: auth.requireRole('admin') }, async (req, reply) => {
    const { name, location = '' } = req.body ?? {}
    if (!name) return reply.code(400).send({ error: 'Name is required' })
    const secret = newKioskSecret()
    const { rows } = await pool.query(
      'INSERT INTO kiosks (name, location, key_hash) VALUES ($1, $2, $3) RETURNING id, name, location',
      [name, location, hashSecret(secret)]
    )
    await audit(pool, req.user.id, 'kiosk_create', { id: rows[0].id, name })
    return {
      kiosk: rows[0],
      config: { serverUrl: publicUrl, kioskId: rows[0].id, secret }
    }
  })

  app.patch('/api/kiosks/:id', { preHandler: auth.requireRole('admin') }, async (req) => {
    const { name, location, active } = req.body ?? {}
    await pool.query(
      `UPDATE kiosks SET name = coalesce($2, name), location = coalesce($3, location),
         active = coalesce($4, active) WHERE id = $1`,
      [req.params.id, name ?? null, location ?? null, typeof active === 'boolean' ? active : null]
    )
    await audit(pool, req.user.id, 'kiosk_update', { id: req.params.id, name, location, active })
    return { ok: true }
  })

  // A new secret, e.g. if a kiosk's config file was lost or exposed.
  app.post('/api/kiosks/:id/rotate-key', { preHandler: auth.requireRole('admin') }, async (req) => {
    const secret = newKioskSecret()
    await pool.query('UPDATE kiosks SET key_hash = $2 WHERE id = $1', [req.params.id, hashSecret(secret)])
    await audit(pool, req.user.id, 'kiosk_rotate_key', { id: req.params.id })
    return { config: { serverUrl: publicUrl, kioskId: req.params.id, secret } }
  })
}
