import { readdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { kayitAdiCoz, kayitIceriginiCoz } from './kayitDosyasi'

// F1-22: Bakım modu (TASARIM.md "Bakım modu açıksa programlar salt okunur çalışır"; "Kullanıcı programlarını geçici
// olarak salt okunur yapma"). sistem\ altındaki bakım kaydı, diğer veriler gibi kilitsiz yöntemle tutulan "bakim"
// bölümüdür (içerik JSON, uzantı .dat; TASARIM'daki klasör ağacında "bakim.json" diye geçer). Kaydı Kontrol Paneli yazar;
// veri katmanı yalnızca okur.
// - Bakım açıksa yazma işlevleri hiçbir dosya yazmadan, silmeden ve klasör oluşturmadan "bakım modu" sonucunu döndürür.
//   Okuma işlevleri değişmeden çalışır.
// - Bakım kaydı bir dosya ya da ağ hatası yüzünden okunamıyorsa durum "bilinmiyor" sayılır ve hiçbir yazma işlevi ağa
//   yazmaz: kaydetme (kayitYazVeyaBeklet) kaydı bekleyen\ klasörüne yazar, gönderme (bekleyenleriGonder) hiçbir kaydı
//   göndermez; öteki yazma işlevleri BakimDurumuBilinmiyor hatası verir (özetin güncel okunması "güncel değil" döner).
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

export type BakimDurumu =
  | { durum: 'kapalı' }
  | { durum: 'açık' }
  | { durum: 'bilinmiyor'; hata: string } // bakım kaydı bir dosya ya da ağ hatası yüzünden okunamadı (hata: yalnızca kod)

// Bakım kaydının durumu (1. ret, D6/D8):
// - sistem\ klasörü (ENOENT) ya da bakim bölümü yoksa kapalı.
// - Bölümün en yeni kayıtları (en yüksek n) arasında açık diyen varsa açık. En yeni kayıtlardan birinin içeriği bozuk
//   ya da değeri geçersizse de açık sayılır (salt okunur, güvenli taraf); Kontrol Paneli daha yeni bir kayıt yazınca
//   bu durum kalkar.
// - sistem\ klasörü listelenemezse ya da en yeni kayıtlardan biri bir dosya/ağ hatası yüzünden okunamazsa (ve açık
//   diyen bir kayıt da yoksa) bilinmiyor. Bilinmiyorken hiçbir yazma işlevi ağa yazmaz.
export async function bakimDurumu(kok: string): Promise<BakimDurumu> {
  const sistem = join(kok, 'sistem')
  const kod = (e: unknown): string => (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'
  let adlar: string[]
  try {
    adlar = await readdir(sistem)
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { durum: 'kapalı' }
    return { durum: 'bilinmiyor', hata: kod(e) }
  }
  const bakimAdlari = adlar.filter((ad) => kayitAdiCoz(ad)?.bolum === BAKIM_BOLUMU)
  if (bakimAdlari.length === 0) return { durum: 'kapalı' }
  const enYeniN = Math.max(...bakimAdlari.map((ad) => kayitAdiCoz(ad)!.n))
  let okumaHatasi: string | null = null
  for (const ad of bakimAdlari.filter((a) => kayitAdiCoz(a)!.n === enYeniN).sort()) {
    let metin: string
    try {
      metin = await readFile(join(sistem, ad), 'utf8')
    } catch (e) {
      okumaHatasi ??= kod(e)
      continue
    }
    const veri = kayitIceriginiCoz(ad, metin)?.veri
    if (!bakimVerisiGecerli(veri) || veri.acik) return { durum: 'açık' } // bozuk/geçersiz içerik ya da açık
  }
  return okumaHatasi === null ? { durum: 'kapalı' } : { durum: 'bilinmiyor', hata: okumaHatasi }
}

// Bakım durumu bilinmediği için yazılmadı. code: bakım kaydını okurken alınan dosya sistemi hata kodu.
export class BakimDurumuBilinmiyor extends Error {
  readonly code: string
  constructor(kod: string) {
    super(`Bakım durumu okunamadı: ${kod}`)
    this.code = kod
  }
}

// bakimKoku verilmemişse null. Verilmişse: bakım açıksa BAKIM_MODU, kapalıysa null döndürür; durum bilinmiyorsa
// BakimDurumuBilinmiyor fırlatır (kodu olan bir hata: çağıran yazmaz).
export async function bakimDenetimi(ayar: BakimAyari): Promise<BakimModu | null> {
  if (ayar.bakimKoku === undefined) return null
  const d = await bakimDurumu(ayar.bakimKoku)
  if (d.durum === 'bilinmiyor') throw new BakimDurumuBilinmiyor(d.hata)
  return d.durum === 'açık' ? BAKIM_MODU : null
}
