import { bagSatirlari, type BelgeDurumu } from './baglar'
import type { BilgiDosyasiVerisi } from './bilgiBolumleri'
import { doluMu, tasi, yeniKimlik, type TasimaYonu } from './bilgiDuzenleme'
import {
  BCS_SINIFLARI,
  ETKIN_MADDE_METINLERI,
  etkinMaddeEkle,
  etkinMaddeleriOku,
  etkinMaddeVerisi,
  LOT_SUTUNLARI,
  menseiEkle,
  MIKTAR_BIRIMLERI,
  SIPARIS_DURUMLARI,
  TEDARIK_SUTUNLARI,
  tedarikKategorisiEkle,
  tedarikOku,
  tedarikVerisi,
  type EtkinMaddeAlani,
  type EtkinMaddeMetni,
  type HedefPsd,
  type LotSatiri,
  type Miktar,
  type SiparisDurumu,
  type SiparisSutunu,
  type TedarikSatiri
} from './siparis'

// F2-37, F2-38: Etkin Madde ve Tedarik sekmelerinin kart, bağ ve kategori işlemleri ile ekrandaki görünümleri
// (TASARIM.md "Bilgiler tabloları, Etkin Madde ve Tedarik ayrıntıları"). Satır işlemleri kartIslemleri.ts'tedir.
// uretici: DMF / CEP tablosundan seçildiyse satırın kimliği (bağ kurulur), serbest yazıldıysa ad.
export type UreticiSecimi = { satir: string } | { ad: string }
export interface ReferansUrunBilgisi {
  ad: string
  doz_form: string | null
  aciklama: string | null
}
export type SiparisIslemi =
  | { tur: 'etkinMaddeEkle'; ad: string }
  | { tur: 'etkinMaddeAlani'; etkinMadde: string; alan: string; deger: unknown }
  | { tur: 'etkinMaddeTasi'; etkinMadde: string; yon: TasimaYonu }
  | { tur: 'etkinMaddeSil'; etkinMadde: string }
  | { tur: 'menseiEkle'; etkinMadde: string; uretici: UreticiSecimi; ulke: string | null }
  | { tur: 'menseiAlani'; etkinMadde: string; mensei: string; alan: 'uretici' | 'ulke'; deger: string | null }
  | { tur: 'menseiTasi'; etkinMadde: string; mensei: string; yon: TasimaYonu }
  | { tur: 'menseiSil'; etkinMadde: string; mensei: string }
  | { tur: 'kategoriEkle'; ad: string }
  | { tur: 'referansBagla'; satir: string; urun: string }
  // F2-65: Referans ürün yalnızca Tedarik'ten girilir (TASARIM.md "Başka sekmede girilen bilgiler" 3). degisen: yalnızca
  // değiştirilen bilgiler; satir: düzenlemenin açıldığı sipariş.
  | ({ tur: 'yeniReferansUrun'; satir: string } & ReferansUrunBilgisi)
  | { tur: 'referansUrunDuzenle'; satir: string; urun: string; degisen: Partial<ReferansUrunBilgisi> }
export const SIPARIS_ISLEMLERI: readonly string[] = [
  'etkinMaddeEkle', 'etkinMaddeAlani', 'etkinMaddeTasi', 'etkinMaddeSil', 'menseiEkle', 'menseiAlani', 'menseiTasi', 'menseiSil', 'kategoriEkle', 'referansBagla', 'yeniReferansUrun', 'referansUrunDuzenle'
] satisfies SiparisIslemi['tur'][]

// DMF / CEP satırının değerlendirme listesi (serbest de yazılabilir): tabloda ve menşei kartının penceresinde (F2-59).
export const DMF_CEP_DEGERLENDIRMELERI = ['Uygun', 'İnceleniyor', 'Uygun değil'] as const

type Dosyalar = Record<string, unknown>
type Sonuc = { degisen: Dosyalar; eklenen?: string } | { hata: string }

const metin = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')
const metni = (v: unknown): string => (typeof v === 'string' ? v : '')
const oku = <T>(n: Record<string, T> | undefined, k: string): T | undefined => (n !== undefined && Object.hasOwn(n, k) ? n[k] : undefined)

// Alanın yeni değeri; geçersizse undefined. API adı boş bırakılamaz.
function alanDegeri(kimlik: string, tur: EtkinMaddeAlani['tur'], deger: unknown): unknown {
  if (tur === 'hedef_psd' && deger !== null) {
    if (typeof deger !== 'object') return undefined
    const [d10, d50, d90] = (['d10', 'd50', 'd90'] as const).map((k) => metin((deger as Partial<HedefPsd>)[k]) || null)
    return doluMu([d10, d50, d90].filter((x) => x !== null)) ? { d10, d50, d90 } : null
  }
  if (deger !== null && typeof deger !== 'string') return undefined
  return metin(deger) || (kimlik === 'api_adi' ? undefined : null)
}

export function siparisIslemi(dosyalar: Dosyalar, islem: SiparisIslemi): Sonuc {
  switch (islem.tur) {
    case 'kategoriEkle': {
      try {
        const s = tedarikKategorisiEkle(dosyalar.tedarik, islem.ad)
        return { degisen: { tedarik: s.veri }, eklenen: s.kimlik }
      } catch {
        return { hata: 'GECERSIZ_AD' }
      }
    }
    case 'referansBagla':
    case 'yeniReferansUrun':
    case 'referansUrunDuzenle': {
      const veri = tedarikVerisi(dosyalar.tedarik)
      const satir = oku(veri.satirlar, islem.satir)
      if (satir === undefined) return { hata: 'SATIR_YOK' }
      if (satir.kategori !== 'referans_urun') return { hata: 'GECERSIZ_DEGER' }
      const urunler = bagSatirlari(dosyalar, 'referans_urunler')
      if (islem.tur === 'referansBagla') {
        const urun = urunler.get(islem.urun)
        if (urun === undefined) return { hata: 'BAG_YOK' }
        Object.assign(satir, { malzeme: urun.ad || satir.malzeme, referans_urun: islem.urun })
        return { degisen: { tedarik: veri } }
      }
      const bilgi = islem.tur === 'yeniReferansUrun' ? islem : islem.degisen
      const ad = metin(bilgi.ad)
      if (ad === '' && (islem.tur === 'yeniReferansUrun' || 'ad' in bilgi)) return { hata: 'GECERSIZ_AD' }
      const yaz = (urun: Record<string, unknown>): void => {
        if ('ad' in bilgi) urun.referans_urun = ad
        for (const k of ['doz_form', 'aciklama'] as const) if (k in bilgi && (metin(bilgi[k]) || null) !== (urun[k] ?? null)) urun[k] = metin(bilgi[k]) || null
      }
      const referans = structuredClone(dosyalar.referans) as BilgiDosyasiVerisi | undefined
      const t = referans?.bilgiBolumleri?.referans?.tablolar?.referans_urunler
      if (t === undefined) return { hata: 'TABLO_YOK' }
      if (islem.tur === 'referansUrunDuzenle') {
        const urun = oku(t.satirlar as Record<string, Record<string, unknown>> | undefined, islem.urun)
        if (urun === undefined || satir.referans_urun !== islem.urun) return { hata: 'BAG_YOK' }
        yaz(urun)
        return { degisen: { referans } }
      }
      const kimlik = yeniKimlik([...urunler.keys(), ...Object.keys((t.satirlar ??= {}))])
      yaz((t.satirlar[kimlik] = {}))
      t.satirSirasi = [...urunler.keys(), kimlik]
      Object.assign(satir, { malzeme: ad, referans_urun: kimlik })
      if (satir.durum.metin.trim() === '') satir.durum = { metin: SIPARIS_DURUMLARI[0], elle: false }
      return { degisen: { referans, tedarik: veri }, eklenen: kimlik }
    }
    case 'etkinMaddeEkle': {
      if (metin(islem.ad) === '') return { hata: 'GECERSIZ_AD' }
      const s = etkinMaddeEkle(dosyalar.etkin_madde, { api_adi: metin(islem.ad) })
      return { degisen: { etkin_madde: s.veri }, eklenen: s.kimlik }
    }
  }
  const veri = etkinMaddeVerisi(dosyalar.etkin_madde)
  const gorunum = etkinMaddeleriOku(veri)
  const em = oku(veri.etkinMaddeler, islem.etkinMadde)
  if (em === undefined) return { hata: 'KART_YOK' }
  const sonuc: Sonuc = { degisen: { etkin_madde: veri } }
  const emSirasi = gorunum.map((x) => x.kimlik)
  const menseiSirasi = gorunum.find((x) => x.kimlik === islem.etkinMadde)!.menseiListesi.map((x) => x.kimlik)
  const ureticiler = bagSatirlari(dosyalar, 'ureticiler')
  switch (islem.tur) {
    case 'etkinMaddeAlani': {
      const uzun = ETKIN_MADDE_METINLERI.find((x) => x.kimlik === islem.alan) // F4-30
      if (uzun !== undefined) {
        if (islem.deger !== null && typeof islem.deger !== 'string') return { hata: 'GECERSIZ_DEGER' }
        const yazi = (islem.deger ?? '').trimEnd()
        if (yazi !== metni(em[uzun.kimlik])) em[uzun.kimlik] = yazi || null
        return sonuc
      }
      const a = oku(em.alanlar, islem.alan)
      const deger = a && alanDegeri(islem.alan, a.tur, islem.deger)
      if (a === undefined || deger === undefined) return { hata: 'GECERSIZ_DEGER' }
      a.deger = deger
      return sonuc
    }
    case 'etkinMaddeTasi': {
      const sira = tasi(emSirasi, islem.etkinMadde, islem.yon)
      if (sira === null) return { hata: 'TASINAMAZ' }
      veri.etkinMaddeSirasi = sira
      return sonuc
    }
    case 'etkinMaddeSil':
      delete veri.etkinMaddeler[islem.etkinMadde]
      veri.etkinMaddeSirasi = emSirasi.filter((k) => k !== islem.etkinMadde)
      return sonuc
    case 'menseiEkle': {
      const bag = 'satir' in islem.uretici ? islem.uretici.satir : null
      const ad = 'satir' in islem.uretici ? ureticiler.get(islem.uretici.satir)?.ad : metin(islem.uretici.ad)
      if (!ad) return { hata: 'GECERSIZ_AD' }
      const s = menseiEkle(veri, islem.etkinMadde, { uretici: ad, ulke: metin(islem.ulke) || null })
      if (bag !== null) s.veri.etkinMaddeler[islem.etkinMadde].menseiler[s.kimlik].dmf_satiri = bag
      return { degisen: { etkin_madde: s.veri }, eklenen: s.kimlik }
    }
  }
  const m = oku(em.menseiler, islem.mensei)
  if (m === undefined) return { hata: 'KART_YOK' }
  const bagli = m.dmf_satiri == null ? undefined : ureticiler.get(m.dmf_satiri)
  switch (islem.tur) {
    case 'menseiAlani': {
      const deger = metin(islem.deger)
      if (islem.alan === 'ulke') m.ulke = deger || null
      else if (islem.alan !== 'uretici' || deger === '') return { hata: 'GECERSIZ_DEGER' }
      else if (bagli !== undefined) {
        // F2-59: Bağlıyken ad DMF / CEP tablosunda durur, orada değişir.
        const dmfCep = structuredClone(dosyalar.dmf_cep) as BilgiDosyasiVerisi
        dmfCep.bilgiBolumleri.dmf_cep.tablolar.ureticiler.satirlar![m.dmf_satiri!].uretici = deger
        return { degisen: { dmf_cep: dmfCep } }
      } else Object.assign(m, { uretici: deger, dmf_satiri: null })
      return sonuc
    }
    case 'menseiTasi': {
      const sira = tasi(menseiSirasi, islem.mensei, islem.yon)
      if (sira === null) return { hata: 'TASINAMAZ' }
      em.menseiSirasi = sira
      return sonuc
    }
    case 'menseiSil':
      delete em.menseiler[islem.mensei]
      em.menseiSirasi = menseiSirasi.filter((k) => k !== islem.mensei)
      return sonuc
  }
}

// ---- Ekrandaki görünümler ----

// Menşeinin bağlı olduğu DMF / CEP satırının etiketlerde kullanılan değerleri; girilmemiş metin ''.
export interface UreticiBelgesi {
  durum: BelgeDurumu['durum']
  belge_no: string
  versiyon: string
}
export interface KartUreticiBelgeleri {
  dmf: UreticiBelgesi
  cep: UreticiBelgesi
  degerlendirme: string
}

// DMF / CEP tablosunun satırı: üretici seçiminde ve menşei kartının "DMF / CEP bilgisi" penceresinde (F2-59).
export interface KartUreticisi extends KartUreticiBelgeleri {
  kimlik: string
  ad: string
  belgeNo: string | null // seçimde adın yanında görünen DMF belge no
  gelis_tarihi: string | null
  bagli: number // bağlı menşei kartı sayısı
}

export interface KartMensei {
  kimlik: string
  uretici: string // bağlıysa tablodaki ad
  ulke: string | null
  bag: string | null // bağlı olduğu DMF / CEP satırı
  belgeler: KartUreticiBelgeleri | null // bağ yoksa null ("DMF/CEP: girilmedi")
  toplamGelen: Miktar[]
  lotSayisi: number
  satirlar: (LotSatiri & { kimlik: string })[]
}

export interface KartEtkinMadde {
  kimlik: string
  ad: string
  alanlar: (EtkinMaddeAlani & { kimlik: string; secenekler?: readonly string[] })[]
  metinler: { kimlik: EtkinMaddeMetni; ad: string; deger: string }[] // F4-30; boş metin ''
  menseiler: KartMensei[]
  lotSayisi: number
}

export interface EtkinMaddeSekmesi {
  sutunlar: readonly SiparisSutunu[]
  birimler: readonly string[]
  durumlar: readonly string[]
  etkinMaddeler: KartEtkinMadde[]
  ureticiler: KartUreticisi[] // DMF / CEP tablosunun satırları; adı girilmemiş satırda ad ''
  degerlendirmeler: readonly string[]
  ozet: { etkinMadde: number; mensei: number; lot: number; bekleyen: number }
}

// Referans Ürün bölümünün satırı: malzeme listesinde ve "Referans ürün" penceresinde (F2-65).
export interface KartReferansUrunu {
  kimlik: string
  ad: string
  doz_form: string
  aciklama: string
  bagli: number // bağlı sipariş sayısı
}

export interface TedarikSekmesi {
  sutunlar: readonly SiparisSutunu[]
  birimler: readonly string[]
  durumlar: readonly string[]
  kategoriler: { kimlik: string; ad: string }[]
  satirlar: (TedarikSatiri & { kimlik: string; kategoriAdi: string | null })[] // malzeme: bağlıysa bölümdeki ad
  urunler: KartReferansUrunu[] // Referans Ürün bölümünün satırları; adı girilmemiş üründe ad ''
  ozet: { siparis: number; teminEdildi: number; bekleyen: number }
}

const durumMu = (s: { durum: SiparisDurumu }, ...adlar: (typeof SIPARIS_DURUMLARI)[number][]): boolean => (adlar as string[]).includes(metin(s.durum?.metin))
// F3-20b: Bekleyen sipariş kuralı (BT-056; TASARIM.md "Üst satırdaki sayılar"): "Temin edildi" ve "İptal" dışındaki yazılı
// durumlar, elle yazılanlar da. Durumu boş ya da malzemesi gelmiş (Geliş tarihi dolu) satır beklemez. Program ve raporlar
// yalnızca bunu kullanır.
export const siparisBekliyor = (s: { durum: SiparisDurumu; gelis_tarihi: string | null }): boolean =>
  metin(s.durum?.metin) !== '' && !durumMu(s, 'Temin edildi', 'İptal') && metin(s.gelis_tarihi) === ''
// Malzemesi gelmiş satır lottur; gelmemiş satır yalnızca sipariştir.
const lotMu = (s: LotSatiri): boolean => s.gelis_tarihi !== null || durumMu(s, 'Temin edildi')

function belge(deger: unknown): UreticiBelgesi {
  const b = (deger ?? {}) as Partial<BelgeDurumu>
  return { durum: b.durum ?? null, belge_no: metin(b.belge_no), versiyon: metin(b.versiyon) }
}

export function etkinMaddeSekmesi(dosyalar: Dosyalar): EtkinMaddeSekmesi {
  const ureticiler = bagSatirlari(dosyalar, 'ureticiler')
  const etkinMaddeler = etkinMaddeleriOku(dosyalar.etkin_madde).map((em): KartEtkinMadde => {
    const menseiler = em.menseiListesi.map((m): KartMensei => {
      const bagli = m.dmf_satiri == null ? undefined : ureticiler.get(m.dmf_satiri)
      return {
        kimlik: m.kimlik,
        uretici: bagli?.ad || m.uretici,
        ulke: m.ulke,
        bag: bagli === undefined ? null : m.dmf_satiri!,
        belgeler: bagli === undefined ? null : { dmf: belge(bagli.dmf), cep: belge(bagli.cep), degerlendirme: metin(bagli.degerlendirme) },
        toplamGelen: m.toplamGelen,
        lotSayisi: m.satirListesi.filter(lotMu).length,
        satirlar: m.satirListesi
      }
    })
    return {
      kimlik: em.kimlik,
      ad: metin(em.alanListesi.find((a) => a.kimlik === 'api_adi')?.deger),
      alanlar: em.alanListesi.map((a) => (a.kimlik === 'bcs_sinifi' ? { ...a, secenekler: BCS_SINIFLARI } : a)),
      metinler: ETKIN_MADDE_METINLERI.map((x) => ({ ...x, deger: metni(em[x.kimlik]) })),
      menseiler,
      lotSayisi: menseiler.reduce((t, m) => t + m.lotSayisi, 0)
    }
  })
  const menseiler = etkinMaddeler.flatMap((em) => em.menseiler)
  return {
    sutunlar: LOT_SUTUNLARI,
    birimler: MIKTAR_BIRIMLERI,
    durumlar: SIPARIS_DURUMLARI,
    etkinMaddeler,
    ureticiler: [...ureticiler]
      .map(([kimlik, u]) => {
        const dmf = belge(u.dmf)
        return {
          kimlik,
          ad: u.ad,
          belgeNo: (dmf.durum === 'Var' && dmf.belge_no) || null,
          dmf,
          cep: belge(u.cep),
          gelis_tarihi: metin(u.gelis_tarihi) || null,
          degerlendirme: metin(u.degerlendirme),
          bagli: menseiler.filter((m) => m.bag === kimlik).length
        }
      }),
    degerlendirmeler: DMF_CEP_DEGERLENDIRMELERI,
    ozet: {
      etkinMadde: etkinMaddeler.length,
      mensei: menseiler.length,
      lot: menseiler.reduce((t, m) => t + m.lotSayisi, 0),
      bekleyen: menseiler.flatMap((m) => m.satirlar).filter(siparisBekliyor).length
    }
  }
}

export function tedarikSekmesi(dosyalar: Dosyalar): TedarikSekmesi {
  const urunler = bagSatirlari(dosyalar, 'referans_urunler')
  const { kategoriler, satirlar } = tedarikOku(dosyalar.tedarik)
  return {
    sutunlar: TEDARIK_SUTUNLARI,
    birimler: MIKTAR_BIRIMLERI,
    durumlar: SIPARIS_DURUMLARI,
    kategoriler: kategoriler.map(({ kimlik, ad }) => ({ kimlik, ad })),
    satirlar: satirlar.map((s) => {
      const urun = s.referans_urun == null ? undefined : urunler.get(s.referans_urun)
      return { ...s, malzeme: urun?.ad || s.malzeme, referans_urun: urun === undefined ? null : s.referans_urun }
    }),
    urunler: [...urunler].map(([kimlik, u]) => ({ kimlik, ad: u.ad, doz_form: metin(u.doz_form), aciklama: metin(u.aciklama), bagli: satirlar.filter((s) => s.referans_urun === kimlik).length })),
    ozet: { siparis: satirlar.length, teminEdildi: satirlar.filter((s) => durumMu(s, 'Temin edildi')).length, bekleyen: satirlar.filter(siparisBekliyor).length }
  }
}
