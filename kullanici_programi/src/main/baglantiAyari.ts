import { readFile, stat, writeFile } from 'node:fs/promises'
import { join, win32 } from 'node:path'

// F2-04: Bağlantı ayarı (TASARIM.md "Ek kararlar" → Ağ yolunun dağıtılması; BT-021). Ortak ağ klasörünün yolu, program
// klasöründeki bağlantı ayarı dosyasından okunur. Kontrol Paneli gelene kadarki deneme sürümlerinde dosya yoksa program
// yolu bir kez sorar ve dosyayı kendi klasörüne yazar; sonraki açılışlarda sormaz. Ağ taraması yapılmaz: yalnızca
// dosyadaki (ya da girilen) yola bakılır. Yola ulaşılamıyorsa "ulaşılamıyor" durumu döner ve program uyarır.
// Şirketin ağ yolu repoya, testlere ve sürüm zip'ine konmaz; dosya yalnızca kullanıcının bilgisayarında oluşur.

export const BAGLANTI_DOSYASI = 'baglanti.json'

// Yerel klasör (TASARIM.md: program C:\ARGE_Takip\ klasöründen çalışır; bekleyen kayıtlar C:\ARGE_Takip\bekleyen\).
export const YEREL_KOK = 'C:\\ARGE_Takip'
export const YEREL_KLASORLER = { kok: YEREL_KOK, bekleyen: win32.join(YEREL_KOK, 'bekleyen') } as const

export interface BaglantiAyari {
  agYolu: string
}

export type BaglantiDurumu =
  | { durum: 'hazır'; agYolu: string; soruldu: boolean }
  | { durum: 'ulaşılamıyor'; agYolu: string; soruldu: boolean; hata: string } // hata: dosya sistemi kodu ya da KLASOR_DEGIL
  | { durum: 'yol girilmedi' } // yol soruldu, kullanıcı vazgeçti; dosya yazılmadı (sonraki açılışta yine sorulur)
  | { durum: 'ayar okunamadı'; hata: string } // dosya var ama okunamıyor ya da biçimi geçersiz; dosyaya dokunulmadı
  | { durum: 'ayar yazılamadı'; hata: string } // girilen yol program klasörüne yazılamadı

const hataKodu = (e: unknown): string => (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'

// Ağ klasörüne ulaşılabiliyor mu? Ulaşılabiliyorsa null, değilse hata kodu. Yalnızca verilen yola bakılır.
export async function agKlasoruneUlasilamiyor(agYolu: string): Promise<string | null> {
  try {
    return (await stat(agYolu)).isDirectory() ? null : 'KLASOR_DEGIL'
  } catch (e) {
    return hataKodu(e)
  }
}

// F4-16: Ağa bakmadan, ayar dosyasındaki yol. Dosya yoksa ya da okunamadıysa null.
export async function kayitliAgYolu(programKlasoru: string): Promise<string | null> {
  try {
    const v = JSON.parse(await readFile(join(programKlasoru, BAGLANTI_DOSYASI), 'utf8')) as Partial<BaglantiAyari> | null
    return typeof v?.agYolu === 'string' && v.agYolu.trim() !== '' ? v.agYolu : null
  } catch {
    return null
  }
}

// Bağlantı ayarını okur; dosya yoksa yolu bir kez sorar (yoluSor) ve dosyaya yazar. Sonra yola ulaşılabildiğine bakar.
export async function baglantiAyariniHazirla(programKlasoru: string, yoluSor: () => Promise<string | null>): Promise<BaglantiDurumu> {
  const dosya = join(programKlasoru, BAGLANTI_DOSYASI)
  let agYolu: string
  let soruldu = false
  try {
    const v = JSON.parse(await readFile(dosya, 'utf8')) as Partial<BaglantiAyari> | null
    if (typeof v?.agYolu !== 'string' || v.agYolu.trim() === '') return { durum: 'ayar okunamadı', hata: 'GECERSIZ_AYAR' }
    agYolu = v.agYolu
  } catch (e) {
    if (hataKodu(e) !== 'ENOENT') return { durum: 'ayar okunamadı', hata: e instanceof SyntaxError ? 'GECERSIZ_AYAR' : hataKodu(e) }
    const girilen = (await yoluSor())?.trim()
    if (!girilen) return { durum: 'yol girilmedi' }
    agYolu = girilen
    soruldu = true
    try {
      await writeFile(dosya, JSON.stringify({ agYolu } satisfies BaglantiAyari, null, 2), { encoding: 'utf8', flag: 'wx' })
    } catch (e2) {
      return { durum: 'ayar yazılamadı', hata: hataKodu(e2) }
    }
  }
  const hata = await agKlasoruneUlasilamiyor(agYolu)
  return hata === null ? { durum: 'hazır', agYolu, soruldu } : { durum: 'ulaşılamıyor', agYolu, soruldu, hata }
}
