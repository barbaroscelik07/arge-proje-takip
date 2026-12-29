import { RaporKartlari, UstAlan } from '@arge/arayuz'
import type { Raporlar } from './useRaporlar'

// F4-11: Raporlar ekranı (TASARIM.md "Raporlar › Ortak kurallar" 2 ve 11): üç rapor kartı.
export function RaporlarEkrani({ raporlar }: { raporlar: Raporlar }) {
  return (
    <>
      <UstAlan baslik="Raporlar" />
      <RaporKartlari onRaporAl={(rapor) => raporlar.al(rapor)} hazirlaniyor={raporlar.hazirlaniyor} />
    </>
  )
}
