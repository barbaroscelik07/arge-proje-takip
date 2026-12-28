import type { TabloAlani, TabloDegeri } from '../../kopru'
import type { ProjeSatiri } from './projelerListesi'
import { ozetDegeri, type ProjeDegisikligi } from './tabloAlanlari'

// F2-32: Bu oturumda tabloda yapılan işlemler, eskiden yeniye. Yalnızca kullanıcının kendi değişiklikleri tutulur;
// yazılmayan ya da çakışma sorusuna kalan hücreler geçmişten çıkarılır. Program kapanınca silinir.
export type HucreIslemi = ProjeDegisikligi[]
// F3-24: çöp kutusuna taşıma (copte) ya da geri yükleme
export interface CopIslemi {
  kimlikler: string[] // sonuç gelince yalnızca yapılanlar kalır
  copte: boolean
  bitti?: true // sonucu geldi
}
export type GeriAlinabilir = HucreIslemi | CopIslemi
export const copIslemiMi = (g: GeriAlinabilir): g is CopIslemi => !Array.isArray(g)

// İşlemi geri alan değişiklikler. Görülen değer, kullanıcının kendi yazdığı değerdir: alanı bu arada başkası
// değiştirdiyse ana süreç bunu fark eder ve çakışma sorusu çıkar (D12). Zaten eski değerinde olan hücre atlanır.
export function geriAlmaDegisiklikleri(islem: HucreIslemi, satirlar: readonly ProjeSatiri[]): ProjeDegisikligi[] {
  return islem.flatMap(({ kimlik, hucreler }) => {
    const s = satirlar.find((x) => x.kimlik === kimlik)
    const geri = hucreler
      .map((h) => ({ alan: h.alan, gorulen: h.yeni as unknown, yeni: (h.gorulen === '' ? null : h.gorulen) as TabloDegeri }))
      .filter((h) => s === undefined || (ozetDegeri(s.ozet, h.alan) || null) !== h.yeni)
    return geri.length === 0 ? [] : [{ kimlik, hucreler: geri }]
  })
}

// İşlemden bir projenin bazı hücrelerini çıkarır.
export const hucreleriCikar = (islem: HucreIslemi, kimlik: string, alanlar: readonly TabloAlani[]): HucreIslemi =>
  islem.map((d) => (d.kimlik === kimlik ? { kimlik, hucreler: d.hucreler.filter((h) => !alanlar.includes(h.alan)) } : d)).filter((d) => d.hucreler.length > 0)
