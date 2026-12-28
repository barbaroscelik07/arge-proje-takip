import { adiAktar, bagSatirlari, type BelgeDurumu } from './baglar'
import { bilgiBolumleriniOku, BILGI_DOSYALARI, type BilgiDosyasiVerisi, type HazirSutunTuru } from './bilgiBolumleri'
import { bilgiIslemiUygula, doluMu, dosyaBagiMi, eklenenSutunDegeri, kartBolumleri, tasi, yeniKimlik, type BilgiIslemi, type KartBolumu, type TasimaYonu } from './bilgiDuzenleme'
import { DOKUMAN_ISLEMLERI, dokumanBaglariniKaldir, dokumanIslemi, dokumanlarSekmesi, dokumanVar, type DokumanIslemi, type KartDokumani } from './dokumanlar'
import { GOREV_ISLEMLERI, gorevIslemi, gorevlerSekmesi, milestoneSekmesi, type GorevIslemi, type GorevlerSekmesi, type MilestoneSekmesi } from './gorevIslemleri'
import type { MilestoneTanimi } from './milestoneTanimi'
import { DURUM_KUTULARI, durumAciklamasiniDegistir, type DurumKutusu } from './durumAciklamasi'
import {
  birimYaz,
  bosLotSatiri,
  bosTedarikSatiri,
  etkinMaddeleriOku,
  etkinMaddeVerisi,
  LOT_SUTUNLARI,
  siparisDurumuKurali,
  TEDARIK_SUTUNLARI,
  tedarikKategorileri,
  tedarikOku,
  tedarikVerisi,
  type LotSatiri,
  type Miktar,
  type SiparisSutunTuru,
  type SiparisSutunu,
  type SiparisTarihleri,
  type TedarikSatiri
} from './siparis'
import { DMF_CEP_DEGERLENDIRMELERI, etkinMaddeSekmesi, siparisIslemi, SIPARIS_ISLEMLERI, tedarikSekmesi, type EtkinMaddeSekmesi, type SiparisIslemi, type TedarikSekmesi } from './siparisIslemleri'
import { tabloDegeriGecerli } from './tabloAlanlari'

// F2-36: Proje kartında yapılan bir işlemin proje dosyalarının verisine uygulanması. Bilgiler sekmesindeki bölüm ve alan
// işlemleri bilgiDuzenleme.ts'tedir; burada tablo satırları ve açıklama kutuları vardır. Girdi değişmez; bir işlem birden
// çok dosyayı değiştirebilir (ör. bağlı ürünün silinmesi). Dosyaya yazmak çağıranın işidir (otomatik kayıt).

// Kartın düzenlenen dosyaları.
export const KART_DOSYALARI = [...BILGI_DOSYALARI, 'etkin_madde', 'tedarik', 'gorevler', 'dokumanlar'] as const

// Satırın durduğu tablo: Bilgiler tabloları, menşeinin sipariş/lot tablosu (F2-37), Tedarik tablosu (F2-38).
export type TabloYeri = { tur: 'bilgi'; bolum: string; tablo: string } | { tur: 'lot'; etkinMadde: string; mensei: string } | { tur: 'tedarik' }
// satirEkle: kullanıcı yeni satıra ilk değeri girince (TASARIM.md "Proje kartında ekleme, silme ve menüler" 8); satırın
// kimliğini ekran verir, böylece kayıttan sonra da aynı satırda düzenlemeye devam edilir.
export type SatirKartIslemi =
  | { tur: 'satirEkle' | 'satirDeger'; yer: TabloYeri; satir: string; sutun: string; deger: unknown }
  | { tur: 'satirCogalt' | 'satirSil'; yer: TabloYeri; satir: string }
  | { tur: 'satirTasi'; yer: TabloYeri; satir: string; yon: TasimaYonu }
  // F3-30: Birden çok hücreye yapıştırma tek işlemdir. yeni: henüz kaydı olmayan boş satır; hücrelerinden biri doluysa eklenir.
  | { tur: 'satirYapistir'; yer: TabloYeri; hucreler: { satir: string; sutun: string; deger: unknown }[]; yeni?: string }
export type AciklamaIslemi = { tur: 'aciklama'; alan: string; metin: string }
// F2-59: Menşei kartından DMF / CEP bilgisi (TASARIM.md "Başka sekmede girilen bilgiler" 2). kayit: kartın bağlanacağı DMF / CEP satırı; 'yeni': bu
// üretici için satır açılır; null: yalnızca bağ kalkar. degisen: yalnızca değiştirilen bilgiler.
export type MenseiBelgesiIslemi = {
  tur: 'menseiBelgesi'
  etkinMadde: string
  mensei: string
  kayit: { satir: string } | 'yeni' | null
  degisen: { dmf?: Partial<BelgeDurumu>; cep?: Partial<BelgeDurumu>; gelis_tarihi?: string | null; degerlendirme?: string | null }
}
export type KartIslemi = BilgiIslemi | SatirKartIslemi | MenseiBelgesiIslemi | AciklamaIslemi | SiparisIslemi | GorevIslemi | DokumanIslemi
export type KartIslemiSonucu = { degisen: Record<string, unknown>; eklenen?: string } | { hata: string }

type Dosyalar = Record<string, unknown>
type Satir = Record<string, unknown>

// F2-36: Bilgiler tablolarındaki değer listeleri (aynı bölüm 3); hepsi serbest de yazılabilir. etiketli: değer tabloda
// renkli etikettir. Tablo → sütun.
export const SUTUN_LISTELERI: Readonly<Record<string, Readonly<Record<string, { secenekler: readonly string[]; etiketli: boolean }>>>> = {
  ureticiler: { degerlendirme: { secenekler: DMF_CEP_DEGERLENDIRMELERI, etiketli: true } },
  patentler: {
    patent_turu: { secenekler: ['Hammadde', 'Bitmiş ürün'], etiketli: false },
    inceleme_durumu: { secenekler: ['İncelendi', 'Cevap bekleniyor'], etiketli: true }
  },
  alternatif_kaynaklar: { kaynak: { secenekler: ['GRLS', 'Üretici teklifi', 'Literatür'], etiketli: false } }
}

const metinMi = (v: unknown): v is string => typeof v === 'string' && v.trim() !== ''
const sayiMi = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const miktarMi = (v: unknown): boolean => typeof v === 'object' && v !== null && sayiMi((v as Miktar).sayi) && metinMi((v as Miktar).birim)
const metinYaDaBos = (v: unknown): boolean => v === null || metinMi(v)

// Hazır sütunun hücresine yazılabilecek değer mi. Boş değer null'dur.
export function hucreDegeriGecerli(tur: HazirSutunTuru | SiparisSutunTuru, deger: unknown): boolean {
  if (tur === 'tedarikten') return false
  if (deger === null) return true
  switch (tur) {
    case 'metin':
      return metinMi(deger)
    case 'tarih':
      return tabloDegeriGecerli('hedef_bitis_tarihi', deger)
    case 'var_yok_belge': {
      const d = deger as Partial<BelgeDurumu>
      return typeof d === 'object' && (d.durum === 'Var' || d.durum === 'Yok' || d.durum === null) && metinYaDaBos(d.belge_no) && metinYaDaBos(d.versiyon)
    }
    case 'ay':
      return typeof deger === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(deger)
    case 'sayi':
      return sayiMi(deger)
    case 'miktar':
      return miktarMi(deger)
    case 'siparis_gelen_miktar': {
      const d = deger as Partial<LotSatiri['miktar']>
      return typeof d === 'object' && [d.siparis, d.gelen].every((m) => m === null || miktarMi(m))
    }
    case 'siparis_durumu':
    case 'kategori': // listede olup olmadığına tabloda bakılır
      return metinMi(deger)
  }
}

const oku = <T>(n: Record<string, T> | undefined, k: string): T | undefined => (n !== undefined && Object.hasOwn(n, k) ? n[k] : undefined)
const kirp = (deger: unknown): unknown => (typeof deger === 'string' ? deger.trim() : deger)

// Satırların durduğu yer: değiştirilebilir kopya. yaz: hücrenin değerini satıra uygular (sipariş durumu kuralı gibi).
interface AcikTablo {
  dosya: string
  veri: unknown
  satirlar: Record<string, Satir>
  sira: string[] // ekrandaki sıra
  siraYaz: (sira: string[]) => void
  bos: () => Satir
  yaz: (satir: Satir, sutun: string, deger: unknown) => Satir | null // null: değer ya da sütun geçersiz
}

// F2-37, F2-38: Sipariş satırının hücresi: miktarın birimi listedeki yazılışına çevrilir, durum kurala göre değişir.
function siparisHucresiYaz<S extends SiparisTarihleri>(satir: S, sutunlar: readonly SiparisSutunu[], sutun: string, deger: unknown): S | null {
  const tur = sutunlar.find((x) => x.kimlik === sutun)?.tur
  if (tur === undefined || !hucreDegeriGecerli(tur, deger)) return null
  const miktar = (m: Miktar | null): Miktar | null => (m === null ? null : { sayi: m.sayi, birim: birimYaz(m.birim) })
  let yeni = kirp(deger)
  if (tur === 'miktar') yeni = miktar(deger as Miktar | null)
  if (tur === 'siparis_gelen_miktar') yeni = { siparis: miktar((deger as LotSatiri['miktar'] | null)?.siparis ?? null), gelen: miktar((deger as LotSatiri['miktar'] | null)?.gelen ?? null) }
  return siparisDurumuKurali(satir, { [sutun]: yeni } as Partial<Omit<S, 'durum'>>)
}

function tabloyuAc(dosyalar: Dosyalar, yer: TabloYeri): AcikTablo | null {
  if (yer.tur === 'lot') {
    const veri = etkinMaddeVerisi(dosyalar.etkin_madde)
    const m = oku(oku(veri.etkinMaddeler, yer.etkinMadde)?.menseiler, yer.mensei)
    const sira = etkinMaddeleriOku(veri).find((em) => em.kimlik === yer.etkinMadde)?.menseiListesi.find((x) => x.kimlik === yer.mensei)?.satirListesi.map((s) => s.kimlik)
    if (m === undefined || sira === undefined) return null
    return {
      dosya: 'etkin_madde',
      veri,
      satirlar: (m.satirlar ??= {}) as unknown as Record<string, Satir>,
      sira,
      siraYaz: (yeni) => (m.satirSirasi = yeni),
      bos: () => ({ ...bosLotSatiri() }),
      yaz: (satir, sutun, deger) => siparisHucresiYaz(satir as unknown as LotSatiri, LOT_SUTUNLARI, sutun, deger) as Satir | null
    }
  }
  if (yer.tur === 'tedarik') {
    const veri = tedarikVerisi(dosyalar.tedarik)
    return {
      dosya: 'tedarik',
      veri,
      satirlar: veri.satirlar as unknown as Record<string, Satir>,
      sira: tedarikOku(veri).satirlar.map((s) => s.kimlik),
      siraYaz: (sira) => (veri.satirSirasi = sira),
      bos: () => ({ ...bosTedarikSatiri() }),
      yaz: (satir, sutun, deger) => {
        if (sutun === 'kategori' && deger !== null && !tedarikKategorileri(veri).some((k) => k.kimlik === deger)) return null
        const yeni = siparisHucresiYaz(satir as unknown as TedarikSatiri, TEDARIK_SUTUNLARI, sutun, deger)
        if (yeni === null || yeni.referans_urun == null) return yeni as Satir | null
        // Malzeme elle yazılırsa ya da "Referans ürün" dışında bir kategoriye geçilirse bağ kalkar; geçişte ad kalır.
        if (sutun === 'malzeme') yeni.referans_urun = null
        if (sutun === 'kategori' && deger !== 'referans_urun') {
          yeni.malzeme = bagSatirlari(dosyalar, 'referans_urunler').get(yeni.referans_urun!)?.ad || yeni.malzeme
          yeni.referans_urun = null
        }
        return yeni as unknown as Satir
      }
    }
  }
  const bolum = bilgiBolumleriniOku(dosyalar).find((b) => b.kimlik === yer.bolum)
  const gorunum = bolum?.tablolar.find((t) => t.kimlik === yer.tablo)
  if (bolum === undefined || gorunum === undefined) return null
  const veri = structuredClone(dosyalar[bolum.dosya]) as BilgiDosyasiVerisi
  const t = veri.bilgiBolumleri[yer.bolum].tablolar[yer.tablo]
  return {
    dosya: bolum.dosya,
    veri,
    satirlar: (t.satirlar ??= {}),
    sira: gorunum.satirlar.map((s) => s.kimlik),
    siraYaz: (sira) => (t.satirSirasi = sira),
    bos: () => ({}),
    yaz: (satir, sutun, deger) => {
      const s = gorunum.sutunlar.find((x) => x.kimlik === sutun)
      if (s === undefined) return null
      if (!s.sablondan) {
        const yeni = eklenenSutunDegeri(s, satir[sutun] ?? null, deger) // F3-28
        return yeni === undefined ? null : { ...satir, [sutun]: yeni }
      }
      return hucreDegeriGecerli(s.tur as HazirSutunTuru, deger) ? { ...satir, [sutun]: kirp(deger) } : null
    }
  }
}

function satirIslemi(dosyalar: Dosyalar, islem: SatirKartIslemi): KartIslemiSonucu {
  const t = tabloyuAc(dosyalar, islem.yer)
  if (t === null) return { hata: 'TABLO_YOK' }
  const { satirlar, sira } = t
  const sonuc = (degisen: Dosyalar = {}, eklenen?: string): KartIslemiSonucu => ({ degisen: { ...degisen, [t.dosya]: t.veri }, ...(eklenen === undefined ? {} : { eklenen }) })
  if (islem.tur === 'satirEkle') {
    if (!/^[0-9a-f]{8}$/.test(islem.satir) || Object.hasOwn(satirlar, islem.satir)) return { hata: 'GECERSIZ_KIMLIK' }
    if (!doluMu(islem.deger)) return { hata: 'BOS_SATIR' } // değer girilmeden satır kaydedilmez
    const yeni = t.yaz(t.bos(), islem.sutun, islem.deger)
    if (yeni === null) return { hata: 'GECERSIZ_DEGER' }
    satirlar[islem.satir] = yeni
    t.siraYaz([...sira, islem.satir])
    return sonuc({}, islem.satir)
  }
  if (islem.tur === 'satirYapistir') {
    const { hucreler, yeni } = islem
    if (!Array.isArray(hucreler) || hucreler.length === 0) return { hata: 'GECERSIZ_DEGER' }
    const eklenir = yeni !== undefined && hucreler.some((h) => h.satir === yeni && doluMu(h.deger))
    if (eklenir && (!/^[0-9a-f]{8}$/.test(yeni) || Object.hasOwn(satirlar, yeni))) return { hata: 'GECERSIZ_KIMLIK' }
    if (eklenir) satirlar[yeni] = t.bos()
    for (const h of hucreler) {
      if (h.satir === yeni && !eklenir) continue
      if (!Object.hasOwn(satirlar, h.satir)) return { hata: 'SATIR_YOK' }
      const s = dosyaBagiMi(h.deger) && 'dokuman' in h.deger ? null : t.yaz(satirlar[h.satir], h.sutun, h.deger) // yalnızca internet adresi yapıştırılır
      if (s === null) return { hata: 'GECERSIZ_DEGER' }
      satirlar[h.satir] = s
    }
    if (eklenir) t.siraYaz([...sira, yeni])
    return sonuc({}, eklenir ? yeni : undefined)
  }
  const satir = Object.hasOwn(satirlar, islem.satir) ? satirlar[islem.satir] : undefined
  if (satir === undefined) return { hata: 'SATIR_YOK' }
  switch (islem.tur) {
    case 'satirDeger': {
      const yeni = t.yaz(satir, islem.sutun, islem.deger)
      if (yeni === null) return { hata: 'GECERSIZ_DEGER' }
      satirlar[islem.satir] = yeni
      return sonuc()
    }
    case 'satirCogalt': {
      const kimlik = yeniKimlik([...Object.keys(satirlar), ...sira])
      satirlar[kimlik] = structuredClone(satir)
      const i = sira.indexOf(islem.satir) + 1
      t.siraYaz([...sira.slice(0, i), kimlik, ...sira.slice(i)]) // kopya hemen altına
      return sonuc({}, kimlik)
    }
    case 'satirTasi': {
      const yeni = tasi(sira, islem.satir, islem.yon)
      if (yeni === null) return { hata: 'TASINAMAZ' }
      t.siraYaz(yeni)
      return sonuc()
    }
    case 'satirSil': {
      const baglilar = islem.yer.tur === 'bilgi' ? adiAktar(dosyalar, islem.yer.tablo, islem.satir) : {}
      delete satirlar[islem.satir]
      t.siraYaz(sira.filter((k) => k !== islem.satir))
      return sonuc(baglilar)
    }
  }
}

// Kayıt tektir: bilgi DMF / CEP satırına, bağ menşei kartına yazılır; ikisi tek işlemdir (bir Ctrl+Z geri alır). Yalnızca
// değişen dosya döner.
function menseiBelgesi(dosyalar: Dosyalar, { etkinMadde, mensei, kayit, degisen }: MenseiBelgesiIslemi): KartIslemiSonucu {
  const veri = etkinMaddeVerisi(dosyalar.etkin_madde)
  const m = oku(oku(veri.etkinMaddeler, etkinMadde)?.menseiler, mensei)
  if (m === undefined) return { hata: 'KART_YOK' }
  const ureticiler = bagSatirlari(dosyalar, 'ureticiler')
  const ad = (m.dmf_satiri == null ? undefined : ureticiler.get(m.dmf_satiri)?.ad) || m.uretici // karttaki ad
  if (kayit === null) {
    Object.assign(m, { uretici: ad, dmf_satiri: null })
    return { degisen: { etkin_madde: veri } }
  }
  const t = tabloyuAc(dosyalar, { tur: 'bilgi', bolum: 'dmf_cep', tablo: 'ureticiler' })
  if (t === null) return { hata: 'TABLO_YOK' }
  const yeniMi = kayit === 'yeni'
  const satirKimligi = yeniMi ? yeniKimlik([...Object.keys(t.satirlar), ...t.sira]) : kayit.satir
  let satir: Satir | null | undefined = yeniMi ? { ...t.bos(), uretici: ad } : ureticiler.has(satirKimligi) ? oku(t.satirlar, satirKimligi) : undefined
  if (satir === undefined) return { hata: 'BAG_YOK' }
  const metni = (v: unknown): unknown => (typeof v === 'string' ? v.trim() || null : v)
  for (const [sutun, deger] of Object.entries(degisen)) {
    let yeni = metni(deger)
    if (sutun === 'dmf' || sutun === 'cep') {
      const b: BelgeDurumu = { durum: null, belge_no: null, versiyon: null, ...(satir[sutun] as Partial<BelgeDurumu> | null), ...Object.fromEntries(Object.entries(deger as object).map(([k, v]) => [k, metni(v)])) }
      yeni = Object.values(b).every((v) => v === null) ? null : b
    }
    satir = t.yaz(satir, sutun, yeni)
    if (satir === null) return { hata: 'GECERSIZ_DEGER' }
  }
  // Adı girilmemiş kayıt (0.1.2'de oluşabiliyordu) karttaki adı alır; yoksa Bilgiler'de adsız kalırdı.
  const adsizdi = !metinMi(satir.uretici)
  if (adsizdi) satir = { ...satir, uretici: ad }
  t.satirlar[satirKimligi] = satir
  if (yeniMi) t.siraYaz([...t.sira, satirKimligi])
  const bagDegisti = m.dmf_satiri !== satirKimligi
  if (bagDegisti) Object.assign(m, { uretici: satir.uretici || m.uretici, dmf_satiri: satirKimligi })
  return {
    degisen: { ...(yeniMi || adsizdi || Object.keys(degisen).length > 0 ? { [t.dosya]: t.veri } : {}), ...(bagDegisti ? { etkin_madde: veri } : {}) },
    ...(yeniMi ? { eklenen: satirKimligi } : {})
  }
}

// ---- Ekrandaki görünüm ----

// Referans ürünün bir siparişi (TASARIM.md aynı bölüm 5).
export interface UrunSiparisi {
  kimlik: string
  durum: string
  gelis_tarihi: string | null
  skt: string | null
  tahmini_gelis: string | null
}

export type KartTabloSatiri = Satir & { kimlik: string; siparisler?: UrunSiparisi[]; bagli?: number }
export type KartTablosuGorunumu = Omit<KartBolumu['tablolar'][number], 'sutunlar' | 'satirlar'> & {
  sutunlar: (Omit<KartBolumu['tablolar'][number]['sutunlar'][number], 'secenekler'> & { secenekler?: readonly string[]; etiketli?: boolean })[]
  satirlar: KartTabloSatiri[] // bagli: satıra bağlı sipariş ya da menşei kartı sayısı (silme onayı için)
}
export type KartBilgiBolumu = Omit<KartBolumu, 'tablolar'> & { tablolar: KartTablosuGorunumu[] }

// Bilgiler sekmesinin bölümleri; tablolar değer listeleri, referans ürünün siparişleri ve bağ sayılarıyla.
export function kartBilgiBolumleri(dosyalar: Dosyalar): KartBilgiBolumu[] {
  const siparisler = tedarikOku(dosyalar.tedarik).satirlar
  const menseiler = etkinMaddeleriOku(dosyalar.etkin_madde).flatMap((em) => em.menseiListesi)
  const satir = (bolum: string, tablo: string, s: Satir & { kimlik: string }): KartTabloSatiri => {
    if (bolum === 'referans' && tablo === 'referans_urunler') {
      const bagli = siparisler.filter((x) => x.referans_urun === s.kimlik).sort((a, b) => (a.siparis_tarihi === b.siparis_tarihi ? 0 : (a.siparis_tarihi ?? '') > (b.siparis_tarihi ?? '') ? -1 : 1))
      return { ...s, siparisler: bagli.map((x) => ({ kimlik: x.kimlik, durum: x.durum.metin, gelis_tarihi: x.gelis_tarihi, skt: x.skt, tahmini_gelis: x.tahmini_gelis })), bagli: bagli.length }
    }
    if (bolum === 'dmf_cep' && tablo === 'ureticiler') return { ...s, bagli: menseiler.filter((m) => m.dmf_satiri === s.kimlik).length }
    return s
  }
  return kartBolumleri(dosyalar).map((b) => ({
    ...b,
    tablolar: b.tablolar.map((t) => ({
      ...t,
      // Sipariş durumu sütununun adı F2-57'de değişti; önceden açılmış projelerin kaydında eski ad durur.
      sutunlar: t.sutunlar.map((s) => ({ ...s, ...(s.tur === 'tedarikten' ? { ad: 'Sipariş durumu' } : (SUTUN_LISTELERI[t.kimlik]?.[s.kimlik] ?? {})) })),
      satirlar: t.satirlar.map((s) => satir(b.kimlik, t.kimlik, s))
    }))
  }))
}

// Kartın düzenlenen sekmelerinin ekrandaki görünümü.
export interface KartGorunumu {
  bolumler: KartBilgiBolumu[]
  etkinMadde: EtkinMaddeSekmesi
  tedarik: TedarikSekmesi
  gorevler: GorevlerSekmesi
  milestone: MilestoneSekmesi | null // null: Milestone tanımı okunamadı
  dokumanlar: KartDokumani[] // F2-42
}
// tanim: Milestone tanımı (okunamadıysa null). bugun: "YYYY-AA-GG" (gecikme için).
export const kartGorunumu = (dosyalar: Dosyalar, tanim: MilestoneTanimi | null, bugun: string): KartGorunumu => ({
  bolumler: kartBilgiBolumleri(dosyalar),
  etkinMadde: etkinMaddeSekmesi(dosyalar),
  tedarik: tedarikSekmesi(dosyalar),
  gorevler: gorevlerSekmesi(dosyalar.gorevler, tanim, bugun),
  milestone: milestoneSekmesi(dosyalar.gorevler, tanim, bugun),
  dokumanlar: dokumanlarSekmesi(dosyalar)
})

// ---- İşlemler ----

const BILGI_ISLEMLERI: readonly string[] = ['deger', 'bolumEkle', 'bolumAdi', 'bolumTasi', 'bolumSil', 'alanEkle', 'alanAdi', 'alanSecenekleri', 'alanTasi', 'alanSil', 'tabloEkle', 'tabloAdi', 'tabloTasi', 'tabloSil', 'sutunEkle', 'sutunAdi', 'sutunSecenekleri', 'sutunTasi', 'sutunSil'] satisfies BilgiIslemi['tur'][]

// F3-29: Dokümanın eklenmesi ve bağlanması, ya da kaldırılması ve bağlarının boşalması tek işlemdir.
function dokumanVeBaglari(dosyalar: Dosyalar, islem: DokumanIslemi, simdi: Date): KartIslemiSonucu {
  const s = dokumanIslemi(dosyalar, islem, simdi, yeniKimlik)
  if ('hata' in s) return s
  if (islem.tur === 'dokumanKaldir') return { degisen: { ...s.degisen, ...dokumanBaglariniKaldir(dosyalar, islem.dokuman) } }
  if (islem.tur !== 'dokumanEkle' || islem.bag === undefined) return s
  if (!['deger', 'satirEkle', 'satirDeger'].includes(islem.bag.tur)) return { hata: 'BILINMEYEN_ISLEM' }
  const b = kartIslemiUygula({ ...dosyalar, ...s.degisen }, { ...islem.bag, deger: { dokuman: s.eklenen! } }, simdi)
  return 'hata' in b ? b : { degisen: { ...s.degisen, ...b.degisen }, eklenen: s.eklenen }
}

// dosyalar: kartın dosyaları (KART_DOSYALARI) → verisi. simdi: açıklamanın tarihi.
export function kartIslemiUygula(dosyalar: Dosyalar, islem: KartIslemi, simdi: Date): KartIslemiSonucu {
  // Yalnızca listede olan doküman bağlanır.
  if (islem !== undefined && 'deger' in islem && dosyaBagiMi(islem.deger) && 'dokuman' in islem.deger && !dokumanVar(dosyalar.dokumanlar, islem.deger.dokuman)) return { hata: 'DOKUMAN_YOK' }
  switch (islem?.tur) {
    case 'satirEkle':
    case 'satirDeger':
    case 'satirCogalt':
    case 'satirTasi':
    case 'satirSil':
    case 'satirYapistir':
      return satirIslemi(dosyalar, islem)
    case 'menseiBelgesi':
      return menseiBelgesi(dosyalar, islem)
    case 'aciklama': {
      const kutu = (Object.keys(DURUM_KUTULARI) as DurumKutusu[]).find((k) => DURUM_KUTULARI[k] === islem.alan)
      if (kutu === undefined || typeof islem.metin !== 'string') return { hata: 'GECERSIZ_DEGER' }
      try {
        return { degisen: { genel: durumAciklamasiniDegistir(dosyalar.genel, kutu, islem.metin.trimEnd(), simdi) } }
      } catch {
        return { hata: 'ALAN_YOK' }
      }
    }
    default: {
      if (DOKUMAN_ISLEMLERI.includes(islem?.tur)) return dokumanVeBaglari(dosyalar, islem as DokumanIslemi, simdi)
      if (GOREV_ISLEMLERI.includes(islem?.tur)) return gorevIslemi(dosyalar, islem as GorevIslemi)
      if (SIPARIS_ISLEMLERI.includes(islem?.tur)) return siparisIslemi(dosyalar, islem as SiparisIslemi)
      if (!BILGI_ISLEMLERI.includes(islem?.tur)) return { hata: 'BILINMEYEN_ISLEM' }
      const s = bilgiIslemiUygula(dosyalar, islem as BilgiIslemi)
      return 'hata' in s ? s : { degisen: { [s.dosya]: s.veri }, ...(s.eklenen === undefined ? {} : { eklenen: s.eklenen }) }
    }
  }
}
