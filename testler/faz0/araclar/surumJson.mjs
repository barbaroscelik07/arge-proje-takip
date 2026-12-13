// F0-03: Derlenen klasöre sürüm numarasını taşıyan surum.json yazar.
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

export function surumBilgisi(paket) {
  return { surum: paket.version }
}

export function surumJsonYaz(hedefKlasor, paket) {
  const yol = join(hedefKlasor, 'surum.json')
  writeFileSync(yol, JSON.stringify(surumBilgisi(paket), null, 2) + '\n', 'utf8')
  return yol
}
