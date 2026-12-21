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
        checkRound(r, langs, problems)
      }
    }
  }
  for (const r of pack.quiz?.extraRounds ?? []) checkRound(r, langs, problems)
  const t = pack.thali
  if (!t?.groups?.length || !t?.foods?.length || !t?.lines) {
    problems.push('thali incomplete')
  } else {
    const groupIds = new Set(t.groups.map((g) => g.id))
    if (t.foods.length > 16) problems.push('thali: at most 16 foods fit on the tray')
    for (const f of t.foods) {
      const name = f.name?.en || f.id
      if (!f.emoji) problems.push(`thali food ${name}: needs a picture`)
      for (const l of langs) if (!f.name?.[l]) problems.push(`thali food ${name}: needs a ${l} name`)
      if (f.group != null && !groupIds.has(f.group)) problems.push(`thali food ${name}: unknown group`)
    }
    for (const g of groupIds) {
      if (!t.foods.some((f) => f.group === g)) problems.push(`thali: no food for the ${g} bowl`)
    }
  }
  return problems
}

function checkRound(r, langs, problems) {
  const label = `question "${r.prompt?.en || r.id}"`
  const options = r.options ?? []
  if (options.length < 2 || options.filter((o) => o.correct).length !== 1) {
    problems.push(`${label}: needs 2-3 choices and exactly one right answer`)
  }
  for (const key of ['prompt', 'praise', 'hint']) {
    for (const l of langs) if (!r[key]?.[l]) problems.push(`${label}: ${key} missing in ${l}`)
  }
  for (const o of options) {
    if (!o.emoji) problems.push(`${label}: a choice needs a picture`)
    for (const l of langs) if (!o.label?.[l]) problems.push(`${label}: a choice needs a ${l} label`)
  }
}
