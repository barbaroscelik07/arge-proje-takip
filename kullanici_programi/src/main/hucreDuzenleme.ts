import { join } from 'node:path'
import { ayniTabloDegeri, bolumuOku, farkliAlanlar, tabloAlaniDegeri, tabloAlaniMi, tabloAlaniniDegistir, tabloDegeriGecerli, type BilgiDosyasiVerisi, type BolumOkumaSonucu } from '@arge/veri'
import { hicbiriYazilmadi, type DegisiklikIstegi, type HucreIstegi, type HucreSonucu } from '../kopru'
import type { YoldakiHucre } from './canliDegerler'
import type { OtomatikKayit } from './otomatikKayit'
import { bolumuBul, devamEdenKendiKaydi, istekHatasi, yazmaIsi, yerelKopyaKlasoru, type VeriOrtami } from './veriIsleyicileri'

// F2-29: Projeler tablosunda düzenleme. Ekran yalnızca hücrelerin görülen ve yeni değerini gönderir; değişiklik burada
// genel bölümünün verisine çevrilir ve otomatik kayda (F2-24) verilir. Yazma kuralları orada ve merkezi yazma
// işlevindedir; burada dosya yazılmaz.
// - Aynı projenin istekleri geldikleri sırayla işlenir. Bir istekteki çakışmayan hücreler tek değişikliktir; çakışan ya
//   da yazılamayan hücre ötekilerin yazılmasını engellemez.
// - Alanın değeri ekranda görülenle aynıysa (ya da görülen, programın henüz saklanmamış kendi değişikliğiyse) değişiklik
//   son kaydın üstüne uygulanır.
// - F2-61: Değilse ama alandaki değeri bu program yazdıysa (ör. kartta; ekran henüz yenilenmedi) başkasının değişikliği
//   sayılmaz: soru çıkmaz, son değer kalır.
// - Değilse alanı bu arada başkası değiştirmiştir (D12): değişiklik, görülen değerin durduğu kayda dayanan bir dal
//   olarak hemen yazılır. Başkasının değeri ezilmez; çakışma sorusu çıkar (F2-25). Görülen değerin durduğu kayıt
//   bulunamazsa o hücre yazılmaz.
// - İş, yazmaIsi kapısından geçer: kapanış onu bekler ve değişikliği yazma adımında saklar (MIM-55).
const BOLUM = 'genel'
type Hucreler = HucreIstegi['hucreler']
export const AG_OKUMA_SURESI_MS = 5000 // ağ bu sürede yanıt vermezse yerel kopya okunur (kapanışın bekleme süresinden kısa)

export function hucreDuzenleyici(o: VeriOrtami, oto: OtomatikKayit, okumaSuresi = AG_OKUMA_SURESI_MS): (istek: HucreIstegi) => Promise<HucreSonucu> {
  const siralar = new Map<string, Promise<unknown>>()
  return async (istek) => {
    const hata = istegiDenetle(istek)
    if (hata !== null) return hicbiriYazilmadi(Array.isArray(istek?.hucreler) ? istek.hucreler : [], hata)
    const kilitliyken = (): HucreSonucu => hicbiriYazilmadi(istek.hucreler, 'AKTARILIYOR') // F3-18
    const is = yazmaIsi(o, () => oto.projeIsi(istek.kimlik, kilitliyken, () => {
      const sira = siralar.get(istek.kimlik) ?? Promise.resolve()
      // Sırada beklerken de "yolda"dır: kart, listedeki son değeri hemen gösterir (F2-61).
      const bu = oto.canli.yoldayken(istek, (yoldakiler) => sira.then(() => degistir(o, oto, istek.kimlik, yoldakiler, okumaSuresi))).catch((): HucreSonucu => hicbiriYazilmadi(istek.hucreler, 'BEKLENMEYEN'))
      siralar.set(istek.kimlik, bu)
      return bu
    }))
    return is ?? hicbiriYazilmadi(istek.hucreler, 'KAPANIS')
  }
}

function istegiDenetle(istek: HucreIstegi): string | null {
  const hata = istekHatasi({ kimlik: istek?.kimlik, bolum: BOLUM, dayanak: null, veri: null })
  if (hata !== null) return hata
  if (!Array.isArray(istek.hucreler) || istek.hucreler.length === 0) return 'HUCRE_YOK'
  return istek.hucreler.every((h) => tabloAlaniMi(h?.alan) && tabloDegeriGecerli(h.alan, h.yeni)) ? null : 'GECERSIZ_DEGER'
}

export async function bolumuSureliOku(o: VeriOrtami, kimlik: string, bolum: string, sure: number): Promise<BolumOkumaSonucu | null> {
  let z: ReturnType<typeof setTimeout> | undefined
  const s = await Promise.race([bolumuBul(o, kimlik, bolum), new Promise<'geç'>((r) => (z = setTimeout(() => r('geç'), sure)))])
  clearTimeout(z)
  return s === 'geç' ? bolumuOku(join(yerelKopyaKlasoru(o), 'projeler', kimlik), bolum).catch(() => null) : s
}

// Verideki alanları değiştirir. Alanların projede olduğu önceden denetlenir.
function uygula(veri: unknown, hucreler: Hucreler, hangi: 'gorulen' | 'yeni'): BilgiDosyasiVerisi {
  return hucreler.reduce((v, h) => tabloAlaniniDegistir(v, h.alan, h[hangi]) ?? v, veri as BilgiDosyasiVerisi)
}

async function degistir(o: VeriOrtami, oto: OtomatikKayit, kimlik: string, yoldakiler: readonly YoldakiHucre[], okumaSuresi: number): Promise<HucreSonucu> {
  const tutulanOnce = oto.tutulanVeri(kimlik, BOLUM) // okuma sürerken kaydı bitebilir
  const s = await bolumuSureliOku(o, kimlik, BOLUM, okumaSuresi)
  if (s === null || s.esas === null) return hicbiriYazilmadi(yoldakiler, 'OKUNAMADI')
  const kendi = await devamEdenKendiKaydi(o, kimlik, BOLUM, s.esas.ad)
  const son = kendi ?? s.esas
  const guncel = oto.tutulanVeri(kimlik, BOLUM) ?? son.kayit.veri
  const hucreler: Hucreler = yoldakiler
    .filter((h) => !h.gecersiz) // F2-61: okuma sürerken alan kartta değişti; son değer kalır
    .map(({ alan, gorulen, yeni }) => {
      const kendimiz = oto.canli.bizimMi(kimlik, BOLUM, guncel, farkliAlanlar(uygula(guncel, [{ alan, gorulen, yeni }], 'gorulen'), guncel))
      return { alan, gorulen: kendimiz ? tabloAlaniDegeri(guncel, alan) : gorulen, yeni }
    })
  const veriler = [son.kayit.veri, oto.tutulanVeri(kimlik, BOLUM), tutulanOnce].filter((v) => v !== undefined)
  const sonuc: HucreSonucu = { cakisma: [], yazilmayan: [] }
  const yazilmadi = (liste: Hucreler, hata: string): void => void sonuc.yazilmayan.push(...hicbiriYazilmadi(liste, hata).yazilmayan)

  const ver = (d: Omit<DegisiklikIstegi, 'kimlik' | 'bolum' | 'onceki' | 'veri'>, taban: unknown, liste: Hucreler): boolean => {
    const r = oto.canli.tablodan(() => oto.degisiklik({ kimlik, bolum: BOLUM, ...d, onceki: uygula(taban, liste, 'gorulen'), veri: uygula(taban, liste, 'yeni') }, true))
    if (r.durum !== 'alındı') yazilmadi(liste, r.hata)
    return r.durum === 'alındı'
  }

  const alaniOlan = hucreler.filter((h) => tabloAlaniniDegistir(son.kayit.veri as BilgiDosyasiVerisi, h.alan, null) !== null)
  yazilmadi(hucreler.filter((h) => !alaniOlan.includes(h)), 'ALAN_YOK')
  const degismeyen = alaniOlan.filter((h) => veriler.some((v) => ayniTabloDegeri(h.alan, tabloAlaniDegeri(v, h.alan), h.gorulen)))
  // Başkası aynı değeri yazmışsa yapılacak bir şey yoktur.
  const degisen = alaniOlan.filter((h) => !degismeyen.includes(h) && !ayniTabloDegeri(h.alan, tabloAlaniDegeri(son.kayit.veri, h.alan), h.yeni))
  if (degismeyen.length > 0) ver({ dayanak: son.ad }, son.kayit.veri, degismeyen)
  if (degisen.length === 0) return sonuc

  // Dal, bekleyen değişiklikle birleşmemelidir: önce o kaydedilir.
  if (oto.tutulanVeri(kimlik, BOLUM) !== undefined) await oto.hemenKaydet(kimlik, BOLUM)
  const ata = oto.tutulanVeri(kimlik, BOLUM) !== undefined ? null : enYeniAta(s, son.kayit.dayanak, (veri) => degisen.every((h) => ayniTabloDegeri(h.alan, tabloAlaniDegeri(veri, h.alan), h.gorulen)))
  if (ata === null) yazilmadi(degisen, 'DEGISTI')
  else if (ver({ dayanak: ata.ad, dalda: true }, ata.kayit.veri, degisen)) {
    await oto.hemenKaydet(kimlik, BOLUM)
    sonuc.cakisma = degisen.map((h) => h.alan)
  }
  return sonuc
}

// Verilen kayıtlar ve ataları ile esas kaydın ataları içinde uygun veriyi taşıyan en yeni kayıt; ör. hücrelerin görülen
// değerlerinin durduğu kayıt.
export function enYeniAta(s: BolumOkumaSonucu, baslangic: readonly string[], uygunMu: (veri: unknown) => boolean): NonNullable<BolumOkumaSonucu['esas']> | null {
  const goruldu = new Set<string>()
  const sira = [...baslangic, ...(s.esas?.kayit.dayanak ?? [])]
  let bulunan: NonNullable<BolumOkumaSonucu['esas']> | null = null
  while (sira.length > 0) {
    const ad = sira.pop()!
    const k = s.kayitlar.get(ad)
    if (goruldu.has(ad) || k === undefined) continue
    goruldu.add(ad)
    sira.push(...k.kayit.dayanak)
    if (uygunMu(k.kayit.veri) && (bulunan === null || k.kayit.n > bulunan.kayit.n)) bulunan = { ad, kayit: k.kayit }
  }
  return bulunan
}
