// Content packs downloaded from the central server.
// A pack is only used after it has been fully written and validated; the kiosk always
// keeps the last good pack, and falls back to the built-in content if none is valid.
import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { validatePack } from '../../content/validate.mjs'

const dir = () => join(app.getPath('userData'), 'content')
const currentFile = () => join(dir(), 'current.json')

export function currentContentVersion() {
  return loadContent()?.version ?? 0
}

export function loadContent() {
  try {
    if (!existsSync(currentFile())) return null
    const pack = JSON.parse(readFileSync(currentFile(), 'utf8'))
    return validatePack(pack).length ? null : pack
  } catch {
    return null
  }
}

export function saveContent(pack) {
  const problems = validatePack(pack)
  if (problems.length) throw new Error(`Invalid content pack: ${problems.join('; ')}`)
  mkdirSync(dir(), { recursive: true })
  // Keep a copy of each version, then switch atomically.
  writeFileSync(join(dir(), `pack-${pack.version}.json`), JSON.stringify(pack))
  const tmp = `${currentFile()}.tmp`
  writeFileSync(tmp, JSON.stringify(pack))
  renameSync(tmp, currentFile())
}
