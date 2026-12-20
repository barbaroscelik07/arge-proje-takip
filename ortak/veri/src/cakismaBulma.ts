import { atalar, type BolumOkumaSonucu } from './bolumOkuma'
import { donusumYedekleri } from './semaSurumu'

// F1-06: Çakışma bulma (TASARIM.md "Kilitsiz kayıt yöntemi" 4; DENETIM D4). Esas kayıt (en yüksek n'li geçerli kayıt)
// ve dayanak zinciriyle ulaşılan ataları "bağlı" kayıtlardır. Bunların dışında kalan her geçerli kayıt çakışmadır;
// yalnızca aynı n'ye bakılmaz (ör. A r6 ve r7'yi yazarken B'nin görmeden yazdığı kendi r6'sı, en yüksek n A'nın
// r7'si olsa da çakışmadır). Bozuk dosyalar (D2) kayıt sayılmaz, çakışma da sayılmaz.
// Esasın zincirinde dayanağı klasörde bulunmayan bir yer varsa (silinmiş eski kayıt ya da listede henüz görünmeyen
// dosya) "kopukDayanaklar" içinde bildirilir. Kopuğun altında kalan kayıtların bağlı olduğu kanıtlanamaz; hiçbir
// veri sessizce ezilmesin diye bunlar da çakışma sayılır.
// F1-15: Dönüşüm yedeği (eski şemanın son kaydı) temizlikten sonra esasın zincirinin altında kopuk kalır. Böyle bir yedek
// çakışma sayılmaz, "yedekler" listesinde döner. Esasın zincirinin en alt n'inden aşağıda değilse (zincire bağlı
// eski şemalı gerçek bir dal olabilir) yedek de olsa çakışma sayılır; böylece hiçbir değişiklik sessizce kaybolmaz.

export interface CakismaSonucu {
  bagli: string[] // esas ve ataları (n'e göre büyükten küçüğe)
  cakisanlar: string[] // esasa dayanak zinciriyle bağlanmayan geçerli kayıtlar (n'e göre büyükten küçüğe)
  dalUclari: string[] // çakışan kayıtlardan üzerine başka kayıt yapılmamış olanlar (her dalın en son kaydı)
  kopukDayanaklar: string[] // esasın zincirinde anılan ama klasörde geçerli olarak bulunmayan adlar
  yedekler: string[] // F1-15: esasın zincirinin altında kopuk kalan dönüşüm yedekleri (çakışma sayılmaz)
}

export function cakismalariBul(sonuc: BolumOkumaSonucu): CakismaSonucu {
  if (sonuc.esas === null) return { bagli: [], cakisanlar: [], dalUclari: [], kopukDayanaklar: [], yedekler: [] }
  const esas = sonuc.esas.ad
  const bagli = [esas, ...atalar(sonuc, esas)]
  const bagliKume = new Set(bagli)

  const sira = (x: string, y: string): number => {
    const nx = sonuc.kayitlar.get(x)!.kayit.n
    const ny = sonuc.kayitlar.get(y)!.kayit.n
    return ny - nx || (x < y ? -1 : x > y ? 1 : 0)
  }
  const enAltBagliN = Math.min(...bagli.map((ad) => sonuc.kayitlar.get(ad)!.kayit.n))
  const yedekKumesi = new Set(donusumYedekleri(sonuc))
  const yedekler: string[] = []
  const cakisanlar = [...sonuc.kayitlar.keys()]
    .filter((ad) => {
      if (bagliKume.has(ad)) return false
      if (yedekKumesi.has(ad) && sonuc.kayitlar.get(ad)!.kayit.n < enAltBagliN) {
        yedekler.push(ad)
        return false
      }
      return true
    })
    .sort(sira)
  const dalUclari = cakisanlar.filter((ad) => (sonuc.cocuklar.get(ad) ?? []).length === 0)

  const kopuk = new Set<string>()
  for (const ad of bagli) {
    for (const d of sonuc.kayitlar.get(ad)!.kayit.dayanak) {
      if (!sonuc.kayitlar.has(d)) kopuk.add(d)
    }
  }
  return { bagli, cakisanlar, dalUclari, kopukDayanaklar: [...kopuk].sort(), yedekler: yedekler.sort(sira) }
}
