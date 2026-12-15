import { atalar, type BolumOkumaSonucu } from './bolumOkuma'

// F1-06: Çakışma bulma (TASARIM.md "Kilitsiz kayıt yöntemi" 4; DENETIM D4). Esas kayıt (en yüksek n'li geçerli kayıt)
// ve dayanak zinciriyle ulaşılan ataları "bağlı" kayıtlardır. Bunların dışında kalan her geçerli kayıt çakışmadır;
// yalnızca aynı n'ye bakılmaz (ör. A r6 ve r7'yi yazarken B'nin görmeden yazdığı kendi r6'sı, en yüksek n A'nın
// r7'si olsa da çakışmadır). Bozuk dosyalar (D2) kayıt sayılmaz, çakışma da sayılmaz.
// Esasın zincirinde dayanağı klasörde bulunmayan bir yer varsa (silinmiş eski kayıt ya da listede henüz görünmeyen
// dosya) "kopukDayanaklar" içinde bildirilir. Kopuğun altında kalan kayıtların bağlı olduğu kanıtlanamaz; hiçbir
// veri sessizce ezilmesin diye bunlar da çakışma sayılır.

export interface CakismaSonucu {
  bagli: string[] // esas ve ataları (n'e göre büyükten küçüğe)
  cakisanlar: string[] // esasa dayanak zinciriyle bağlanmayan geçerli kayıtlar (n'e göre büyükten küçüğe)
  dalUclari: string[] // çakışan kayıtlardan üzerine başka kayıt yapılmamış olanlar (her dalın en son kaydı)
  kopukDayanaklar: string[] // esasın zincirinde anılan ama klasörde geçerli olarak bulunmayan adlar
}

export function cakismalariBul(sonuc: BolumOkumaSonucu): CakismaSonucu {
  if (sonuc.esas === null) return { bagli: [], cakisanlar: [], dalUclari: [], kopukDayanaklar: [] }
  const esas = sonuc.esas.ad
  const bagli = [esas, ...atalar(sonuc, esas)]
  const bagliKume = new Set(bagli)

  const sira = (x: string, y: string): number => {
    const nx = sonuc.kayitlar.get(x)!.kayit.n
    const ny = sonuc.kayitlar.get(y)!.kayit.n
    return ny - nx || (x < y ? -1 : x > y ? 1 : 0)
  }
  const cakisanlar = [...sonuc.kayitlar.keys()].filter((ad) => !bagliKume.has(ad)).sort(sira)
  const dalUclari = cakisanlar.filter((ad) => (sonuc.cocuklar.get(ad) ?? []).length === 0)

  const kopuk = new Set<string>()
  for (const ad of bagli) {
    for (const d of sonuc.kayitlar.get(ad)!.kayit.dayanak) {
      if (!sonuc.kayitlar.has(d)) kopuk.add(d)
    }
  }
  return { bagli, cakisanlar, dalUclari, kopukDayanaklar: [...kopuk].sort() }
}
