import { readFile, stat } from 'node:fs/promises'
import { join, win32 } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { jsonYaz } from './yerelBilgi'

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

// Dosyadaki ayar; dosya yoksa null, okunamıyorsa ya da biçimi geçersizse hata.
async function ayarOku(klasor: string): Promise<BaglantiAyari | null> {
  try {
    const v = JSON.parse(await readFile(join(klasor, BAGLANTI_DOSYASI), 'utf8')) as Partial<BaglantiAyari> | null
    if (typeof v?.agYolu === 'string' && v.agYolu.trim() !== '') return { agYolu: v.agYolu }
  } catch (e) {
    if (hataKodu(e) === 'ENOENT') return null
    if (!(e instanceof SyntaxError)) throw e
  }
  throw Object.assign(new Error('Bağlantı ayarı geçersiz'), { code: 'GECERSIZ_AYAR' })
}

// F4-38: Program klasöründeki ayar, yoksa bu bilgisayarda hatırlanan. Yerel klasördeki dosya okunamıyorsa yok sayılır.
const ayarBul = async (programKlasoru: string, yerelKok: string): Promise<BaglantiAyari | null> => (await ayarOku(programKlasoru)) ?? (await ayarOku(yerelKok).catch(() => null))

// F4-16: Ağa bakmadan, ayardaki yol. Yoksa ya da okunamadıysa null.
export const kayitliAgYolu = (programKlasoru: string, yerelKok: string): Promise<string | null> => ayarBul(programKlasoru, yerelKok).then((a) => a?.agYolu ?? null, () => null)

// Klasörde aynı ayar zaten yazılıysa dokunulmaz.
async function ayarYaz(klasor: string, ayar: BaglantiAyari): Promise<void> {
  if (isDeepStrictEqual(await ayarOku(klasor).catch(() => null), ayar)) return
  await jsonYaz(klasor, BAGLANTI_DOSYASI, ayar)
}

// Bağlantı ayarını okur; ayar yoksa yolu bir kez sorar (yoluSor) ve saklar. Sonra yola ulaşılabildiğine bakar.
// F4-38: Ulaşılan yol bilgisayardaki yerel klasörde de saklanır; yeni sürüm ayrı bir klasöre açılınca oradan alınır ve program
// klasörüne de yazılır. Hatırlanan yolun bir yere yazılamaması programı durdurmaz; sorulan yol program klasörüne yazılmalıdır.
export async function baglantiAyariniHazirla(programKlasoru: string, yerelKok: string, yoluSor: () => Promise<string | null>): Promise<BaglantiDurumu> {
  let ayar: BaglantiAyari | null
  try {
    ayar = await ayarBul(programKlasoru, yerelKok)
  } catch (e) {
    return { durum: 'ayar okunamadı', hata: hataKodu(e) }
  }
  const soruldu = ayar === null
  if (ayar === null) {
    const girilen = (await yoluSor())?.trim()
    if (!girilen) return { durum: 'yol girilmedi' }
    ayar = { agYolu: girilen }
    try {
      await stat(programKlasoru) // jsonYaz olmayan klasörü açar
      await ayarYaz(programKlasoru, ayar)
    } catch (e) {
      return { durum: 'ayar yazılamadı', hata: hataKodu(e) }
    }
  } else await ayarYaz(programKlasoru, ayar).catch(() => undefined)
  const { agYolu } = ayar
  const hata = await agKlasoruneUlasilamiyor(agYolu)
  if (hata !== null) return { durum: 'ulaşılamıyor', agYolu, soruldu, hata }
  await ayarYaz(yerelKok, ayar).catch(() => undefined)
  return { durum: 'hazır', agYolu, soruldu }
}
