import { rm, stat, unlink } from 'node:fs/promises'
import { join, win32 } from 'node:path'
import { hataKodu, klasorAcVeyaVar, klasorListesi, listele, metinOku, turluListele, yeniDosyaYaz } from './agIslemi'
import { bolumuOku, type BolumOkumaSonucu } from './bolumOkuma'
import { numaraliAd } from './dokumanlar'
import { dosyaKopyala } from './dosyaKopyala'
import { gunFarki } from './gorevHesaplari'
import { yazmaIzni, YEDEK_SAKLAMA_GUNU, yerelGun } from './gunlukYedek'
import { uclar, ucuneYaz, yazmayiDene, type YedekYeri } from './ikinciYedek'
import { kayitAdiCoz, kayitAdiUret, kayitIceriginiCoz, kayitMetni, VERI_SEMA_SURUMU, type Kayit } from './kayitDosyasi'
import { projeNumarasi } from './projeNumarasi'

// F5-38: Dokümanların ikinci yedek yerindeki kopyaları (TASARIM.md "İkinci yedek yeri" 2–6, 8, 9). İkinci yerde, bu ortak klasörün
// klasörü altında:
//   dokumanlar\P-0012\             kopyalar; hiçbirinin üzerine yazılmaz, burada hiçbiri silinmez
//   dokumanlar\P-0012_r<n>_….dat   projenin kopya listesi (kilitsiz kayıt). Kopya, boyutu denetlenince listeye geçer; listede olmayan
//                                  dosya yarım sayılır. İki bilgisayarın aynı anda yazdığı listeler birleşir. Son 5 revizyon kalır.
// Günlük karşılaştırma bitince ortak klasörde yedekler\ altına "tamamlandı" kaydı yazılır (dokuman_yedegi_<gün>_r1_….dat): son doküman
// yedeğini ve uyarıyı, ikinci yere ulaşamayan bilgisayarlar da bilir.
export const DOKUMAN_YEDEGI_UYARI_GUNU = 7
const LISTE_SAKLANAN = 5
const BUYUK_DOSYA = 50_000_000 // WebDAV klasöründen okunamayabilir (Dokümanlar sekmesi 9)
const TARIH_PAYI_MS = 2000 // ağ klasörlerinde değişiklik tarihi saniyeye yuvarlanabilir
const TAMAMLANDI = /^dokuman_yedegi_(\d{4}-\d{2}-\d{2})$/

export interface DosyaHali {
  boyut: number
  tarih: number // değişiklik tarihi, ms
}
export interface DokumanKopyasi {
  ad: string // ikinci yerdeki adı
  boyut: number
  tarih: string // projedeki dosyanın değişiklik tarihi, ISO 8601
}
export type KopyaListesi = Map<string, DokumanKopyasi[]> // projedeki dosya adı → kopyaları, eskiden yeniye

export const dosyaHali = async (yol: string): Promise<DosyaHali & { dosyaMi: boolean }> => {
  const s = await stat(yol)
  return { boyut: s.size, tarih: s.mtimeMs, dosyaMi: s.isFile() }
}
export const ayniHal = (a: DosyaHali, b: DosyaHali): boolean => a.boyut === b.boyut && Math.abs(a.tarih - b.tarih) < TARIH_PAYI_MS
export const kopyasiVar = (kopyalar: readonly DokumanKopyasi[] | undefined, d: DosyaHali): boolean => kopyalar?.some((k) => ayniHal({ boyut: k.boyut, tarih: Date.parse(k.tarih) }, d)) === true
// Büyük dosya WebDAV klasöründe yerinde değiştirilemez (açılamaz): aynı boyuttaysa aynı dosyadır, yalnızca ağın bildirdiği tarih oynamıştır.
export const buyukDosya = (boyut: number): boolean => boyut > BUYUK_DOSYA

const listeyiBirlestir = (s: BolumOkumaSonucu): KopyaListesi => {
  const liste: KopyaListesi = new Map()
  for (const uc of uclar(s)) {
    for (const [ad, kopyalar] of Object.entries((s.kayitlar.get(uc)!.kayit.veri as { dosyalar?: Record<string, DokumanKopyasi[]> } | null)?.dosyalar ?? {})) {
      const onceki = liste.get(ad) ?? []
      liste.set(ad, [...onceki, ...kopyalar.filter((k) => !onceki.some((o) => o.ad === k.ad))])
    }
  }
  return liste
}

export interface DokumanYedegiAyari {
  simdi: () => Date
  devam: () => boolean // false: program kapanıyor ya da yer değişti
}

export class DokumanYedegi {
  private readonly yazilanlar = new Map<string, Map<string, Kayit>>() // projenin, listede henüz görünmeyebilen son kaydı
  private readonly dokumanlar: string

  // klasor: ikinciYerKlasoru'nun döndürdüğü
  constructor(
    private readonly kok: string,
    private readonly klasor: string,
    private readonly ayar: DokumanYedegiAyari
  ) {
    this.dokumanlar = join(klasor, 'dokumanlar')
  }

  private yazilan(proje: string): Map<string, Kayit> {
    if (!this.yazilanlar.has(proje)) this.yazilanlar.set(proje, new Map())
    return this.yazilanlar.get(proje)!
  }

  async kopyalar(proje: string): Promise<KopyaListesi> {
    await klasorAcVeyaVar(this.dokumanlar)
    return listeyiBirlestir(await bolumuOku(this.dokumanlar, proje, undefined, this.yazilan(proje)))
  }

  // Dosyayı kopyalar ve listeye geçirir. kaynak: projedeki dosya ya da onun kopyalandığı, içeriği aynı dosya; dosya: projedekinin hali.
  // Kopyası olan dosya değişmişse yeni kopya tarihli adla yazılır. Listeye yazılamazsa kopyaya dokunulmaz: yanıtı gelmeyen kayıt
  // yazılmış olabilir.
  async kopyala(proje: string, ad: string, kaynak: string, dosya: DosyaHali): Promise<void> {
    const { simdi } = this.ayar
    const klasor = join(this.dokumanlar, proje)
    const { name, ext } = win32.parse(ad)
    const kopyaAdi = (await this.kopyalar(proje)).has(ad) ? `${name} (${yerelGun(simdi())})${ext}` : ad
    const once = await dosyaHali(kaynak)
    const kopya = await dosyaKopyala(kaynak, klasor, (no) => numaraliAd(kopyaAdi, no), { devam: this.ayar.devam })
    const sonra = await dosyaHali(kaynak).catch(() => null)
    if (kopya.boyut !== dosya.boyut || sonra?.tarih !== once.tarih) {
      await rm(join(klasor, kopya.ad), { force: true }).catch(() => undefined)
      throw Object.assign(new Error('DEGISTI'), { code: 'DEGISTI' }) // kopyalanırken değiştirildi
    }
    const yeni: DokumanKopyasi = { ...kopya, tarih: new Date(dosya.tarih).toISOString() }
    const s = await ucuneYaz(this.dokumanlar, proje, (o) => {
      const liste = listeyiBirlestir(o)
      return { dosyalar: Object.fromEntries(liste.set(ad, [...(liste.get(ad) ?? []), yeni])) }
    }, simdi(), this.yazilan(proje))
    const son = [...this.yazilan(proje).values()][0].n
    for (const eski of s.kayitlar.values()) if (eski.kayit.n <= son - LISTE_SAKLANAN) await unlink(join(this.dokumanlar, eski.ad)).catch(() => undefined)
  }

  // Listelere en son ne zaman yazıldığı (ms); hiç yazılmadıysa 0. Başka bir bilgisayarın yedeği sürdürdüğü buradan anlaşılır.
  async sonYazma(): Promise<number> {
    await klasorAcVeyaVar(this.dokumanlar)
    const sonlar = new Map<string, { n: number; ad: string }>()
    for (const ad of await listele(this.dokumanlar)) {
      const k = kayitAdiCoz(ad)
      if (k !== null && k.n > (sonlar.get(k.bolum)?.n ?? 0)) sonlar.set(k.bolum, { n: k.n, ad })
    }
    let son = 0
    for (const { ad } of sonlar.values()) son = Math.max(son, Date.parse(kayitIceriginiCoz(ad, await metinOku(join(this.dokumanlar, ad)).catch(() => ''))?.tarih ?? '') || 0)
    return son
  }

  // Projelerin dokumanlar\ klasörlerini listelerle karşılaştırır, eksik ve değişmiş dosyaları kopyalar, en son "tamamlandı" kaydını
  // yazar (4). Klasörler okunamazsa ya da ikinci yere yazılamıyorsa hata fırlatır: başka bir bilgisayar tamamlar. Tek tek alınamayan
  // dosyalar işi durdurmaz, kayda adlarıyla yazılır. projedenOnce: her projeden önce çağrılır.
  async tamamla(yer: string, projedenOnce: () => Promise<void> = async () => undefined): Promise<void> {
    const { kok } = this
    const alinamayanlar: string[] = []
    const projeler = (await turluListele(join(kok, 'projeler'))).filter((x) => x.klasorMu && projeNumarasi(x.ad) !== null).map((x) => x.ad)
    for (const proje of projeler.sort()) {
      await projedenOnce()
      const adlar = ((await klasorListesi(kok, ['projeler', proje, 'dokumanlar'], { kesin: true })) ?? []).filter((ad) => !ad.startsWith('~$')).sort()
      const kopyalar = adlar.length === 0 ? new Map() : await this.kopyalar(proje)
      for (const ad of adlar) {
        const yol = join(kok, 'projeler', proje, 'dokumanlar', ad)
        try {
          const d = await dosyaHali(yol)
          if (!d.dosyaMi || kopyasiVar(kopyalar.get(ad), d)) continue
          await yazmaIzni(kok, this.ayar)
          await this.kopyala(proje, ad, yol, d).catch((e) => {
            if (!(buyukDosya(d.boyut) && kopyalar.get(ad)?.some((k: DokumanKopyasi) => k.boyut === d.boyut))) throw e
          })
        } catch {
          // Yalnızca projedeki dosyanın kendisi yoksa bu arada silinmiştir. İkinci yer de "yok" (ENOENT) diyebilir; o doküman alınamamıştır.
          if ((await dosyaHali(yol).catch(hataKodu)) !== 'ENOENT') alinamayanlar.push(ad)
        }
      }
    }
    if (alinamayanlar.length > 0) await yazmayiDene(this.klasor) // neden ikinci yer ise bu bilgisayar bırakır
    // Program kapanıyorsa, bakım başladıysa ya da ortak klasör okunamıyorsa kayıt yazılmaz (yazmaIzni).
    await tamamlandiYaz(kok, yer, alinamayanlar, this.ayar)
  }
}

// ---- "Tamamlandı" kaydı ----

export interface DokumanYedegiSonucu {
  gun: string // "YYYY-AA-GG"
  tarih: string // ISO 8601
  alinamayanlar: string[] // yedeği alınamayan dokümanların adları
}

const tamamlandilar = async (kok: string): Promise<{ ad: string; gun: string }[]> =>
  ((await klasorListesi(kok, ['yedekler'], { kesin: true })) ?? []).flatMap((ad) => {
    const gun = TAMAMLANDI.exec(kayitAdiCoz(ad)?.bolum ?? '')?.[1]
    return gun === undefined ? [] : [{ ad, gun }]
  })

async function tamamlandiYaz(kok: string, yer: string, alinamayanlar: string[], ayar: DokumanYedegiAyari): Promise<void> {
  const simdi = ayar.simdi()
  const bugun = yerelGun(simdi)
  const bolum = `dokuman_yedegi_${bugun}`
  await yazmaIzni(kok, ayar)
  await yeniDosyaYaz(join(kok, 'yedekler', kayitAdiUret(bolum, 1)), kayitMetni({ sema: VERI_SEMA_SURUMU, bolum, n: 1, dayanak: [], tarih: simdi.toISOString(), veri: { yer, alinamayanlar }, degisenAlanlar: [] }))
  for (const { ad, gun } of await tamamlandilar(kok).catch(() => [])) if ((gunFarki(gun, bugun) ?? 0) > YEDEK_SAKLAMA_GUNU) await unlink(join(kok, 'yedekler', ad)).catch(() => undefined)
}

// Bu yere alınmış son doküman yedeği (aynı günde birden çoksa en son yazılan); yoksa null. Ortak klasör okunamazsa hata fırlatılır.
export async function sonDokumanYedegi(kok: string, yer: string): Promise<DokumanYedegiSonucu | null> {
  let son: DokumanYedegiSonucu | null = null
  for (const { ad, gun } of (await tamamlandilar(kok)).sort((a, b) => (a.gun < b.gun ? 1 : a.gun > b.gun ? -1 : 0))) {
    if (son !== null && son.gun !== gun) break
    const kayit = kayitIceriginiCoz<{ yer?: unknown; alinamayanlar?: unknown } | null>(ad, await metinOku(join(kok, 'yedekler', ad)))
    if (kayit?.veri?.yer === yer && Array.isArray(kayit.veri.alinamayanlar) && Date.parse(kayit.tarih) >= Date.parse(son?.tarih ?? kayit.tarih)) son = { gun, tarih: kayit.tarih, alinamayanlar: kayit.veri.alinamayanlar as string[] }
  }
  return son
}

// Uyarı (9): kaç gündür tamamlanmadığı; 7 günden azsa null. Bu yere hiç alınmadıysa gün, yerin seçildiği günden sayılır.
export async function dokumanYedegiUyarisi(kok: string, yer: YedekYeri, bugun: string): Promise<number | null> {
  const gun = gunFarki((await sonDokumanYedegi(kok, yer.yol))?.gun ?? yerelGun(new Date(yer.tarih)), bugun) ?? 0
  return gun >= DOKUMAN_YEDEGI_UYARI_GUNU ? gun : null
}
