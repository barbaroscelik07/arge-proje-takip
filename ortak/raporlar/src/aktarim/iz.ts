import type { HamDeger } from './sayfa.js'
import { bosTarihMi } from './bos.js'

// Hücre izi (F3-12): okuyucular modele yazdıkları her hücreyi işaretler. İşaretlenmeyen dolu hücreler
// "Excel'den aktarılan notlar"a gider; böylece hiçbir bilgi sessizce kaybolmaz.
export class OkumaIzi {
  private readonly okunan = new Map<HamDeger[], Set<number>>()

  okundu(satir: HamDeger[], ...sutunlar: number[]): void {
    const kume = this.okunan.get(satir) ?? new Set<number>()
    sutunlar.forEach((s) => kume.add(s))
    this.okunan.set(satir, kume)
  }

  // Hücreyi okur; değer çıktıysa işaretler. Okunamayan dolu hücre işaretsiz kalır ve notlara gider.
  al<T>(satir: HamDeger[], sutun: number | undefined, oku: (v: HamDeger) => T | null): T | null {
    if (sutun === undefined) return null
    const deger = oku(satir[sutun] ?? null)
    if (deger !== null) this.okundu(satir, sutun)
    return deger
  }

  // Satırdaki dolu ama işaretlenmemiş hücrelerin sütunları (boş sayılanlar hariç).
  kalanlar(satir: HamDeger[]): number[] {
    const kume = this.okunan.get(satir)
    return satir.flatMap((v, i) => (bosTarihMi(v) || kume?.has(i) ? [] : [i]))
  }
}

// Hücrenin notlardaki yazılışı: tarih gg.aa.yyyy, sayı virgüllü.
export function hucreYazisi(v: HamDeger): string {
  if (v === null) return ''
  if (v instanceof Date) return `${String(v.getDate()).padStart(2, '0')}.${String(v.getMonth() + 1).padStart(2, '0')}.${v.getFullYear()}`
  if (typeof v === 'number') return String(v).replace('.', ',')
  if (typeof v === 'boolean') return v ? 'Evet' : 'Hayır'
  return v.trim()
}
