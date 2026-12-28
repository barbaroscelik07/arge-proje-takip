import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { DurumRaporuKaynaklari, ProjeRaporuKaynaklari } from '../../../../ortak/raporlar/src/index.js'

const ARAYUZ = fileURLToPath(new URL('../../../../ortak/arayuz/', import.meta.url))
export const KAYNAKLAR: DurumRaporuKaynaklari & ProjeRaporuKaynaklari = {
  logoPng: readFileSync(`${ARAYUZ}logo/arge_logo_1200.png`),
  logoSvg: readFileSync(`${ARAYUZ}logo/arge_logo.svg`, 'utf8'),
  yaziTipleri: Object.fromEntries(readdirSync(`${ARAYUZ}yazi_tipi`).filter((a) => a.endsWith('.woff2')).map((a) => [a, readFileSync(`${ARAYUZ}yazi_tipi/${a}`)]))
}

// Proje Raporu'nun gizli sayfasına yazılan uydurma kimlikler.
export const KIMLIKLER = { proje: 'P-0042', klasorler: ['klasor_kimligi_r1_0a1b2c3d.dat'] }
