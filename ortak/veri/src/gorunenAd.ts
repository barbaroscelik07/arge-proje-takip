import { bagSatirlari } from './baglar'
import { SIRA_LISTELERI, SUTUN_HUCRELERI } from './birlestirme'
import { COP_BOLUMU, copBilgisiMi } from './copKutusu'
import type { ProjeBilgiBolumu, ProjeBilgiTablosu } from './bilgiBolumleri'
import { BILGI_DOSYALARI } from './bilgiBolumleri'
import { doluMu } from './bilgiDuzenleme'
import { bagliDosya, KALDIRILMIS_DOKUMAN } from './dokumanlar'
import { ETKIN_MADDE_METINLERI, LOT_SUTUNLARI, TEDARIK_SUTUNLARI, tedarikKategorileri } from './siparis'

// F2-25a: Bir alanın kayıttaki yerinden (dosya ve yol) kullanıcının ekranda gördüğü ad ve değer yazısı (TASARIM.md
// "Çakışma sorusunun etiketleri" 5). Çakışma penceresi ve Geçmiş sekmesi aynı işlevi kullanır. Tanınmayan bir yer için
// bile iç yol ya da teknik kod yazılmaz.

type Nesne = Record<string, unknown>
// 'Proje': projenin bütünüyle ilgili değişiklik (çöp kutusu, F3-23); kartta sekmesi yoktur.
export type KartSekmesi = 'Proje' | 'Bilgiler' | 'Etkin Madde' | 'Görevler' | 'Tedarik' | 'Dokümanlar'

// Bir dosyanın kayıtlarında adı geçen öteki dosyalar: Tedarik → referans ürünler, Etkin Madde → DMF / CEP üreticileri,
// Dokümanlar → görevler, bölüm sırası (genel) → Bilgiler bölümlerinin adları, Bilgiler dosyaları → bağlı dokümanlar (F3-29).
export const BAGLI_DOSYALAR: Readonly<Record<string, readonly string[]>> = {
  ...Object.fromEntries(BILGI_DOSYALARI.map((d) => [d, ['dokumanlar']])),
  tedarik: ['referans'],
  etkin_madde: ['dmf_cep'],
  dokumanlar: ['gorevler'],
  genel: [...BILGI_DOSYALARI.filter((d) => d !== 'genel'), 'dokumanlar']
}

export interface GorunenAlan {
  sekme: KartSekmesi
  bolum: string | null // sekmenin içindeki yer: Bilgiler bölümü, etkin madde ya da üretici
  satir: string | null // tablo satırının ya da görevin adı
  alan: string
  yazi: (deger: unknown) => string // alanın değerinin yazısı; boş değer ''
  // Alan bir kaydın kendisiyse (satır, alan, kart, görev, bölüm) dolu değerleri: ad ve yazı.
  parcalar?: (kayit: unknown) => { ad: string; yazi: string }[]
}

export const ADSIZ_SATIR = 'adsız satır'
export const GOREV_ALANLARI: Readonly<Record<string, string>> = {
  no: 'Görev no',
  ad: 'Görev adı',
  durum: 'Durum',
  sorumlu: 'Sorumlu',
  planlanan_baslangic: 'Planlanan başlangıç',
  sure: 'Süre',
  planlanan_bitis: 'Planlanan bitiş',
  gerceklesen_baslangic: 'Gerçekleşen başlangıç',
  gerceklesen_bitis: 'Gerçekleşen bitiş',
  oncul: 'Öncül görev',
  aciklama: 'Açıklama'
}
const BELGE_PARCALARI: Readonly<Record<string, string>> = { durum: 'Var / Yok', belge_no: 'Belge no', versiyon: 'Versiyon' }
const MIKTAR_PARCALARI: Readonly<Record<string, string>> = { siparis: 'Sipariş miktarı', gelen: 'Gelen miktar' }
const SIRA_ADLARI: Readonly<Record<string, string>> = {
  satirSirasi: 'Satır sırası',
  alanSirasi: 'Alan sırası',
  tabloSirasi: 'Tablo sırası',
  sutunSirasi: 'Sütun sırası',
  etkinMaddeSirasi: 'Etkin madde sırası',
  menseiSirasi: 'Menşei sırası',
  kategoriSirasi: 'Kategori sırası',
  grupSirasi: 'Grup sırası',
  gorevSirasi: 'Görev sırası',
  bolumSirasi: 'Bölüm sırası'
}

const nesneMi = (v: unknown): v is Nesne => typeof v === 'object' && v !== null && !Array.isArray(v)
const nesne = (v: unknown): Nesne => (nesneMi(v) ? v : {})
const metin = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')
const oku = (veri: unknown, yol: readonly string[]): unknown => yol.reduce<unknown>((x, k) => (nesneMi(x) && Object.hasOwn(x, k) ? x[k] : undefined), veri)

// ---- Değer yazıları ----

const tarihYazisi = (v: string): string => v.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$3.$2.$1').replace(/^(\d{4})-(\d{2})$/, '$2.$1')
function zamanYazisi(v: unknown): string {
  const t = new Date(String(v))
  const iki = (n: number): string => String(n).padStart(2, '0')
  return Number.isNaN(t.getTime()) ? '' : `${iki(t.getDate())}.${iki(t.getMonth() + 1)}.${t.getFullYear()} ${iki(t.getHours())}:${iki(t.getMinutes())}`
}

// Bir değerin yazısı; bileşik değerler (sayı + birim, sipariş durumu, belge, miktar, hedef PSD, açıklama) tek yazıdır.
export function degerYazisi(v: unknown): string {
  if (v === undefined || v === null) return ''
  if (typeof v === 'string') return v
  if (typeof v === 'number') return v.toLocaleString('tr-TR', { useGrouping: false, maximumFractionDigits: 20 })
  if (typeof v === 'boolean') return v ? 'Evet' : 'Hayır'
  if (Array.isArray(v)) return v.map(degerYazisi).join('\n')
  const x = nesne(v)
  const dolu = (anahtarlar: string[], ara: string): string => anahtarlar.map((k) => degerYazisi(x[k])).filter((m) => m !== '').join(ara)
  if ('sayi' in x) return x.sayi === null ? '' : dolu(['sayi', 'birim'], ' ')
  if ('metin' in x && 'tarih' in x) return `${degerYazisi(x.metin) || '(boş)'}\nSon güncelleme: ${zamanYazisi(x.tarih)}` // açıklama kutusu
  if ('metin' in x) return degerYazisi(x.metin)
  if ('durum' in x && 'belge_no' in x) return x.durum === 'Var' ? dolu(['durum', 'belge_no', 'versiyon'], ' · ') : degerYazisi(x.durum)
  if ('siparis' in x || 'gelen' in x) return doluMu(x) ? `${degerYazisi(x.siparis) || '—'} / ${degerYazisi(x.gelen) || '—'}` : ''
  if ('d10' in x) return doluMu(x) ? ['d10', 'd50', 'd90'].map((k) => degerYazisi(x[k]) || '—').join(' · ') : ''
  return Object.values(x).map(degerYazisi).filter((m) => m !== '').join(' · ')
}

function dosyaYazisi(v: unknown, dokumanlar: unknown): string {
  const b = bagliDosya(v, dokumanlar)
  if (b === null) return degerYazisi(v)
  if (b.tur === 'internet') return b.ad === '' ? b.adres : `${b.ad} (${b.adres})`
  return b.tur === 'dosya' ? b.ad : KALDIRILMIS_DOKUMAN
}

const tariheGore = (tur: unknown) => (tur === 'tarih' || tur === 'ay' ? (v: unknown): string => tarihYazisi(metin(v)) : degerYazisi)

// ---- Alanın yeri ----

type Parcalar = NonNullable<GorunenAlan['parcalar']>
const doluParcalar = (liste: { ad: string; yazi: string }[]): { ad: string; yazi: string }[] => liste.filter((p) => p.yazi !== '')
const adet = (n: number, ad: string): { ad: string; yazi: string } => ({ ad, yazi: n === 0 ? '' : String(n) })
// Kaydın kendisi (satır, kart, görev): yazısı "ad: değer" satırlarıdır; kayıt yoksa silinmiştir.
const kayitAlani = (alan: string, parcalar: Parcalar): Pick<GorunenAlan, 'alan' | 'yazi' | 'parcalar'> => ({
  alan,
  parcalar,
  yazi: (v) => (v === undefined || v === null ? '(silindi)' : parcalar(v).map((p) => `${p.ad}: ${p.yazi.replace(/\n/g, ', ')}`).join('\n'))
})

// dosya: değişen veri dosyası (ör. "tedarik"). veriler: projenin dosyalarının verisi (bağlı adlar için ötekiler de
// verilebilir). yedek: aynı dosyanın, artık veride bulunmayan kayıtların (ör. bir tarafta silinen satır) okunacağı hali.
export function gorunenAlan(dosya: string, yol: readonly string[], veriler: Nesne, yedek?: unknown): GorunenAlan {
  const bul = (y: readonly string[]): unknown => oku(veriler[dosya], y) ?? oku(yedek, y)
  const son = yol.at(-1) ?? ''
  const yer = (y: readonly string[]): GorunenAlan => gorunenAlan(dosya, y, veriler, yedek)
  // Sıra listesi: değer, kayıtların adlarıdır.
  const sira = (): Pick<GorunenAlan, 'alan' | 'yazi'> => {
    const kayitlar = SIRA_LISTELERI[son]
    const ad = (k: string): string => {
      if (kayitlar === null) return metin(nesne(bul(['bilgiBolumleri', k])).ad) || bolumAdi(veriler, k) || 'Bölüm'
      const kayitYolu = [...yol.slice(0, -1), kayitlar, k]
      if (kayitlar === 'tablolar' || kayitlar === 'sutunlar') return metin(nesne(bul(kayitYolu)).ad) || (kayitlar === 'tablolar' ? 'Tablo' : 'Sütun') // F3-28
      const g = yer(kayitYolu)
      return g.satir ?? (g.alan in KAYIT_ADLARI ? (g.bolum ?? g.alan) : g.alan)
    }
    return { alan: SIRA_ADLARI[son], yazi: (v) => (Array.isArray(v) ? v.map((k) => ad(String(k))).join('\n') : '') }
  }
  const siraMi = Object.hasOwn(SIRA_ADLARI, son)
  if (dosya === COP_BOLUMU) return { sekme: 'Proje', bolum: null, satir: null, alan: 'Çöp kutusu', yazi: (v) => (copBilgisiMi(v) ? (v.copte ? 'Çöp kutusuna taşındı' : 'Geri yüklendi') : '') }
  if (dosya === 'gorevler') return gorevAlani(yol, bul, siraMi ? sira : undefined)
  if (dosya === 'dokumanlar') return dokumanAlani(yol, bul, veriler)
  if (dosya === 'tedarik') return tedarikAlani(yol, bul, veriler, siraMi ? sira : undefined)
  if (dosya === 'etkin_madde') return etkinMaddeAlani(yol, bul, veriler, siraMi ? sira : undefined)
  // F3-28: silinen sütunun adı ve satırların ona göre adı yedekten okunur; ikisinde de olan kayıtta verideki geçerlidir.
  const ikisi = (y: readonly string[]): Nesne => ({ ...nesne(oku(yedek, y)), ...nesne(oku(veriler[dosya], y)) })
  return bilgiAlani(yol, bul, ikisi, veriler, siraMi ? sira : undefined)
}

const KAYIT_ADLARI: Readonly<Record<string, true>> = { 'Etkin madde': true, Menşei: true }
type Sira = (() => Pick<GorunenAlan, 'alan' | 'yazi'>) | undefined
type Bul = (yol: readonly string[]) => unknown
const BILINMEYEN = { alan: 'Diğer bilgi', yazi: degerYazisi }

function bolumAdi(veriler: Nesne, kimlik: string): string {
  return Object.values(veriler).map((v) => metin(nesne(oku(v, ['bilgiBolumleri', kimlik])).ad)).find((ad) => ad !== '') ?? ''
}

function gorevAlani(yol: readonly string[], bul: Bul, sira: Sira): GorunenAlan {
  const ortak = { sekme: 'Görevler' as const, bolum: null, satir: null }
  if (sira) return { ...ortak, ...sira() }
  const [liste, kimlik, alan] = yol
  const gorevAdi = (k: string): string => {
    const g = nesne(bul(['gorevler', k]))
    return [degerYazisi(g.no), metin(g.ad)].filter((m) => m !== '').join(' ') || ADSIZ_SATIR
  }
  if (liste === 'gruplar') return { ...ortak, satir: metin(nesne(bul(['gruplar', kimlik])).ad) || null, alan: 'Grup', yazi: (v) => degerYazisi(nesneMi(v) ? v.ad : v) }
  if (liste !== 'gorevler' || kimlik === undefined) return { ...ortak, ...BILINMEYEN }
  const satir = gorevAdi(kimlik)
  const yaz = (a: string) => (v: unknown): string => {
    if (a === 'oncul') return typeof v === 'string' ? gorevAdi(v) : ''
    if (a === 'sure') return typeof v === 'number' ? `${v} gün` : ''
    return typeof v === 'string' && /_(baslangic|bitis)$/.test(a) ? tarihYazisi(v) : degerYazisi(v)
  }
  if (alan === undefined) return { ...ortak, satir, ...kayitAlani('Görev', (g) => doluParcalar(Object.entries(GOREV_ALANLARI).map(([a, ad]) => ({ ad, yazi: yaz(a)(nesne(g)[a]) })))) }
  return { ...ortak, satir, alan: GOREV_ALANLARI[alan] ?? BILINMEYEN.alan, yazi: yaz(alan) }
}

const DOKUMAN_ALANLARI: Readonly<Record<string, string>> = { ad: 'Doküman', saklama: 'Saklama', yol: 'Bağlantı', gorev: 'Görev', eklenme_tarihi: 'Eklenme tarihi', aciklama: 'Açıklama' }

function dokumanAlani(yol: readonly string[], bul: Bul, veriler: Nesne): GorunenAlan {
  const ortak = { sekme: 'Dokümanlar' as const, bolum: null }
  const [liste, kimlik, alan] = yol
  if (liste !== 'dokumanlar' || kimlik === undefined) return { ...ortak, satir: null, ...BILINMEYEN }
  const satir = metin(nesne(bul(['dokumanlar', kimlik])).ad) || ADSIZ_SATIR
  if (alan === undefined) return { ...ortak, satir, ...kayitAlani('Doküman', (d) => doluParcalar([{ ad: 'Doküman', yazi: metin(nesne(d).ad) }])) }
  const gorevAdi = (k: unknown): string => {
    if (typeof k !== 'string') return 'Proje geneli'
    const g = nesne(oku(veriler.gorevler, ['gorevler', k]))
    return [degerYazisi(g.no), metin(g.ad)].filter((m) => m !== '').join(' ') || 'Silinmiş görev'
  }
  return { ...ortak, satir, alan: DOKUMAN_ALANLARI[alan] ?? BILINMEYEN.alan, yazi: alan === 'gorev' ? gorevAdi : alan === 'eklenme_tarihi' ? zamanYazisi : degerYazisi }
}

const sutunBul = (sutunlar: readonly { kimlik: string; ad: string; tur: string }[], k: string) => sutunlar.find((s) => s.kimlik === k)

function tedarikAlani(yol: readonly string[], bul: Bul, veriler: Nesne, sira: Sira): GorunenAlan {
  const ortak = { sekme: 'Tedarik' as const, bolum: null, satir: null }
  if (sira) return { ...ortak, ...sira() }
  const [liste, kimlik, alan] = yol
  if (liste === 'kategoriler') return { ...ortak, alan: 'Kategori', yazi: (v) => degerYazisi(nesneMi(v) ? v.ad : v) }
  if (liste !== 'satirlar' || kimlik === undefined) return { ...ortak, ...BILINMEYEN }
  const urunler = bagSatirlari(veriler, 'referans_urunler')
  const s = nesne(bul(['satirlar', kimlik]))
  const satir = urunler.get(String(s.referans_urun))?.ad || metin(s.malzeme) || ADSIZ_SATIR
  const kategoriAdi = (v: unknown): string =>
    tedarikKategorileri({ kategoriler: bul(['kategoriler']), kategoriSirasi: bul(['kategoriSirasi']) }).find((k) => k.kimlik === v)?.ad ?? (v == null ? '' : 'Silinmiş kategori')
  const yaz = (a: string): ((v: unknown) => string) => {
    if (a === 'kategori') return kategoriAdi
    if (a === 'referans_urun') return (v) => (v == null ? '' : urunler.get(String(v))?.ad || 'Silinmiş ürün')
    return tariheGore(sutunBul(TEDARIK_SUTUNLARI, a)?.tur)
  }
  if (alan === undefined) return { ...ortak, satir, ...kayitAlani('Satır', (x) => doluParcalar(TEDARIK_SUTUNLARI.map(({ kimlik: a, ad }) => ({ ad, yazi: yaz(a)(nesne(x)[a]) })))) }
  return { ...ortak, satir, alan: alan === 'referans_urun' ? 'Referans ürün bağı' : (sutunBul(TEDARIK_SUTUNLARI, alan)?.ad ?? BILINMEYEN.alan), yazi: yaz(alan) }
}

function etkinMaddeAlani(yol: readonly string[], bul: Bul, veriler: Nesne, sira: Sira): GorunenAlan {
  const sekme = 'Etkin Madde' as const
  const [liste, em, altListe, k, alan, kimlik, sutun, parca] = yol
  const kart = liste === 'etkinMaddeler' && em !== undefined ? nesne(bul(['etkinMaddeler', em])) : null
  const emAdi = metin(oku(kart, ['alanlar', 'api_adi', 'deger'])) || 'adsız etkin madde'
  const alanlar = (x: unknown): { ad: string; yazi: string }[] => Object.values(nesne(nesne(x).alanlar)).map((a) => ({ ad: metin(nesne(a).ad), yazi: degerYazisi(nesne(a).deger) }))
  const ureticiler = bagSatirlari(veriler, 'ureticiler')
  const mensei = altListe === 'menseiler' && k !== undefined ? nesne(bul(['etkinMaddeler', em, 'menseiler', k])) : null
  const ureticiAdi = (m: Nesne): string => ureticiler.get(String(m.dmf_satiri))?.ad || metin(m.uretici)
  const ortak = { sekme, bolum: mensei !== null ? ureticiAdi(mensei) || 'adsız menşei' : kart !== null ? emAdi : null, satir: null }
  if (sira) return { ...ortak, ...sira() }
  if (kart === null) return { ...ortak, ...BILINMEYEN }
  if (altListe === undefined) return { ...ortak, ...kayitAlani('Etkin madde', (x) => doluParcalar([...alanlar(x), ...ETKIN_MADDE_METINLERI.map(({ kimlik: a, ad }) => ({ ad, yazi: degerYazisi(nesne(x)[a]) })), adet(Object.keys(nesne(nesne(x).menseiler)).length, 'Menşei')])) }
  if (altListe === 'alanlar' && k !== undefined) {
    const ad = metin(nesne(bul(['etkinMaddeler', em, 'alanlar', k])).ad) || BILINMEYEN.alan
    return { ...ortak, alan: kimlik === undefined ? ad : `${ad} · ${kimlik.toUpperCase()}`, yazi: (v) => degerYazisi(alan === undefined ? nesne(v).deger : v) }
  }
  const uzunMetin = ETKIN_MADDE_METINLERI.find((x) => x.kimlik === altListe) // F4-30
  if (uzunMetin !== undefined) return { ...ortak, alan: uzunMetin.ad, yazi: degerYazisi }
  if (mensei === null) return { ...ortak, ...BILINMEYEN }
  if (alan === undefined) {
    return { ...ortak, ...kayitAlani('Menşei', (x) => doluParcalar([{ ad: 'Üretici', yazi: ureticiAdi(nesne(x)) }, { ad: 'Ülke', yazi: metin(nesne(x).ulke) }, adet(Object.keys(nesne(nesne(x).satirlar)).length, 'Sipariş / lot')])) }
  }
  if (alan === 'dmf_satiri') return { ...ortak, alan: 'DMF / CEP bağı', yazi: (v) => (v == null ? '' : ureticiler.get(String(v))?.ad || 'Silinmiş üretici') }
  if (alan === 'uretici' || alan === 'ulke') return { ...ortak, alan: alan === 'uretici' ? 'Üretici' : 'Ülke', yazi: degerYazisi }
  if (alan !== 'satirlar' || kimlik === undefined) return { ...ortak, ...BILINMEYEN }
  const satir = metin(nesne(bul(yol.slice(0, 6))).lot) || ADSIZ_SATIR
  const yaz = (a: string): ((v: unknown) => string) => tariheGore(sutunBul(LOT_SUTUNLARI, a)?.tur)
  if (sutun === undefined) return { ...ortak, satir, ...kayitAlani('Sipariş / lot', (x) => doluParcalar(LOT_SUTUNLARI.map(({ kimlik: a, ad }) => ({ ad, yazi: yaz(a)(nesne(x)[a]) })))) }
  const s = sutunBul(LOT_SUTUNLARI, sutun)
  return { ...ortak, satir, alan: (parca !== undefined && MIKTAR_PARCALARI[parca]) || s?.ad || BILINMEYEN.alan, yazi: yaz(sutun) }
}

function bilgiAlani(yol: readonly string[], bul: Bul, ikisi: (yol: readonly string[]) => Nesne, veriler: Nesne, sira: Sira): GorunenAlan {
  const turle = (tur: unknown) => (tur === 'dosya' ? (v: unknown): string => dosyaYazisi(v, veriler.dokumanlar) : tariheGore(tur)) // F3-29
  const sekme = 'Bilgiler' as const
  const [liste, b, altListe, k, alan, kimlik, sutun, parca] = yol
  const bolumYolu = ['bilgiBolumleri', b]
  const bolum = liste === 'bilgiBolumleri' && b !== undefined ? (nesne(bul(bolumYolu)) as Partial<ProjeBilgiBolumu>) : null
  const ortak = { sekme, bolum: bolum === null ? null : metin(bolum.ad) || 'Adsız bölüm', satir: null }
  if (sira) {
    // F3-28: bölümde birden çok tablo olabilir; kullanıcının tablosunun ve sütunların sırasında tablonun adı da yazar.
    const t = altListe === 'tablolar' && k !== undefined ? nesne(bul([...bolumYolu, 'tablolar', k])) : {}
    return { ...ortak, satir: (t.sablondan === false || alan === 'sutunSirasi') && metin(t.ad) !== '' ? metin(t.ad) : null, ...sira() }
  }
  if (bolum === null) return { ...ortak, ...BILINMEYEN }
  const alanYazisi = (a: unknown) => (v: unknown): string => turle(nesne(a).tur)(v)
  if (altListe === undefined) {
    return {
      ...ortak,
      ...kayitAlani('Bölüm', (x) => {
        const { alanlar, tablolar } = nesne(x) as Partial<ProjeBilgiBolumu>
        return doluParcalar([...Object.values(nesne(alanlar)).map((a) => ({ ad: metin(nesne(a).ad), yazi: alanYazisi(a)(nesne(a).deger) })), adet(Object.values(nesne(tablolar)).reduce<number>((t, x2) => t + Object.keys(nesne(nesne(x2).satirlar)).length, 0), 'Satır')])
      })
    }
  }
  if (altListe === 'ad') return { ...ortak, alan: 'Bölüm adı', yazi: degerYazisi }
  if (altListe === 'alanlar' && k !== undefined) {
    const a = nesne(bul([...bolumYolu, 'alanlar', k]))
    const ad = metin(a.ad) || BILINMEYEN.alan
    if (alan === undefined) return { ...ortak, ...kayitAlani(ad, (x) => doluParcalar([{ ad: 'Alan adı', yazi: metin(nesne(x).ad) }, { ad: 'Değer', yazi: alanYazisi(x)(nesne(x).deger) }])) }
    const ek = { ad: 'Alan adı', secenekler: 'Seçenekler', birimler: 'Birimler', gecmis: 'Önceki açıklamalar' }[alan]
    return { ...ortak, satir: ek === undefined ? null : ad, alan: ek ?? ad, yazi: alanYazisi(a) }
  }
  if (altListe === 'tablolar' && k !== undefined) {
    const tabloYolu = [...bolumYolu, 'tablolar', k]
    const t = nesne(bul(tabloYolu)) as Partial<ProjeBilgiTablosu>
    const tabloAdi = metin(t.ad) || null
    // Sütunlar sırasıyla; silinmiş olanlar sonda.
    const siraliSutunlar = (x: Partial<ProjeBilgiTablosu>, kayitlar: Nesne): { kimlik: string; ad: string; tur: string }[] => {
      const liste = (Array.isArray(x.sutunSirasi) ? x.sutunSirasi : []).filter((s) => nesneMi(kayitlar[s]))
      return [...liste, ...Object.keys(kayitlar).filter((s) => !liste.includes(s))].flatMap((s) => (nesneMi(kayitlar[s]) ? [{ kimlik: s, ad: metin(nesne(kayitlar[s]).ad), tur: String(nesne(kayitlar[s]).tur) }] : []))
    }
    const hucreler = (sutunlar: readonly { kimlik: string; ad: string; tur: string }[], satir: unknown) => doluParcalar(sutunlar.map((s) => ({ ad: s.ad, yazi: turle(s.tur)(nesne(satir)[s.kimlik]) })))
    if (alan === undefined) {
      return {
        ...ortak,
        ...kayitAlani('Tablo', (x) => {
          const tablo = nesne(x) as Partial<ProjeBilgiTablosu>
          const satirSirasi = Array.isArray(tablo.satirSirasi) ? tablo.satirSirasi : []
          const satirlar = satirSirasi.map((r) => hucreler(siraliSutunlar(tablo, nesne(tablo.sutunlar)), nesne(tablo.satirlar)[r]).map((h) => h.yazi.replace(/\n/g, ', ')).join(' · '))
          return doluParcalar([{ ad: 'Tablo adı', yazi: metin(tablo.ad) }, ...satirlar.map((yazi, i) => ({ ad: `${i + 1}. satır`, yazi }))])
        })
      }
    }
    if (alan === 'ad') return { ...ortak, satir: tabloAdi, alan: 'Tablo adı', yazi: degerYazisi }
    const sutunlar = siraliSutunlar(t, ikisi([...tabloYolu, 'sutunlar']))
    const satirAdi = (r: string): string => {
      const ilk = sutunlar[0]
      return (ilk === undefined ? '' : turle(ilk.tur)(ikisi([...tabloYolu, 'satirlar', r])[ilk.kimlik]).split('\n')[0].trim()) || ADSIZ_SATIR
    }
    if (alan === 'sutunlar' && kimlik !== undefined) {
      const s = sutunBul(sutunlar, kimlik)
      if (sutun === undefined) {
        // Sütunun kaydı, birleştirmede ve geçmişte hücreleriyle gelir (SUTUN_HUCRELERI).
        const sira = Array.isArray(t.satirSirasi) ? t.satirSirasi : []
        const parcalar: Parcalar = (x) => {
          const degerler = nesne(nesne(x)[SUTUN_HUCRELERI])
          const satirlar = [...sira.filter((r) => Object.hasOwn(degerler, r)), ...Object.keys(degerler).filter((r) => !sira.includes(r))]
          return doluParcalar([{ ad: 'Sütun adı', yazi: metin(nesne(x).ad) }, ...satirlar.map((r) => ({ ad: satirAdi(r), yazi: turle(nesne(x).tur)(degerler[r]) }))])
        }
        return { ...ortak, satir: tabloAdi, ...kayitAlani('Sütun', parcalar) }
      }
      const ek = { secenekler: 'Seçenekler', birimler: 'Birimler' }[sutun]
      return { ...ortak, satir: tabloAdi, alan: ek === undefined ? 'Sütun adı' : `${s?.ad ?? BILINMEYEN.alan} · ${ek}`, yazi: degerYazisi }
    }
    if (alan === 'satirlar' && kimlik !== undefined) {
      const satir = satirAdi(kimlik)
      if (sutun === undefined) return { ...ortak, satir, ...kayitAlani('Satır', (x) => hucreler(sutunlar, x)) }
      const s = sutunBul(sutunlar, sutun)
      const ad = s?.ad ?? BILINMEYEN.alan
      return { ...ortak, satir, alan: parca !== undefined && BELGE_PARCALARI[parca] ? `${ad} · ${BELGE_PARCALARI[parca]}` : ad, yazi: turle(s?.tur) }
    }
  }
  return { ...ortak, ...BILINMEYEN }
}

// Çakışma penceresindeki tam ad: "<bölüm ya da sekme> · <satır> · <alan>".
export const gorunenAd = (g: GorunenAlan): string =>
  [...(g.sekme === 'Bilgiler' ? [g.bolum ?? g.sekme] : [g.sekme, g.bolum]), g.satir, g.alan].filter((x) => x !== null).join(' · ')
