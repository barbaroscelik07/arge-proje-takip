import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { bolumuOku } from './bolumOkuma'
import { kayitAdiCoz } from './kayitDosyasi'

// F1-22: Bakım modu (TASARIM.md "Bakım modu açıksa programlar salt okunur çalışır"; "Kullanıcı programlarını geçici
// olarak salt okunur yapma"). sistem\ altındaki bakım kaydı, diğer veriler gibi kilitsiz yöntemle tutulan "bakim"
// bölümüdür (içerik JSON, uzantı .dat; TASARIM'daki klasör ağacında "bakim.json" diye geçer). Kaydı Kontrol Paneli yazar;
// veri katmanı yalnızca okur.
// - Bakım açıksa yazma işlevleri hiçbir dosya yazmadan, silmeden ve klasör oluşturmadan "bakım modu" sonucunu döndürür.
//   Okuma işlevleri değişmeden çalışır.
// - Denetim, yazma işlevine bakimKoku (ortak kök klasör) verilince yapılır. Kullanıcı programı her yazmada bakimKoku
//   verir; Kontrol Paneli bakım açıkken de yazabilmesi için vermez.

export const BAKIM_BOLUMU = 'bakim'

export interface BakimVerisi {
  acik: boolean
}

export interface BakimModu {
  durum: 'bakım modu'
}

export const BAKIM_MODU: BakimModu = Object.freeze({ durum: 'bakım modu' as const })

export interface BakimAyari {
  bakimKoku?: string // ortak kök klasör; verilirse yazmadan önce bakım modu denetlenir
}

const bakimVerisiGecerli = (v: unknown): v is BakimVerisi => typeof (v as Partial<BakimVerisi> | null)?.acik === 'boolean'

// Bakım açık mı? sistem\ klasörü ya da bakim bölümü yoksa kapalıdır. Bölümün en yeni kayıtları (en yüksek n) arasında
// açık diyen varsa açıktır. En yeni kayıtlardan biri okunamıyorsa (bozuk dosya ya da geçersiz değer) durum bilinmediği
// için açık sayılır (salt okunur, güvenli taraf); Kontrol Paneli daha yeni bir kayıt yazınca bu durum kalkar.
// sistem\ klasörü ENOENT dışında bir hatayla okunamazsa (ör. ağ yok) hata fırlatılır.
export async function bakimAcikMi(kok: string): Promise<boolean> {
  const sistem = join(kok, 'sistem')
  let adlar: string[]
  try {
    adlar = await readdir(sistem)
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return false
    throw e
  }
  const bakimAdlari = adlar.filter((ad) => kayitAdiCoz(ad)?.bolum === BAKIM_BOLUMU)
  if (bakimAdlari.length === 0) return false
  const enYeniN = Math.max(...bakimAdlari.map((ad) => kayitAdiCoz(ad)!.n))
  const s = await bolumuOku(sistem, BAKIM_BOLUMU)
  for (const ad of bakimAdlari.filter((a) => kayitAdiCoz(a)!.n === enYeniN)) {
    const veri = s.kayitlar.get(ad)?.kayit.veri
    if (!bakimVerisiGecerli(veri)) return true // okunamayan en yeni kayıt: bilinmiyor → açık
    if (veri.acik) return true
  }
  return false
}

// bakimKoku verilmişse ve bakım açıksa BAKIM_MODU, değilse null döndürür.
export async function bakimDenetimi(ayar: BakimAyari): Promise<BakimModu | null> {
  if (ayar.bakimKoku === undefined) return null
  return (await bakimAcikMi(ayar.bakimKoku)) ? BAKIM_MODU : null
}
