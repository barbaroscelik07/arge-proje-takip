import { readdir } from 'node:fs/promises'
import { join } from 'node:path'
import {
  bekleyenEslesmeAnahtari,
  bellektekiBekleyenler,
  bekleyenEslesmeleri,
  bekleyenleriListele,
  birimKayitlari,
  gecmisBolumunuBirlestir,
  semaDenetimi,
  type EkKayit,
  bolumAdlari,
  bolumSemasi,
  bolumuOku,
  bolumuYereldenOku,
  cakismalariBul,
  farkliAlanlar,
  gecmisBirlesimi,
  gecmisBolumAdi,
  gecmisGirisleriUret,
  kaydiBeklet,
  kayitAdiUret,
  kayitYazVeyaBeklet,
  milestoneTanimiOku,
  ozetiGuncelle,
  PROJE_BOLUMLERI,
  projeNumarasi,
  projeOzetiUreticisi,
  VERI_SEMA_SURUMU,
  yeniProjeOlustur,
  yerelKopyayaEkle,
  type BolumOkumaSonucu,
  type GecmisGirisi,
  type GecmisVerisi,
  ustuneBirlestir,
  type Kayit
} from '@arge/veri'
import { cakismalariGetir, cakismaYanitla } from './cakismalar'
import { OtomatikKayit } from './otomatikKayit'
import { yazilanKayitEkle } from './yazilanKayitlar'
import type { OzetOkuyucu } from './ozetOkuyucu'
import type { ProgramDurumuIzleyici } from './programDurumu'
import { KOPRU_KANALLARI, type OzetSatiri, type ArayuzBolumu, type ArayuzProje, type ArayuzYeniProjeSonucu, type CakismaSorusu, type CakismaYaniti, type CakismaYanitSonucu, type DegisiklikIstegi, type DegisiklikSonucu, type KaydetIstegi, type KaydetSonucu, type KopruIslevi } from '../kopru'

// F2-21: Köprünün ana süreçteki karşılıkları. Veri katmanının okuma, kayıt, yeni proje ve özet işlevleri burada, ana
// süreçte çalışır; arayüz yalnızca sonuçları alır. Arayüzden gelen proje kimliği ve bölüm adı denetlenir (yol
// oluşturulmadan önce): yalnızca P-<no> biçimindeki kimlikler ve projenin bölümleri kabul edilir.
// - Okuma, yerel kopya üzerinden yapılır (F1-20). Ağ klasörüne ulaşılamıyorsa bölümler yerel kopyadan okunur.
// - Kayıt: bölüm programdan yeni şemalıysa yazılmaz, "güncelleme gerekiyor" döner (F1-13, D10). Kayıt numarası
//   dayanağın numarasından bir fazla, değişen alanlar dayanağa göre (F1-12) üretilir; kayıt ağa
//   yazılamazsa bekletilir (F1-21); bakım denetimi yapılır (F1-22). Ağa yazılınca projenin özeti yeniden üretilir
//   (TASARIM.md "Genel bakış ekranının okuma yöntemi" 3); özet yazılamazsa kayıt yine geçerlidir, özet sonraki
//   güncellik denetiminde düzelir (F1-19a).
// - F2-24: Ağa yazılan kayıt yerel kopyaya da eklenir; bu oturumda yazılan ya da bekletilen son kayıtlar bellekte tutulur
//   (sonraki kaydın dayanağı ağ koparsa da bulunur). Her kayıtta değişen alanların geçmişi yazılır (gecmis_<yıl>);
//   kayıt beklerse geçmiş kaydı da bekler. Otomatik kayıt: otomatikKayit.ts.

export interface VeriOrtami {
  agYolu: string // ortak ağ klasörü
  yerelKok: string // C:\ARGE_Takip (testte geçici klasör)
  simdi?: () => Date
}

export const yerelKopyaKlasoru = (o: Pick<VeriOrtami, 'yerelKok'>): string => join(o.yerelKok, 'yerel_kopya')
export const bekleyenKlasoru = (o: VeriOrtami): string => join(o.yerelKok, 'bekleyen')

const hataKodu = (e: unknown): string => (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'
const projeKimligiGecerli = (kimlik: unknown): kimlik is string => typeof kimlik === 'string' && projeNumarasi(kimlik) !== null

function arayuzBolumu(s: BolumOkumaSonucu): ArayuzBolumu {
  return {
    esas: s.esas === null ? null : { ad: s.esas.ad, veri: s.esas.kayit.veri },
    cakismaVar: cakismalariBul(s).dalUclari.length > 0,
    bozukDosyaVar: s.bozukDosyaVar,
    sema: bolumSemasi(s)
  }
}

export async function projeOku(o: VeriOrtami, kimlik: string): Promise<ArayuzProje> {
  const sonuc: ArayuzProje = { kimlik, bolumler: {}, okunamayanBolumler: [], yereldenOkundu: false }
  if (!projeKimligiGecerli(kimlik)) return { ...sonuc, hata: 'GECERSIZ_PROJE' }
  const ag = join(o.agYolu, 'projeler', kimlik)
  const yerel = join(yerelKopyaKlasoru(o), 'projeler', kimlik)
  let adlar: string[]
  try {
    adlar = await readdir(ag)
  } catch (e) {
    try {
      adlar = await readdir(yerel)
      sonuc.yereldenOkundu = true
    } catch {
      return { ...sonuc, hata: hataKodu(e) }
    }
  }
  for (const bolum of bolumAdlari(adlar)) {
    try {
      sonuc.bolumler[bolum] = arayuzBolumu(sonuc.yereldenOkundu ? await bolumuOku(yerel, bolum) : await bolumuYereldenOku(ag, yerel, bolum))
    } catch {
      try {
        sonuc.bolumler[bolum] = arayuzBolumu(await bolumuOku(yerel, bolum)) // ağ bu arada koptu: yerel kopya
        sonuc.yereldenOkundu = true
      } catch {
        sonuc.okunamayanBolumler.push(bolum)
      }
    }
  }
  // F2-24 (DEN-110): Okunan esas kayıt, programın bu oturumda yazdığı ya da beklettiği son kaydın atasıysa (kayıt henüz
  // ağa geçmedi ya da yeni dosya listede görünmedi) arayüze programın son kaydı verilir; ekran kullanıcının kendi
  // değişikliğini eski değerle göstermez ve sonraki değişiklik o kayda dayanır.
  for (const [bolum, b] of Object.entries(sonuc.bolumler)) {
    if (b.esas === null) continue
    const son = await devamEdenKendiKaydi(o, kimlik, bolum, b.esas.ad)
    if (son !== undefined) b.esas = { ad: son.ad, veri: son.kayit.veri }
  }
  return sonuc
}

// Bölümü yerel kopya üzerinden okur; ağa ulaşılamıyorsa yerel kopyadan; o da okunamazsa null.
async function bolumuBul(o: VeriOrtami, kimlik: string, bolum: string): Promise<BolumOkumaSonucu | null> {
  const yerel = join(yerelKopyaKlasoru(o), 'projeler', kimlik)
  try {
    return await bolumuYereldenOku(join(o.agYolu, 'projeler', kimlik), yerel, bolum)
  } catch {
    return bolumuOku(yerel, bolum).catch(() => null)
  }
}

// F2-24: Bu programın bu oturumda ağa yazdığı ya da beklettiği son kayıtlar (ağ yolu|yerel kök|hedef|bölüm → en yeniler sonda).
// Kayıt ağa yazıldıktan hemen sonra ağ koparsa (proje yeniden okunmadan) ya da dayanağı bekleyen\ klasöründeyken klasör
// okunamaz olursa sonraki kayıt dayanağını burada bulur (DEN-108). Bölüm başına son SON_KAYIT_SAYISI kayıt tutulur.
const SON_KAYIT_SAYISI = 5
const sonKayitlar = new Map<string, { ad: string; kayit: Kayit }[]>()
const sonKayitAnahtari = (o: VeriOrtami, kimlik: string, bolum: string): string => `${o.agYolu}|${o.yerelKok}|projeler/${kimlik}|${bolum}`

// F2-24 (DEN-110): Bu oturumda yazılan ya da bekletilen kayıtların dayanakları (ad → dayanak adları); yalnızca adlar
// tutulur. Bir kaydın programın son kaydının atası olup olmadığı bununla bulunur.
const soyAgaci = new Map<string, Map<string, string[]>>()

function sonKayitEkle(o: VeriOrtami, kimlik: string, ad: string, kayit: Kayit): void {
  const k = sonKayitAnahtari(o, kimlik, kayit.bolum)
  sonKayitlar.set(k, [...(sonKayitlar.get(k) ?? []).filter((x) => x.ad !== ad), { ad, kayit }].slice(-SON_KAYIT_SAYISI))
  if (!soyAgaci.has(k)) soyAgaci.set(k, new Map())
  soyAgaci.get(k)!.set(ad, kayit.dayanak)
}

// Testte: programın yeniden açılmasının taklidi (bu oturumun kayıtları unutulur).
export function sonKayitlariUnut(): void {
  sonKayitlar.clear()
  soyAgaci.clear()
}

// Programın bu bölüme bu oturumda yazdığı ya da beklettiği son kayıt.
const kendiSonKaydi = (o: VeriOrtami, kimlik: string, bolum: string): { ad: string; kayit: Kayit } | undefined => sonKayitlar.get(sonKayitAnahtari(o, kimlik, bolum))?.at(-1)

// "ata", programın bu oturumdaki kayıt zinciri üzerinden "uc" kaydının atası mı (ya da kendisi mi). Bekleyen bir kaydın
// ağdaki adı (eşleşme) da aynı kayıt sayılır. ata null ise zincirin dayanaksız ilk kayda ulaşması aranır.
function zincirde(o: VeriOrtami, kimlik: string, bolum: string, uc: string, ata: string | null, eslesmeler: Map<string, string>): boolean {
  const agac = soyAgaci.get(sonKayitAnahtari(o, kimlik, bolum))
  const hedef = `projeler/${kimlik}`
  const ayni = (ad: string): boolean => ata !== null && (ad === ata || eslesmeler.get(bekleyenEslesmeAnahtari(hedef, ad)) === ata)
  const sira = [uc]
  const goruldu = new Set<string>()
  while (sira.length > 0) {
    const ad = sira.pop()!
    if (goruldu.has(ad)) continue
    goruldu.add(ad)
    if (ayni(ad)) return true
    const d = agac?.get(ad)
    if (d === undefined) continue
    if (ata === null && d.length === 0) return true
    sira.push(...d)
  }
  return false
}

// Programın son kaydı, verilen kaydın (ya da yeni bölümde null) devamıysa o son kayıt; değilse undefined.
async function devamEdenKendiKaydi(o: VeriOrtami, kimlik: string, bolum: string, dayanak: string | null): Promise<{ ad: string; kayit: Kayit } | undefined> {
  const son = kendiSonKaydi(o, kimlik, bolum)
  if (son === undefined || son.ad === dayanak) return undefined
  const eslesmeler = await bekleyenEslesmeleri(bekleyenKlasoru(o)).catch(() => new Map<string, string>())
  return zincirde(o, kimlik, bolum, son.ad, dayanak, eslesmeler) ? son : undefined
}

// Dayanak kaydı: ağdaki (yerel kopyadaki) kayıtlarda, yoksa bu oturumda yazılan ya da bekletilen kayıtlarda (F2-24),
// yoksa bellekte bekleyen kayıtlarda (F2-23a), yoksa bekleyen kayıtlarda, yoksa ağa gönderilmiş bekleyen kayıtların
// eşleşmelerinde (eski ad → ağdaki ad) aranır. Bu sırayla okununca geçiş aradaki herhangi bir anda olursa da eski ad
// birinde görülür (KARARLAR 21.12.2026 10:38). F2-24: bekleyen\ klasörü okunamazsa hata fırlatılmaz, hata kodu döner.
async function dayanakKaydi(o: VeriOrtami, kimlik: string, bolum: string, dayanak: string, s: BolumOkumaSonucu | null, yalnizYerel = false): Promise<Kayit | null | { hata: string }> {
  const k = s?.kayitlar.get(dayanak)?.kayit
  if (k !== undefined) return k
  const son = sonKayitlar.get(sonKayitAnahtari(o, kimlik, bolum))?.find((x) => x.ad === dayanak)
  if (son !== undefined) return son.kayit
  const hedef = `projeler/${kimlik}`
  // F2-23a: Okuma sırası bellek → bekleyen listesi → eşleşmeler (veri katmanıyla aynı; geçişte ad kaybolmaz).
  const bul = (birimler: { hedef: string; ad: string; kayit: Kayit; ekler?: EkKayit[] }[]): Kayit | undefined =>
    birimler
      .filter((x) => x.hedef === hedef)
      .flatMap((x) => birimKayitlari(x))
      .find((x) => x.ad === dayanak)?.kayit // ekler dahil (MIM-53)
  const m = bul(bellektekiBekleyenler(bekleyenKlasoru(o)))
  if (m !== undefined) return m
  try {
    const b = bul((await bekleyenleriListele(bekleyenKlasoru(o))).bekleyenler)
    if (b !== undefined) return b
    const agAdi = (await bekleyenEslesmeleri(bekleyenKlasoru(o))).get(bekleyenEslesmeAnahtari(hedef, dayanak))
    if (agAdi === undefined) return null
    if (s?.kayitlar.has(agAdi) === true || yalnizYerel) return s?.kayitlar.get(agAdi)?.kayit ?? null
    return (await bolumuBul(o, kimlik, bolum))?.kayitlar.get(agAdi)?.kayit ?? null
  } catch (e) {
    const kod = (e as NodeJS.ErrnoException).code
    if (kod === undefined) throw e
    return { hata: kod } // bekleyen\ klasörü okunamadı: dayanak bilinemiyor
  }
}

const girisleriAl = (k: Kayit | undefined): GecmisGirisi[] => {
  const g = (k?.veri as Partial<GecmisVerisi> | undefined)?.girisler
  return Array.isArray(g) ? g : []
}

// Bekleyen birimlerdeki (bellek, sonra bekleyen\ klasörü; ana kayıtlar ve ekler) bu bölümün son kaydı.
async function sonBekleyenKayit(o: VeriOrtami, kimlik: string, bolum: string): Promise<EkKayit | undefined> {
  const hedef = `projeler/${kimlik}`
  const son = (birimler: { hedef: string; ad: string; kayit: Kayit; ekler?: EkKayit[] }[]): EkKayit | undefined =>
    birimler
      .filter((b) => b.hedef === hedef)
      .flatMap((b) => birimKayitlari(b))
      .filter((x) => x.kayit.bolum === bolum)
      .at(-1)
  const bellekte = son(bellektekiBekleyenler(bekleyenKlasoru(o)))
  if (bellekte !== undefined) return bellekte
  try {
    return son((await bekleyenleriListele(bekleyenKlasoru(o))).bekleyenler)
  } catch {
    return undefined // bekleyen\ klasörü okunamadı
  }
}

// F2-24: Bekletilecek geçmiş kaydını hazırlar (yazmaz). Dayanağı, bu oturumda bekletilen ya da yazılan son geçmiş kaydı,
// yoksa bekleyen birimlerdeki son geçmiş kaydı, yoksa yerel kopyadaki esas kayıttır. Veri, dayanağın girişleriyle yeni
// girişlerin birleşimidir; ağda bu arada yazılmış başka bir geçmiş kaydıyla çakışırsa birleşimle, soru sormadan
// birleşir (F1-12). Girişlerin kimliği veri kaydının adından türer; aynı giriş birleşimde bir kez kalır.
async function gecmisKaydiHazirla(o: VeriOrtami, kimlik: string, girisler: GecmisGirisi[], tarih: Date): Promise<EkKayit> {
  const bolum = gecmisBolumAdi(girisler[0].tarih)
  let dayanak: EkKayit | undefined = sonKayitlar.get(sonKayitAnahtari(o, kimlik, bolum))?.at(-1)
  dayanak ??= await sonBekleyenKayit(o, kimlik, bolum)
  if (dayanak === undefined) {
    const e = (await bolumuOku(join(yerelKopyaKlasoru(o), 'projeler', kimlik), bolum).catch(() => null))?.esas
    if (e != null) dayanak = { ad: e.ad, kayit: e.kayit }
  }
  const kayit: Kayit = {
    sema: VERI_SEMA_SURUMU,
    bolum,
    n: (dayanak?.kayit.n ?? 0) + 1,
    dayanak: dayanak === undefined ? [] : [dayanak.ad],
    tarih: tarih.toISOString(),
    veri: { girisler: gecmisBirlesimi(girisleriAl(dayanak?.kayit), girisler) } satisfies GecmisVerisi,
    degisenAlanlar: ['girisler']
  }
  return { ad: kayitAdiUret(bolum, kayit.n), kayit }
}

// Kaydı (ve eklerini) bekletir; bekletilenleri bu oturumun kayıtlarına ekler.
async function birimiBeklet(o: VeriOrtami, kimlik: string, ana: EkKayit, ekler: () => Promise<EkKayit[]>, neden: string): Promise<KaydetSonucu> {
  let eklenen: EkKayit[] = []
  let s: KaydetSonucu
  try {
    s = await kaydiBeklet(`projeler/${kimlik}`, ana.kayit, bekleyenKlasoru(o), neden, {
      ad: ana.ad,
      bekletmeEkleri: async () => (eklenen = await ekler())
    })
  } catch (e) {
    const kod = (e as NodeJS.ErrnoException).code
    if (kod === undefined) throw e
    return { durum: 'kaydedilemedi', hata: kod }
  }
  if (saklandi(s)) for (const x of [{ ad: s.ad, kayit: ana.kayit }, ...eklenen]) sonKayitEkle(o, kimlik, x.ad, x.kayit)
  return s
}

// F2-24: Geçmiş kaydını tek başına bir birim olarak bekletir.
async function gecmisiBeklet(o: VeriOrtami, kimlik: string, girisler: GecmisGirisi[], tarih: Date): Promise<void> {
  if (girisler.length === 0) return
  await birimiBeklet(o, kimlik, await gecmisKaydiHazirla(o, kimlik, girisler, tarih), async () => [], 'KAYIT_BEKLIYOR')
}

// F2-24 (MIM-53): Geçmiş yazmasının kancaları. iptal(): kapanış başladı mı (başladıysa geçmiş kapanışta bekletilir);
// hazirlandi(h): geçmiş kaydı ağa yazılmadan hemen önce adı ve içeriği; tamam(): geçmiş bir yere saklandı (ya da yazılacak
// bir şey yoktu).
export interface GecmisKancalari {
  iptal?: () => boolean
  hazirlandi?: (h: EkKayit) => void
  tamam?: () => void
}

// F2-24 (MIM-53): Veri kaydı ağa yazıldıktan sonra geçmişi ağa yazar. Önce geçmiş bölümündeki dallar birleşimle birleşir;
// sonra yeni girişlerle birleşim taşıyan kayıt hazırlanır, adı ve içeriği bildirilir (iptal denetimiyle arasında
// bekleme yok) ve bu adla yazılır. Ağa yazılamazsa birebir aynısı bekletilir. Bölüm programdan yeni şemalıysa yazılmaz (D10).
async function gecmisiAgaYaz(o: VeriOrtami, kimlik: string, girisler: GecmisGirisi[], k: GecmisKancalari = {}): Promise<void> {
  if (girisler.length === 0) return k.tamam?.()
  const tarih = o.simdi?.() ?? new Date()
  const hedef = `projeler/${kimlik}`
  const bolum = gecmisBolumAdi(girisler[0].tarih)
  let h: EkKayit | undefined
  try {
    const s = await gecmisBolumunuBirlestir(join(o.agYolu, hedef), bolum, { bakimKoku: o.agYolu, tarih })
    if (semaDenetimi(s) !== null) return k.tamam?.()
    const eski = girisleriAl(s.esas?.kayit)
    const tum = gecmisBirlesimi(eski, girisler)
    if (tum.length === eski.length) return k.tamam?.()
    const kayit: Kayit = {
      sema: VERI_SEMA_SURUMU,
      bolum,
      n: Math.max(0, ...[...s.kayitlar.values()].map((x) => x.kayit.n)) + 1,
      dayanak: s.esas === null ? [] : [s.esas.ad],
      tarih: tarih.toISOString(),
      veri: { girisler: tum } satisfies GecmisVerisi,
      degisenAlanlar: ['girisler']
    }
    if (k.iptal?.() === true) return // kapanış başladı: geçmiş kapanışta bekletiliyor
    h = { ad: kayitAdiUret(bolum, kayit.n), kayit }
    k.hazirlandi?.(h)
    const r = await kayitYazVeyaBeklet(o.agYolu, hedef, kayit, bekleyenKlasoru(o), { bakimKoku: o.agYolu, ad: h.ad })
    if (r.durum === 'bakım modu') await birimiBeklet(o, kimlik, h, async () => [], 'BAKIM')
    else if (r.durum === 'bekliyor' || r.durum === 'bellekte') sonKayitEkle(o, kimlik, r.ad, kayit)
    k.tamam?.()
  } catch {
    if (h === undefined && k.iptal?.() === true) return // kapanışta bekletiliyor
    if (h !== undefined) await birimiBeklet(o, kimlik, h, async () => [], 'KAYIT_BEKLIYOR').catch(() => undefined)
    else await gecmisiBeklet(o, kimlik, girisler, tarih).catch(() => undefined)
    k.tamam?.()
  }
}

// F2-24: Kaydın geçmiş girişlerini (değişen her alanın önceki ve yeni değeri, tarih; kişi ya da bilgisayar kimliği yok)
// projenin gecmis_<yıl> bölümüne yazar: ağa ya da bekletilerek (KARARLAR.md 22.12.2026 10:05).
export async function gecmisiKaydet(o: VeriOrtami, kimlik: string, girisler: GecmisGirisi[], agaYaz: boolean): Promise<void> {
  if (agaYaz) await gecmisiAgaYaz(o, kimlik, girisler)
  else await gecmisiBeklet(o, kimlik, girisler, o.simdi?.() ?? new Date())
}

export async function ozetiYenile(o: VeriOrtami, kimlik: string): Promise<void> {
  try {
    const tanim = await milestoneTanimiOku(o.agYolu)
    await ozetiGuncelle(join(o.agYolu, 'ozetler'), join(o.agYolu, 'projeler', kimlik), kimlik, projeOzetiUreticisi(tanim), { bakimKoku: o.agYolu, tarih: o.simdi?.() })
  } catch {
    // özet yazılamadı: kayıt geçerli; özet sonraki güncellik denetiminde yeniden üretilir (F1-19a)
  }
}

const SAKLANDI = new Set(['yazıldı', 'bekliyor', 'bellekte'])
export const saklandi = (s: KaydetSonucu): s is Extract<KaydetSonucu, { ad: string }> => SAKLANDI.has(s.durum)

// İsteğin denetimi (yol oluşturulmadan önce).
export function istekHatasi(istek: KaydetIstegi): string | null {
  if (!projeKimligiGecerli(istek?.kimlik)) return 'GECERSIZ_PROJE'
  if (!(PROJE_BOLUMLERI as readonly string[]).includes(istek.bolum)) return 'GECERSIZ_BOLUM'
  return null
}

// F2-24: beklet: true ise kayıt ağa yazılmayı denemeden bekletilir (program kapanırken). Bu durumda ağdan hiçbir şey
// okunmaz (DEN-110): bölüm yerel kopyadan, dayanak bu oturumun kayıtlarından ve bekleyen kayıtlardan bulunur. Bakım
// durumu da okunmaz: bakım kuralı yalnızca ortak klasöre yazmayı kapsar; bakım açıkken de değişiklik yerel bekleyen\
// klasörüne yazılır, gönderim bakım bitince yapılır (F1-22; KARARLAR.md 22.12.2026 12:16).
// F2-24 (DEN-110, MIM-50): Değişiklik, isteğin "onceki" verisinden (ekranın değişiklikten önce gösterdiği) "veri"ye
// olan farktır. İsteğin dayanağı programın bu bölüme sonradan yazdığı ya da beklettiği kaydın atasıysa (arayüz projeyi
// yeniden okumadı, okuma bekleyen kaydı göstermedi ya da yeni dosya listede görünmedi) fark o son kaydın üstüne, değilse
// dayanak kaydın üstüne alan alan uygulanır (ustuneBirlestir). Böylece eski veri kullanıcının önceki değişikliğini geri
// almaz; kullanıcının eski değere dönmesi ya da yeni eklediği satırı silmesi de kaybolmaz. "onceki" verilmezse
// (doğrudan kaydet) fark dayanak kaydın verisine göre hesaplanır.
// iptal() true dönerse (program kapanmaya başladı; otomatik kayıt) kayıt yazılmadan "bırakıldı" döner (MIM-50).
// saklandi(ad): kayıt bir yere saklanır saklanmaz (geçmiş ve özetten önce) çağrılır (MIM-51).
// hazirlandi(h): kaydın adı önceden seçilir; yazma başlamadan hemen önce ad, kayıt ve dayanağın verisi bildirilir
// (MIM-52). Kayıt ağa da bekleyen\ klasörüne de bu adla yazılır.
export interface HazirKayit {
  ad: string
  kayit: Kayit
  girisler: GecmisGirisi[] // bu kaydın geçmiş girişleri (yeni bölümde boş)
}

// F2-24 (MIM-53): Otomatik kaydın kancaları (veri kaydı ve geçmişi için).
export interface KayitKancalari {
  iptal?: () => boolean
  hazirlandi?: (h: HazirKayit) => void
  saklandi?: (ad: string) => void
  gecmis?: GecmisKancalari
}

// F2-24 (MIM-53): Veri kaydı ile geçmiş kaydı tek birimdir. Veri kaydı bekletilirse geçmiş kaydı aynı bekleyen birime
// (aynı dosyaya) ek olarak konur; birlikte bekler, birlikte gönderilir. Veri kaydı ağa yazıldıysa geçmiş de ağa yazılır
// (gecmisiAgaYaz). Kapanış başladıysa (iptal) geçmiş burada yazılmaz; kapanışta bekletilir (otomatikKayit.ts).
export async function kaydet(o: VeriOrtami, istek: KaydetIstegi, ayar: KayitKancalari & { beklet?: true } = {}): Promise<KaydetSonucu> {
  const hata = istekHatasi(istek)
  if (hata !== null) return { durum: 'geçersiz istek', hata }
  const s = ayar.beklet
    ? await bolumuOku(join(yerelKopyaKlasoru(o), 'projeler', istek.kimlik), istek.bolum).catch(() => null)
    : await bolumuBul(o, istek.kimlik, istek.bolum)
  // D10: Bölüm programdan yeni şemalıysa eski şemayla hiçbir yere (ne ağa ne bekleyen\ klasörüne) yazılmaz.
  const sema = s === null ? 0 : bolumSemasi(s)
  if (sema > VERI_SEMA_SURUMU) return { durum: 'güncelleme gerekiyor', bolum: istek.bolum, bolumSemasi: sema, programSemasi: VERI_SEMA_SURUMU }
  let onceki: Kayit | null = null
  if (istek.dayanak !== null) {
    const d = await dayanakKaydi(o, istek.kimlik, istek.bolum, istek.dayanak, s, ayar.beklet)
    if (d === null) return { durum: 'geçersiz istek', hata: 'DAYANAK_BULUNAMADI' }
    if ('hata' in d) return { durum: 'kaydedilemedi', hata: d.hata } // F2-24: değişiklik otomatik kayıtta bekler
    onceki = d
  }
  let dayanak = istek.dayanak
  let veri = istek.veri
  const oncekiVar = typeof istek === 'object' && Object.hasOwn(istek, 'onceki')
  const taban = oncekiVar ? istek.onceki : onceki === null ? {} : onceki.veri // yeni bölümde ortak taban boş
  const son = await devamEdenKendiKaydi(o, istek.kimlik, istek.bolum, istek.dayanak)
  if (son !== undefined) {
    veri = ustuneBirlestir(taban, son.kayit.veri, istek.veri)
    dayanak = son.ad
    onceki = son.kayit
  } else if (oncekiVar && onceki !== null) {
    veri = ustuneBirlestir(taban, onceki.veri, istek.veri)
  }
  const kayit: Kayit = {
    sema: VERI_SEMA_SURUMU,
    bolum: istek.bolum,
    n: (onceki?.n ?? 0) + 1,
    dayanak: dayanak === null ? [] : [dayanak],
    tarih: (o.simdi?.() ?? new Date()).toISOString(),
    veri,
    degisenAlanlar: onceki === null ? [] : farkliAlanlar(onceki.veri, veri)
  }
  const hedef = `projeler/${istek.kimlik}`
  if (ayar.iptal?.() === true) return { durum: 'bırakıldı' }
  const ad = kayitAdiUret(kayit.bolum, kayit.n)
  const girisler = onceki === null ? [] : gecmisGirisleriUret(ad, kayit, onceki.veri)
  ayar.hazirlandi?.({ ad, kayit, girisler }) // iptal denetimiyle arasında bekleme yok
  // Bekletilirse aynı birime konacak geçmiş kaydı (kapanış başladıysa ve bu kapanış bekletmesi değilse konmaz: kapanış
  // bu değişikliğin geçmişini kendisi bekletir).
  let gecmisEki: EkKayit | undefined
  const bekletmeEkleri = async (): Promise<EkKayit[]> => {
    if (girisler.length === 0 || (!ayar.beklet && ayar.iptal?.() === true)) return []
    gecmisEki = await gecmisKaydiHazirla(o, istek.kimlik, girisler, o.simdi?.() ?? new Date())
    return [gecmisEki]
  }
  let sonuc: KaydetSonucu
  try {
    sonuc = ayar.beklet
      ? await kaydiBeklet(hedef, kayit, bekleyenKlasoru(o), 'KAPANIS', { ad, bekletmeEkleri })
      : await kayitYazVeyaBeklet(o.agYolu, hedef, kayit, bekleyenKlasoru(o), { bakimKoku: o.agYolu, ad, bekletmeEkleri })
  } catch (e) {
    const kod = (e as NodeJS.ErrnoException).code
    if (kod === undefined) throw e
    return { durum: 'kaydedilemedi', hata: kod } // F2-23: kayıt ne ağa ne bekleyen\ klasörüne yazılabildi
  }
  if (!saklandi(sonuc)) return sonuc
  sonKayitEkle(o, istek.kimlik, sonuc.ad, kayit)
  if (sonuc.durum !== 'yazıldı' && gecmisEki !== undefined) sonKayitEkle(o, istek.kimlik, gecmisEki.ad, gecmisEki.kayit)
  ayar.saklandi?.(sonuc.ad)
  if (sonuc.durum !== 'yazıldı' && (gecmisEki !== undefined || girisler.length === 0)) ayar.gecmis?.tamam?.() // geçmiş birimde
  if (sonuc.durum === 'yazıldı') await yazilanKayitEkle(o.yerelKok, istek.kimlik, sonuc.ad) // F2-25: bu bilgisayarın kaydı
  // Ağa yazılan kayıt yerel kopyaya da eklenir; dayanağı ağdaki adla çevrildiyse (ağdaki içerik farklıdır) eklenmez.
  if (sonuc.durum === 'yazıldı' && kayit.dayanak.every((d) => s?.kayitlar.has(d) === true)) {
    await yerelKopyayaEkle(join(yerelKopyaKlasoru(o), 'projeler', istek.kimlik), sonuc.ad, kayit)
  }
  // Veri kaydı saklandı: geçmişin bir hatası kaydı geçersiz kılmaz (kayıt ikinci kez yazılmasın diye hata fırlatılmaz).
  if (sonuc.durum === 'yazıldı') await gecmisiAgaYaz(o, istek.kimlik, girisler, ayar.gecmis).catch(() => undefined)
  if (sonuc.durum === 'yazıldı') await ozetiYenile(o, istek.kimlik)
  return sonuc
}

export async function yeniProje(o: VeriOrtami): Promise<ArayuzYeniProjeSonucu> {
  const sonuc = await yeniProjeOlustur(o.agYolu, { bakimKoku: o.agYolu, tarih: o.simdi?.() })
  if (sonuc.durum === 'oluşturuldu') await ozetiYenile(o, sonuc.kimlik)
  return sonuc
}

export type Isleyici = (...argumanlar: any[]) => Promise<unknown>

// Köprü işlevlerinin ana süreçteki karşılıkları (baglantiDurumu ana süreçte ayrıca kaydedilir). F2-22: özetler ve
// açılan projenin denetimi özet okuyucusundan (verilmişse).
// F2-23: Program durumu izleyicisi verilmişse okunan projeler ve kaydedilemeyen kayıtlar ona bildirilir.
// F2-24: Kaydetme ve kapanışta bekletme; sonuçları izleyiciye bildirilir. Otomatik kayıt bunları kullanır.
// F2-24 (MIM-50): Kapanış başladıktan sonra saklanan eski kaydın (eskiAd) üstüne, kapanışta bekletilen daha yeni kaydın
// (yeniAd) verisi bekletilir: yeni kayıt eskinin üstündeyse bir şey yapılmaz; eskinin atasıysa tek dayanaklı, değilse iki
// dayanaklı (eski, yeni) bir kayıt. Ağdan bir şey okunmaz. Böylece daha yeni değişiklik kalır, sıra korunur.
export async function sirayiKoru(o: VeriOrtami, kimlik: string, bolum: string, eskiAd: string, yeniAd: string): Promise<void> {
  const liste = sonKayitlar.get(sonKayitAnahtari(o, kimlik, bolum)) ?? []
  const eski = liste.find((x) => x.ad === eskiAd)
  const yeni = liste.find((x) => x.ad === yeniAd)
  if (eski === undefined || yeni === undefined) return
  const eslesmeler = await bekleyenEslesmeleri(bekleyenKlasoru(o)).catch(() => new Map<string, string>())
  if (zincirde(o, kimlik, bolum, yeniAd, eskiAd, eslesmeler)) return
  const kayit: Kayit = {
    sema: VERI_SEMA_SURUMU,
    bolum,
    n: Math.max(eski.kayit.n, yeni.kayit.n) + 1,
    dayanak: zincirde(o, kimlik, bolum, eskiAd, yeniAd, eslesmeler) ? [eskiAd] : [eskiAd, yeniAd],
    tarih: (o.simdi?.() ?? new Date()).toISOString(),
    veri: yeni.kayit.veri,
    degisenAlanlar: farkliAlanlar(eski.kayit.veri, yeni.kayit.veri)
  }
  const ad = kayitAdiUret(bolum, kayit.n)
  const girisler = gecmisGirisleriUret(ad, kayit, eski.kayit.veri)
  const tarih = o.simdi?.() ?? new Date()
  await birimiBeklet(o, kimlik, { ad, kayit }, async () => (girisler.length === 0 ? [] : [await gecmisKaydiHazirla(o, kimlik, girisler, tarih)]), 'KAPANIS') // veri ve geçmiş tek birim
}

// F2-24 (MIM-52, MIM-53): Kapanışta, ağa yazılmakta olan veri kaydının birebir aynısını (ad, içerik, tarih) ve geçmiş
// kaydını tek birim olarak bekleyen\ klasörüne yazar. Ağdan bir şey okunmaz. Gönderim aynı kaydı ağda bulursa ikinci
// kez yazmaz; ikinci dal oluşmaz. Süren kayıt geçmişini ağa yazmaz (kapanış başladı).
export function aynisiniBeklet(o: VeriOrtami, kimlik: string, h: HazirKayit): Promise<KaydetSonucu> {
  const tarih = o.simdi?.() ?? new Date()
  return birimiBeklet(o, kimlik, { ad: h.ad, kayit: h.kayit }, async () => (h.girisler.length === 0 ? [] : [await gecmisKaydiHazirla(o, kimlik, h.girisler, tarih)]), 'KAPANIS')
}

// F2-24 (MIM-53): Kapanışta, veri kaydı saklanmış ama geçmişi henüz saklanmamış değişikliğin geçmişi: geçmiş kaydı ağa
// yazılmakta idiyse (hazırlanmış) birebir aynısı, değilse yeni bir geçmiş kaydı tek başına bekletilir.
export async function gecmisiKapanistaBeklet(o: VeriOrtami, kimlik: string, girisler: GecmisGirisi[], hazir?: EkKayit): Promise<void> {
  if (hazir !== undefined) await birimiBeklet(o, kimlik, hazir, async () => [], 'KAPANIS')
  else await gecmisiBeklet(o, kimlik, girisler, o.simdi?.() ?? new Date())
}

export function izlenenKayit(
  o: VeriOrtami,
  izleyici?: ProgramDurumuIzleyici
): {
  kaydet: (istek: KaydetIstegi, kancalar?: KayitKancalari) => Promise<KaydetSonucu>
  beklet: (istek: KaydetIstegi) => Promise<KaydetSonucu>
  aynisiniBeklet: (kimlik: string, h: HazirKayit) => Promise<KaydetSonucu>
  gecmisiKapanistaBeklet: (kimlik: string, girisler: GecmisGirisi[], hazir?: EkKayit) => Promise<void>
  sirayiKoru: (kimlik: string, bolum: string, eskiAd: string, yeniAd: string) => Promise<void>
} {
  const bildir = (s: KaydetSonucu): KaydetSonucu => {
    if (s.durum === 'bellekte') izleyici?.kayitBellekte(s.hata) // F2-23a: bellekte bekliyor
    if (s.durum === 'kaydedilemedi') izleyici?.kayitSaklanamadi(s.hata)
    if (s.durum === 'yazıldı' || s.durum === 'bekliyor') izleyici?.kayitYazildi()
    if (s.durum === 'güncelleme gerekiyor') izleyici?.guncellemeGerekiyorGoruldu()
    return s
  }
  return {
    kaydet: async (istek, kancalar) => bildir(await kaydet(o, istek, kancalar)),
    beklet: async (istek) => bildir(await kaydet(o, istek, { beklet: true })),
    aynisiniBeklet: async (kimlik, h) => bildir(await aynisiniBeklet(o, kimlik, h)),
    gecmisiKapanistaBeklet: (kimlik, girisler, hazir) => gecmisiKapanistaBeklet(o, kimlik, girisler, hazir),
    sirayiKoru: (kimlik, bolum, eskiAd, yeniAd) => sirayiKoru(o, kimlik, bolum, eskiAd, yeniAd)
  }
}

export function veriIsleyicileri(o: VeriOrtami, okuyucu?: OzetOkuyucu, izleyici?: ProgramDurumuIzleyici, otomatik?: OtomatikKayit): Partial<Record<KopruIslevi, Isleyici>> {
  const kayit = izlenenKayit(o, izleyici)
  const oto = otomatik ?? new OtomatikKayit(kayit)
  return {
    ...(okuyucu === undefined ? {} : { ozetler: () => okuyucu.yereldenListe(), projeAcildi: (kimlik: string) => okuyucu.projeyiDenetle(kimlik) }),
    ...(izleyici === undefined ? {} : { programDurumu: async () => izleyici.durum() }),
    projeOku: async (kimlik: string) => {
      const p = await projeOku(o, kimlik)
      izleyici?.projeOkundu(p)
      return p
    },
    kaydet: (istek: KaydetIstegi) => kayit.kaydet(istek),
    degisiklik: async (istek: DegisiklikIstegi): Promise<DegisiklikSonucu> => oto.degisiklik(istek), // F2-24
    cakismalar: (kimlik: string): Promise<CakismaSorusu[]> => cakismalariGetir(o, kimlik), // F2-25
    cakismaYanitla: (yanit: CakismaYaniti): Promise<CakismaYanitSonucu> => cakismaYanitla(o, yanit),
    yeniProje: () => yeniProje(o)
  }
}

// Karşılıkları köprünün kanallarına kaydeder (ipcMain.handle). Arayüzden gelen olay nesnesi işlevlere geçirilmez.
export interface IpcKaydi {
  handle: (kanal: string, isleyici: (olay: any, ...argumanlar: any[]) => unknown) => void
}

export function kanallariKaydet(ipc: IpcKaydi, isleyiciler: Partial<Record<KopruIslevi, Isleyici>>): void {
  for (const [ad, f] of Object.entries(isleyiciler) as [KopruIslevi, Isleyici][]) ipc.handle(KOPRU_KANALLARI[ad], (_olay, ...a) => f(...a))
}

// Ağ yolu bilinmiyorsa (bağlantı ayarı yok ya da okunamadı) köprünün veri işlevleri iş yapmadan bunu bildirir.
export function baglantisizIsleyiciler(): Partial<Record<KopruIslevi, Isleyici>> {
  const hata = { durum: 'geçersiz istek' as const, hata: 'BAGLANTI_YOK' }
  return {
    ozetler: async (): Promise<OzetSatiri[]> => [],
    projeAcildi: async (): Promise<void> => undefined,
    projeOku: async (kimlik: string): Promise<ArayuzProje> => ({ kimlik, bolumler: {}, okunamayanBolumler: [], yereldenOkundu: false, hata: 'BAGLANTI_YOK' }),
    kaydet: async (): Promise<KaydetSonucu> => hata,
    degisiklik: async (): Promise<DegisiklikSonucu> => hata,
    cakismalar: async (): Promise<CakismaSorusu[]> => [],
    cakismaYanitla: async (): Promise<CakismaYanitSonucu> => hata,
    yeniProje: async (): Promise<ArayuzYeniProjeSonucu> => hata
  }
}
