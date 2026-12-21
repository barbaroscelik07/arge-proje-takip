import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { BakimAyari } from './bakimModu'
import { kayitAdiUret, kayitMetni, yeniRastgeleEk, type Kayit } from './kayitDosyasi'

// F1-04: Kayıt yazma (TASARIM.md "Kilitsiz kayıt yöntemi" 2; DENETIM D3). Kayıt her zaman yeni bir adla yazılır.
// Dosya "wx" kipiyle açılır: yalnızca dosya yoksa oluşturulur, varsa işletim sistemi reddeder (EEXIST). Böylece var
// olan hiçbir dosyanın üzerine yazılmaz. Aynı adda dosya varsa yeni bir rastgele ek seçilip yeniden denenir.
// Ad değiştirme kullanılmaz. Klasör (bölümün klasörü) çağıran tarafından verilir ve var olmalıdır.
export const KAYIT_YAZMA_DENEME_SAYISI = 10

// bakimKoku (F1-22) kayitYaz'da denetlenmez; kayıt yazan üst işlevler (birleştirme, geçmiş, özet, dönüşüm, bekleyen
// kayıtlar) yazmadan önce denetler.
export interface KayitYazmaAyarlari extends BakimAyari {
  ekUret?: () => string // rastgele ek üretici (testte değiştirilebilir)
  denemeSayisi?: number
}

// Kaydı yazar ve yazılan dosyanın adını döndürür. Kayıt biçimi geçersizse hiçbir şey yazılmadan hata verir.
// EEXIST dışındaki yazma hataları olduğu gibi fırlatılır.
export async function kayitYaz(klasor: string, kayit: Kayit, ayar: KayitYazmaAyarlari = {}): Promise<string> {
  const metin = kayitMetni(kayit) // biçim burada denetlenir
  const ekUret = ayar.ekUret ?? yeniRastgeleEk
  const denemeSayisi = ayar.denemeSayisi ?? KAYIT_YAZMA_DENEME_SAYISI
  for (let deneme = 1; deneme <= denemeSayisi; deneme++) {
    const ad = kayitAdiUret(kayit.bolum, kayit.n, ekUret())
    try {
      await writeFile(join(klasor, ad), metin, { encoding: 'utf8', flag: 'wx' })
      return ad
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
      // Bu ad dolu: yeni bir ek ile yeniden denenir.
    }
  }
  throw new Error(`Kayıt yazılamadı: ${denemeSayisi} denemede de aynı adda dosya vardı (${kayit.bolum}, r${kayit.n}).`)
}
