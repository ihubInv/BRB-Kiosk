import { SignJWT, jwtVerify } from 'jose'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

const ROLE_RANK = { viewer: 1, editor: 2, admin: 3 }

export function makeAuth({ jwtSecret, pool }) {
  const key = new TextEncoder().encode(jwtSecret)

  async function issueToken(user) {
    return new SignJWT({ role: user.role, email: user.email })
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(String(user.id))
      .setIssuedAt()
      .setExpirationTime('12h')
      .sign(key)
  }

  // Fastify preHandler: require a logged-in dashboard user with at least `role`.
  function requireRole(role) {
    return async (req, reply) => {
      const header = req.headers.authorization ?? ''
      const token = header.startsWith('Bearer ') ? header.slice(7) : null
      if (!token) return reply.code(401).send({ error: 'Login required' })
      try {
        const { payload } = await jwtVerify(token, key)
        const { rows } = await pool.query('SELECT id, email, name, role, active FROM users WHERE id = $1', [
          Number(payload.sub)
        ])
        const user = rows[0]
        if (!user || !user.active) return reply.code(401).send({ error: 'Login required' })
        if (ROLE_RANK[user.role] < ROLE_RANK[role]) return reply.code(403).send({ error: 'Not allowed' })
        req.user = user
      } catch {
        return reply.code(401).send({ error: 'Login required' })
      }
    }
  }

  // Fastify preHandler: kiosk calls carry "Bearer <kioskId>.<secret>".
  async function requireKiosk(req, reply) {
    const header = req.headers.authorization ?? ''
    const [id, secret] = header.startsWith('Bearer ') ? header.slice(7).split('.') : []
    if (!id || !secret || !/^[0-9a-f-]{36}$/i.test(id)) return reply.code(401).send({ error: 'Unknown kiosk' })
    const { rows } = await pool.query('SELECT id, key_hash, active FROM kiosks WHERE id = $1', [id])
    const kiosk = rows[0]
    if (!kiosk || !kiosk.active || !safeEqual(hashSecret(secret), kiosk.key_hash)) {
      return reply.code(401).send({ error: 'Unknown kiosk' })
    }
    req.kiosk = kiosk
  }

  return { issueToken, requireRole, requireKiosk }
}

export function newKioskSecret() {
  return randomBytes(24).toString('base64url')
}

export function hashSecret(secret) {
  return createHash('sha256').update(secret).digest('hex')
}

function safeEqual(a, b) {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}
