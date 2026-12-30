import { unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { baytOku, hataKodu, klasorAcVeyaVar, klasorListesi, metinOku, turluListele, yeniDosyaYaz } from './agIslemi'
import { bakimDenetimi } from './bakimModu'
import { bolumuOku, type BolumOkumaSonucu } from './bolumOkuma'
import { kayitAdiCoz, kayitAdiUret, kayitIceriginiCoz, kayitMetni, VERI_SEMA_SURUMU, yeniRastgeleEk, type Kayit } from './kayitDosyasi'
import { klasorKimlikleri } from './klasorKimligi'
import { ozetKaydiVerisiGecerli } from './projeOzeti'
import { donusumYedekleri } from './semaSurumu'
import { dalKorumasi } from './temizlik'
import { BOS_ZIP_BOYUTU, ZIP_EN_COK_GIRDI, zipBirlestir, zipGirdisi, zipGirdisiBoyutu, type ZipGirdisi } from './yedekZipi'

// F5-30, F5-31: Günlük yedek (TASARIM.md "Günlük yedek" 1–5). Ne zaman alınacağına program karar verir
// (kullanici_programi → gunlukYedek.ts). Yalnızca yedekler\ klasörüne yazılır ve yalnızca oradan silinir; proje verisi okunur.
//
// yedekler\ içindeki dosyalar (aynı yedeğin adları aynı rastgele eki taşır):
//   yedek_<gün>_<ek>_<parça no>.zip   içindeki klasör düzeni ortak klasörle aynıdır; her parça kendi başına açılır
//   yedek_<gün>_r1_<ek>.dat           "tamamlandı" kaydı: parçaların adları; bütün parçalar geri okunup doğrulanınca yazılır
// Kaydı olmayan, kaydı bozuk ya da bir parçası listede bulunmayan yedek geçersizdir. <gün>: alındığı bilgisayarın tarihi.
export const YEDEK_PARCA_SINIRI = 40_000_000
export const YEDEK_SAKLAMA_GUNU = 30
export const YEDEK_EN_AZ = 5 // yaşına bakılmadan kalan en yeni geçerli yedek
export const YARIM_YEDEK_GUNU = 2
export const YEDEK_UYARI_GUNU = 3

const YEDEKLENEN_KLASORLER = ['sistem', 'projeler', 'cop_kutusu', 'hata_kayitlari'] // ve ozetler\ (önce okunur); hata_kayitlari: 0.2.0'a kadar oluşturuluyordu
const KAYIT_BOLUMU = /^yedek_(\d{4}-\d{2}-\d{2})$/
const PARCA_ADI = /^yedek_(\d{4}-\d{2}-\d{2})_([0-9a-f]{8})_[1-9]\d*\.zip$/

const iki = (n: number): string => String(n).padStart(2, '0')
export const yerelGun = (t: Date): string => `${t.getFullYear()}-${iki(t.getMonth() + 1)}-${iki(t.getDate())}`
const gunFarki = (once: string, sonra: string): number => Math.round((Date.parse(`${sonra}T00:00:00Z`) - Date.parse(`${once}T00:00:00Z`)) / 86_400_000)

export interface Yedek {
  gun: string // "YYYY-AA-GG"
  ek: string
  kayit: string | null // "tamamlandı" kaydının adı
  parcalar: string[] // listedeki parçalar
  gecerli: boolean
  tarih?: string // geçerli yedeğin alındığı an, ISO 8601
}

// yedekler\ klasöründeki yedekler, yeniden eskiye. Klasör henüz yoksa boş. Liste ya da bir "tamamlandı" kaydı okunamazsa hata
// fırlatılır: hangi yedeğin geçerli olduğu bilinmez. alt (F5-37): ikinci yedek yerinde başka bir klasördür.
export async function yedekleriListele(kok: string, alt = 'yedekler'): Promise<Yedek[]> {
  const adlar = (await klasorListesi(kok, [alt], { kesin: true })) ?? []
  const yedekler = new Map<string, Yedek>()
  const yedek = (gun: string, ek: string): Yedek => {
    const anahtar = `${gun}_${ek}`
    if (!yedekler.has(anahtar)) yedekler.set(anahtar, { gun, ek, kayit: null, parcalar: [], gecerli: false })
    return yedekler.get(anahtar)!
  }
  for (const ad of [...adlar].sort()) {
    const p = PARCA_ADI.exec(ad)
    if (p !== null) yedek(p[1], p[2]).parcalar.push(ad)
    const k = kayitAdiCoz(ad)
    const gun = k?.n === 1 ? KAYIT_BOLUMU.exec(k.bolum)?.[1] : undefined
    if (gun !== undefined) yedek(gun, k!.rastgele).kayit = ad
  }
  await Promise.all(
    [...yedekler.values()].map(async (y) => {
      if (y.kayit === null || Number.isNaN(gunFarki(y.gun, y.gun))) return
      let metin: string
      try {
        metin = await metinOku(join(kok, alt, y.kayit))
      } catch (e) {
        if (hataKodu(e) === 'ENOENT') return // bu arada başka bir bilgisayar sildi
        throw e
      }
      const kayit = kayitIceriginiCoz(y.kayit, metin)
      const parcalar = (kayit?.veri as { parcalar?: unknown } | null | undefined)?.parcalar
      y.gecerli = Array.isArray(parcalar) && parcalar.length > 0 && parcalar.every((p) => y.parcalar.includes(p as string))
      if (y.gecerli) y.tarih = kayit!.tarih
    })
  )
  return [...yedekler.values()].sort((a, b) => (a.gun !== b.gun ? (a.gun < b.gun ? 1 : -1) : a.ek < b.ek ? 1 : -1))
}

export const gununYedegiVar = (yedekler: readonly Yedek[], gun: string): boolean => yedekler.some((y) => y.gecerli && y.gun === gun)

// Uyarı şeridi (5): YEDEK_UYARI_GUNU gündür geçerli yedek yoksa kaç gün olduğu ve son yedeğin günü. Hiç yedek yoksa gün, ortak
// klasörün kimlik kaydından sayılır. Okunamıyorsa hata fırlatılır (şerit çıkmaz).
export interface YedekUyarisi {
  gun: number
  son: string | null // "YYYY-AA-GG"; hiç yedek yoksa null
}
export async function yedekUyarisi(kok: string, bugun: string): Promise<YedekUyarisi | null> {
  const son = (await yedekleriListele(kok)).find((y) => y.gecerli)?.gun ?? null
  let basi = son
  if (basi === null) {
    const tarihler = await Promise.all((await klasorKimlikleri(kok)).map(async (ad) => kayitIceriginiCoz(ad, await metinOku(join(kok, 'sistem', ad)))?.tarih))
    const ilk = tarihler.filter((t) => t !== undefined).sort((a, b) => Date.parse(a) - Date.parse(b))[0]
    if (ilk === undefined) return null
    basi = yerelGun(new Date(ilk))
  }
  const gun = gunFarki(basi, bugun)
  return gun >= YEDEK_UYARI_GUNU ? { gun, son } : null
}

// ---- Yedeğin alınması ----

export interface YedekAyari {
  simdi: Date
  devam?: () => boolean // false dönerse (program kapanıyor) yedek yarıda bırakılır
  // Bilgisayardaki kopya: kayıt dosyaları hiç değişmediği için adı aynı olan geçerli kopya ağdakinin yerine kullanılır. Yoksa null.
  yereldenOku?: (klasor: readonly string[], ad: string) => Promise<Buffer | null>
  parcaSiniri?: number // testte değiştirilebilir
}

export type YedekSonucu = { durum: 'tamamlandı'; kayit: string; parcalar: string[]; dosyaSayisi: number; boyut: number } | { durum: 'alınamadı'; hata: string }

const hata = (kod: string): Error => Object.assign(new Error(kod), { code: kod })

// Yazmadan ve silmeden hemen önce: program kapanmıyor, bakım kapalı ve yol hâlâ aynı ortak klasör.
export async function yazmaIzni(kok: string, ayar: Pick<YedekAyari, 'devam'>): Promise<void> {
  if ((await bakimDenetimi({ bakimKoku: kok })) !== null) throw hata('BAKIM')
  if (ayar.devam?.() === false) throw hata('KAPANIS')
}

// Yedeğe giren kayıtlar: geçerli son kayıt; birleştirilmemiş dal varsa dallar ve ortak dayanaklarından yukarıdaki zincir (geri
// dönünce aynı soru çıksın); dönüşüm yedekleri. Zinciri kopuk dalda bütün kayıtlar.
export function yedeklenecekKayitlar(s: BolumOkumaSonucu): string[] {
  if (s.esas === null) return []
  const d = dalKorumasi(s)
  if ('kopukDal' in d) return [...s.kayitlar.keys()].sort()
  const tutulan = new Set([s.esas.ad, ...d.korunan, ...donusumYedekleri(s)])
  return [...s.kayitlar.values()].filter(({ ad, kayit }) => tutulan.has(ad) || (d.altSinirN > 0 && kayit.n >= d.altSinirN)).map(({ ad }) => ad).sort()
}

const KLASOR_DENEMESI = 3
const AYNI_ANDA = 4 // kullanıcının kayıtlarını yavaşlatmasın

async function sirali<T, S>(liste: readonly T[], is: (x: T) => Promise<S>): Promise<S[]> {
  const sonuc: S[] = []
  let i = 0
  await Promise.all(
    Array.from({ length: AYNI_ANDA }, async () => {
      while (i < liste.length) {
        const n = i++
        sonuc[n] = await is(liste[n])
      }
    })
  )
  return sonuc
}

class Toplayici {
  constructor(
    private readonly kok: string,
    private readonly ayar: YedekAyari
  ) {}

  // Klasörün (ve alt klasörlerinin) yedeğe giren dosyalarını okur. Döner: bölüm → son geçerli kayıt. Bir dosya ya da liste
  // okunamazsa hata fırlatılır; okunup içeriği geçersiz çıkan kayıt (yarım ya da bozuk) atlanır, önceki geçerli kayıt alınır.
  async klasor(yol: readonly string[], grup: ZipGirdisi[]): Promise<Map<string, Kayit>> {
    for (let deneme = 1; ; deneme++) {
      try {
        const { girdiler, sonlar } = await this.oku(yol)
        grup.push(...girdiler)
        return sonlar
      } catch (e) {
        // Listelenen dosyayı bu arada başka bir bilgisayar temizledi: klasör baştan okunur.
        if (hataKodu(e) !== 'ENOENT' || deneme === KLASOR_DENEMESI) throw e
      }
    }
  }

  private async oku(yol: readonly string[]): Promise<{ girdiler: ZipGirdisi[]; sonlar: Map<string, Kayit> }> {
    const liste = await turluListele(join(this.kok, ...yol))
    const girdiler: ZipGirdisi[] = []
    for (const { ad } of liste.filter((x) => x.klasorMu && !(x.ad === 'dokumanlar' && yol.length === 2))) await this.klasor([...yol, ad], girdiler)
    const ekle = async (ad: string, veri: Buffer): Promise<void> => void girdiler.push(await zipGirdisi([...yol, ad].join('/'), veri))

    const bolumler = new Map<string, Map<string, { kayit: Kayit; veri: Buffer }>>()
    await sirali(liste.filter((x) => !x.klasorMu).map((x) => x.ad).sort(), async (ad) => {
      if (this.ayar.devam?.() === false) throw hata('KAPANIS')
      const c = kayitAdiCoz(ad)
      if (c === null) return ekle(ad, await baytOku(join(this.kok, ...yol, ad))) // kayıt olmayan dosya olduğu gibi
      const coz = (veri: Buffer | null) => (veri === null ? null : kayitIceriginiCoz(ad, veri.toString('utf8')))
      let veri = (await this.ayar.yereldenOku?.(yol, ad)) ?? null
      let kayit = coz(veri)
      if (kayit === null) kayit = coz((veri = await baytOku(join(this.kok, ...yol, ad))))
      if (!bolumler.has(c.bolum)) bolumler.set(c.bolum, new Map())
      if (kayit !== null) bolumler.get(c.bolum)!.set(ad, { kayit, veri: veri! })
    })
    const sonlar = new Map<string, Kayit>()
    for (const [bolum, kayitlar] of [...bolumler].sort(([a], [b]) => (a < b ? -1 : 1))) {
      const s = await bolumuOku('', bolum, [], new Map([...kayitlar].map(([ad, k]) => [ad, k.kayit])))
      if (s.esas !== null) sonlar.set(bolum, s.esas.kayit)
      for (const ad of yedeklenecekKayitlar(s)) await ekle(ad, kayitlar.get(ad)!.veri)
    }
    girdiler.sort((a, b) => (a.ad < b.ad ? -1 : 1))
    return { girdiler, sonlar }
  }
}

// Ortak klasörün yedeğe giren dosyaları, gruplar halinde. Klasör listesi eksik gelirse fark edilir: her proje özeti, üretildiği
// kayıtların adlarını taşır (projeOzeti.ts → kaynaklar); bu bölümlerin en az o kadar yeni bir kaydı okunmuş olmalıdır.
async function topla(kok: string, ayar: YedekAyari): Promise<ZipGirdisi[][]> {
  const t = new Toplayici(kok, ayar)
  const gruplar: ZipGirdisi[][] = [] // bir projenin dosyaları tek gruptur
  const varMi = async (ad: string): Promise<boolean> => (await klasorListesi(kok, [ad], { kesin: true })) !== null
  const ozetler = (await varMi('ozetler')) ? await t.klasor(['ozetler'], (gruplar[0] = [])) : new Map<string, Kayit>()
  const okunan = new Map<string, Map<string, Kayit>>()
  for (const klasor of YEDEKLENEN_KLASORLER) {
    if (!(await varMi(klasor))) continue
    if (klasor !== 'projeler') {
      gruplar.push([])
      await t.klasor([klasor], gruplar.at(-1)!)
      continue
    }
    const liste = await turluListele(join(kok, klasor))
    const projeler = new Set(liste.filter((x) => x.klasorMu).map((x) => x.ad))
    // Özeti olup listede görünmeyen proje: klasörü duruyorsa liste eksiktir, okunur.
    for (const kimlik of ozetler.keys()) {
      if (projeler.has(kimlik)) continue
      try {
        await turluListele(join(kok, klasor, kimlik))
        projeler.add(kimlik)
      } catch (e) {
        if (hataKodu(e) !== 'ENOENT') throw e
      }
    }
    for (const kimlik of [...projeler].sort()) {
      gruplar.push([])
      okunan.set(kimlik, await t.klasor([klasor, kimlik], gruplar.at(-1)!))
    }
  }
  for (const [kimlik, ozet] of ozetler) {
    const bolumler = okunan.get(kimlik)
    if (bolumler === undefined || !ozetKaydiVerisiGecerli(ozet.veri)) continue
    for (const [bolum, ad] of Object.entries(ozet.veri.kaynaklar)) if (ad !== null && (bolumler.get(bolum)?.n ?? 0) < (kayitAdiCoz(ad)?.n ?? 0)) throw hata('EKSIK_LISTE')
  }
  return gruplar
}

// Grupları sınırı aşmayan parçalara yerleştirir. Grup bölünmez; tek başına sınırı aşan grup ardışık parçalara bölünür.
export function parcalaraAyir(gruplar: readonly ZipGirdisi[][], sinir: number): ZipGirdisi[][] {
  const parcalar: ZipGirdisi[][] = [[]]
  let boyut = BOS_ZIP_BOYUTU
  const sigar = (ek: number, sayi: number): boolean => boyut + ek <= sinir && parcalar.at(-1)!.length + sayi <= ZIP_EN_COK_GIRDI
  const yeniParca = (): void => {
    if (parcalar.at(-1)!.length > 0) parcalar.push([])
    boyut = BOS_ZIP_BOYUTU
  }
  for (const grup of gruplar) {
    if (!sigar(grup.reduce((t, g) => t + zipGirdisiBoyutu(g), 0), grup.length)) yeniParca()
    for (const g of grup) {
      if (!sigar(zipGirdisiBoyutu(g), 1)) yeniParca()
      parcalar.at(-1)!.push(g)
      boyut += zipGirdisiBoyutu(g)
    }
  }
  return parcalar
}

// Yedeği alır: okur, sonra yazar. Hata fırlatmaz.
export async function yedekAl(kok: string, ayar: YedekAyari): Promise<YedekSonucu> {
  try {
    const parcalar = parcalaraAyir(await topla(kok, ayar), ayar.parcaSiniri ?? YEDEK_PARCA_SINIRI)
    const yazilan = await yedegiYaz(kok, join(kok, 'yedekler'), parcalar.map((girdiler) => () => zipBirlestir(girdiler, ayar.simdi)), ayar)
    return { durum: 'tamamlandı', ...yazilan, dosyaSayisi: parcalar.reduce((t, p) => t + p.length, 0) }
  } catch (e) {
    return { durum: 'alınamadı', hata: hataKodu(e) }
  }
}

// Parçaları yazar, her parçayı geri okuyup yazdığıyla karşılaştırır, en son "tamamlandı" kaydını yazar. Yazılamazsa hata fırlatır; bu
// denemenin yazdığı parçalar silinmeye çalışılır (geçersizdir), silinemeyen yarım yedek sonra silinir (eskiYedekleriSil). kok:
// ortak klasör (yazma izni); klasor (F5-37): ikinci yedek yerinde de olabilir.
export async function yedegiYaz(kok: string, klasor: string, parcalar: readonly (() => Buffer | Promise<Buffer>)[], ayar: Pick<YedekAyari, 'simdi' | 'devam'>): Promise<{ kayit: string; parcalar: string[]; boyut: number }> {
  const gun = yerelGun(ayar.simdi)
  const ek = yeniRastgeleEk()
  const yazilanlar: string[] = []
  let kayitYaziliyor = false
  try {
    let boyut = 0
    for (const [i, parca] of parcalar.entries()) {
      const zip = await parca()
      const ad = `yedek_${gun}_${ek}_${i + 1}.zip`
      await yazmaIzni(kok, ayar)
      if (i === 0) await klasorAcVeyaVar(klasor)
      yazilanlar.push(ad)
      await yeniDosyaYaz(join(klasor, ad), zip)
      if (!(await baytOku(join(klasor, ad))).equals(zip)) throw hata('DOGRULANAMADI')
      boyut += zip.length
    }
    const kayit = kayitAdiUret(`yedek_${gun}`, 1, ek)
    await yazmaIzni(kok, ayar)
    kayitYaziliyor = true
    await yeniDosyaYaz(join(klasor, kayit), kayitMetni({ sema: VERI_SEMA_SURUMU, bolum: `yedek_${gun}`, n: 1, dayanak: [], tarih: ayar.simdi.toISOString(), veri: { parcalar: yazilanlar }, degisenAlanlar: [] }))
    return { kayit, parcalar: yazilanlar, boyut }
  } catch (e) {
    // "Tamamlandı" kaydının yanıtı gelmediyse yazılmış olabilir: parçalara dokunulmaz.
    if (!kayitYaziliyor) {
      for (const ad of yazilanlar) {
        try {
          await yazmaIzni(kok, ayar)
          await unlink(join(klasor, ad))
        } catch {
          break
        }
      }
    }
    throw e
  }
}

// ---- Eski yedeklerin silinmesi (4) ----

// Silinecek yedekler; silmeden ayrı, tek işlev. Geçerli yedek 30 günden eskiyse ve en yeni 5 geçerli yedekten değilse, yarım
// yedek 2 gün geçtiyse silinir.
export function silinecekYedekler(yedekler: readonly Yedek[], bugun: string): Yedek[] {
  const kalan = new Set(yedekler.filter((y) => y.gecerli).slice(0, YEDEK_EN_AZ))
  return yedekler.filter((y) => !kalan.has(y) && (y.gecerli ? gunFarki(y.gun, bugun) > YEDEK_SAKLAMA_GUNU : gunFarki(y.gun, bugun) >= YARIM_YEDEK_GUNU))
}

// Yeni yedek tamamlanınca çağrılır. Liste iki kez alınır; yalnızca ikisinde de silinecek olan silinir (eksik gelen bir liste
// geçerli yedeği yarım göstermesin). Önce "tamamlandı" kaydı silinir: yarıda kesilirse kalan parçalar yarım yedek sayılır.
// Silinen dosyaların adları döner. yer (F5-37): yedeklerin klasörü; verilmezse ortak klasördeki yedekler\ klasörü.
export async function eskiYedekleriSil(kok: string, bugun: string, ayar: Pick<YedekAyari, 'devam'> & { yer?: { kok: string; alt: string } } = {}): Promise<string[]> {
  const { kok: yerKoku, alt } = ayar.yer ?? { kok, alt: 'yedekler' }
  const silinenler: string[] = []
  const ilk = new Set(silinecekYedekler(await yedekleriListele(yerKoku, alt), bugun).map((y) => `${y.gun}_${y.ek}`))
  if (ilk.size === 0) return silinenler
  for (const y of silinecekYedekler(await yedekleriListele(yerKoku, alt), bugun)) {
    if (!ilk.has(`${y.gun}_${y.ek}`)) continue
    for (const ad of [...(y.kayit === null ? [] : [y.kayit]), ...y.parcalar]) {
      await yazmaIzni(kok, ayar)
      try {
        await unlink(join(yerKoku, alt, ad))
        silinenler.push(ad)
      } catch (e) {
        if (hataKodu(e) !== 'ENOENT') break // kayıt silinemediyse parçalar da kalır; ertesi gün yeniden denenir
      }
    }
  }
  return silinenler
}
