// Content pack checks, shared by the kiosk (before using a downloaded pack) and the
// server (before publishing). Returns a list of problems; empty means the pack is usable.
export function validatePack(pack) {
  const problems = []
  if (!pack || typeof pack !== 'object') return ['not an object']
  if (pack.format !== 1) problems.push('unknown format')
  if (!Number.isInteger(pack.version) || pack.version < 1) problems.push('bad version')
  if (!Array.isArray(pack.languages) || !pack.languages.length) problems.push('no languages')
  const langs = (pack.languages ?? []).map((l) => l.id)
  for (const l of langs) if (!pack.strings?.[l]) problems.push(`no strings for ${l}`)
  if (!Array.isArray(pack.modules) || !pack.modules.length) problems.push('no modules')
  for (const m of pack.modules ?? []) {
    if (!m.id || !m.title || !m.challenge || !m.badge) problems.push(`module ${m.id}: missing fields`)
    if (m.game === 'rounds' && m.rounds !== 'quiz') {
      if (!Array.isArray(m.rounds) || !m.rounds.length) problems.push(`module ${m.id}: no rounds`)
      for (const r of m.rounds ?? []) {
        const correct = (r.options ?? []).filter((o) => o.correct).length
        if ((r.options ?? []).length < 2 || correct !== 1) {
          problems.push(`round ${r.id}: needs 2+ options and exactly one correct`)
        }
      }
    }
  }
  const t = pack.thali
  if (!t?.groups?.length || !t?.foods?.length || !t?.lines) problems.push('thali incomplete')
  return problems
}
