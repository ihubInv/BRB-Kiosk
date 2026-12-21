// The four learning modules, from the active content pack (see pack.js).
// The built-in pack is content/default-pack.json at the repo root; the server's content
// editor publishes new packs in the same format.
//
// game: 'thali'  -> screens/ThaliGame.jsx (content in pack.thali)
// game: 'rounds' -> screens/RoundsGame.jsx: picture questions. A round has
//   prompt, options (2-3 cards, `correct: true` marks the answer), praise, hint,
//   optional reveal { emoji, counts: { optionId: n } } and collect (emoji for the tray).
// rounds: 'quiz' -> random mix from pack.quiz.poolFrom modules plus pack.quiz.extraRounds.
import defaultPack from '@pack/default-pack.json'

export let MODULES = defaultPack.modules
let QUIZ = defaultPack.quiz

export function applyModules(pack) {
  MODULES = pack.modules
  QUIZ = pack.quiz
}

export function getModule(id) {
  return MODULES.find((m) => m.id === id)
}

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// The rounds to play for a module. Quiz rounds and option order are shuffled.
export function roundsFor(module) {
  let rounds = module.rounds
  if (rounds === 'quiz') {
    const pool = MODULES.filter((m) => QUIZ.poolFrom.includes(m.id)).flatMap((m) => m.rounds)
    rounds = shuffle([...pool, ...(QUIZ.extraRounds ?? [])]).slice(0, QUIZ.length)
  }
  return rounds.map((r) => ({ ...r, options: shuffle(r.options) }))
}
