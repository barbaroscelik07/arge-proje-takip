import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { silinecekKayitlar, type BolumOkumaSonucu, type TemizlikKurali } from '../../../../ortak/veri/src/index'

// Temizlik kuralının seçtiği kayıtları siler (F5-34). Varsayılan: yalnızca revizyon koşulu (kayıtların tarihi çok eski sayılır).
export function temizle(klasor: string, s: BolumOkumaSonucu, ayar: { kural?: TemizlikKurali; simdi?: Date; programSemasi?: number } = {}): ReturnType<typeof silinecekKayitlar> {
  const sonuc = silinecekKayitlar(s, ayar.kural ?? { revizyon: 10, gun: 30 }, ayar.simdi ?? new Date('2030-01-01T00:00:00Z'), ayar.programSemasi)
  for (const ad of sonuc.silinecekler) rmSync(join(klasor, ad))
  return sonuc
}
