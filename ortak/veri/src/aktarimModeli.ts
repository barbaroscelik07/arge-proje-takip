import type { AktarimDmfCep, AktarimGorevDurumu, AktarimLot, AktarimMenseiKarti, AktarimMiktar, AktarimProjesi, AktarimSiparis, AktarimSorumlu } from '../../raporlar/src/aktarim/model'
import { bagSatirlari, type BelgeDurumu } from './baglar'
import { bilgiAlaniDegeri, bilgiBolumleriniOku } from './bilgiBolumleri'
import { durumAciklamasiOku } from './durumAciklamasi'
import { gorevTarihHesaplari } from './gorevHesaplari'
import { siraliGorevler } from './gorevIslemleri'
import { gorevDurumu } from './ilerleme'
import { isimAnahtari, KISI_ROLLERI } from './kisiListesi'
import { etkinMaddeleriOku, tedarikOku, type HedefPsd, type LotSatiri, type Miktar, type TedarikSatiri } from './siparis'

// F3-18: Programdaki projenin, Excel aktarımının modeline (ortak/raporlar, model.ts) çevrilmiş hali. Önizleme dosyadaki
// bilgiyi bununla karşılaştırır (TASARIM.md "Excel'den aktarma ekranları" 1, "Var olan projeye ekle"); satırlar
// programdaki kimliklerini taşır. Karşılaştırmanın sonucu aktarim.ts → aktarimiUygula ile yazılır.
// Raporlama klasöründen yalnızca türler alınır; çalışırken bağımlılık yoktur.
type Dosyalar = Record<string, unknown>

export interface AktarimHedefi {
  veriler: Dosyalar // projenin kart dosyaları (KART_DOSYALARI) → verisi
  etkinMadde: string | null // dosyadaki etkin maddenin programdaki kartı; null: yeni kart açılır
  mevcut: AktarimProjesi
}

// Menşei kartı olmayan DMF / CEP kaydının ve siparişi olmayan referans ürünün modeldeki kimliği. Programda görünürler
// (TASARIM.md "Başka sekmede girilen bilgiler" 4); dosyada da varsa ikinci kez açılmaz, bunlara bağlanır.
export const BAGSIZ = 'bagsiz:'

export const REFERANS_URUN = 'referans_urun'
const metin = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null)
export const ayniAd = (a: string | null, b: string | null): boolean => a !== null && b !== null && isimAnahtari(a) === isimAnahtari(b)

// Sorumlu alanı programda tek metindir; birden çok ad virgülle yazılır. Ayraçlar aktarımdakiyle aynıdır (gorev.ts).
const sorumlular = (v: unknown, rol: AktarimSorumlu['rol']): AktarimSorumlu[] =>
  (metin(v) ?? '')
    .split(/\s*[,;/\n]\s*|\s+ve\s+/u)
    .filter((ad) => ad !== '')
    .map((ad) => ({ ad, rol }))
export const sorumluYazisi = (l: readonly AktarimSorumlu[]): string => l.map((s) => s.ad).join(', ')
export const SORUMLU_ALANLARI = { 'Formülasyon sorumlusu': 'formulasyon_sorumlusu', 'Analitik sorumlusu': 'analitik_sorumlusu', Analist: 'analist' } as const

const miktar = (m: Miktar | null | undefined): AktarimMiktar | null => (m == null ? null : { deger: m.sayi, birim: metin(m.birim) })
function belge(v: unknown): AktarimDmfCep | null {
  const b = v as Partial<BelgeDurumu> | null | undefined
  return b?.durum === 'Var' || b?.durum === 'Yok' ? { var: b.durum === 'Var', belgeNo: metin(b.belge_no) } : null
}
function psd(v: unknown): HedefPsd | null {
  const p = v as Partial<HedefPsd> | null | undefined
  const s = { d10: metin(p?.d10), d50: metin(p?.d50), d90: metin(p?.d90) }
  return s.d10 === null && s.d50 === null && s.d90 === null ? null : s
}

const lot = (s: LotSatiri & { kimlik: string }, uretici: string): AktarimLot => ({
  kimlik: s.kimlik,
  uretici,
  lot: metin(s.lot),
  miktar: miktar(s.miktar?.gelen),
  gelisTarihi: metin(s.gelis_tarihi),
  skt: metin(s.skt),
  d10: s.d10 ?? null,
  d50: s.d50 ?? null,
  d90: s.d90 ?? null,
  kaliteDegerlendirmesi: metin(s.kalite_degerlendirmesi)
})

const siparis = (s: TedarikSatiri & { kimlik: string; kategoriAdi: string | null }, ad: string, aciklama: unknown): AktarimSiparis => ({
  kimlik: s.kimlik,
  kategori: s.kategoriAdi,
  ad,
  miktar: miktar(s.siparis_miktari),
  siparisTarihi: metin(s.siparis_tarihi),
  gelisTarihi: metin(s.gelis_tarihi),
  skt: metin(s.skt),
  durum: metin(s.durum?.metin) as AktarimSiparis['durum'], // serbest yazılmış durum da olduğu gibi
  aciklama: metin(aciklama)
})

// Menşei kartının DMF / CEP kaydı: bağlı satır; bağ yoksa aynı adlı tek satır (TASARIM.md aynı bölüm 2: aynı adlı tek
// üretici seçili gelir). Aynı adlı birden çok satır varsa hangisi olduğu bilinemez: null.
export function kartinDmfSatiri(dosyalar: Dosyalar, kart: { uretici: string; dmf_satiri?: string | null }): string | null {
  const satirlar = bagSatirlari(dosyalar, 'ureticiler')
  if (kart.dmf_satiri != null && satirlar.has(kart.dmf_satiri)) return kart.dmf_satiri
  const adaylar = [...satirlar].filter(([, s]) => ayniAd(s.ad, kart.uretici))
  return adaylar.length === 1 ? adaylar[0][0] : null
}

// Dosyadaki etkin maddenin kartı: adı aynı olan. Projede tek kart varsa odur (ad farkı önizlemede sorulur); birden çok
// kart varsa ve hiçbirinin adı uymuyorsa yeni kart açılır. Dosyada ad yoksa ilk karttır.
function etkinMaddeKarti(dosyalar: Dosyalar, api: string | null): string | null {
  const kartlar = etkinMaddeleriOku(dosyalar.etkin_madde)
  const ayni = kartlar.find((k) => ayniAd(metin(k.alanListesi.find((a) => a.kimlik === 'api_adi')?.deger), api))
  return (ayni ?? (kartlar.length === 1 || api === null ? kartlar[0] : undefined))?.kimlik ?? null
}

function menseiKartlari(dosyalar: Dosyalar, etkinMadde: string | null): AktarimMenseiKarti[] {
  const satirlar = bagSatirlari(dosyalar, 'ureticiler')
  const butunKartlar = etkinMaddeleriOku(dosyalar.etkin_madde)
  const belgeler = (satir: string | null) => {
    const s = satir === null ? undefined : satirlar.get(satir)
    return { dmf: belge(s?.dmf), cep: belge(s?.cep), gelisTarihi: metin(s?.gelis_tarihi) }
  }
  const kartlar = (butunKartlar.find((k) => k.kimlik === etkinMadde)?.menseiListesi ?? []).map((m) => {
    const uretici = (m.dmf_satiri == null ? undefined : satirlar.get(m.dmf_satiri)?.ad) || m.uretici
    return { kimlik: m.kimlik, uretici, ...belgeler(kartinDmfSatiri(dosyalar, m)), lotlar: m.satirListesi.map((s) => lot(s, uretici)) }
  })
  const kartli = new Set(butunKartlar.flatMap((k) => k.menseiListesi.map((m) => kartinDmfSatiri(dosyalar, m))))
  const bagsizlar = [...satirlar].filter(([k, s]) => !kartli.has(k) && s.ad !== '').map(([k, s]) => ({ kimlik: BAGSIZ + k, uretici: s.ad, ...belgeler(k), lotlar: [] }))
  return [...kartlar, ...bagsizlar]
}

// Üreticisi boş DMF satırı bu adla kart olur. Dosyada üretici yine boşsa programdaki kart da modelde boş üreticilidir;
// böylece karşılaştırmada eşleşir ve ikinci kez açılmaz (DEN-166).
export const URETICI_BELIRTILMEMIS = 'Üretici belirtilmemiş'
function ureticisiBoslar(kartlar: AktarimMenseiKarti[], dosyadaki: readonly AktarimMenseiKarti[]): AktarimMenseiKarti[] {
  if (!dosyadaki.some((k) => k.uretici === null)) return kartlar
  return kartlar.map((k) => (ayniAd(k.uretici, URETICI_BELIRTILMEMIS) ? { ...k, uretici: null, lotlar: k.lotlar.map((l) => ({ ...l, uretici: null })) } : k))
}

// dosyadaki: dosyadan kurulan proje (etkin madde kartı ve boş üretici ona göre bulunur).
export function aktarimHedefi(veriler: Dosyalar, dosyadaki: Pick<AktarimProjesi, 'etkinMadde' | 'menseiKartlari'>): AktarimHedefi {
  const etkinMadde = etkinMaddeKarti(veriler, dosyadaki.etkinMadde.api)
  const alan = (bolum: string, ad: string): string | null => metin(bilgiAlaniDegeri(veriler[bolum === 'formulasyon' ? 'formulasyon' : 'genel'], bolum, ad))
  const tablo = (bolum: string, ad: string) =>
    (bilgiBolumleriniOku(veriler).find((b) => b.kimlik === bolum)?.tablolar.find((t) => t.kimlik === ad)?.satirlar ?? []).map((s) => ({ kimlik: s.kimlik, al: (k: string) => metin(s[k]) }))
  const emAlani = (ad: string): unknown => etkinMaddeleriOku(veriler.etkin_madde).find((k) => k.kimlik === etkinMadde)?.alanListesi.find((a) => a.kimlik === ad)?.deger
  const urunler = bagSatirlari(veriler, 'referans_urunler')
  const tedarik = tedarikOku(veriler.tedarik).satirlar
  const urunu = (s: TedarikSatiri) => (s.referans_urun == null ? undefined : urunler.get(s.referans_urun))
  const gorevler = siraliGorevler(veriler.gorevler)
  const hesaplar = gorevTarihHesaplari({ gorevler: Object.fromEntries(gorevler) })

  const mevcut: AktarimProjesi = {
    kaynakSayfa: 'Program',
    genel: {
      urunAdi: alan('genel', 'urun_adi'),
      projeKodu: alan('genel', 'proje_kodu'),
      doz: alan('genel', 'doz'),
      farmasotikForm: alan('genel', 'farmasotik_form'),
      baslangicTarihi: alan('genel', 'baslangic_tarihi'),
      hedefBitisTarihi: alan('genel', 'hedef_bitis_tarihi'),
      projeSorumlulari: KISI_ROLLERI.flatMap((rol) => sorumlular(alan('sorumlular', SORUMLU_ALANLARI[rol]), rol))
    },
    patentler: tablo('patent', 'patentler').map((s) => ({
      kimlik: s.kimlik,
      tur: s.al('patent_turu') as 'Hammadde' | 'Bitmiş ürün', // serbest yazılmış tür de olduğu gibi
      ad: s.al('patent_no'),
      talepTarihi: s.al('talep_tarihi'),
      cevapTarihi: s.al('cevaplanma_tarihi'),
      incelemeDurumu: s.al('inceleme_durumu'),
      incelemeListede: true
    })),
    menseiKartlari: ureticisiBoslar(menseiKartlari(veriler, etkinMadde), dosyadaki.menseiKartlari),
    kaynaklar: tablo('grls', 'alternatif_kaynaklar').map((s) => ({ kimlik: s.kimlik, apiUreticisi: s.al('api_ureticisi'), mensei: s.al('mensei'), ilgiliUrun: s.al('ilgili_urun'), kaynak: s.al('kaynak'), durum: s.al('durum_aciklama') })),
    siparisler: tedarik.filter((s) => s.kategori !== REFERANS_URUN).map((s) => siparis(s, s.malzeme ?? '', s.aciklama)),
    etkinMadde: { api: metin(emAlani('api_adi')), formu: metin(emAlani('api_formu')), bcs: metin(emAlani('bcs_sinifi')), hedefPsd: psd(emAlani('hedef_psd')) },
    referansUrunler: [
      ...tedarik.filter((s) => s.kategori === REFERANS_URUN).map((s) => siparis(s, urunu(s)?.ad || (s.malzeme ?? ''), urunu(s) === undefined ? s.aciklama : urunu(s)!.aciklama)),
      ...[...urunler]
        .filter(([k, u]) => u.ad !== '' && !tedarik.some((s) => s.referans_urun === k))
        .map(([k, u]) => ({ kimlik: BAGSIZ + k, kategori: 'Referans ürün', ad: u.ad, miktar: null, siparisTarihi: null, gelisTarihi: null, skt: null, durum: null, aciklama: metin(u.aciklama) }))
    ],
    formulasyon: { uretimYontemi: alan('formulasyon', 'uretim_yontemi'), uretimFormati: alan('formulasyon', 'uretim_formati'), projeDurumu: metin(durumAciklamasiOku(veriler.genel, 'formulasyon').guncel?.metin) },
    // Planlanan tarihler ekranda görünen halidir: süreden ya da öncülden hesaplanan tarih de doludur.
    gorevler: gorevler.map(([kimlik, g]) => ({
      kimlik,
      no: g.no,
      ad: g.ad,
      grup: g.grup,
      sorumlular: sorumlular(g.sorumlu, 'Analist'),
      planlananBaslangic: hesaplar[kimlik].planlananBaslangic,
      planlananSure: g.sure ?? null,
      planlananBitis: hesaplar[kimlik].planlananBitis,
      gerceklesenBaslangic: metin(g.gerceklesen_baslangic),
      gerceklesenBitis: metin(g.gerceklesen_bitis),
      durum: gorevDurumu(g) as AktarimGorevDurumu,
      yuzde: null,
      aciklama: metin(g.aciklama)
    })),
    notlar: [], // projede yazılı notlar yinelenmez; aktarimiUygula bakar
    etkinMaddeler: etkinMaddeleriOku(veriler.etkin_madde).map((k) => ({ kimlik: k.kimlik, ad: metin(k.alanListesi.find((a) => a.kimlik === 'api_adi')?.deger) ?? '' })), // F4-43: not, adı geçen karta yazılır
    uyarilar: [],
    sorular: []
  }
  return { veriler, etkinMadde, mevcut }
}
