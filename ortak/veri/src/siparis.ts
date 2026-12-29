import { randomBytes } from 'node:crypto'

// F2-15: Etkin Madde ve Tedarik sekmelerinin veri yapıları (TASARIM.md "Proje kartı sekmeleri"; görünüm tasarım
// sayfasındaki "Proje kartı · Etkin Madde / Tedarik (A4)" ekranları).
// - etkin_madde bölümü: etkin madde (kart alanları) → menşei (üretici, ülke) → sipariş/lot satırı. Etkin madde
//   siparişleri ve lotları yalnızca burada girilir.
// - tedarik bölümü: etkin madde dışındaki sipariş satırları ve kategoriler (tasarımdaki yedi kategori; yeni kategori
//   eklenebilir).
// Bilgiler bölümlerindeki gibi (F2-12) kayıtlar kimliklerine göre nesne olarak tutulur, sıraları ayrı listelerdedir.
// İşlevler girdiyi değiştirmez; yeni veriyi döndürür. Diske yazma çağıranın işidir (kayitYazVeyaBeklet).

// ---- Ortak değer türleri ----

export interface Miktar {
  sayi: number
  birim: string // ör. kg, g, mg, kutu, adet, L
}

// Sipariş durumu: listedeki dört durum ya da serbest metin. "elle": kullanıcı seçti ya da yazdı (F2-16'daki kural elle
// girilen durumu ezmez); false: kendiliğinden gelen durum.
export const SIPARIS_DURUMLARI = ['Sipariş edilecek', 'Sipariş edildi', 'Temin edildi', 'İptal'] as const
export interface SiparisDurumu {
  metin: string
  elle: boolean
}
// F2-37: Miktar birimleri (TASARIM.md "Bilgiler tabloları, Etkin Madde ve Tedarik ayrıntıları" 4). Başka birim de
// yazılabilir; yalnızca büyük/küçük harf farkı varsa listedeki yazılış kullanılır ("KG" → "kg").
export const MIKTAR_BIRIMLERI = ['kg', 'g', 'mg', 'L', 'mL', 'adet', 'kutu', 'şişe', 'flakon'] as const
export function birimYaz(birim: string): string {
  const b = birim.trim()
  const kucuk = (m: string): string => m.toLocaleLowerCase('tr')
  return MIKTAR_BIRIMLERI.find((x) => kucuk(x) === kucuk(b)) ?? b
}

// F2-37: BCS sınıfı seçenekleri (aynı bölüm 3); serbest de yazılabilir.
export const BCS_SINIFLARI = ['Sınıf I', 'Sınıf II', 'Sınıf III', 'Sınıf IV'] as const

export const ILK_SIPARIS_DURUMU: SiparisDurumu = { metin: 'Sipariş edilecek', elle: false }

// Sütun ve alan türleri: metin; tarih (gün); ay (SKT: ay ve yıl); sayi; miktar (sayı ve birim); siparis_gelen_miktar
// (Etkin Madde: tek sütunda sipariş ve gelen miktar); siparis_durumu; kategori (Tedarik kategorisinin kimliği);
// hedef_psd (etkin madde kartı: D10 / D50 / D90 hedefleri, serbest metin, ör. "≤ 5").
export type SiparisSutunTuru = 'metin' | 'tarih' | 'ay' | 'sayi' | 'miktar' | 'siparis_gelen_miktar' | 'siparis_durumu' | 'kategori'
export type EtkinMaddeAlanTuru = 'metin' | 'hedef_psd'

export interface SiparisSutunu<T extends string = SiparisSutunTuru> {
  kimlik: string
  ad: string
  tur: T
}

const sutun = (kimlik: string, ad: string, tur: SiparisSutunTuru = 'metin'): SiparisSutunu => ({ kimlik, ad, tur })

// ---- Etkin madde ----

// Etkin madde kartının alanları (TASARIM: API adı, API formu, BCS sınıfı, hedef PSD). Karta alan eklenebilir
// (tasarım ekranında "alan ekle"); eklenen alan sablondan: false olur. Alan ekleme işlevi ekran adımındadır (F2-37).
export const ETKIN_MADDE_ALANLARI: SiparisSutunu<EtkinMaddeAlanTuru>[] = [
  { kimlik: 'api_adi', ad: 'API adı', tur: 'metin' },
  { kimlik: 'api_formu', ad: 'API formu (tuz / hidrat / polimorf)', tur: 'metin' },
  { kimlik: 'bcs_sinifi', ad: 'BCS sınıfı', tur: 'metin' },
  { kimlik: 'hedef_psd', ad: 'Hedef PSD · D10 / D50 / D90', tur: 'hedef_psd' }
]

// Sipariş/lot satırının sütunları (TASARIM: Lot, Durum, Sipariş / gelen miktar, Sipariş tarihi, Tahmini geliş,
// Geliş tarihi, SKT, D10, D50, D90, Kalite değerlendirmesi). PSD değerleri µm.
export const LOT_SUTUNLARI: SiparisSutunu[] = [
  sutun('lot', 'Lot'),
  sutun('durum', 'Durum', 'siparis_durumu'),
  sutun('miktar', 'Sipariş / gelen miktar', 'siparis_gelen_miktar'),
  sutun('siparis_tarihi', 'Sipariş tarihi', 'tarih'),
  sutun('tahmini_gelis', 'Tahmini geliş', 'tarih'),
  sutun('gelis_tarihi', 'Geliş tarihi', 'tarih'),
  sutun('skt', 'SKT', 'ay'),
  sutun('d10', 'D10', 'sayi'),
  sutun('d50', 'D50', 'sayi'),
  sutun('d90', 'D90', 'sayi'),
  sutun('kalite_degerlendirmesi', 'Kalite değerlendirmesi')
]

export interface HedefPsd {
  d10: string | null
  d50: string | null
  d90: string | null
}

export interface EtkinMaddeAlani {
  ad: string
  tur: EtkinMaddeAlanTuru
  sablondan: boolean
  deger: unknown // boş: null
}

export interface LotSatiri {
  lot: string | null
  durum: SiparisDurumu
  miktar: { siparis: Miktar | null; gelen: Miktar | null }
  siparis_tarihi: string | null
  tahmini_gelis: string | null
  gelis_tarihi: string | null
  skt: string | null
  d10: number | null
  d50: number | null
  d90: number | null
  kalite_degerlendirmesi: string | null
}

export interface Mensei {
  uretici: string // bağlıyken son bilinen ad; ekranda bağlı satırdaki ad görünür
  ulke: string | null
  dmf_satiri?: string | null // F2-36: bağlı olduğu DMF / CEP satırının kimliği (BT-026)
  satirSirasi: string[]
  satirlar: Record<string, LotSatiri>
}

// F4-30: Etkin madde kartının iki uzun metni (TASARIM.md "Etkin madde kartı: API etiketi ve iki uzun alan"). Boş metnin kaydı yoktur ya da
// null'dır. "alanlar"da değil, kartın kendisinde dururlar: 0.2.x sürümleri "alanlar"daki tanımadığı alanı tek satırlık kutuda
// gösterir ve satır sonlarını silebilirdi; buradakini göstermez, ama aynı dosyaya yazarken korur.
export const ETKIN_MADDE_METINLERI = [
  { kimlik: 'aciklama', ad: 'Açıklama' },
  { kimlik: 'farmakope_analitik_metot', ad: 'Farmakope ve analitik metot' }
] as const
export type EtkinMaddeMetni = (typeof ETKIN_MADDE_METINLERI)[number]['kimlik']

export interface EtkinMadde extends Partial<Record<EtkinMaddeMetni, string | null>> {
  alanSirasi: string[]
  alanlar: Record<string, EtkinMaddeAlani>
  menseiSirasi: string[]
  menseiler: Record<string, Mensei>
}

export interface EtkinMaddeVerisi {
  etkinMaddeSirasi: string[]
  etkinMaddeler: Record<string, EtkinMadde>
}

// ---- Tedarik ----

// Tasarımdaki kategoriler (TASARIM: yardımcı madde, referans ürün, referans standart (working standart dahil), kolon,
// reaktif, impürite, diğer). Kullanıcının eklediği kategoriler projenin tedarik verisinde tutulur.
export const VARSAYILAN_TEDARIK_KATEGORILERI: { kimlik: string; ad: string }[] = [
  { kimlik: 'yardimci_madde', ad: 'Yardımcı madde' },
  { kimlik: 'referans_urun', ad: 'Referans ürün' },
  { kimlik: 'referans_standart', ad: 'Referans standart' },
  { kimlik: 'kolon', ad: 'Kolon' },
  { kimlik: 'reaktif', ad: 'Reaktif' },
  { kimlik: 'impurite', ad: 'İmpürite' },
  { kimlik: 'diger', ad: 'Diğer' }
]

// Tedarik satırının sütunları (TASARIM: Kategori, Malzeme / madde, Sipariş miktarı, Gelen miktar, Sipariş tarihi,
// Tahmini geliş, Geliş tarihi, Lot, SKT, Durum, Açıklama).
export const TEDARIK_SUTUNLARI: SiparisSutunu[] = [
  sutun('kategori', 'Kategori', 'kategori'),
  sutun('malzeme', 'Malzeme / madde'),
  sutun('siparis_miktari', 'Sipariş miktarı', 'miktar'),
  sutun('gelen_miktar', 'Gelen miktar', 'miktar'),
  sutun('siparis_tarihi', 'Sipariş tarihi', 'tarih'),
  sutun('tahmini_gelis', 'Tahmini geliş', 'tarih'),
  sutun('gelis_tarihi', 'Geliş tarihi', 'tarih'),
  sutun('lot', 'Lot'),
  sutun('skt', 'SKT', 'ay'),
  sutun('durum', 'Durum', 'siparis_durumu'),
  sutun('aciklama', 'Açıklama')
]

export interface TedarikSatiri {
  malzeme: string | null
  kategori: string | null // kategori kimliği; yeni satırda boştur (BT-039)
  siparis_miktari: Miktar | null
  gelen_miktar: Miktar | null
  siparis_tarihi: string | null
  tahmini_gelis: string | null
  gelis_tarihi: string | null
  lot: string | null
  skt: string | null
  durum: SiparisDurumu
  aciklama: string | null
  referans_urun?: string | null // F2-36: bağlı olduğu referans ürün satırının kimliği (BT-026)
}

export interface TedarikVerisi {
  kategoriSirasi: string[] // yalnızca eklenen kategoriler; tasarımdakiler her zaman önce gelir
  kategoriler: Record<string, { ad: string }>
  satirSirasi: string[]
  satirlar: Record<string, TedarikSatiri>
}

// ---- Yardımcılar ----

const nesne = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const dizi = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])

// Sıra listesindekiler önce, listede olmayanlar sonra (kimliğe göre) gelir; nesnede olmayan kimlik atlanır.
function sirala<T>(sira: unknown, kayitlar: Record<string, T>): [string, T][] {
  const s = dizi(sira).filter((k, i, a) => k in kayitlar && a.indexOf(k) === i)
  const kalan = Object.keys(kayitlar)
    .filter((k) => !s.includes(k))
    .sort()
  return [...s, ...kalan].map((k) => [k, kayitlar[k]])
}

function yeniKimlik(dolu: Record<string, unknown>): string {
  for (;;) {
    const k = randomBytes(4).toString('hex')
    if (!(k in dolu)) return k
  }
}

// Satır değerlerini sütun listesine göre denetler; listede olmayan sütun hata verir.
function sutunlariDenetle(degerler: Record<string, unknown>, sutunlar: SiparisSutunu[]): void {
  const bilinen = new Set(sutunlar.map((s) => s.kimlik))
  for (const k of Object.keys(degerler)) if (!bilinen.has(k)) throw new Error(`Bilinmeyen sütun: ${k}`)
}

// ---- Sipariş durumu kuralı (F2-16; Etkin Madde ve Tedarik için tek işlev) ----
// TASARIM.md "Sipariş durumu": Sipariş tarihi girilince durum kendiliğinden "Sipariş edildi", geliş tarihi girilince
// "Temin edildi" olur. Kullanıcı durumu elle değiştirebilir; elle seçilen ya da yazılan durum kendiliğinden ezilmez.
// Kendiliğinden gelen durum (elle: false) her değişiklikte tarihlerden yeniden bulunur: geliş tarihi varsa "Temin
// edildi", yoksa sipariş tarihi varsa "Sipariş edildi", ikisi de yoksa "Sipariş edilecek". Durum boş bırakılırsa elle
// girilmiş durum kalkar ve durum yeniden tarihlerden bulunur.

export interface SiparisTarihleri {
  durum: SiparisDurumu
  siparis_tarihi: string | null
  gelis_tarihi: string | null
}

const dolu = (v: unknown): boolean => typeof v === 'string' && v.trim() !== ''

function kendiligindenDurum(s: Pick<SiparisTarihleri, 'siparis_tarihi' | 'gelis_tarihi'>): SiparisDurumu {
  if (dolu(s.gelis_tarihi)) return { metin: 'Temin edildi', elle: false }
  if (dolu(s.siparis_tarihi)) return { metin: 'Sipariş edildi', elle: false }
  return { ...ILK_SIPARIS_DURUMU }
}

// Satıra değişiklikleri uygular ve durumu kurala göre belirler. "durum" metin olarak verilirse elle girilmiş sayılır
// (listedeki dört durumdan biri ya da serbest metin); null ya da boş metin elle girilmiş durumu kaldırır. Girdiyi
// değiştirmez.
export function siparisDurumuKurali<T extends SiparisTarihleri>(satir: T, degisiklikler: Partial<Omit<T, 'durum'>> & { durum?: string | null } = {}): T {
  const { durum, ...oteki } = degisiklikler
  const yeni = { ...structuredClone(satir), ...structuredClone(oteki) } as T
  if (durum !== undefined) yeni.durum = dolu(durum) ? { metin: (durum as string).trim(), elle: true } : kendiligindenDurum(yeni)
  else if (satir.durum?.elle !== true) yeni.durum = kendiligindenDurum(yeni)
  return yeni
}

// ---- Etkin madde işlevleri ----

export function bosEtkinMaddeVerisi(): EtkinMaddeVerisi {
  return { etkinMaddeSirasi: [], etkinMaddeler: {} }
}

// Bölüm verisini işlenebilir hale getirir: boş ya da eksik veri ({}; yeni projede böyledir) boş etkin madde verisidir.
export function etkinMaddeVerisi(veri: unknown): EtkinMaddeVerisi {
  const v = nesne(veri)
  return { etkinMaddeSirasi: dizi(v.etkinMaddeSirasi), etkinMaddeler: structuredClone(nesne(v.etkinMaddeler)) as Record<string, EtkinMadde> }
}

export function etkinMaddeEkle(veri: unknown, degerler: Partial<Record<string, unknown>> = {}): { veri: EtkinMaddeVerisi; kimlik: string } {
  const bilinen = new Set(ETKIN_MADDE_ALANLARI.map((a) => a.kimlik))
  for (const k of Object.keys(degerler)) if (!bilinen.has(k)) throw new Error(`Bilinmeyen alan: ${k}`)
  const v = etkinMaddeVerisi(veri)
  const kimlik = yeniKimlik(v.etkinMaddeler)
  v.etkinMaddeler[kimlik] = {
    alanSirasi: ETKIN_MADDE_ALANLARI.map((a) => a.kimlik),
    alanlar: Object.fromEntries(ETKIN_MADDE_ALANLARI.map((a) => [a.kimlik, { ad: a.ad, tur: a.tur, sablondan: true, deger: degerler[a.kimlik] ?? null }])),
    menseiSirasi: [],
    menseiler: {}
  }
  v.etkinMaddeSirasi.push(kimlik)
  return { veri: v, kimlik }
}

export function menseiEkle(veri: unknown, etkinMadde: string, mensei: { uretici: string; ulke?: string | null }): { veri: EtkinMaddeVerisi; kimlik: string } {
  const v = etkinMaddeVerisi(veri)
  const em = v.etkinMaddeler[etkinMadde]
  if (em === undefined) throw new Error('Etkin madde bulunamadı')
  const kimlik = yeniKimlik(em.menseiler)
  em.menseiler[kimlik] = { uretici: mensei.uretici, ulke: mensei.ulke ?? null, satirSirasi: [], satirlar: {} }
  em.menseiSirasi.push(kimlik)
  return { veri: v, kimlik }
}

export const bosLotSatiri = (): LotSatiri => ({
  lot: null,
  durum: { ...ILK_SIPARIS_DURUMU },
  miktar: { siparis: null, gelen: null },
  siparis_tarihi: null,
  tahmini_gelis: null,
  gelis_tarihi: null,
  skt: null,
  d10: null,
  d50: null,
  d90: null,
  kalite_degerlendirmesi: null
})

// Sipariş verilince menşeiye satır açılır (malzeme gelince aynı satıra lot, geliş tarihi, SKT ve PSD yazılır).
// "durum" bir metin olarak verilirse elle girilmiş sayılır.
export function lotSatiriEkle(
  veri: unknown,
  etkinMadde: string,
  mensei: string,
  degerler: Partial<Omit<LotSatiri, 'durum'>> & { durum?: string } = {}
): { veri: EtkinMaddeVerisi; kimlik: string } {
  sutunlariDenetle(degerler, LOT_SUTUNLARI)
  const v = etkinMaddeVerisi(veri)
  const m = v.etkinMaddeler[etkinMadde]?.menseiler[mensei]
  if (m === undefined) throw new Error('Menşei bulunamadı')
  const kimlik = yeniKimlik(m.satirlar)
  m.satirlar[kimlik] = siparisDurumuKurali(bosLotSatiri(), { ...degerler, ...(degerler.miktar ? { miktar: { siparis: degerler.miktar.siparis ?? null, gelen: degerler.miktar.gelen ?? null } } : {}) })
  m.satirSirasi.push(kimlik)
  return { veri: v, kimlik }
}

// Sipariş/lot satırını değiştirir (sipariş durumu kuralıyla). "miktar" verilirse sipariş ve gelen miktardan verilen
// kısım değişir.
export function lotSatiriniDegistir(
  veri: unknown,
  etkinMadde: string,
  mensei: string,
  satir: string,
  degisiklikler: Partial<Omit<LotSatiri, 'durum' | 'miktar'>> & { durum?: string | null; miktar?: Partial<LotSatiri['miktar']> }
): EtkinMaddeVerisi {
  sutunlariDenetle(degisiklikler, LOT_SUTUNLARI)
  const v = etkinMaddeVerisi(veri)
  const m = v.etkinMaddeler[etkinMadde]?.menseiler[mensei]
  const eski = m?.satirlar[satir]
  if (m === undefined || eski === undefined) throw new Error('Satır bulunamadı')
  const { miktar, ...oteki } = degisiklikler
  m.satirlar[satir] = siparisDurumuKurali(eski, { ...oteki, ...(miktar ? { miktar: { ...eski.miktar, ...miktar } } : {}) })
  return v
}

// Miktarların birim birim toplamı (birimler dönüştürülmez: "kg" ile "g" ayrı toplanır). Birimler büyük/küçük harf ve
// boşluk farkı gözetmeden eşleşir; görünen birim ilk karşılaşılan yazılıştır. Boş miktar atlanır.
export function miktarlariTopla(miktarlar: (Miktar | null | undefined)[]): Miktar[] {
  const toplam = new Map<string, Miktar>()
  for (const m of miktarlar) {
    if (m == null || typeof m.sayi !== 'number' || !Number.isFinite(m.sayi)) continue
    const birim = String(m.birim ?? '').trim()
    const anahtar = birim.toLocaleLowerCase('tr')
    const t = toplam.get(anahtar)
    if (t === undefined) toplam.set(anahtar, { sayi: m.sayi, birim })
    else t.sayi = Math.round((t.sayi + m.sayi) * 1e9) / 1e9
  }
  return [...toplam.values()]
}

// Menşei kartının toplam gelen miktarı: satırların gelen miktarlarından hesaplanır, saklanmaz.
// Birimler satırların sırasıyla yazılır.
export function menseiToplamGelen(mensei: Pick<Mensei, 'satirlar'> & Partial<Pick<Mensei, 'satirSirasi'>>): Miktar[] {
  return miktarlariTopla(sirala(mensei.satirSirasi, nesne(mensei.satirlar) as Record<string, LotSatiri>).map(([, s]) => s?.miktar?.gelen))
}

export interface MenseiGorunumu extends Mensei {
  kimlik: string
  satirListesi: (LotSatiri & { kimlik: string })[]
  toplamGelen: Miktar[]
}

export interface EtkinMaddeGorunumu extends EtkinMadde {
  kimlik: string
  alanListesi: (EtkinMaddeAlani & { kimlik: string })[]
  menseiListesi: MenseiGorunumu[]
}

// Etkin Madde sekmesinin sıralı görünümü (etkin maddeler, alanları, menşeileri ve satırları sırasıyla; her menşeinin
// toplam gelen miktarıyla).
export function etkinMaddeleriOku(veri: unknown): EtkinMaddeGorunumu[] {
  const v = etkinMaddeVerisi(veri)
  return sirala(v.etkinMaddeSirasi, v.etkinMaddeler).map(([kimlik, em]) => {
    const alanlar = nesne(em.alanlar) as Record<string, EtkinMaddeAlani>
    const menseiler = nesne(em.menseiler) as Record<string, Mensei>
    return {
      ...em,
      kimlik,
      alanListesi: sirala(em.alanSirasi, alanlar).map(([k, a]) => ({ ...a, kimlik: k })),
      menseiListesi: sirala(em.menseiSirasi, menseiler).map(([mk, m]) => {
        const satirlar = nesne(m.satirlar) as Record<string, LotSatiri>
        return { ...m, kimlik: mk, satirListesi: sirala(m.satirSirasi, satirlar).map(([sk, s]) => ({ ...s, kimlik: sk })), toplamGelen: menseiToplamGelen(m) }
      })
    }
  })
}

// ---- Tedarik işlevleri ----

export function bosTedarikVerisi(): TedarikVerisi {
  return { kategoriSirasi: [], kategoriler: {}, satirSirasi: [], satirlar: {} }
}

export function tedarikVerisi(veri: unknown): TedarikVerisi {
  const v = nesne(veri)
  return {
    kategoriSirasi: dizi(v.kategoriSirasi),
    kategoriler: structuredClone(nesne(v.kategoriler)) as Record<string, { ad: string }>,
    satirSirasi: dizi(v.satirSirasi),
    satirlar: structuredClone(nesne(v.satirlar)) as Record<string, TedarikSatiri>
  }
}

// Kategoriler: önce tasarımdakiler, sonra projede eklenenler (eklendikleri sırayla).
export function tedarikKategorileri(veri: unknown): { kimlik: string; ad: string; sablondan: boolean }[] {
  const v = tedarikVerisi(veri)
  return [
    ...VARSAYILAN_TEDARIK_KATEGORILERI.map((k) => ({ ...k, sablondan: true })),
    ...sirala(v.kategoriSirasi, v.kategoriler)
      .filter(([, k]) => typeof k?.ad === 'string')
      .map(([kimlik, k]) => ({ kimlik, ad: k.ad, sablondan: false }))
  ]
}

const adAnahtari = (ad: string): string => ad.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr')

// Yeni kategori ekler. Ad boşsa ya da aynı adda kategori varsa (büyük/küçük harf ve boşluk farkı gözetilmez) hata verir.
export function tedarikKategorisiEkle(veri: unknown, ad: string): { veri: TedarikVerisi; kimlik: string } {
  const temiz = ad.trim().replace(/\s+/g, ' ')
  if (temiz === '') throw new Error('Kategori adı boş')
  if (tedarikKategorileri(veri).some((k) => adAnahtari(k.ad) === adAnahtari(temiz))) throw new Error('Bu kategori zaten var')
  const v = tedarikVerisi(veri)
  const kimlik = yeniKimlik({ ...v.kategoriler, ...Object.fromEntries(VARSAYILAN_TEDARIK_KATEGORILERI.map((k) => [k.kimlik, k])) })
  v.kategoriler[kimlik] = { ad: temiz }
  v.kategoriSirasi.push(kimlik)
  return { veri: v, kimlik }
}

export const bosTedarikSatiri = (): TedarikSatiri => ({
  malzeme: null,
  kategori: null,
  siparis_miktari: null,
  gelen_miktar: null,
  siparis_tarihi: null,
  tahmini_gelis: null,
  gelis_tarihi: null,
  lot: null,
  skt: null,
  durum: { ...ILK_SIPARIS_DURUMU },
  aciklama: null
})

// Tedarik satırı ekler. Kategori boş olabilir; verilirse kategorilerden biri olmalıdır. "durum" bir metin olarak verilirse elle
// girilmiş sayılır.
export function tedarikSatiriEkle(
  veri: unknown,
  degerler: Partial<Omit<TedarikSatiri, 'durum'>> & { durum?: string }
): { veri: TedarikVerisi; kimlik: string } {
  sutunlariDenetle(degerler, TEDARIK_SUTUNLARI)
  if (degerler.kategori != null && !tedarikKategorileri(veri).some((k) => k.kimlik === degerler.kategori)) throw new Error('Kategori bulunamadı')
  const v = tedarikVerisi(veri)
  const kimlik = yeniKimlik(v.satirlar)
  v.satirlar[kimlik] = siparisDurumuKurali(bosTedarikSatiri(), degerler)
  v.satirSirasi.push(kimlik)
  return { veri: v, kimlik }
}

// Tedarik satırını değiştirir (sipariş durumu kuralıyla). Kategori değişiyorsa kategorilerden biri olmalıdır.
export function tedarikSatiriniDegistir(veri: unknown, satir: string, degisiklikler: Partial<Omit<TedarikSatiri, 'durum'>> & { durum?: string | null }): TedarikVerisi {
  sutunlariDenetle(degisiklikler, TEDARIK_SUTUNLARI)
  if (degisiklikler.kategori != null && !tedarikKategorileri(veri).some((k) => k.kimlik === degisiklikler.kategori)) throw new Error('Kategori bulunamadı')
  const v = tedarikVerisi(veri)
  const eski = v.satirlar[satir]
  if (eski === undefined) throw new Error('Satır bulunamadı')
  v.satirlar[satir] = siparisDurumuKurali(eski, degisiklikler)
  return v
}

// Tedarik sekmesinin sıralı görünümü: kategoriler ve satırlar (satırda kategorinin adıyla).
export function tedarikOku(veri: unknown): { kategoriler: { kimlik: string; ad: string; sablondan: boolean }[]; satirlar: (TedarikSatiri & { kimlik: string; kategoriAdi: string | null })[] } {
  const v = tedarikVerisi(veri)
  const kategoriler = tedarikKategorileri(veri)
  return {
    kategoriler,
    satirlar: sirala(v.satirSirasi, v.satirlar).map(([kimlik, s]) => ({ ...s, kimlik, kategoriAdi: kategoriler.find((k) => k.kimlik === s.kategori)?.ad ?? null }))
  }
}
