// The active content pack. The kiosk starts with the built-in pack and switches to the
// newest pack downloaded from the server, if main process validated one (see src/main/content.js).
import defaultPack from '@pack/default-pack.json'
import { applyStrings } from './strings'
import { applyThali } from './thali'
import { applyModules } from './modules'

export let activePack = defaultPack

export function applyPack(pack) {
  try {
    applyStrings(pack)
    applyThali(pack)
    applyModules(pack)
    activePack = pack
  } catch (err) {
    console.error('Content pack rejected, using built-in content', err)
    applyStrings(defaultPack)
    applyThali(defaultPack)
    applyModules(defaultPack)
    activePack = defaultPack
  }
  return activePack.version
}
