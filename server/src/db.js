import pg from 'pg'
import bcrypt from 'bcryptjs'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))

export function createPool(connectionString) {
  return new pg.Pool({ connectionString, max: 10 })
}

// Creates tables, the first admin and the first content draft if they don't exist yet.
export async function bootstrap(pool, { adminEmail, adminPassword, defaultPackPath, log }) {
  await pool.query(readFileSync(join(here, 'schema.sql'), 'utf8'))

  const { rows: users } = await pool.query('SELECT count(*)::int AS n FROM users')
  if (users[0].n === 0) {
    if (adminEmail && adminPassword) {
      await pool.query(
        "INSERT INTO users (email, name, password_hash, role) VALUES ($1, 'Administrator', $2, 'admin')",
        [adminEmail.toLowerCase(), await bcrypt.hash(adminPassword, 12)]
      )
      log.info(`Created first admin user ${adminEmail}`)
    } else {
      log.warn('No users yet: set ADMIN_EMAIL and ADMIN_PASSWORD to create the first admin')
    }
  }

  const { rows: draft } = await pool.query('SELECT 1 FROM content_draft WHERE id = 1')
  if (!draft.length) {
    const pack = JSON.parse(readFileSync(defaultPackPath, 'utf8'))
    await pool.query('INSERT INTO content_draft (id, pack) VALUES (1, $1)', [pack])
    log.info('Seeded content draft from the built-in pack')
  }
}

export async function audit(pool, userId, action, detail = null) {
  await pool.query('INSERT INTO audit_log (user_id, action, detail) VALUES ($1, $2, $3)', [
    userId,
    action,
    detail
  ])
}
