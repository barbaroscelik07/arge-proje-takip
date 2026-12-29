import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { DurumRaporuKaynaklari } from '@arge/raporlar'

// F4-12, F4-13: Raporların içine giren dosyalar: dosya adı → depodaki klasörü. Program derlenirken out/main/kaynaklar klasörüne
// kopyalanır (electron.vite.config.ts); program internetten hiçbir şey yüklemez.
const YAZI_TIPLERI = [400, 600, 700].flatMap((agirlik) => ['latin', 'latin-ext'].map((kume) => `ibm-plex-sans-${kume}-${agirlik}-normal.woff2`))
export const RAPOR_KAYNAKLARI: Readonly<Record<string, string>> = {
  'MILESTONE.xlsx': 'ortak/raporlar/sablon',
  'arge_logo_1200.png': 'ortak/arayuz/logo',
  'arge_logo.svg': 'ortak/arayuz/logo',
  ...Object.fromEntries(YAZI_TIPLERI.map((ad) => [ad, 'ortak/arayuz/yazi_tipi']))
}

export type KaynakOku = (ad: string) => Promise<Buffer>
export const kaynakOkuyucu = (klasor: string): KaynakOku => (ad) => readFile(join(klasor, ad))

export async function durumKaynaklari(oku: KaynakOku): Promise<DurumRaporuKaynaklari> {
  return { logoSvg: (await oku('arge_logo.svg')).toString('utf8'), yaziTipleri: Object.fromEntries(await Promise.all(YAZI_TIPLERI.map(async (ad) => [ad, await oku(ad)] as const))) }
}
