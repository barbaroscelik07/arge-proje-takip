import type { BolumOkumaSonucu } from './bolumOkuma'
import { cakismalariBul } from './cakismaBulma'

// F3-23: Projenin çöp kutusu kaydı (TASARIM.md "Projeyi çöp kutusuna taşıma" 3). Klasör taşınmaz, dosya silinmez; projeye
// normal kayıt kurallarıyla bu bölüm yazılır: { cop: { copte, tarih } }. Kişi bilgisi yazılmaz. Bölüm ilk taşımada
// oluşur; kaydı olmayan proje çöpte değildir. Aynı bilgi özette de durur (ozetIcerigi.ts → copte).
export const COP_BOLUMU = 'cop_kutusu'

export interface CopBilgisi {
  copte: boolean
  tarih: string // taşımanın ya da geri yüklemenin zamanı (ISO 8601)
}
export interface CopVerisi {
  cop: CopBilgisi
}

export function copBilgisiMi(x: unknown): x is CopBilgisi {
  if (typeof x !== 'object' || x === null) return false
  const { copte, tarih } = x as Partial<CopBilgisi>
  return typeof copte === 'boolean' && typeof tarih === 'string' && Object.keys(x).length === 2
}

// Aynı anda yapılan iki işlem soru sorulmadan birleşir: geri yükleme taşımaya üstün gelir; iki taşıma (ya da iki geri
// yükleme) tek işlemdir, ilkinin zamanı kalır.
export function copBirlesimi(a: CopBilgisi, b: CopBilgisi): CopBilgisi {
  if (a.copte !== b.copte) return a.copte ? b : a
  return a.tarih <= b.tarih ? a : b
}

export function copBilgisi(veri: unknown): CopBilgisi | null {
  const cop = (veri as Partial<CopVerisi> | null | undefined)?.cop
  return copBilgisiMi(cop) ? cop : null
}

// Proje çöpteyse taşındığı zaman, değilse null.
export function copTarihi(veri: unknown): string | null {
  const c = copBilgisi(veri)
  return c?.copte === true ? c.tarih : null
}

// Bölümün son hali. Henüz birleştirilmemiş dal varsa birleşince ne olacaksa odur.
export function copDurumu(s: BolumOkumaSonucu | undefined): CopBilgisi | null {
  if (s === undefined || s.esas === null) return null
  const uclar = [s.esas, ...cakismalariBul(s).dalUclari.map((ad) => s.kayitlar.get(ad)!)]
  return uclar.map((u) => copBilgisi(u.kayit.veri)).reduce((a, b) => (a === null || b === null ? (a ?? b) : copBirlesimi(a, b)), null)
}
