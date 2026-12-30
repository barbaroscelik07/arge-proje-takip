import { unlink } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { baytOku, klasorAcVeyaVar, silinirkenBekle, yeniDosyaYaz } from './agIslemi'
import { bolumuOku, type BolumOkumaSonucu } from './bolumOkuma'
import { eskiYedekleriSil, gununYedegiVar, yazmaIzni, yedegiYaz, yedekleriListele, yerelGun, type YedekAyari } from './gunlukYedek'
import { kayitAdiCoz, VERI_SEMA_SURUMU, yeniRastgeleEk, type Kayit } from './kayitDosyasi'
import { kayitYaz } from './kayitYazma'
import { klasorKimlikleri } from './klasorKimligi'

// F5-37: İkinci yedek yeri (TASARIM.md "İkinci yedek yeri" 1, 2, 7). Yer, ortak klasörden ayrı bir ağ klasörüdür; yolu ortak klasörde
// sistem\ altındaki "yedek_yeri" kaydındadır. Oraya yalnızca ARGE_Takip_Yedek\<ortak klasörün kimliği>\ altına yazılır:
//   gunluk\       günlük yedeğin kopyası; adları ve saklama kuralı yedekler\ klasöründekiyle aynıdır
//   dokumanlar\   dokümanların kopyaları (F5-38; dokumanYedegi.ts)
// Yerin seçilebilir olup olmadığına ve ne zaman yazılacağına program karar verir (kullanici_programi → ikinciYedek.ts).
export const YEDEK_YERI_BOLUMU = 'yedek_yeri'
export const IKINCI_YER_KLASORU = 'ARGE_Takip_Yedek'
const GUNLUK = 'gunluk'

export interface YedekYeri {
  yol: string
  tarih: string // seçildiği zaman, ISO 8601
}

// Üzerine kayıt yazılmamış geçerli kayıtlar.
export const uclar = (s: BolumOkumaSonucu): string[] => [...s.kayitlar.keys()].filter((ad) => !s.cocuklar.has(ad)).sort()

// Bölümün yeni kaydını, bilinen bütün uçlarına dayandırarak yazar. n, okunamayan kayıtlarınkinden de büyüktür. yazilanlar: programın
// yazdığı, listede henüz görünmeyebilen son kayıt; yenisi onun yerine geçer (yeni kayıt ona dayanır).
export async function ucuneYaz(klasor: string, bolum: string, veri: (s: BolumOkumaSonucu) => unknown, simdi: Date, yazilanlar: Map<string, Kayit>): Promise<BolumOkumaSonucu> {
  const s = await bolumuOku(klasor, bolum, undefined, yazilanlar)
  const n = Math.max(0, ...[...s.kayitlar.keys(), ...s.bozuklar].map((ad) => kayitAdiCoz(ad)!.n)) + 1
  const kayit: Kayit = { sema: VERI_SEMA_SURUMU, bolum, n, dayanak: uclar(s), tarih: simdi.toISOString(), veri: veri(s), degisenAlanlar: [] }
  const ad = await kayitYaz(klasor, kayit)
  yazilanlar.clear()
  yazilanlar.set(ad, kayit)
  return s
}

// null: seçilmemiş. sistem\ klasörü okunamazsa hata fırlatılır.
export async function yedekYeriniOku(kok: string, yazilanlar?: ReadonlyMap<string, Kayit>): Promise<YedekYeri | null> {
  const kayit = (await bolumuOku<{ yol?: unknown } | null>(join(kok, 'sistem'), YEDEK_YERI_BOLUMU, undefined, yazilanlar)).esas?.kayit
  return typeof kayit?.veri?.yol === 'string' ? { yol: kayit.veri.yol, tarih: kayit.tarih } : null
}

export async function yedekYeriniKaydet(kok: string, yol: string, yazilanlar: Map<string, Kayit>, ayar: Pick<YedekAyari, 'simdi' | 'devam'>): Promise<void> {
  await yazmaIzni(kok, ayar)
  await ucuneYaz(join(kok, 'sistem'), YEDEK_YERI_BOLUMU, () => ({ yol }), ayar.simdi, yazilanlar)
}

// Klasör, ortak klasörün kendisi ya da içi mi. Aynı klasöre başka bir adresle de gelinebilir; bu yüzden ada değil, klasörde ve
// üstündekilerde ortak klasörün kimlik kaydına bakılır. Okunamayan üst klasör (ör. paylaşımın üstü) atlanır.
export async function ortakKlasorunIcindeMi(kok: string, klasor: string): Promise<boolean> {
  const kimlikler = await klasorKimlikleri(kok)
  for (let k = klasor, alt = ''; k !== alt; alt = k, k = dirname(k)) {
    if ((await klasorKimlikleri(k).catch(() => [])).some((x) => kimlikler.includes(x))) return true
  }
  return false
}

// Yerin içinde bu ortak klasörün klasörü; yoksa açılır (yerin kendisi açılmaz).
export async function ikinciYerKlasoru(kok: string, yer: string): Promise<string> {
  const kimlik = (await klasorKimlikleri(kok)).at(0)
  if (kimlik === undefined) throw Object.assign(new Error('KIMLIK_YOK'), { code: 'KIMLIK_YOK' })
  const klasor = join(yer, IKINCI_YER_KLASORU, kimlik.replace(/\.dat$/, ''))
  await klasorAcVeyaVar(dirname(klasor))
  await klasorAcVeyaVar(klasor)
  return klasor
}

// Klasöre bir deneme dosyası yazıp siler; yazılamıyorsa hata fırlatır.
export async function yazmayiDene(klasor: string): Promise<void> {
  const deneme = join(klasor, `deneme_${yeniRastgeleEk()}.tmp`)
  await yeniDosyaYaz(deneme, 'deneme')
  await silinirkenBekle(() => unlink(deneme)).catch(() => undefined) // yazma denendi; silinemeyen deneme dosyası zararsızdır
}

// O günün yedeği ikinci yerde yoksa ortak klasördekini kopyalar (7), sonra oradaki eskileri siler. klasor: ikinciYerKlasoru'nun
// döndürdüğü. Kopya yeni adla yazılır: başka bir bilgisayarın yarım bıraktığı kopyayla çakışmaz.
export async function gunlukYedegiKopyala(kok: string, klasor: string, ayar: Pick<YedekAyari, 'simdi' | 'devam'>): Promise<void> {
  const gun = yerelGun(ayar.simdi)
  if (gununYedegiVar(await yedekleriListele(klasor, GUNLUK), gun)) return
  const yedek = (await yedekleriListele(kok)).find((y) => y.gecerli && y.gun === gun)
  if (yedek === undefined) return
  await yedegiYaz(kok, join(klasor, GUNLUK), yedek.parcalar.map((ad) => () => baytOku(join(kok, 'yedekler', ad))), ayar)
  await eskiYedekleriSil(kok, gun, { devam: ayar.devam, yer: { kok: klasor, alt: GUNLUK } })
}
