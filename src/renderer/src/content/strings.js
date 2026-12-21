// UI text per language, from the active content pack (see pack.js).
import defaultPack from '@pack/default-pack.json'

export let LANGUAGES = defaultPack.languages
export let STRINGS = defaultPack.strings

export function applyStrings(pack) {
  LANGUAGES = pack.languages
  STRINGS = pack.strings
}
