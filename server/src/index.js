// BRB kiosk central server: kiosk sync, analytics API, content packs, and the dashboard.
import Fastify from 'fastify'
import fastifyStatic from '@fastify/static'
import rateLimit from '@fastify/rate-limit'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { bootstrap, createPool } from './db.js'
import { makeAuth } from './auth.js'
import kioskRoutes from './routes/kiosk.js'
import adminRoutes from './routes/admin.js'
import statsRoutes from './routes/stats.js'
import contentRoutes from './routes/content.js'

const here = dirname(fileURLToPath(import.meta.url))

export async function buildServer(env = process.env) {
  const required = ['DATABASE_URL', 'JWT_SECRET']
  for (const k of required) if (!env[k]) throw new Error(`${k} is not set`)
  if (env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters')

  const app = Fastify({
    logger: { level: env.LOG_LEVEL ?? 'info' },
    trustProxy: true,
    bodyLimit: 1024 * 1024
  })
  const pool = createPool(env.DATABASE_URL)
  const auth = makeAuth({ jwtSecret: env.JWT_SECRET, pool })
  const publicUrl = (env.PUBLIC_URL ?? `http://localhost:${env.PORT ?? 8080}`).replace(/\/+$/, '')

  await bootstrap(pool, {
    adminEmail: env.ADMIN_EMAIL,
    adminPassword: env.ADMIN_PASSWORD,
    defaultPackPath: env.DEFAULT_PACK ?? resolve(here, '../../content/default-pack.json'),
    log: app.log
  })

  await app.register(rateLimit, { global: false })
  const deps = { pool, auth, publicUrl }
  await app.register(kioskRoutes, deps)
  await app.register(adminRoutes, deps)
  await app.register(statsRoutes, deps)
  await app.register(contentRoutes, deps)

  app.get('/api/health', async () => {
    await pool.query('SELECT 1')
    return { ok: true }
  })

  // The dashboard (built by dashboard/ into dashboard/dist), served from the same origin.
  const dashboardDir = env.DASHBOARD_DIR ?? resolve(here, '../../dashboard/dist')
  if (existsSync(dashboardDir)) {
    await app.register(fastifyStatic, { root: dashboardDir })
    app.setNotFoundHandler((req, reply) => {
      if (req.url.startsWith('/api/')) return reply.code(404).send({ error: 'Not found' })
      return reply.sendFile('index.html')
    })
  }

  app.addHook('onClose', () => pool.end())
  return app
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const app = await buildServer()
  await app.listen({ host: process.env.HOST ?? '0.0.0.0', port: Number(process.env.PORT ?? 8080) })
}

