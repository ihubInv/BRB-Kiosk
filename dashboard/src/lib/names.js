// Friendly names for ids in the data, taken from the built-in content pack.
import pack from '@pack/default-pack.json'

const modules = Object.fromEntries(pack.modules.map((m) => [m.id, `${m.emoji} ${m.title.en}`]))
const foods = Object.fromEntries(pack.thali.foods.map((f) => [f.id, `${f.emoji} ${f.name.en}`]))
const rounds = Object.fromEntries(
  pack.modules
    .flatMap((m) => (Array.isArray(m.rounds) ? m.rounds : []))
    .concat(pack.quiz.extraRounds)
    .map((r) => [r.id, r.prompt.en])
)
const steps = {
  language: 'Choose language',
  menu: 'Mission menu',
  game: 'Playing a module',
  challenge: 'Home challenge',
  conclude: 'Reward screen',
  goodbye: 'Goodbye'
}

export const moduleName = (id) => modules[id] ?? id
export const foodName = (id) => foods[id] ?? id
export const roundName = (id) => rounds[id] ?? id
export const stepName = (id) => steps[id] ?? id
