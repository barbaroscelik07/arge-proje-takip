import { bakimDenetimi, type BakimAyari } from './bakimModu'
import { unlink } from 'node:fs/promises'
import { join } from 'node:path'
import type { BolumOkumaSonucu } from './bolumOkuma'
import { cakismalariBul } from './cakismaBulma'
import { ortakDayanak } from './ortakDayanak'
import { donusumYedekleri, semaDenetimi } from './semaSurumu'

// F1-10: Eski kayıt temizliği (TASARIM.md "Kilitsiz kayıt yöntemi" 6, "Faz 1 öncesi kararlar" 3, 4 ve 6; DENETIM D4).
// Esas kayıttan (en yüksek n'li geçerli kayıt) 10 revizyondan fazla geride kalan geçerli kayıtlar silinir: esas r25 ise
// r1–r14 silinir, r15–r25 kalır. Şunlar silinmez:
// - Birleştirilmemiş dalların (F1-06 çakışanlar) bütün kayıtları ve dalın çıktığı ortak dayanak (F1-07). Birden fazla en
//   yakın ortak dayanak varsa (çapraz birleştirme) adayların hepsi korunur. Ortak dayanaklara esastan ulaşılabilsin diye
//   esasın zincirinde en alttaki adayın n'inden aşağı inilmez; bunun altındaki eski kayıtlar silinir.
// - Bir dalın hiç ortak dayanak adayı yoksa (iki ayrı başlangıç ya da kopuk zincir) o turda hiçbir şey silinmez.
// - Dönüşüm yedekleri (F1-15): eski her şema sürümünün son kaydı (donusumYedekleri). Ayrıca dışarıdan verilen korunacak
//   kayıtlar.
// - Bozuk (okunamayan ya da biçimi geçersiz) dosyalar: bozuk kayıt otomatik olarak silinmez ("Faz 1 öncesi kararlar" 6).
// Silme yalnızca unlink'tir; hiçbir dosyanın üzerine yazılmaz, adı değiştirilmez. Başka bir bilgisayar aynı dosyayı
// önce sildiyse (ENOENT) bu hata sayılmaz.
export const ESKI_KAYIT_SINIRI = 10

export interface TemizlikAyarlari extends BakimAyari {
  korunacaklar?: string[] // ör. dönüşüm yedeği (F1-15)
  sinir?: number // esastan en fazla kaç revizyon geride kalan kayıt tutulur (varsayılan 10)
  programSemasi?: number // testte değiştirilebilir (varsayılan VERI_SEMA_SURUMU); özet bölümlerinde OZET_SEMA_SURUMU verilir (F2-20a)
}

export interface TemizlikSonucu {
  silinenler: string[]
  korunanlar: string[] // yaşı yüzünden silinecekken kurallar yüzünden tutulanlar
  silinemeyenler: { ad: string; hata: string }[]
  atlandi?: string // temizlik hiç yapılmadıysa nedeni
}

// Birleştirilmemiş dallar yüzünden korunacak kayıtlar: dalların bütün kayıtları, ortak dayanak adayları ve en alttaki adayın
// n'inden (altSinirN) yukarıdaki her kayıt. Dal yoksa altSinirN 0'dır. Ortak dayanağı bulunamayan dal varsa kopukDal döner.
export function dalKorumasi(sonuc: BolumOkumaSonucu): { korunan: Set<string>; altSinirN: number } | { kopukDal: string } {
  const korunan = new Set<string>()
  let altSinirN = 0
  const c = cakismalariBul(sonuc)
  for (const ad of c.cakisanlar) korunan.add(ad)
  for (const uc of c.dalUclari) {
    const o = ortakDayanak(sonuc, sonuc.esas!.ad, uc)
    if (o.adaylar.length === 0) return { kopukDal: uc }
    for (const a of o.adaylar) {
      korunan.add(a)
      const n = sonuc.kayitlar.get(a)!.kayit.n
      altSinirN = altSinirN === 0 ? n : Math.min(altSinirN, n)
    }
  }
  return { korunan, altSinirN }
}

export async function eskiKayitlariTemizle(klasor: string, sonuc: BolumOkumaSonucu, ayar: TemizlikAyarlari = {}): Promise<TemizlikSonucu> {
  const bos: TemizlikSonucu = { silinenler: [], korunanlar: [], silinemeyenler: [] }
  if ((await bakimDenetimi(ayar)) !== null) return { ...bos, atlandi: 'Bakım modu' } // F1-22: hiçbir dosya silinmez
  if (sonuc.esas === null) return bos
  const sinir = ayar.sinir ?? ESKI_KAYIT_SINIRI
  const esasN = sonuc.esas.kayit.n
  const n = (ad: string): number => sonuc.kayitlar.get(ad)!.kayit.n
  const sira = (x: string, y: string): number => n(x) - n(y) || (x < y ? -1 : x > y ? 1 : 0)

  // Yaşı yüzünden silinebilecek kayıtlar.
  const adaylar = [...sonuc.kayitlar.keys()].filter((ad) => esasN - n(ad) > sinir).sort(sira)
  if (adaylar.length === 0) return bos
  // F1-13: Programdan yeni şemalı bölümde temizlik yapılmaz.
  const guncelleme = semaDenetimi(sonuc, ayar.programSemasi)
  if (guncelleme !== null) {
    return { ...bos, korunanlar: adaylar, atlandi: `Güncelleme gerekiyor: bölüm şeması ${guncelleme.bolumSemasi}, program şeması ${guncelleme.programSemasi}` }
  }

  const dallar = dalKorumasi(sonuc)
  if ('kopukDal' in dallar) return { ...bos, korunanlar: adaylar, atlandi: `Ortak dayanağı bulunamayan birleştirilmemiş dal var: ${dallar.kopukDal}` }
  const { altSinirN } = dallar
  const korunan = new Set([...(ayar.korunacaklar ?? []), ...donusumYedekleri(sonuc), ...dallar.korunan])

  const sonucu: TemizlikSonucu = { silinenler: [], korunanlar: [], silinemeyenler: [] }
  for (const ad of adaylar) {
    if (korunan.has(ad) || (altSinirN > 0 && n(ad) >= altSinirN)) {
      sonucu.korunanlar.push(ad)
      continue
    }
    try {
      await unlink(join(klasor, ad))
      sonucu.silinenler.push(ad)
    } catch (e) {
      const kod = (e as NodeJS.ErrnoException).code
      if (kod === 'ENOENT') continue // başka bir bilgisayar önce sildi
      sonucu.silinemeyenler.push({ ad, hata: kod ? `${kod}: ${(e as Error).message}` : String(e) })
    }
  }
  return sonucu
}
