import { atalar, type BolumOkumaSonucu } from './bolumOkuma'

// F1-07: Ortak dayanak (TASARIM.md "Kilitsiz kayıt yöntemi" 5; DENETIM D4). Çakışan iki kaydın en yakın ortak
// dayanağı bulunur; birleştirmede (F1-08, F1-09) iki taraf bu kayda göre karşılaştırılır.
// Her kaydın kendisi ve ataları kümelenir, kesişim alınır. Kesişimde, başka bir ortak kaydın atası olmayan kayıtlar
// "en yakın" adaylardır:
// - Tek aday varsa ortak dayanak odur. Kayıtlardan biri diğerinin atasıysa ortak dayanak o kaydın kendisidir.
// - Aday yoksa (zincir kopuk; ortak kayıt klasörde görünmüyor) ortak dayanak yoktur.
// - Birden çok aday varsa (çapraz birleştirme) hangisinin esas alınacağı belli değildir; ortak dayanak "yok" döner,
//   adaylar bildirilir. Tahminle tek aday seçilmez.
// Bu iki durumda birleştirme, ortak değeri bilinmeyen alanlar kuralıyla yapılır (F1-09a, birlestirme.ts).

export interface OrtakDayanakSonucu {
  ortak: string | null // en yakın ortak dayanak; yoksa ya da belirsizse null
  adaylar: string[] // en yakın ortak kayıt adayları (n'e göre büyükten küçüğe)
}

export function ortakDayanak(sonuc: BolumOkumaSonucu, a: string, b: string): OrtakDayanakSonucu {
  for (const ad of [a, b]) {
    if (!sonuc.kayitlar.has(ad)) throw new Error(`Kayıt bölümde yok: ${ad}`)
  }
  const kume = (ad: string): Set<string> => new Set([ad, ...atalar(sonuc, ad)])
  const aKumesi = kume(a)
  const ortaklar = [...kume(b)].filter((ad) => aKumesi.has(ad))

  // Başka bir ortak kaydın atası olan ortak kayıt "en yakın" değildir.
  const dahaUzak = new Set<string>()
  for (const ad of ortaklar) for (const ata of atalar(sonuc, ad)) dahaUzak.add(ata)
  const adaylar = ortaklar
    .filter((ad) => !dahaUzak.has(ad))
    .sort((x, y) => sonuc.kayitlar.get(y)!.kayit.n - sonuc.kayitlar.get(x)!.kayit.n || (x < y ? -1 : x > y ? 1 : 0))

  return { ortak: adaylar.length === 1 ? adaylar[0] : null, adaylar }
}
