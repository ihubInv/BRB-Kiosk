// Content for the "Build My Thali" game, from the active content pack (see pack.js).
import defaultPack from '@pack/default-pack.json'

export let GROUPS = defaultPack.thali.groups
export let FOODS = defaultPack.thali.foods
export let MIN_GROUPS_TO_FINISH = defaultPack.thali.minGroupsToFinish
export let LINES = defaultPack.thali.lines

export function applyThali(pack) {
  GROUPS = pack.thali.groups
  FOODS = pack.thali.foods
  MIN_GROUPS_TO_FINISH = pack.thali.minGroupsToFinish
  LINES = pack.thali.lines
}

// Spoken lines. {food} and {group} are filled in at runtime.
export function line(lang, key, vars = {}) {
  return (LINES[lang]?.[key] ?? '').replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '')
}
