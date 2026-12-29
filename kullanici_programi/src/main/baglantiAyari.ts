import { readFile, stat } from 'node:fs/promises'
import { join, win32 } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { klasordekiProjeSayisi, yakindakiProjeler, type BulunanKlasor } from '@arge/veri'
import { klasorSec, type KlasorSecici } from './klasorSecimi'
import { jsonYaz, yolAnahtari } from './yerelBilgi'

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
  kal?: true // F4-39: klasörde proje yokken yakındakiler açılışta sorulmasın (KlasorKarari)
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
    if (typeof v?.agYolu === 'string' && v.agYolu.trim() !== '') return { agYolu: v.agYolu, ...(v.kal === true ? { kal: true } : {}) }
  } catch (e) {
    if (hataKodu(e) === 'ENOENT') return null
    if (!(e instanceof SyntaxError)) throw e
  }
  throw Object.assign(new Error('Bağlantı ayarı geçersiz'), { code: 'GECERSIZ_AYAR' })
}

// F4-38: Program klasöründeki ayar, yoksa bu bilgisayarda hatırlanan. Yerel klasördeki dosya okunamıyorsa yok sayılır.
async function ayarBul(programKlasoru: string, yerelKok: string): Promise<BaglantiAyari | null> {
  const [program, yerel] = [await ayarOku(programKlasoru), await ayarOku(yerelKok).catch(() => null)]
  return program !== null && yerel?.kal && yolAnahtari(yerel.agYolu) === yolAnahtari(program.agYolu) ? { ...program, kal: true } : (program ?? yerel)
}

// F4-16: Ağa bakmadan, ayardaki yol. Yoksa ya da okunamadıysa null.
export const kayitliAgYolu = (programKlasoru: string, yerelKok: string): Promise<string | null> => ayarBul(programKlasoru, yerelKok).then((a) => a?.agYolu ?? null, () => null)

// Klasörde aynı ayar zaten yazılıysa dokunulmaz.
async function ayarYaz(klasor: string, ayar: BaglantiAyari): Promise<void> {
  if (isDeepStrictEqual(await ayarOku(klasor).catch(() => null), ayar)) return
  await jsonYaz(klasor, BAGLANTI_DOSYASI, ayar)
}

// F4-40: Kişisel Ayarlar'dan değiştirilen klasör iki yere de yazılır. Program klasörüne yazılamazsa hata fırlatılır ve eski klasör kalır:
// açılışta oradaki yol önce gelir.
export async function ayariDegistir(programKlasoru: string, yerelKok: string, ayar: BaglantiAyari): Promise<void> {
  await ayarYaz(programKlasoru, ayar)
  await ayarYaz(yerelKok, ayar).catch(() => undefined)
}

// F4-39 (TASARIM.md 4): Kayıtlı yolda hiç proje yoksa ve yakınında varsa yakındakiler; yoksa ya da bakılamadıysa boş. Klasörde proje
// varsa (olağan hal) yalnızca projeler\ klasörü listelenir.
async function yanlisYol({ agYolu, kal }: BaglantiAyari): Promise<BulunanKlasor[]> {
  if (kal) return []
  try {
    return (await klasordekiProjeSayisi(agYolu)) > 0 ? [] : await yakindakiProjeler(agYolu)
  } catch {
    return []
  }
}

// Bağlantı ayarını okur; ayar yoksa klasör sorulur, seçilen denetlenir (klasorSecimi.ts) ve saklanır. Sonra yola ulaşılabildiğine bakar.
// F4-38: Ulaşılan yol bilgisayardaki yerel klasörde de saklanır; yeni sürüm ayrı bir klasöre açılınca oradan alınır ve program
// klasörüne de yazılır. Hatırlanan yolun bir yere yazılamaması programı durdurmaz; ilk kez seçilen yol program klasörüne yazılmalıdır.
export async function baglantiAyariniHazirla(programKlasoru: string, yerelKok: string, secici: KlasorSecici): Promise<BaglantiDurumu> {
  let ayar: BaglantiAyari | null
  try {
    ayar = await ayarBul(programKlasoru, yerelKok)
  } catch (e) {
    return { durum: 'ayar okunamadı', hata: hataKodu(e) }
  }
  const yaz = async (a: BaglantiAyari): Promise<void> => {
    await ayarYaz(programKlasoru, a).catch(() => undefined)
    await ayarYaz(yerelKok, a).catch(() => undefined)
  }
  if (ayar === null) {
    ayar = await klasorSec(secici)
    if (ayar === null) return { durum: 'yol girilmedi' }
    try {
      await stat(programKlasoru) // jsonYaz olmayan klasörü açar
      await ayarYaz(programKlasoru, ayar)
    } catch (e) {
      return { durum: 'ayar yazılamadı', hata: hataKodu(e) }
    }
    await yaz(ayar)
    return { durum: 'hazır', agYolu: ayar.agYolu, soruldu: true }
  }
  const [hata, adaylar] = await Promise.all([agKlasoruneUlasilamiyor(ayar.agYolu), yanlisYol(ayar)])
  if (hata !== null) {
    await ayarYaz(programKlasoru, ayar).catch(() => undefined)
    return { durum: 'ulaşılamıyor', agYolu: ayar.agYolu, soruldu: false, hata }
  }
  if (adaylar.length === 0) {
    await yaz(ayar)
    return { durum: 'hazır', agYolu: ayar.agYolu, soruldu: false }
  }
  const karar = await klasorSec(secici, { tur: 'yakinda', yol: ayar.agYolu, adaylar, acilista: true })
  if (karar !== null) await yaz(karar) // pencere kapatıldıysa hiçbir şey kaydedilmez, kayıtlı klasörle sürer
  return { durum: 'hazır', agYolu: (karar ?? ayar).agYolu, soruldu: true }
}
