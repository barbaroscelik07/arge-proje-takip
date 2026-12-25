import { bakimDenetimi, type BakimModu } from './bakimModu'
import { readdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { listele } from './agIslemi'
import { farkliAlanlar } from './birlestirme'
import { bolumuOku, type BolumOkumaSonucu } from './bolumOkuma'
import { cakismalariBul } from './cakismaBulma'
import { kayitAdiCoz, kayitAdiUret, yeniRastgeleEk, type Kayit } from './kayitDosyasi'
import { kayitYaz, type KayitYazmaAyarlari } from './kayitYazma'
import { bolumAdlari, projeyiOku, type ProjeOkumaSonucu } from './projeOkuma'
import { semaDenetimi, type GuncellemeGerekiyor } from './semaSurumu'
import { projeNumarasi } from './projeNumarasi'

// F1-19: Proje özetleri (TASARIM.md "Faz 1 öncesi kararlar" 2 ve 6). Bütün özetler ozetler\ klasöründe, proje başına
// bir bölüm olarak (bölüm adı P-<no>) aynı kilitsiz yöntemle yazılır ve okunur. Özet proje verisinden üretildiği için
// çakışmada soru sorulmaz: özet proje verisinden yeniden üretilir ve esas ile dal ucuna dayanan yeni kayıt olarak yazılır.
// Özetin hangi alanları taşıdığı tasarımda henüz yazılı değil; özeti üreten işlev (uretici) çağıran tarafından verilir.
//
// F1-19a: Özetin güncel kalması (DEN-69).
// - Her özet kaydı, üretildiği proje kayıtlarının adlarını taşır (kaynaklar: bölüm → o bölümün esas kaydının adı).
// - Özet okunurken (guncelOzetiOku) bu adlar ilgili bölümlerin en son kayıtları değilse, özet proje verisinden yeniden
//   üretilip yeni kayıt olarak yazılır. Böylece X → Y → X değişikliğinde geciken bir güncellemenin yazdığı eski özet
//   kalıcı olmaz.
// - Aynı program içinde aynı projenin özet güncellemeleri sırayla yapılır (OzetKuyrugu); aynı anda iki güncelleme
//   çalışmaz.

// F2-16f: Özetin Milestone tanımına dayanması (DEN-99).
// - Özet kaydı, PM ilerlemesinin hesaplandığı Milestone tanımı kaydının adını taşır (milestone). Tanım okunamadıysa ad
//   null'dur, PM ilerlemesi boştur ve özet "güncel değil" işaretiyle yazılır (guncelDegil).
// - Güncellik denetiminde tanımın en son kaydı özettekinden farklıysa (ya da özet tanımsız üretilmişse) özet yeniden
//   üretilir. Tanım o anda okunamıyorsa kaynakları güncel olan özet yeniden yazılmaz, "güncel değil" döner. Özet bu
//   programın gördüğünden daha yeni bir tanımla üretilmişse (yeni dosya burada henüz görünmüyor) eskisine çevrilmez.
//
// F2-20a: Özetin kendi şema sürümü vardır; özetin içeriği (ozetIcerigi.ts) değişince artar. Proje bölümlerinin şema
// sürümü (VERI_SEMA_SURUMU) bundan etkilenmez: özet proje verisinden üretildiği için dönüşüm gerekmez, eski şemalı özet
// yeniden üretilir (KARARLAR.md 21.12.2026 10:05).
// 1: F2-20. 2: etkin madde adları, Analist ve Proje türü eklendi (F2-20a). 3: Milestone tanımı
// kaydının adı (F2-16f). 4: çöp kutusu bilgisi (F3-23).
export const OZET_SEMA_SURUMU = 4

// milestone: üreticinin kullandığı Milestone tanımı kaydının adı; tanım okunamadıysa null. Verilmezse özet tanıma dayanmaz.
export type OzetUretici = ((proje: ProjeOkumaSonucu) => unknown) & { milestone?: string | null }
export type OzetKaynaklari = Record<string, string | null> // bölüm → özetin üretildiği esas kaydın adı (esas yoksa null)

// Özet kaydının verisi.
export interface OzetKaydiVerisi {
  ozet: unknown
  kaynaklar: OzetKaynaklari
  milestone?: string | null // F2-16f
  guncelDegil?: true // F2-16f: Milestone tanımı okunamadan üretildi
}

export function ozetKaydiVerisiGecerli(veri: unknown): veri is OzetKaydiVerisi {
  if (typeof veri !== 'object' || veri === null || !('ozet' in veri)) return false
  const k = (veri as { kaynaklar?: unknown }).kaynaklar
  return typeof k === 'object' && k !== null && !Array.isArray(k) && Object.values(k).every((a) => a === null || typeof a === 'string')
}

// Aynı programda aynı projenin özet güncellemelerini sıraya koyar. Programda tek bir kuyruk kullanılır
// (varsayilanOzetKuyrugu); testte başka bir programı taklit etmek için ayrı bir kuyruk verilebilir.
export class OzetKuyrugu {
  private readonly zincirler = new Map<string, Promise<unknown>>()

  sirayla<T>(anahtar: string, is: () => Promise<T>): Promise<T> {
    const onceki = this.zincirler.get(anahtar) ?? Promise.resolve()
    const bu = onceki.then(is, is)
    const kuyrukta = bu.then(
      () => undefined,
      () => undefined
    )
    this.zincirler.set(anahtar, kuyrukta)
    void kuyrukta.then(() => {
      if (this.zincirler.get(anahtar) === kuyrukta) this.zincirler.delete(anahtar)
    })
    return bu
  }

  bekleyenVarMi(anahtar: string): boolean {
    return this.zincirler.has(anahtar)
  }
}

export const varsayilanOzetKuyrugu = new OzetKuyrugu()

export interface OzetAyarlari extends KayitYazmaAyarlari {
  tarih?: Date
  programSemasi?: number // testte değiştirilebilir (varsayılan OZET_SEMA_SURUMU)
  kuyruk?: OzetKuyrugu // varsayılan: varsayilanOzetKuyrugu
  // F2-61: Ağın klasör listesi programın az önce yazdığı dosyayı geç gösterebilir; özet yine de o kayıttan üretilir.
  projeyiOku?: () => Promise<ProjeOkumaSonucu> // verilirse proje bununla okunur
  yeniYazilanlar?: ReadonlySet<string> // programın proje klasörüne yazdığı, listede henüz görünmeyebilen dosyalar
  kendiOzetleri?: Map<string, Kayit> // programın yazdığı, listede henüz görünmeyebilen özet kayıtları; yazılan özet eklenir, listede görünen çıkar
  yazarken?: (is: () => Promise<OzetGuncellemeSonucu>) => Promise<OzetGuncellemeSonucu> // F2-63: guncelOzetiOku özeti yeniden üretirken; yalnızca okuyorsa çağrılmaz
  zorunluBolum?: string // F2-48: projede bu bölümün kaydı yoksa özet yazılmaz ("proje tamamlanmamış")
}

export type OzetGuncellemeSonucu =
  | { durum: 'yazıldı'; ozet: unknown; kaynaklar: OzetKaynaklari; yazilanlar: string[] } // yazilanlar: sırayla yazılan özet kayıtları
  | { durum: 'aynı'; ozet: unknown; kaynaklar: OzetKaynaklari } // çakışma yok, esas özet ve kaynakları zaten güncel; yazılmadı
  | { durum: 'proje okunamadı'; hata: string } // proje klasörü okunamadı; yazılmadı
  | { durum: 'proje tamamlanmamış' } // F2-48: oluşturulması süren ya da yarıda kalan proje; yazılmadı
  | GuncellemeGerekiyor // F1-13: özet bölümü programdan yeni şemalı; yazılmadı
  | BakimModu // F1-22: bakım açık; yazılmadı (guncelOzetiOku eldeki özeti "güncel değil" işaretiyle döndürür)

export interface OzetOkumaSonucu {
  kimlik: string
  ozet: unknown | null // esas kaydın özeti; geçerli özet kaydı yoksa null
  kaynaklar: OzetKaynaklari | null // esas kaydın kaynakları; yoksa (ya da kayıt eski biçimdeyse) null
  milestone?: string | null // F2-16f: özetin üretildiği Milestone tanımı kaydı
  guncelDegil?: true // F2-16f: özet Milestone tanımı okunamadan üretildi ("güncel değil" işareti)
  cakismaVar: boolean // birleştirilmemiş dal ucu var: ozetiGuncelle ile yeniden üretilmeli
  bozukDosyaVar: boolean // F1-16
}

const kuyrukAnahtari = (ozetlerKlasoru: string, kimlik: string): string => `${resolve(ozetlerKlasoru)}|${kimlik}`

// Projenin okunan bölümlerinden kaynak adları.
export function ozetKaynaklari(proje: ProjeOkumaSonucu): OzetKaynaklari {
  const k: OzetKaynaklari = {}
  for (const [bolum, b] of [...proje.bolumler.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) k[bolum] = b.esas?.ad ?? null
  return k
}

// Projenin özetini proje verisinden üretir ve ozetler\<kimlik> bölümüne yazar. Aynı programda aynı projenin
// güncellemeleri sırayla çalışır (kuyruk).
// - Özet bölümü projeden ÖNCE okunur ve yeni kaydın dayanağı bu okumadan alınır (F1-19, 1. ret): iki okuma arasında
//   başka bir yazarın yazdığı özet, bu çağrının kaydıyla aynı dayanağı taşır ve çakışma olarak görünür.
// - Çakışma yoksa: esas özet ve kaynakları zaten güncelse yazılmaz ("aynı"); değilse esasa dayanan yeni bir kayıt
//   yazılır. Kaynaklar da karşılaştırıldığı için X → Y → X değişikliğinde veri aynı olsa da yeni kayıt yazılır.
// - Çakışma varsa: okumada görülen her dal ucu için yeni bir kayıt yazılır; ilki esas ile ilk dal ucuna, sonrakiler
//   bir önceki yazılan kayıt ile sıradaki dal ucuna dayanır (dayanak en çok iki ad taşır). Yazdıktan sonra yeniden
//   okuyup tekrar denenmez; yeni bir çakışma okumada "cakismaVar" olarak görünür ve sonraki çağrı çözer.
export function ozetiGuncelle(
  ozetlerKlasoru: string,
  projeKlasoru: string,
  kimlik: string,
  uretici: OzetUretici,
  ayar: OzetAyarlari = {}
): Promise<OzetGuncellemeSonucu> {
  return (ayar.kuyruk ?? varsayilanOzetKuyrugu).sirayla(kuyrukAnahtari(ozetlerKlasoru, kimlik), () => guncelle(ozetlerKlasoru, projeKlasoru, kimlik, uretici, ayar))
}

async function guncelle(ozetlerKlasoru: string, projeKlasoru: string, kimlik: string, uretici: OzetUretici, ayar: OzetAyarlari): Promise<OzetGuncellemeSonucu> {
  const bakim = await bakimDenetimi(ayar)
  if (bakim !== null) return bakim
  const s = await ozetBolumu(ozetlerKlasoru, kimlik, ayar)
  const guncelleme = semaDenetimi(s, ayar.programSemasi ?? OZET_SEMA_SURUMU)
  if (guncelleme !== null) return guncelleme
  const proje = await (ayar.projeyiOku?.() ?? projeyiOku(projeKlasoru, kimlik))
  if (proje.hata !== undefined) return { durum: 'proje okunamadı', hata: proje.hata }
  const zorunlu = ayar.zorunluBolum
  if (zorunlu !== undefined && !proje.bolumler.has(zorunlu) && !proje.okunamayanBolumler.some((b) => b.bolum === zorunlu)) return { durum: 'proje tamamlanmamış' }
  const veri = ozetKaydiVerisi(proje, uretici)
  const c = cakismalariBul(s)
  const esas = s.esas
  const programSemasi = ayar.programSemasi ?? OZET_SEMA_SURUMU
  // F2-20: eski şemalı özet, verisi aynı olsa da yeniden yazılır (KARARLAR.md 21.12.2026 10:05)
  if (c.dalUclari.length === 0 && esas !== null && esas.kayit.sema >= programSemasi && isDeepStrictEqual(esas.kayit.veri, veri)) return { durum: 'aynı', ...veri }
  const tarih = (ayar.tarih ?? new Date()).toISOString()
  let n = Math.max(0, ...[...s.kayitlar.values()].map((o) => o.kayit.n)) + 1
  const yazilanlar: string[] = []
  const yaz = async (dayanak: string[]): Promise<string> => {
    const kayit: Kayit = { sema: programSemasi, bolum: kimlik, n: n++, dayanak, tarih, veri, degisenAlanlar: esas === null ? [] : farkliAlanlar(esas.kayit.veri, veri) }
    const ad = await kayitYaz(ozetlerKlasoru, kayit, ayar)
    ayar.kendiOzetleri?.set(ad, kayit)
    yazilanlar.push(ad)
    return ad
  }
  if (esas === null) await yaz([])
  else if (c.dalUclari.length === 0) await yaz([esas.ad])
  let onceki = esas?.ad
  for (const uc of c.dalUclari) onceki = await yaz([onceki!, uc])
  return { durum: 'yazıldı', ...veri, yazilanlar }
}

// F2-61: Özet bölümü; programın yazdığı özetler listede görünmese de okunur.
async function ozetBolumu(ozetlerKlasoru: string, kimlik: string, { kendiOzetleri }: Pick<OzetAyarlari, 'kendiOzetleri'>): Promise<BolumOkumaSonucu> {
  if (kendiOzetleri === undefined) return bolumuOku(ozetlerKlasoru, kimlik)
  const adlar = await listele(ozetlerKlasoru)
  for (const ad of adlar) kendiOzetleri.delete(ad)
  return bolumuOku(ozetlerKlasoru, kimlik, adlar, kendiOzetleri)
}

function ozetKaydiVerisi(proje: ProjeOkumaSonucu, uretici: OzetUretici): OzetKaydiVerisi {
  return {
    ozet: uretici(proje),
    kaynaklar: ozetKaynaklari(proje),
    ...(uretici.milestone === undefined ? {} : { milestone: uretici.milestone }),
    ...(uretici.milestone === null ? { guncelDegil: true as const } : {})
  }
}

export interface YeniOzet {
  ad: string
  kayit: Kayit
  agda: boolean
}

// F2-48: Az önce oluşturulan projenin ilk özeti, bellekteki ilk kayıtlardan (ağdan yeniden okunmaz: şirket ağında hem yavaş
// hem de yeni dosyalar listede geç görünebilir). kayitlar: bölüm → kaydın dosya adı; ilkKayitlar: bölüm → kayıt.
// Hata vermez: agda false ise özet ağa yazılamadı, proje yine geçerlidir (BT-042).
export async function yeniProjeninOzetiniYaz(ozetlerKlasoru: string, kimlik: string, kayitlar: Record<string, string>, ilkKayitlar: Record<string, Kayit>, uretici: OzetUretici, ayar: OzetAyarlari = {}): Promise<YeniOzet> {
  const bolumler = new Map(
    Object.entries(ilkKayitlar).map(([bolum, kayit]) => {
      const esas = { ad: kayitlar[bolum], kayit }
      return [bolum, { bolum, esas, kayitlar: new Map([[esas.ad, esas]]), cocuklar: new Map(), kokler: [esas.ad], eksikDayanaklar: [], bozuklar: [], bozukDosyaVar: false } satisfies BolumOkumaSonucu] as const
    })
  )
  const veri = ozetKaydiVerisi({ kimlik, bolumler, bozukBolumler: [], okunamayanBolumler: [] }, uretici)
  const kayit: Kayit = { sema: ayar.programSemasi ?? OZET_SEMA_SURUMU, bolum: kimlik, n: 1, dayanak: [], tarih: (ayar.tarih ?? new Date()).toISOString(), veri, degisenAlanlar: [] }
  const ek = yeniRastgeleEk()
  const yazma = (ayar.kuyruk ?? varsayilanOzetKuyrugu).sirayla(kuyrukAnahtari(ozetlerKlasoru, kimlik), () => kayitYaz(ozetlerKlasoru, kayit, { ekUret: () => ek, denemeSayisi: 1 }))
  const agda = await yazma.then(
    () => true,
    () => false
  )
  return { ad: kayitAdiUret(kimlik, 1, ek), kayit, agda }
}

function okumaSonucu(kimlik: string, s: BolumOkumaSonucu): OzetOkumaSonucu {
  const v = s.esas?.kayit.veri
  const gecerli = ozetKaydiVerisiGecerli(v)
  return {
    kimlik,
    ozet: gecerli ? v.ozet : null,
    kaynaklar: gecerli ? v.kaynaklar : null,
    ...(gecerli && v.milestone !== undefined ? { milestone: v.milestone } : {}),
    ...(gecerli && v.guncelDegil === true ? { guncelDegil: true as const } : {}),
    cakismaVar: cakismalariBul(s).dalUclari.length > 0,
    bozukDosyaVar: s.bozukDosyaVar
  }
}

// Ham okuma: özetin güncel olup olmadığına bakmaz (bkz. guncelOzetiOku).
export async function ozetiOku(ozetlerKlasoru: string, kimlik: string, ayar: Pick<OzetAyarlari, 'kendiOzetleri'> = {}): Promise<OzetOkumaSonucu> {
  return okumaSonucu(kimlik, await ozetBolumu(ozetlerKlasoru, kimlik, ayar))
}

// F2-20: Özet kaydı, üretildiği şema sürümünü taşır (kaydın "sema" alanı; KARARLAR.md 21.12.2026 10:05). Okuma ile
// birlikte esas kaydın şema sürümü (özet yoksa null).
async function ozetiSemasiylaOku(ozetlerKlasoru: string, kimlik: string, ayar: OzetAyarlari): Promise<{ okuma: OzetOkumaSonucu; sema: number | null }> {
  const s = await ozetBolumu(ozetlerKlasoru, kimlik, ayar)
  return { okuma: okumaSonucu(kimlik, s), sema: s.esas?.kayit.sema ?? null }
}

// Proje klasörünün dosya listesinden her bölümün en son kaydının adı (en yüksek n; eşitlikte bolumuOku ile aynı ad
// sırası). Dosya içerikleri okunmaz.
export function sonKayitAdlari(dosyaAdlari: string[]): Record<string, string> {
  const son = new Map<string, { ad: string; n: number }>()
  for (const ad of dosyaAdlari) {
    const c = kayitAdiCoz(ad)
    if (c === null) continue
    const o = son.get(c.bolum)
    if (o === undefined || c.n > o.n || (c.n === o.n && ad < o.ad)) son.set(c.bolum, { ad, n: c.n })
  }
  return Object.fromEntries([...son.entries()].map(([b, o]) => [b, o.ad]))
}

// Özetin kaynakları, projedeki bölümlerin en son kayıtları mı? Yalnızca proje klasörünün dosya listesi alınır.
// Bölüm sayısı ya da herhangi bir bölümün en son kaydı farklıysa güncel değildir.
export async function ozetGuncelMi(projeKlasoru: string, kaynaklar: OzetKaynaklari, yeniYazilanlar: ReadonlySet<string> = new Set()): Promise<boolean> {
  return isDeepStrictEqual(sonKayitAdlari([...(await readdir(projeKlasoru)), ...yeniYazilanlar]), kaynaklar)
}

// F2-16f: Özet, tanımın en son kaydıyla mı üretilmiş? ozettekiAd: özetin taşıdığı ad; tanimAdi: bu programın gördüğü en son
// kayıt (okunamıyorsa null; üretici tanıma dayanmıyorsa undefined).
function milestoneGuncelligi(ozettekiAd: string | null | undefined, tanimAdi: string | null | undefined): 'güncel' | 'eski' | 'bilinmiyor' {
  if (tanimAdi === undefined) return 'güncel'
  if (tanimAdi === null) return 'bilinmiyor'
  if (typeof ozettekiAd !== 'string') return 'eski'
  return ozettekiAd === tanimAdi || (kayitAdiCoz(ozettekiAd)?.n ?? 0) > (kayitAdiCoz(tanimAdi)?.n ?? 0) ? 'güncel' : 'eski'
}

export interface GuncelOzetOkumaSonucu extends OzetOkumaSonucu {
  yenidenUretildi: boolean // bu okumada özet yeniden üretilip yazıldı
  guncel: boolean // F1-21: özetin güncel olduğu doğrulandı ya da yeni özet yazıldı; false ise "güncel değil"
  guncelleme?: OzetGuncellemeSonucu // güncelleme denendiyse ve sonuç döndüyse sonucu
  hata?: string // F1-21: güncellik denetimi ya da yeni özetin yazılması bir dosya sistemi hatasıyla yapılamadıysa kodu
}

// Özeti okur; özet yoksa, kaynakları projedeki en son kayıtlar değilse ya da çakışma varsa özeti proje verisinden
// yeniden üretip yazar (ozetiGuncelle) ve yeniden okur.
// F1-21: Okuma hata vermez. Proje klasörü listelenemezse ya da yeni özet ağa yazılamazsa (dosya sistemi hatası) eldeki
// özet "güncel değil" işaretiyle (guncel: false) ve hata koduyla döner. Proje okunamazsa ya da özet bölümü programdan
// yeni şemalıysa da özet güncellenemediği için "güncel değil" döner.
// F2-20: Programın şemasından eski şemayla üretilmiş özet eski sayılır ve yeniden üretilir; daha yeni şemayla üretilmiş
// özete dokunulmaz (yeniden yazılmaz; kaynakları güncel değilse "güncel değil" döner).
// F2-16f: Milestone tanımı değiştiyse de yeniden üretilir; tanım okunamadan üretilen özet "güncel değil" döner.
export async function guncelOzetiOku(
  ozetlerKlasoru: string,
  projeKlasoru: string,
  kimlik: string,
  uretici: OzetUretici,
  ayar: OzetAyarlari = {}
): Promise<GuncelOzetOkumaSonucu> {
  const { okuma: ilk, sema } = await ozetiSemasiylaOku(ozetlerKlasoru, kimlik, ayar)
  let gerekli = ilk.cakismaVar || ilk.kaynaklar === null || (sema !== null && sema < (ayar.programSemasi ?? OZET_SEMA_SURUMU))
  const milestone = milestoneGuncelligi(ilk.milestone, uretici.milestone)
  gerekli ||= milestone === 'eski'
  if (!gerekli) {
    try {
      gerekli = !(await ozetGuncelMi(projeKlasoru, ilk.kaynaklar!, ayar.yeniYazilanlar))
    } catch (e) {
      // proje listelenemiyor: özet olduğu gibi kalır (proje okunamadığı için yeniden üretilemez)
      return { ...ilk, yenidenUretildi: false, guncel: false, hata: hataKodu(e) }
    }
  }
  if (!gerekli) return { ...ilk, yenidenUretildi: false, guncel: milestone === 'güncel' }
  let guncelleme: OzetGuncellemeSonucu
  try {
    const uret = (): Promise<OzetGuncellemeSonucu> => ozetiGuncelle(ozetlerKlasoru, projeKlasoru, kimlik, uretici, ayar)
    guncelleme = await (ayar.yazarken?.(uret) ?? uret())
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === undefined) throw e
    return { ...ilk, yenidenUretildi: false, guncel: false, hata: hataKodu(e) } // yeni özet ağa yazılamadı
  }
  const son = await ozetiOku(ozetlerKlasoru, kimlik, ayar)
  const guncel = (guncelleme.durum === 'yazıldı' || guncelleme.durum === 'aynı') && son.guncelDegil !== true
  return { ...son, yenidenUretildi: guncelleme.durum === 'yazıldı', guncel, guncelleme }
}

const hataKodu = (e: unknown): string => (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'

// ozetler\ klasöründeki bütün proje özetlerini okur (bölüm adı P-<no> biçiminde olanlar; ham okuma). Bir bölümün
// okunamaması ötekileri etkilemez (F1-16); okunamayanlar ayrı listede döner. Klasörün kendisi okunamazsa hata fırlatılır.
export async function ozetleriOku(ozetlerKlasoru: string): Promise<{ ozetler: OzetOkumaSonucu[]; okunamayanlar: { kimlik: string; hata: string }[] }> {
  const kimlikler = bolumAdlari(await readdir(ozetlerKlasoru)).filter((ad) => projeNumarasi(ad) !== null)
  const ozetler: OzetOkumaSonucu[] = []
  const okunamayanlar: { kimlik: string; hata: string }[] = []
  for (const kimlik of kimlikler) {
    try {
      ozetler.push(await ozetiOku(ozetlerKlasoru, kimlik))
    } catch (e) {
      okunamayanlar.push({ kimlik, hata: (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata' })
    }
  }
  return { ozetler, okunamayanlar }
}
