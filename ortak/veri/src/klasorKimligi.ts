import { join } from 'node:path'
import { klasorAcVeyaVar, klasorListesi, yeniDosyaYaz } from './agIslemi'
import { bekleyenEslesmeleri, bekleyenleriListele, birimKayitlari } from './bekleyenKayitlar'
import { kayitAdiCoz, kayitAdiUret, kayitMetni, VERI_SEMA_SURUMU } from './kayitDosyasi'
import { projeNumarasi } from './projeNumarasi'
import { readdir } from 'node:fs/promises'

// F4-16: Ortak klasörün kimliği (TASARIM.md "Ortak klasörün kimliği ve yerel bilgiler"). sistem\ altındaki
// "klasor_kimligi" kaydının adıdır; adın sonu rastgeledir. İçeriği okunmaz: yarım yazılmış kaydın adı da geçerlidir.
// Kayıt bir kez yazılır, değişmez. İki program aynı anda yazdıysa ikisi de klasörün kimliğidir; kullanılan, adı alfabetik
// olarak önce gelendir. Program, bildiği kimliklerden herhangi birini klasörde görürse aynı klasöre bağlıdır.
export const KIMLIK_BOLUMU = 'klasor_kimligi'

export const yeniKlasorKimligi = (): string => kayitAdiUret(KIMLIK_BOLUMU, 1)

// Klasörün kimlikleri, adına göre sıralı; henüz yoksa boş. Klasör okunamadıysa hata fırlatılır.
export async function klasorKimlikleri(kok: string): Promise<string[]> {
  const adlar = (await klasorListesi(kok, ['sistem'], { kesin: true })) ?? []
  return adlar.filter((ad) => kayitAdiCoz(ad)?.bolum === KIMLIK_BOLUMU).sort()
}

// Kimlik kaydını verilen adla yazar. Aynı ad zaten varsa (önceki denemenin yanıtı gelmemişti) yazılmış sayılır.
export async function klasorKimligiYaz(kok: string, ad: string, tarih = new Date()): Promise<void> {
  await klasorAcVeyaVar(join(kok, 'sistem'))
  try {
    await yeniDosyaYaz(join(kok, 'sistem', ad), kayitMetni({ sema: VERI_SEMA_SURUMU, bolum: KIMLIK_BOLUMU, n: 1, dayanak: [], tarih: tarih.toISOString(), veri: {}, degisenAlanlar: [] }))
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
  }
}

const adlari = async (klasor: string): Promise<string[]> => {
  try {
    return await readdir(klasor)
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return []
    throw e
  }
}

// Kimliği yazılmamış yerel bilgiler (0.1.x) bu ortak klasörün mü (4. madde): yerel kopyadaki proje kayıtlarından ya da
// bekleyen kayıtların dayandığı kayıtlardan en az biri aynı adla ortak klasörde var mı. sistem\ kayıtları sayılmaz.
// Liste okunamazsa hata fırlatılır, karar verilmez.
export async function yerelBilgilerBuKlasorunMu(kok: string, yerel: string): Promise<boolean> {
  const adaylar = new Map<string, Set<string>>() // proje → kayıt adları
  const ekle = (proje: string, ad: string): void => {
    if (projeNumarasi(proje) === null || kayitAdiCoz(ad) === null) return
    if (!adaylar.has(proje)) adaylar.set(proje, new Set())
    adaylar.get(proje)!.add(ad)
  }
  for (const klasor of [join(yerel, 'yerel_kopya', 'projeler'), join(yerel, 'yerel_kopya', 'yazilan_kayitlar')]) {
    for (const proje of await adlari(klasor)) if (projeNumarasi(proje) !== null) for (const ad of await adlari(join(klasor, proje))) ekle(proje, ad)
  }
  const bekleyen = join(yerel, 'bekleyen')
  for (const b of (await bekleyenleriListele(bekleyen)).bekleyenler) {
    const [ust, proje] = b.hedef.split('/')
    if (ust === 'projeler') for (const k of birimKayitlari(b)) for (const d of k.kayit.dayanak) ekle(proje, d)
  }
  for (const [anahtar, agAdi] of await bekleyenEslesmeleri(bekleyen)) {
    const [ust, proje] = anahtar.split('|')[0].split('/')
    if (ust === 'projeler') ekle(proje, agAdi)
  }
  if (adaylar.size === 0) return false
  const agdakiler = new Set((await klasorListesi(kok, ['projeler'], { kesin: true })) ?? [])
  for (const [proje, adlar] of [...adaylar].sort()) {
    if (!agdakiler.has(proje)) continue
    if (((await klasorListesi(kok, ['projeler', proje], { kesin: true })) ?? []).some((ad) => adlar.has(ad))) return true
  }
  return false
}
