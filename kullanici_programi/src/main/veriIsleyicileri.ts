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
  klasorDogrula,
  klasoruYereldenOku,
  KART_DOSYALARI,
  cakismalariBul,
  farkliAlanlar,
  gecmisBirlesimi,
  gecmisBolumAdi,
  gecmisGirisleriUret,
  kaydiBeklet,
  kayitAdiCoz,
  kayitAdiUret,
  kayitYazVeyaBeklet,
  milestoneTanimKaydiniOku,
  ozetiGuncelle,
  COP_BOLUMU,
  copDurumu,
  PROJE_BOLUMLERI,
  projeNumarasi,
  projeOzetiUreticisi,
  VERI_SEMA_SURUMU,
  ILK_KAYDI_EN_SON_YAZILAN,
  yeniProjeninOzetiniYaz,
  type OzetAyarlari,
  type ProjeOkumaSonucu,
  type YeniOzet,
  type YeniProjeSonucu,
  yeniProjeOlustur,
  yerelKopyayaEkle,
  type BolumOkumaSonucu,
  type GecmisGirisi,
  type GecmisVerisi,
  ucYonluBirlestir,
  ustuneBirlestir,
  type Kayit
} from '@arge/veri'
import { hucreDuzenleyici } from './hucreDuzenleme'
import { filtreSecenekleri, projeAyrintisiniGetir, projeAyrintisiniHizliGetir, varsayilanFiltreSecenekleri } from './projelerEkraniVerisi'
import { bilgiDegistir, sonTanim, projeKartiniGetir, projeKartiniHizliGetir } from './projeKartiVerisi'
import { gecmisiGetir } from './gecmisVerisi'
import { kartiGeriAl } from './kartGeriAlma'
import { canliListe, yerelOzetler } from './canliOzet'
import { kutudanDegistir } from './kutudanDegistirme'
import { cakismalariGetir, cakismaYanitla } from './cakismalar'
import { bekleyenZincirleri } from './bekleyenZinciri'
import { adresAc, dokumanAc, dokumanDurumlari, dokumanHazirla, dokumanVazgec, secilenDosya } from './dokumanlar'
import { OtomatikKayit } from './otomatikKayit'
import { taniIle } from './taniKaydi'
import { yazilanKayitEkle } from './yazilanKayitlar'
import { AktarimIsi } from './aktarimIsi'
import type { AktarimOturumu } from './aktarimOturumu'
import { copKutusuIsleyici } from './copKutusu'
import type { RaporSistemi } from './raporIsi'
import type { IkinciYedek, YerSecici } from './ikinciYedek'
import type { OzetOkuyucu } from './ozetOkuyucu'
import type { ProgramDurumuIzleyici } from './programDurumu'
import { hicbiriYazilmadi, KOPRU_KANALLARI, type AktarimCevabi, type AktarimDegisikligi, type AktarimDurumu, type AktarimKutusu, type AktarimOnizlemeSonucu, type OzetSatiri, type ArayuzBolumu, type ArayuzProje, type ArayuzYeniProjeSonucu, type BilgiIstegi, type BilgiSonucu, type CakismaSorusu, type CakismaYaniti, type CakismaYanitSonucu, type CopIstegi, type CopSonucu, type DegisiklikIstegi, type DegisiklikSonucu, type DokumanAcSonucu, type DokumanDosyasi, type DokumanHazirlamaIstegi, type DokumanHazirlamaSonucu, type GeriAlmaSonucu, type HucreIstegi, type HucreSonucu, type KaydetIstegi, type KaydetSonucu, type KlasorDegistirmeSonucu, type KopruIslevi } from '../kopru'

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
  nesil?: number // F4-16: program çalışırken başka bir ortak klasöre geçerse artar; önceki klasörün bellekteki bilgileri kullanılmaz
}
const ortamAnahtari = (o: VeriOrtami): string => `${o.agYolu}|${o.yerelKok}|${o.nesil ?? 0}`

export const yerelKopyaKlasoru = (o: Pick<VeriOrtami, 'yerelKok'>): string => join(o.yerelKok, 'yerel_kopya')
// F2-61: Ağın klasör listesi, programın az önce yazdığı dosyayı geç gösterebilir. Programın ağa yazdığı dosyaların adları
// (klasör → adlar) listede görünene kadar tutulur; dosyanın yerel kopyası o zamana kadar silinmez ve okumalarda yer alır.
// Böylece ekran, çakışma soruları ve özet programın kendi kaydını eksik görmez.
const yeniYazilanDosyalar = new Map<string, Set<string>>()
const kendiOzetKayitlari = new Map<string, Map<string, Kayit>>()
function ortamin<T>(harita: Map<string, T>, o: VeriOrtami, klasor: string, yeni: () => T): T {
  const k = `${ortamAnahtari(o)}|${klasor}`
  if (!harita.has(k)) harita.set(k, yeni())
  return harita.get(k)!
}
const projeKlasoru = (kimlik: string): string => `projeler/${kimlik}`
export const yeniYazilanlar = (o: VeriOrtami, klasor: string): Set<string> => ortamin(yeniYazilanDosyalar, o, klasor, () => new Set())

// Ağa yazılan kaydı yerel kopyaya ekler. Eklenemezse (yerel diske yazılamıyor) dosya listede görününce okunur.
export async function kendiDosyasiniEkle(o: VeriOrtami, klasor: string, ad: string, kayit: Kayit): Promise<void> {
  const adlar = yeniYazilanlar(o, klasor)
  adlar.add(ad)
  if (!(await yerelKopyayaEkle(join(yerelKopyaKlasoru(o), klasor), ad, kayit))) adlar.delete(ad)
}

// Projenin bölümü ve bütün bölümleri, yerel kopya üzerinden. Ağa ulaşılamazsa ya da yol artık başka bir ortak klasörü
// gösteriyorsa (F4-16) hata fırlatılır.
export const agdanBolum = async (o: VeriOrtami, kimlik: string, bolum: string): ReturnType<typeof bolumuYereldenOku> => (await klasorDogrula(o.agYolu), bolumuYereldenOku(join(o.agYolu, projeKlasoru(kimlik)), join(yerelKopyaKlasoru(o), projeKlasoru(kimlik)), bolum, yeniYazilanlar(o, projeKlasoru(kimlik))))
export const agdanProje = async (o: VeriOrtami, kimlik: string, secim?: (bolum: string) => boolean): ReturnType<typeof klasoruYereldenOku> => (await klasorDogrula(o.agYolu), klasoruYereldenOku(join(o.agYolu, projeKlasoru(kimlik)), join(yerelKopyaKlasoru(o), projeKlasoru(kimlik)), secim, yeniYazilanlar(o, projeKlasoru(kimlik))))

export const bekleyenKlasoru = (o: VeriOrtami): string => join(o.yerelKok, 'bekleyen')

const hataKodu = (e: unknown): string => (e as NodeJS.ErrnoException).code ?? 'bilinmeyen hata'
export const GECMIS_BOLUMU = /^gecmis_\d+$/
const projeKimligiGecerli = (kimlik: unknown): kimlik is string => typeof kimlik === 'string' && projeNumarasi(kimlik) !== null

function arayuzBolumu(s: BolumOkumaSonucu): ArayuzBolumu {
  return {
    esas: s.esas === null ? null : { ad: s.esas.ad, veri: s.bolum === COP_BOLUMU ? { cop: copDurumu(s) } : s.esas.kayit.veri }, // F3-23: çöp bilgisi sorusuz birleşir
    cakismaVar: cakismalariBul(s).dalUclari.length > 0,
    bozukDosyaVar: s.bozukDosyaVar,
    sema: bolumSemasi(s)
  }
}

// secim: yalnızca bu bölümler. F2-52: Ağ klasörünün listesi bir kez alınır, yeni dosyalar birlikte okunur.
export async function projeOku(o: VeriOrtami, kimlik: string, secim: (bolum: string) => boolean = () => true): Promise<ArayuzProje> {
  const sonuc: ArayuzProje = { kimlik, bolumler: {}, okunamayanBolumler: [], yereldenOkundu: false }
  if (!projeKimligiGecerli(kimlik)) return { ...sonuc, hata: 'GECERSIZ_PROJE' }
  const yerel = join(yerelKopyaKlasoru(o), 'projeler', kimlik)
  try {
    for (const [bolum, s] of await agdanProje(o, kimlik, secim)) sonuc.bolumler[bolum] = arayuzBolumu(s)
  } catch (e) {
    sonuc.yereldenOkundu = true
    let adlar: string[]
    try {
      adlar = await readdir(yerel)
    } catch {
      return { ...sonuc, yereldenOkundu: false, hata: hataKodu(e) }
    }
    for (const bolum of bolumAdlari(adlar).filter(secim)) {
      try {
        sonuc.bolumler[bolum] = arayuzBolumu(await bolumuOku(yerel, bolum))
      } catch {
        sonuc.okunamayanBolumler.push(bolum)
      }
    }
  }
  return kendiKayitlariyla(o, sonuc)
}

// F2-24 (DEN-110): Okunan esas kayıt, programın bu oturumda yazdığı ya da beklettiği son kaydın atasıysa (kayıt henüz ağa
// geçmedi ya da yeni dosya listede görünmedi) arayüze programın son kaydı verilir; ekran kullanıcının kendi değişikliğini
// eski değerle göstermez ve sonraki değişiklik o kayda dayanır.
async function kendiKayitlariyla(o: VeriOrtami, p: ArayuzProje): Promise<ArayuzProje> {
  for (const [bolum, b] of Object.entries(p.bolumler)) {
    if (b.esas === null) continue
    const son = await devamEdenKendiKaydi(o, p.kimlik, bolum, b.esas.ad)
    if (son !== undefined) b.esas = { ad: son.ad, veri: son.kayit.veri }
  }
  // F3-44: Çöp kutusu bölümü ilk taşımayla oluşur; kaydı bekliyorsa ne ağda ne yerel kopyada vardır.
  const cop = p.bolumler[COP_BOLUMU] === undefined ? await devamEdenKendiKaydi(o, p.kimlik, COP_BOLUMU, null) : undefined
  if (cop !== undefined) p.bolumler[COP_BOLUMU] = { esas: { ad: cop.ad, veri: cop.kayit.veri }, cakismaVar: false, bozukDosyaVar: false, sema: cop.kayit.sema }
  return p
}

// F2-52: Açılan kartın ilk okuması (TASARIM.md "Kilitsiz kayıt yöntemi" 7). Kartın bütün dosyaları bu bilgisayardaki yerel
// kopyada sağlamsa ağ beklenmeden oradan okunur. Eksik ya da bozuksa null döner, ağdan okunur. Asıl okuma
// (projeOku) hemen ardından yapılır; uyarılar ve çakışmalar ona göre gösterilir. Yerel kopya o sırada eşitleniyor olabilir:
// yarım yazılmış bir dosya bozuk görünür, o zaman da ağdan okunur.
export async function projeyiYereldenOku(o: VeriOrtami, kimlik: string): Promise<ArayuzProje | null> {
  if (projeKimligiGecerli(kimlik)) {
    const yerel = join(yerelKopyaKlasoru(o), 'projeler', kimlik)
    try {
      const adlar = await readdir(yerel)
      const okunan = await Promise.all(KART_DOSYALARI.map(async (bolum) => [bolum, await bolumuOku(yerel, bolum, adlar)] as const))
      if (okunan.every(([, s]) => s.esas !== null && !s.bozukDosyaVar)) {
        const bolumler = Object.fromEntries(okunan.map(([bolum, s]) => [bolum, arayuzBolumu(s)]))
        return await kendiKayitlariyla(o, { kimlik, bolumler, okunamayanBolumler: [], yereldenOkundu: true })
      }
    } catch {
      // yerel kopya yok ya da okunamadı
    }
  }
  return null
}

// Bölümü yerel kopya üzerinden okur; ağa ulaşılamıyorsa yerel kopyadan; o da okunamazsa null.
export async function bolumuBul(o: VeriOrtami, kimlik: string, bolum: string): Promise<BolumOkumaSonucu | null> {
  const yerel = join(yerelKopyaKlasoru(o), 'projeler', kimlik)
  try {
    return await agdanBolum(o, kimlik, bolum)
  } catch {
    return bolumuOku(yerel, bolum).catch(() => null)
  }
}

// F2-24: Bu programın bu oturumda ağa yazdığı ya da beklettiği son kayıtlar (ağ yolu|yerel kök|hedef|bölüm → en yeniler sonda).
// Kayıt ağa yazıldıktan hemen sonra ağ koparsa (proje yeniden okunmadan) ya da dayanağı bekleyen\ klasöründeyken klasör
// okunamaz olursa sonraki kayıt dayanağını burada bulur (DEN-108). Bölüm başına son SON_KAYIT_SAYISI kayıt tutulur.
const SON_KAYIT_SAYISI = 5
const sonKayitlar = new Map<string, { ad: string; kayit: Kayit }[]>()
const sonKayitAnahtari = (o: VeriOrtami, kimlik: string, bolum: string): string => `${ortamAnahtari(o)}|projeler/${kimlik}|${bolum}`

// F2-24 (DEN-110): Bu oturumda yazılan ya da bekletilen kayıtların dayanakları (ad → dayanak adları); yalnızca adlar
// tutulur. Bir kaydın programın son kaydının atası olup olmadığı bununla bulunur.
const soyAgaci = new Map<string, Map<string, string[]>>()

function sonKayitEkle(o: VeriOrtami, kimlik: string, ad: string, kayit: Kayit): void {
  const k = sonKayitAnahtari(o, kimlik, kayit.bolum)
  sonKayitlar.set(k, [...(sonKayitlar.get(k) ?? []).filter((x) => x.ad !== ad), { ad, kayit }].slice(-SON_KAYIT_SAYISI))
  if (!soyAgaci.has(k)) soyAgaci.set(k, new Map())
  soyAgaci.get(k)!.set(ad, kayit.dayanak)
}

// F3-44: Önceki çalışmada bekletilmiş kayıtlar bu oturumda bekletilmiş gibi tanınır; kart, liste ve sonraki kayıtlar onları görür. Bir şey eklendiyse true.
export async function bekleyenleriTani(o: VeriOrtami, oto: OtomatikKayit): Promise<boolean> {
  const zincirler = await bekleyenZincirleri(o.yerelKok).catch(() => [])
  for (const { kimlik, bolum, kayitlar } of zincirler) {
    for (const { ad, kayit } of kayitlar) {
      sonKayitEkle(o, kimlik, ad, kayit)
      oto.canli.yazildi(kimlik, bolum, kayit.veri, kayit.degisenAlanlar)
    }
  }
  return zincirler.length > 0
}

// Testte: programın yeniden açılmasının taklidi (bu oturumun kayıtları, yazma kilidi ve süren yazmalar unutulur).
export function sonKayitlariUnut(): void {
  sonKayitlar.clear()
  soyAgaci.clear()
  yeniYazilanDosyalar.clear()
  kendiOzetKayitlari.clear()
  yazmaDurumlari.clear()
}

// Programın bu bölüme bu oturumda yazdığı ya da beklettiği son kayıt.
export const kendiSonKaydi = (o: VeriOrtami, kimlik: string, bolum: string): { ad: string; kayit: Kayit } | undefined => sonKayitlar.get(sonKayitAnahtari(o, kimlik, bolum))?.at(-1)

// "ata", programın bu oturumdaki kayıt zinciri üzerinden "uc" kaydının atası mı (ya da kendisi mi). Bekleyen bir kaydın
// ağdaki adı (eşleşme) da aynı kayıt sayılır. ata null ise zincirin dayanaksız ilk kayda ulaşması aranır. Atası değilse null;
// birlesme: arada iki dayanaklı (başkasının kaydıyla birleşmiş) kayıt var.
function zincirde(o: VeriOrtami, kimlik: string, bolum: string, uc: string, ata: string | null, eslesmeler: Map<string, string>): { birlesme: boolean } | null {
  const agac = soyAgaci.get(sonKayitAnahtari(o, kimlik, bolum))
  const hedef = `projeler/${kimlik}`
  const ayni = (ad: string): boolean => ata !== null && (ad === ata || eslesmeler.get(bekleyenEslesmeAnahtari(hedef, ad)) === ata)
  const sira = [uc]
  const goruldu = new Set<string>()
  let birlesme = false
  while (sira.length > 0) {
    const ad = sira.pop()!
    if (goruldu.has(ad)) continue
    goruldu.add(ad)
    if (ayni(ad)) return { birlesme }
    const d = agac?.get(ad)
    if (d === undefined) continue
    if (ata === null && d.length === 0) return { birlesme }
    if (d.length > 1) birlesme = true
    sira.push(...d)
  }
  return null
}

// Programın son kaydı, verilen kaydın (ya da yeni bölümde null) devamıysa o son kayıt; değilse undefined.
export async function devamEdenKendiKaydi(o: VeriOrtami, kimlik: string, bolum: string, dayanak: string | null): Promise<{ ad: string; kayit: Kayit; birlesme: boolean } | undefined> {
  const son = kendiSonKaydi(o, kimlik, bolum)
  if (son === undefined || son.ad === dayanak) return undefined
  const eslesmeler = await bekleyenEslesmeleri(bekleyenKlasoru(o)).catch(() => new Map<string, string>())
  const z = zincirde(o, kimlik, bolum, son.ad, dayanak, eslesmeler)
  return z === null ? undefined : { ...son, ...z }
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
    else if (r.durum === 'yazıldı') await kendiDosyasiniEkle(o, hedef, r.ad, kayit)
    k.tamam?.()
  } catch {
    if (h === undefined && k.iptal?.() === true) return // kapanışta bekletiliyor
    if (h !== undefined) await birimiBeklet(o, kimlik, h, async () => [], 'KAYIT_BEKLIYOR').catch(() => undefined)
    else await gecmisiBeklet(o, kimlik, girisler, tarih).catch(() => undefined)
    k.tamam?.()
  }
}

// F2-61: Özet üretilirken programın listede henüz görünmeyen kendi kayıtları da okunur (yoksa özet eski değerle yazılır,
// liste program yeniden açılana kadar eski kalırdı).
export const ozetAyarlari = (o: VeriOrtami, kimlik: string): OzetAyarlari => ({
  zorunluBolum: ILK_KAYDI_EN_SON_YAZILAN,
  bakimKoku: o.agYolu,
  tarih: o.simdi?.(),
  yeniYazilanlar: yeniYazilanlar(o, projeKlasoru(kimlik)),
  yazarken: (is) => yazmaIsi(o, is) ?? Promise.reject(Object.assign(new Error('KAPANIS'), { code: 'KAPANIS' })), // F2-63: kapanış yazılan özeti bekler, yalnızca okumayı beklemez
  kendiOzetleri: ortamin(kendiOzetKayitlari, o, kimlik, () => new Map()),
  projeyiOku: async () => {
    const sonuc: ProjeOkumaSonucu = { kimlik, bolumler: new Map(), bozukBolumler: [], okunamayanBolumler: [] }
    try {
      for (const [bolum, s] of await agdanProje(o, kimlik)) {
        sonuc.bolumler.set(bolum, s)
        if (s.bozukDosyaVar) sonuc.bozukBolumler.push(bolum)
      }
    } catch (e) {
      sonuc.hata = hataKodu(e)
    }
    return sonuc
  }
})

export async function ozetiYenile(o: VeriOrtami, kimlik: string): Promise<void> {
  try {
    const tanim = await milestoneTanimKaydiniOku(o.agYolu) // okunamazsa null: özet "güncel değil" işaretiyle yazılır (F2-16f)
    await ozetiGuncelle(join(o.agYolu, 'ozetler'), join(o.agYolu, 'projeler', kimlik), kimlik, projeOzetiUreticisi(tanim), ozetAyarlari(o, kimlik))
  } catch {
    // özet yazılamadı: kayıt geçerli; özet sonraki güncellik denetiminde yeniden üretilir (F1-19a)
  }
}

const SAKLANDI = new Set(['yazıldı', 'bekliyor', 'bellekte'])
export const saklandi = (s: KaydetSonucu): s is Extract<KaydetSonucu, { ad: string }> => SAKLANDI.has(s.durum)

// İsteğin denetimi (yol oluşturulmadan önce).
export function istekHatasi(istek: KaydetIstegi): string | null {
  if (!projeKimligiGecerli(istek?.kimlik)) return 'GECERSIZ_PROJE'
  if (istek.bolum !== COP_BOLUMU && !(PROJE_BOLUMLERI as readonly string[]).includes(istek.bolum)) return 'GECERSIZ_BOLUM'
  return null
}

// ─── Merkezi yazma işlevi (F2-24, F2-25; MIM-54, MIM-55; KARARLAR.md 22.12.2026 15:32 ve 16:47) ─────────────────
// Ağa ya da bekleyen\ klasörüne veri kaydı yazan bütün yollar kaydı hazırlar ve merkeziYaz'a verir: otomatik kayıt
// (otomatikKayit.ts → kaydet), çakışma yanıtı ve sorusuz birleştirme (cakismalar.ts). Yeni proje de kapanış
// işaretinden geçer (yeniProje). Köprüde doğrudan kaydetme yolu yoktur (MIM-55). Yazma kuralları yalnızca burada
// uygulanır; böylece bütün yollara kendiliğinden uygulanır:
// - Veri kaydı ile geçmiş kaydı tek birimdir (MIM-53): kayıt bekletilirse geçmiş kaydı aynı bekleyen birime (aynı
//   dosyaya) ek olarak konur; ağa yazıldıysa geçmiş de ağa yazılır (gecmisiAgaYaz).
// - Birebir aynısı (MIM-52): kaydın adı önceden seçilir; ağa da bekleyen\ klasörüne de bu adla yazılır.
// - Kapanış üç adımda ve hep bu sırayla yürür (MIM-55; kurulum.ts → kapanistaKaydet):
//   (1) dur: tek kapanış işareti burada konur (kapanisiBaslat). Bütün yazma istekleri ve işler (kaydetme, çakışma
//       soruları ve yanıtı, yeni proje, bakım denetimi ve gönderim) yazmaIsi'nden geçer; işaret konduktan sonra yeni
//       iş başlamaz ("geçersiz istek" / KAPANIS). Otomatik kayıt da aynı işareti okur.
//   (2) bekle: süren işler kendi akışlarıyla biter (ağa yazma, geçmiş, özet, bakım denetimi); en fazla verilen süre
//       (surenIsleriBekle).
//   (3) bir kez yaz: kalan değişiklikler sırayla bekleyen\ klasörüne yazılır (kapanistaSurenleriDevral, sonra otomatik
//       kayıt). Bekleme süresi dolduysa hâlâ süren yazmaların henüz saklanmamış kısımları burada devralınır: veri kaydı
//       saklanmamışsa birebir aynısı geçmişiyle tek birim olarak, saklanmış ama geçmişi saklanmamışsa geçmişi (ağa
//       yazılmakta idiyse birebir aynısı) bekletilir; devralınan yazma geçmişini artık ağa yazmaz, devralmadan sonra
//       merkezi işleve giren yazma reddedilir. Her değişiklik geçmişte tam bir kez durur.
// - Bakım açıkken (kapanış dışında) ağa yazılmaz, kayıt bekletilmez ("bakım modu"; F1-22); kapanışın yazma adımında
//   bakım okunmaz, kayıt yerel bekleyen\ klasörüne yazılır (KARARLAR.md 22.12.2026 12:16).
export interface HazirKayit {
  ad: string
  kayit: Kayit
  girisler: GecmisGirisi[] // bu kaydın geçmiş girişleri (yeni bölümde boş; seçimle birleştirmede seçilmeyen değerler dahil)
}

export interface YazmaBirimi extends HazirKayit {
  kimlik: string
  yerelKopyaya?: boolean // ağa yazılınca yerel kopyaya da eklenir (dayanakları yerel kopyada biliniyorsa)
  bizim?: boolean // ağa yazılınca bu bilgisayarın kaydı sayılır (F2-25; otomatik birleştirme değil)
}

// hazirlandi(h): kayıt merkezi işleve girdi (kilit denetimiyle arasında bekleme yok); saklandi(ad): bir yere saklandı.
export interface KayitKancalari {
  hazirlandi?: (h: HazirKayit) => void
  saklandi?: (ad: string) => void
}

interface SurenYazma {
  b: YazmaBirimi
  veriSaklandi: boolean
  gecmisTamam: boolean
  gecmisHazir?: EkKayit // ağa yazılmakta olan geçmiş kaydı
  bitti: Promise<void>
}

interface YazmaDurumu {
  kapaniyor: boolean // tek kapanış işareti (1. adım)
  devralindi: boolean // bekleme bitti, yazma adımı başladı (3. adım)
  isler: Set<Promise<unknown>> // kapanıştan önce başlamış, kapanışın beklediği işler
  surenler: Set<SurenYazma>
}
const yazmaDurumlari = new Map<string, YazmaDurumu>()
function yazmaDurumu(o: VeriOrtami): YazmaDurumu {
  const k = ortamAnahtari(o)
  let d = yazmaDurumlari.get(k)
  if (d === undefined) yazmaDurumlari.set(k, (d = { kapaniyor: false, devralindi: false, isler: new Set(), surenler: new Set() }))
  return d
}
const KAPANIS: KaydetSonucu = { durum: 'geçersiz istek', hata: 'KAPANIS' }

// Kapanış başladı mı (tek kapanış işareti).
export const kapanisBasladi = (o: VeriOrtami): boolean => yazmaDurumu(o).kapaniyor

// Kapanışın 1. adımı (dur): işaret konur; bundan sonra yeni iş başlamaz.
export function kapanisiBaslat(o: VeriOrtami): void {
  yazmaDurumu(o).kapaniyor = true
}

// Yazma isteğinin ya da işin kapısı: kapanış başladıysa iş başlatılmaz (null); başladıysa kapanış onu bekler.
// arkada (F2-63): düzenli denetim ve okuma; kaydedilecek bir şey taşımaz, kapanış bitmesini beklemez. Böyle bir iş kayıt
// yazacaksa o kısmı ayrıca (arkada verilmeden) bu kapıdan geçirir ya da merkeziYaz'a verir; kapanış onu bekler.
export function yazmaIsi<T>(o: VeriOrtami, is: () => Promise<T>, arkada = false): Promise<T> | null {
  const d = yazmaDurumu(o)
  if (d.kapaniyor) return null
  const p = is()
  if (arkada) return p
  d.isler.add(p)
  p.then(
    () => d.isler.delete(p),
    () => d.isler.delete(p)
  )
  return p
}

// Kapanışın 2. adımı (bekle): kapanıştan önce başlamış işler (ve verilen ek işler) biter; en fazla sure ms. Hepsi
// bittiyse true.
export async function surenIsleriBekle(o: VeriOrtami, ek: Promise<unknown>, sure: number): Promise<boolean> {
  const d = yazmaDurumu(o)
  let z: ReturnType<typeof setTimeout> | undefined
  const bitti = await Promise.race([
    Promise.allSettled([...d.isler, ek, ...[...d.surenler].map((s) => s.bitti)]).then(() => true),
    new Promise<boolean>((r) => (z = setTimeout(() => r(false), sure)))
  ])
  clearTimeout(z)
  return bitti
}

export async function merkeziYaz(o: VeriOrtami, b: YazmaBirimi, ayar: { kapanis?: true; kancalar?: KayitKancalari } = {}): Promise<KaydetSonucu> {
  const d = yazmaDurumu(o)
  if (d.devralindi && ayar.kapanis !== true) return KAPANIS // yazma adımı başladı (bekleme süresi doldu)
  let bitir = (): void => undefined
  const suren: SurenYazma = { b, veriSaklandi: false, gecmisTamam: b.girisler.length === 0, bitti: new Promise((r) => (bitir = r)) }
  if (ayar.kapanis !== true) d.surenler.add(suren)
  ayar.kancalar?.hazirlandi?.({ ad: b.ad, kayit: b.kayit, girisler: b.girisler })
  try {
    const hedef = `projeler/${b.kimlik}`
    const devralindi = (): boolean => ayar.kapanis !== true && d.devralindi // süren yazmayı kapanış devraldı
    let gecmisEki: EkKayit | undefined
    const bekletmeEkleri = async (): Promise<EkKayit[]> => {
      if (b.girisler.length === 0 || devralindi()) return [] // kapanış bu yazmanın geçmişini kendisi bekletir
      gecmisEki = await gecmisKaydiHazirla(o, b.kimlik, b.girisler, o.simdi?.() ?? new Date())
      return [gecmisEki]
    }
    let sonuc: KaydetSonucu
    try {
      sonuc =
        ayar.kapanis === true
          ? await kaydiBeklet(hedef, b.kayit, bekleyenKlasoru(o), 'KAPANIS', { ad: b.ad, bekletmeEkleri })
          : await kayitYazVeyaBeklet(o.agYolu, hedef, b.kayit, bekleyenKlasoru(o), { bakimKoku: o.agYolu, ad: b.ad, bekletmeEkleri })
    } catch (e) {
      const kod = (e as NodeJS.ErrnoException).code
      if (kod === undefined) throw e
      return { durum: 'kaydedilemedi', hata: kod } // F2-23: kayıt ne ağa ne bekleyen\ klasörüne yazılabildi
    }
    if (!saklandi(sonuc)) return sonuc
    suren.veriSaklandi = true
    sonKayitEkle(o, b.kimlik, sonuc.ad, b.kayit)
    if (sonuc.durum !== 'yazıldı' && gecmisEki !== undefined) {
      sonKayitEkle(o, b.kimlik, gecmisEki.ad, gecmisEki.kayit)
      suren.gecmisTamam = true // geçmiş birimde
    }
    ayar.kancalar?.saklandi?.(sonuc.ad)
    if (sonuc.durum !== 'yazıldı') return sonuc
    if (b.bizim === true) await yazilanKayitEkle(o.yerelKok, b.kimlik, sonuc.ad) // F2-25: bu bilgisayarın kaydı
    // Ağa yazılan kayıt yerel kopyaya da eklenir; dayanağı ağdaki adla çevrildiyse (ağdaki içerik farklıdır) eklenmez.
    if (b.yerelKopyaya === true) await kendiDosyasiniEkle(o, hedef, sonuc.ad, b.kayit)
    // Veri kaydı saklandı: geçmişin bir hatası kaydı geçersiz kılmaz (kayıt ikinci kez yazılmasın diye hata fırlatılmaz).
    await gecmisiAgaYaz(o, b.kimlik, b.girisler, {
      iptal: devralindi,
      hazirlandi: (h) => (suren.gecmisHazir = h),
      tamam: () => (suren.gecmisTamam = true)
    }).catch(() => undefined)
    await ozetiYenile(o, b.kimlik)
    return sonuc
  } finally {
    d.surenler.delete(suren)
    bitir()
  }
}

// Kapanışın 3. adımının başı: bekleme süresi dolduysa hâlâ süren yazmaların henüz saklanmamış kısımları bekleyen\
// klasörüne yazılır (bekleme bittiyse süren yazma yoktur).
export async function kapanistaSurenleriDevral(o: VeriOrtami): Promise<void> {
  const d = yazmaDurumu(o)
  d.kapaniyor = true
  d.devralindi = true
  for (const s of [...d.surenler]) {
    if (!s.veriSaklandi) {
      await merkeziYaz(o, s.b, { kapanis: true }).catch(() => undefined) // birebir aynısı, geçmişiyle tek birim
    } else if (!s.gecmisTamam) {
      s.gecmisTamam = true
      if (s.gecmisHazir !== undefined) await birimiBeklet(o, s.b.kimlik, s.gecmisHazir, async () => [], 'KAPANIS').catch(() => undefined)
      else await gecmisiBeklet(o, s.b.kimlik, s.b.girisler, o.simdi?.() ?? new Date()).catch(() => undefined)
    }
  }
}

// F2-24: Kaydetme (otomatik kaydın kaydı): kaydı hazırlar, merkeziYaz ile yazar.
// beklet: true ise kayıt ağa yazılmayı denemeden bekletilir (program kapanırken). Bu durumda ağdan hiçbir şey okunmaz
// (DEN-110): bölüm yerel kopyadan, dayanak bu oturumun kayıtlarından ve bekleyen kayıtlardan bulunur.
// F2-24 (DEN-110, MIM-50): Değişiklik, isteğin "onceki" verisinden (ekranın değişiklikten önce gösterdiği) "veri"ye
// olan farktır. İsteğin dayanağı programın bu bölüme sonradan yazdığı ya da beklettiği kaydın atasıysa (arayüz projeyi
// yeniden okumadı, okuma bekleyen kaydı göstermedi ya da yeni dosya listede görünmedi) fark o son kaydın üstüne, değilse
// dayanak kaydın üstüne alan alan uygulanır (ustuneBirlestir). Böylece eski veri kullanıcının önceki değişikliğini geri
// almaz; kullanıcının eski değere dönmesi ya da yeni eklediği satırı silmesi de kaybolmaz. "onceki" verilmezse
// (doğrudan kaydet) fark dayanak kaydın verisine göre hesaplanır.
// Kapanış başladıktan sonra yalnızca yazma adımında (beklet) çağrılabilir; önce başlamış kayıt kapanışta beklenir.
export function kaydet(o: VeriOrtami, istek: KaydetIstegi, ayar: { beklet?: true; kancalar?: KayitKancalari } = {}): Promise<KaydetSonucu> {
  if (ayar.beklet === true) return kaydetIc(o, istek, ayar)
  return yazmaIsi(o, () => kaydetIc(o, istek, ayar)) ?? Promise.resolve(KAPANIS)
}

async function kaydetIc(o: VeriOrtami, istek: KaydetIstegi, ayar: { beklet?: true; kancalar?: KayitKancalari }): Promise<KaydetSonucu> {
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
    if (d !== null && 'hata' in d) return { durum: 'kaydedilemedi', hata: d.hata } // F2-24: değişiklik otomatik kayıtta bekler
    // F5-34: Ekranın gösterdiği kayıt temizlenmiş olabilir (kart günlerce açık kaldı). Değişiklik yine o kayda dayanan bir dal olarak yazılır;
    // ortak değer bilinmediği için farklı alanlar kullanıcıya sorulur, bilgi kaybolmaz.
    const c = d === null && istek.onceki !== undefined ? kayitAdiCoz(istek.dayanak) : null
    if (d === null && c?.bolum !== istek.bolum) return { durum: 'geçersiz istek', hata: 'DAYANAK_BULUNAMADI' }
    onceki = d ?? { sema: VERI_SEMA_SURUMU, bolum: istek.bolum, n: c!.n, dayanak: [], tarih: '', veri: istek.onceki, degisenAlanlar: [] }
  }
  let dayanak = istek.dayanak
  let veri = istek.veri
  const oncekiVar = typeof istek === 'object' && Object.hasOwn(istek, 'onceki')
  const taban = oncekiVar ? istek.onceki : onceki === null ? {} : onceki.veri // yeni bölümde ortak taban boş
  let son = istek.dalda ? undefined : await devamEdenKendiKaydi(o, istek.kimlik, istek.bolum, istek.dayanak)
  // F3-54: Kendi son kaydımız, başkasınınkiyle birleşmiş ve kullanıcının görmediği bir değeri getirmiş olabilir. Kullanıcı aynı
  // alanı değiştirdiyse değeri onun üstüne değil, dal olarak yazılır: hiçbir değer sessizce ezilmez, çakışma sorulur.
  if (son?.birlesme && ucYonluBirlestir(taban, son.kayit.veri, istek.veri).cakismalar.length > 0) son = undefined
  if (son !== undefined) {
    veri = ustuneBirlestir(taban, son.kayit.veri, istek.veri)
    dayanak = son.ad
    onceki = son.kayit
  } else if (oncekiVar && onceki !== null) {
    veri = ustuneBirlestir(taban, onceki.veri, istek.veri)
  }
  const ilkCop = onceki === null && istek.bolum === COP_BOLUMU // F3-23: ilk taşıma bölümün ilk kaydıdır, geçmişe yazılır
  const kayit: Kayit = {
    sema: VERI_SEMA_SURUMU,
    bolum: istek.bolum,
    n: (onceki?.n ?? 0) + 1,
    dayanak: dayanak === null ? [] : [dayanak],
    tarih: istek.tarih ?? (o.simdi?.() ?? new Date()).toISOString(),
    veri,
    degisenAlanlar: onceki === null && !ilkCop ? [] : farkliAlanlar(onceki?.veri ?? {}, veri)
  }
  const ad = kayitAdiUret(kayit.bolum, kayit.n)
  const girisler = onceki === null && !ilkCop ? [] : gecmisGirisleriUret(ad, kayit, onceki?.veri ?? {}, [], { bagli: istek.bagli })
  return merkeziYaz(
    o,
    { kimlik: istek.kimlik, ad, kayit, girisler, yerelKopyaya: kayit.dayanak.every((x) => s?.kayitlar.has(x) === true), bizim: true },
    { kapanis: ayar.beklet, kancalar: ayar.kancalar }
  )
}

// Yeni proje: kapanış işaretinden geçer (kapanış başladıysa oluşturulmaz; süren oluşturma kapanışta beklenir). Proje
// yalnızca ağ klasöründe oluşturulur (bekletilmez; F1-18); ilk kayıtların geçmişi yoktur.
// F2-28: urunAdi verilirse ilk kayda yazılır. F2-48: Özet, bellekteki ilk kayıtlardan yazılır; yazılamazsa proje yine
// geçerlidir ve listede görünür; özet arkada yeniden yazılır (OzetOkuyucu; BT-042).
// F2-49: Oluşturma başarısız olursa tanı dosyası yazılır.
export function yeniProje(o: VeriOrtami, urunAdi?: string, ozetEklendi?: (ozet: YeniOzet) => Promise<void>): Promise<ArayuzYeniProjeSonucu> {
  return projeyiOlustur(o, (tarih) => yeniProjeOlustur(o.agYolu, { urunAdi, bakimKoku: o.agYolu, tarih }), ozetEklendi)
}

// olustur: projeyi ağda oluşturan veri katmanı işlevi (yeni proje ya da F3-17: aktarılan proje).
export async function projeyiOlustur(o: VeriOrtami, olustur: (tarih?: Date) => Promise<YeniProjeSonucu | { durum: 'geçersiz istek'; hata: string }>, ozetEklendi?: (ozet: YeniOzet) => Promise<void>): Promise<ArayuzYeniProjeSonucu> {
  const is = yazmaIsi(o, () =>
    taniIle(o, 'proje_olusturma', async () => {
      const tarih = o.simdi?.()
      const [sonuc, tanim] = await Promise.all([olustur(tarih), milestoneTanimKaydiniOku(o.agYolu)])
      if (sonuc.durum !== 'oluşturuldu') return sonuc
      const { ilkKayitlar, ...proje } = sonuc
      // F3-21: Klasör listesi yeni dosyaları geç gösterebilir; proje hemen açılınca kartı boş görünmesin ("Projeyi aç").
      await Promise.all((Object.keys(ilkKayitlar) as (keyof typeof ilkKayitlar)[]).map((b) => kendiDosyasiniEkle(o, projeKlasoru(proje.kimlik), proje.kayitlar[b], ilkKayitlar[b])))
      try {
        const ozet = await yeniProjeninOzetiniYaz(join(o.agYolu, 'ozetler'), proje.kimlik, proje.kayitlar, ilkKayitlar, projeOzetiUreticisi(tanim), { tarih })
        await ozetEklendi?.(ozet)
      } catch {
        // özet hazırlanamadı: proje oluştu, özeti güncellik denetiminde üretilir (F1-19a)
      }
      return proje
    })
  )
  return is ?? { durum: 'geçersiz istek', hata: 'KAPANIS' }
}

export type Isleyici = (...argumanlar: any[]) => Promise<unknown>

// Köprü işlevlerinin ana süreçteki karşılıkları (baglantiDurumu ana süreçte ayrıca kaydedilir). F2-22: özetler ve
// açılan projenin denetimi özet okuyucusundan (verilmişse).
// F2-23: Program durumu izleyicisi verilmişse okunan projeler ve kaydedilemeyen kayıtlar ona bildirilir.
// F2-24: Kaydetme, kapanışta bekletme ve tek kapanış işareti; sonuçları izleyiciye bildirilir. Otomatik kayıt bunları
// kullanır.
export function izlenenKayit(
  o: VeriOrtami,
  izleyici?: ProgramDurumuIzleyici
): {
  kaydet: (istek: KaydetIstegi, kancalar?: KayitKancalari) => Promise<KaydetSonucu>
  beklet: (istek: KaydetIstegi) => Promise<KaydetSonucu>
  kapanisBasladi: () => boolean
} {
  const bildir = (s: KaydetSonucu): KaydetSonucu => {
    if (s.durum === 'bellekte') izleyici?.kayitBellekte(s.hata) // F2-23a: bellekte bekliyor
    if (s.durum === 'kaydedilemedi') izleyici?.kayitSaklanamadi(s.hata)
    if (s.durum === 'yazıldı' || s.durum === 'bekliyor') izleyici?.kayitYazildi()
    if (s.durum === 'güncelleme gerekiyor') izleyici?.guncellemeGerekiyorGoruldu()
    return s
  }
  return {
    kaydet: async (istek, kancalar) => {
      const s = bildir(await kaydet(o, istek, { kancalar }))
      if (s.durum === 'yazıldı') izleyici?.agaYazildi(istek.kimlik)
      return s
    },
    beklet: async (istek) => bildir(await kaydet(o, istek, { beklet: true })),
    kapanisBasladi: () => kapanisBasladi(o)
  }
}

// F2-42: Windows'un işlevleri (Electron'dan verilir; testte taklit).
export interface SistemIslevleri {
  dosyaSec: () => Promise<string | null>
  aktarimDosyaSec?: (tur: 'dosya' | 'klasor') => Promise<string[]> // F3-19
  ac: (yol: string) => Promise<string> // hata metni, yoksa ''
  tarayicidaAc: (adres: string) => Promise<unknown> // varsayılan tarayıcı; açılamazsa hata fırlatır
  rapor?: Omit<RaporSistemi, 'ac'> // F4-12
  // F4-40: kullanılan yol ve değiştirilmesi
  ortakKlasor?: { yol: () => Promise<string | null>; degistir: (bekleyenSayisi: () => Promise<number>) => Promise<KlasorDegistirmeSonucu> }
  yedekYeri?: YerSecici // F5-37
}

export function veriIsleyicileri(o: VeriOrtami, okuyucu?: OzetOkuyucu, izleyici?: ProgramDurumuIzleyici, otomatik?: OtomatikKayit, sistem?: SistemIslevleri, aktarimIsi?: AktarimIsi, ikinciYedek?: IkinciYedek): Partial<Record<KopruIslevi, Isleyici>> {
  const kayit = izlenenKayit(o, izleyici)
  const oto = otomatik ?? new OtomatikKayit(kayit)
  if (okuyucu !== undefined) oto.canli.dinleyici = () => okuyucu.listeDegisti() // F2-61
  // F3-19: Aktarım ekranının oturumu. Excel okuyucusu yalnızca ekran açılınca yüklenir.
  let aktarim: Promise<AktarimOturumu> | null = null
  const yeniOturum = async (): Promise<AktarimOturumu> => new (await import('./aktarimOturumu')).AktarimOturumu(o, oto, async () => canliListe(o, oto, await yerelOzetler(o.yerelKok)))
  const oturum = (): Promise<AktarimOturumu> => (aktarim ??= yeniOturum())
  const is = aktarimIsi ?? new AktarimIsi(o, oto)
  return {
    ...(okuyucu === undefined ? {} : { ozetler: async () => canliListe(o, oto, await yerelOzetler(o.yerelKok)), projeAcildi: (kimlik: string) => okuyucu.projeyiDenetle(kimlik) }),
    ...(izleyici === undefined ? {} : { programDurumu: async () => izleyici.durum() }),
    projeOku: async (kimlik: string) => {
      const p = await projeOku(o, kimlik)
      izleyici?.projeOkundu(p)
      return p
    },
    projeAyrintisi: (kimlik: string, ilk?: boolean) => (ilk === true ? projeAyrintisiniHizliGetir(o, kimlik, oto, sonTanim(o)) : projeAyrintisiniGetir(o, kimlik, oto)), // F2-27, F2-61
    projeKarti: (kimlik: string, ilk?: boolean) => (ilk === true ? projeKartiniHizliGetir(o, kimlik, oto) : projeKartiniGetir(o, kimlik, oto, (p) => izleyici?.projeOkundu(p))), // F2-33, F2-52
    bilgiDegistir: async ({ taban, ...istek }: BilgiIstegi): Promise<BilgiSonucu> => (taban === undefined ? bilgiDegistir(oto, istek, o.simdi?.(), sonTanim(o)) : kutudanDegistir(o, oto, { ...istek, taban }, o.simdi?.(), sonTanim(o))), // F2-34, F3-50
    kartiGeriAl: (istek: Pick<BilgiIstegi, 'kimlik' | 'dosyalar'>): Promise<GeriAlmaSonucu> => kartiGeriAl(o, oto, istek, o.simdi?.(), sonTanim(o)), // F2-41c
    gecmis: (kimlik: string, yil?: number) => gecmisiGetir(o, kimlik, yil), // F2-43
    // F2-42
    ...(sistem === undefined
      ? {}
      : {
          dosyaSec: async () => {
            const yol = await sistem.dosyaSec()
            return yol === null ? null : secilenDosya(yol, o.agYolu)
          },
          dokumanAc: (kimlik: string, d: DokumanDosyasi) => dokumanAc(o, kimlik, d, sistem),
          adresAc: (adres: string) => adresAc(adres, sistem.tarayicidaAc)
        }),
    dokumanHazirla: (istek: DokumanHazirlamaIstegi) => dokumanHazirla(o, istek, { kopyalandi: (d) => ikinciYedek?.dokumanEklendi(d) ?? Promise.resolve() }),
    dokumanVazgec: async () => dokumanVazgec(o),
    dokumanDurumlari: (kimlik: string, d: (DokumanDosyasi & { kimlik: string })[]) => dokumanDurumlari(o, kimlik, d),
    filtreSecenekleri: () => filtreSecenekleri(o),
    hucreleriDegistir: hucreDuzenleyici(o, oto), // F2-29
    copKutusu: copKutusuIsleyici(o, oto), // F3-23
    degisiklik: async (istek: DegisiklikIstegi): Promise<DegisiklikSonucu> => oto.degisiklik(istek), // F2-24
    cakismalar: (kimlik: string): Promise<CakismaSorusu[]> => cakismalariGetir(o, kimlik), // F2-25
    cakismaYanitla: (yanit: CakismaYaniti): Promise<CakismaYanitSonucu> =>
      oto.projeIsi<CakismaYanitSonucu>(yanit?.kimlik, () => ({ durum: 'geçersiz istek', hata: 'AKTARILIYOR' }), async () => {
        const s = await cakismaYanitla(o, yanit)
        if (s.durum === 'birleştirildi') oto.canli.yazildi(yanit.kimlik, yanit.bolum, kendiSonKaydi(o, yanit.kimlik, yanit.bolum)?.kayit.veri, Object.keys(yanit.secimler)) // F2-61
        return s
      }),
    // F3-19, F3-20
    aktarimAc: async () => (await (aktarim = yeniOturum())).durum(),
    aktarimDosyaSec: async (tur: 'dosya' | 'klasor') => (await sistem?.aktarimDosyaSec?.(tur)) ?? [],
    aktarimDosyaEkle: async (kutu: AktarimKutusu, yollar: string[]) => (await oturum()).dosyaEkle(kutu, yollar),
    aktarimDegistir: async (d: AktarimDegisikligi) => (await oturum()).degistir(d),
    aktarimOnizle: async () => (await oturum()).onizle(),
    aktarimCevapla: async (satir: string, c: AktarimCevabi) => (await oturum()).cevapla(satir, c),
    aktarimKapat: async () => void (aktarim = null),
    // F3-21
    aktarimBaslat: async (satirlar: string[]): Promise<boolean> => is.baslat((await oturum()).yazilacaklar(satirlar) ?? []),
    aktarimDurdur: async () => is.durdur(),
    aktarimYenidenDene: async (satir?: string) => is.yenidenDene(satir),
    aktarimBitir: async () => is.bitir(),
    // F2-28: Ürün adı zorunludur. Yeni projenin özeti listeye hemen eklenir.
    yeniProje: async (urunAdi: string): Promise<ArayuzYeniProjeSonucu> => {
      const ad = typeof urunAdi === 'string' ? urunAdi.trim() : ''
      if (ad === '') return { durum: 'geçersiz istek', hata: 'URUN_ADI_BOS' }
      return yeniProje(o, ad, okuyucu && ((ozet) => okuyucu.ozetEklendi(ozet)))
    }
  }
}

// Karşılıkları köprünün kanallarına kaydeder (ipcMain.handle). Arayüzden gelen olay nesnesi işlevlere geçirilmez.
export interface IpcKaydi {
  handle: (kanal: string, isleyici: (olay: any, ...argumanlar: any[]) => unknown) => void
}

export function kanallariKaydet(ipc: IpcKaydi, isleyiciler: Partial<Record<KopruIslevi, Isleyici>>): void {
  for (const [ad, f] of Object.entries(isleyiciler) as [KopruIslevi, Isleyici][]) ipc.handle(KOPRU_KANALLARI[ad], (_olay, ...a) => f(...a))
}

const BOS_AKTARIM: AktarimDurumu = { sira: 0, dosyaSayisi: { timeline: 0, durum: 0 }, uyarilar: [], satirlar: [], eslesmemis: { timeline: [], durum: [] }, projeler: [], taninmayan: [], onizlenebilir: false, cevapVar: false }

// Ağ yolu bilinmiyorsa (bağlantı ayarı yok ya da okunamadı) köprünün veri işlevleri iş yapmadan bunu bildirir.
export function baglantisizIsleyiciler(): Partial<Record<KopruIslevi, Isleyici>> {
  const hata = { durum: 'geçersiz istek' as const, hata: 'BAGLANTI_YOK' }
  return {
    ozetler: async (): Promise<OzetSatiri[]> => [],
    projeAcildi: async (): Promise<void> => undefined,
    projeOku: async (kimlik: string): Promise<ArayuzProje> => ({ kimlik, bolumler: {}, okunamayanBolumler: [], yereldenOkundu: false, hata: 'BAGLANTI_YOK' }),
    projeAyrintisi: async () => ({ hata: 'BAGLANTI_YOK' }),
    projeKarti: async () => ({ hata: 'BAGLANTI_YOK' }),
    raporAl: async () => false,
    bilgiDegistir: async (): Promise<BilgiSonucu> => ({ durum: 'yazılmadı', hata: 'BAGLANTI_YOK' }),
    kartiGeriAl: async (): Promise<GeriAlmaSonucu> => ({ durum: 'yazılmadı', hata: 'BAGLANTI_YOK' }),
    gecmis: async () => ({ hata: 'BAGLANTI_YOK' }),
    dosyaSec: async () => null,
    dokumanHazirla: async (): Promise<DokumanHazirlamaSonucu> => ({ durum: 'ağ yok', hata: 'BAGLANTI_YOK' }),
    dokumanVazgec: async () => undefined,
    dokumanDurumlari: async () => ({}),
    dokumanAc: async (): Promise<DokumanAcSonucu> => ({ durum: 'ağ yok' }),
    adresAc: async () => false,
    filtreSecenekleri: async () => varsayilanFiltreSecenekleri(),
    hucreleriDegistir: async (istek: HucreIstegi): Promise<HucreSonucu> => hicbiriYazilmadi(istek.hucreler, 'BAGLANTI_YOK'),
    copKutusu: async (istek: CopIstegi): Promise<CopSonucu> => ({ yapilan: [], yazilmayan: istek.kimlikler.map((kimlik) => ({ kimlik, hata: 'BAGLANTI_YOK' })) }),
    degisiklik: async (): Promise<DegisiklikSonucu> => hata,
    cakismalar: async (): Promise<CakismaSorusu[]> => [],
    cakismaYanitla: async (): Promise<CakismaYanitSonucu> => hata,
    yeniProje: async (): Promise<ArayuzYeniProjeSonucu> => hata,
    aktarimAc: async (): Promise<AktarimDurumu> => BOS_AKTARIM,
    aktarimDosyaSec: async (): Promise<string[]> => [],
    aktarimDosyaEkle: async (): Promise<AktarimDurumu> => BOS_AKTARIM,
    aktarimDegistir: async (): Promise<AktarimDurumu> => BOS_AKTARIM,
    aktarimOnizle: async (): Promise<AktarimOnizlemeSonucu> => ({ hata: 'BAGLANTI_YOK' }),
    aktarimCevapla: async () => null,
    aktarimKapat: async () => undefined,
    aktarimBaslat: async (): Promise<boolean> => false,
    aktarimDurdur: async () => undefined,
    aktarimYenidenDene: async () => undefined,
    aktarimBitir: async () => undefined,
    kapanisYanitla: async () => undefined,
    yedekBilgisi: async () => null,
    yedekYeriSec: async () => 'vazgeçildi',
    ayrilanKayitlar: async () => [],
    ayrilanlariGizle: async () => undefined
  }
}
