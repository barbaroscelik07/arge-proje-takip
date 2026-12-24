import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { DurumRaporuKaynaklari } from '../../../../ortak/raporlar/src/index.js'

const ARAYUZ = fileURLToPath(new URL('../../../../ortak/arayuz/', import.meta.url))
export const KAYNAKLAR: DurumRaporuKaynaklari = {
  logoSvg: readFileSync(`${ARAYUZ}logo/arge_logo.svg`, 'utf8'),
  yaziTipleri: Object.fromEntries(readdirSync(`${ARAYUZ}yazi_tipi`).filter((a) => a.endsWith('.woff2')).map((a) => [a, readFileSync(`${ARAYUZ}yazi_tipi/${a}`)]))
}
