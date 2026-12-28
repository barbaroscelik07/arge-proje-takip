import type { HamDeger, Sayfa } from './sayfa.js'
import { tarihOku } from './yardimci.js'

// Timeline dosyasının ham okunuşu. Değerler olduğu gibi döner: boş sayılanlar (0 tarih, #REF!, yer tutucu)
// yorumlanmaz; bu, sonraki adımlarda (F3-06 ... F3-09) yapılır.
export interface HamBolum {
  baslik: string
  // Bölüme ait satırlar; her satır A'dan sayfanın son sütununa kadar ham değerler (sondaki boşluklar kırpılır).
  satirlar: HamDeger[][]
}

export interface HamGorev {
  no: HamDeger
  ad: HamDeger
  sorumlu: HamDeger
  planlananBaslangic: HamDeger
  planlananSure: HamDeger
  planlananBitis: HamDeger
  gerceklesenBaslangic: HamDeger
  gerceklesenBitis: HamDeger
  gerceklesenSure: HamDeger
  sapma: HamDeger
  yuzde: HamDeger
  // Yüzde hücresi yüzde biçimindeyse true (kesir kuralı için).
  yuzdeBicimli: boolean
  durum: HamDeger
  aciklama: HamDeger
  // Elle yazılmış (formül olmayan) süre, sapma ve durum ile bilinmeyen sütunlar: programda yerleri yok, notlara gider.
  yeriOlmayan?: YeriOlmayanHucre[]
}

export interface YeriOlmayanHucre {
  baslik: string
  deger: HamDeger
}

export interface HamTimeline {
  // "Ürün Bilgisi" sayfasının bölümleri (başlık satırına göre), sırasıyla.
  bolumler: HamBolum[]
  // Süreç Takibi sayfasındaki görev satırları (No ya da Süreç Adı dolu satırlar), sırasıyla.
  gorevler: HamGorev[]
  // Ürün Bilgisi sayfasının ilk hücresi (form başlığı) ve ilk bölümden önceki öteki satırlar.
  formBasligi: HamDeger
  basSatirlari: HamDeger[][]
  // Süreç Takibi sayfasının üst satırındaki Hedef Bitiş Tarihi (formül sonucu da olsa okunur).
  hedefBitis: HamDeger
  // Süreç Takibi'nde formun sabit yazıları ve hesapları dışında kalan dolu hücreler.
  yeriOlmayan: YeriOlmayanHucre[]
}

const BOS = (v: HamDeger) => v === null || (typeof v === 'string' && v.trim() === '')

function satirKirp(sayfa: Sayfa, satir: number): HamDeger[] {
  const cikti: HamDeger[] = []
  for (let c = 1; c <= sayfa.sutunSayisi; c++) cikti.push(sayfa.deger(satir, c))
  while (cikti.length > 0 && BOS(cikti[cikti.length - 1]!)) cikti.pop()
  return cikti
}

// Formun kendi bölüm başlıkları.
const FORM_BASLIGI = /(BİLGİLERİ|ARAŞTIRMASI|SİPARİŞLERİ)$|^GENEL NOTLAR( \/ AÇIKLAMALAR)?$/
export const formBasligiMi = (baslik: string): boolean => FORM_BASLIGI.test(baslik)

// Bölüm başlığı: A sütununda büyük harfli metin (ör. "GENEL PROJE BİLGİLERİ"). Başlık satırında aynı
// satırın sağında sütun başlıkları da olabilir (ör. patent tablosu); o durumda bu başlıklar bölümün ilk satırı olur.
// Köşeli parantezli yer tutucu ve kısaltmalar (ör. "DMF") başlık sayılmaz. Malzeme listesinin içinde büyük harfle
// yazılmış malzeme ve üretici adları, genel notlarda büyük harfli cümleler başlık değildir; oralarda yalnızca formun
// kendi başlıkları bölüm açar.
function bolumBasligi(sayfa: Sayfa, satir: number, aktif: HamBolum | null): string | null {
  const a = sayfa.deger(satir, 1)
  if (typeof a !== 'string') return null
  const metin = a.trim()
  if (metin.startsWith('[') || metin.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, '').length < 4) return null
  if (metin !== metin.toLocaleUpperCase('tr-TR')) return null
  if (aktif && /SİPARİŞLERİ$|^GENEL NOTLAR/.test(aktif.baslik) && !formBasligiMi(metin)) return null
  for (let c = 2; c <= sayfa.sutunSayisi; c++) {
    const v = sayfa.deger(satir, c)
    if (typeof v === 'number' || v instanceof Date) return null
  }
  return metin
}

export function okuUrunBilgisi(sayfa: Sayfa): HamBolum[] {
  return urunBilgisiniBol(sayfa).bolumler
}

function urunBilgisiniBol(sayfa: Sayfa): { bolumler: HamBolum[]; basSatirlari: HamDeger[][] } {
  const bolumler: HamBolum[] = []
  const basSatirlari: HamDeger[][] = []
  let aktif: HamBolum | null = null
  for (let r = 1; r <= sayfa.satirSayisi; r++) {
    const satir = satirKirp(sayfa, r)
    if (r === 1) satir[0] = null // form başlığı ayrı okunur
    const baslik: string | null = r === 1 ? null : bolumBasligi(sayfa, r, aktif)
    if (baslik !== null) {
      aktif = { baslik, satirlar: [] }
      bolumler.push(aktif)
      if (satir.length > 1) aktif.satirlar.push(satir)
    } else if (satir.some((v) => !BOS(v))) (aktif?.satirlar ?? basSatirlari).push(satir)
  }
  return { bolumler, basSatirlari }
}

const ILK_GOREV_SATIRI = 5

// Tarih, süre ve yüzde hücresi: formülün yazı sonucu yalnızca tarih ya da sayıysa (ör. ürün bilgisindeki yazıyla yazılmış
// tarih) bilgidir; ötekiler ("U.Y.", hata yazısı) dosyanın kendi hesabıdır, boş sayılır (BT-066). Elle yazılan değer olduğu gibi kalır.
function hesapHucresi(sayfa: Sayfa, r: number, c: number): HamDeger {
  const v = sayfa.deger(r, c)
  return typeof v === 'string' && sayfa.formulMu(r, c) && tarihOku(v) === null && !/^%?\s*\d/.test(v.trim()) ? null : v
}
// Program bu sütunları kendisi hesaplar: formül sonucu bilgi sayılmaz, elle yazılmışsa notlara gider.
const HESAPLANAN_SUTUNLAR: ReadonlyArray<[number, string]> = [[9, 'Gerçekleşen süre (gün)'], [10, 'Sapma (gün)'], [12, 'Durum']]
const SON_SUTUN = 13
// Süreç Takibi formunun üst satırlarındaki sabit yazılar (başlık, etiketler, renk açıklaması, sütun adları).
const SABIT_YAZILAR = new Set([
  'SÜREÇ TAKİBİ – ZAMAN ÇİZELGESİ (GANTT)', 'Proje Başlangıç Tarihi', 'Hedef Bitiş Tarihi', 'Genel Tamamlanma %', 'Bugün', 'Planlanan', 'Gerçekleşen',
  'No', 'Süreç Adı', 'Sorumlu', 'Planlanan Başlangıç', 'Planlanan Süre (gün)', 'Planlanan Bitiş', 'Gerçekleşen Başlangıç', 'Gerçekleşen Bitiş',
  'Gerçekleşen Süre (gün)', 'Sapma (gün)', 'Tamamlanma %', 'Durum', 'Açıklama / Not'
])
const sabitYaziMi = (v: HamDeger) => typeof v === 'string' && (SABIT_YAZILAR.has(v.replace(/\s+/g, ' ').trim()) || v.startsWith('Not: Planlanan tarihler varsayılan olarak'))

// Süreç Takibi satırı: No ya da Süreç Adı dolu satırlar. Numarasız satır da görevdir (şablonda olmayan görev).
export function okuSurecTakibi(sayfa: Sayfa): HamGorev[] {
  const gorevler: HamGorev[] = []
  for (let r = ILK_GOREV_SATIRI; r <= sayfa.satirSayisi; r++) {
    if (!gorevSatiriMi(sayfa, r)) continue
    const yeriOlmayan: YeriOlmayanHucre[] = []
    for (const [c, baslik] of HESAPLANAN_SUTUNLAR) {
      if (!BOS(sayfa.deger(r, c)) && !sayfa.formulMu(r, c)) yeriOlmayan.push({ baslik, deger: sayfa.deger(r, c) })
    }
    for (let c = SON_SUTUN + 1; c <= sayfa.sutunSayisi; c++) {
      if (!BOS(sayfa.deger(r, c)) && !sayfa.formulMu(r, c)) yeriOlmayan.push({ baslik: `${c}. sütun`, deger: sayfa.deger(r, c) })
    }
    gorevler.push({
      no: sayfa.deger(r, 1),
      ad: sayfa.deger(r, 2),
      sorumlu: sayfa.deger(r, 3),
      planlananBaslangic: hesapHucresi(sayfa, r, 4),
      planlananSure: hesapHucresi(sayfa, r, 5),
      planlananBitis: hesapHucresi(sayfa, r, 6),
      gerceklesenBaslangic: hesapHucresi(sayfa, r, 7),
      gerceklesenBitis: hesapHucresi(sayfa, r, 8),
      gerceklesenSure: sayfa.deger(r, 9),
      sapma: sayfa.deger(r, 10),
      yuzde: hesapHucresi(sayfa, r, 11),
      yuzdeBicimli: (sayfa.bicim(r, 11) ?? '').includes('%'),
      durum: sayfa.deger(r, 12),
      aciklama: sayfa.deger(r, 13),
      yeriOlmayan
    })
  }
  return gorevler
}

const gorevSatiriMi = (sayfa: Sayfa, r: number) => typeof sayfa.deger(r, 1) === 'number' || !BOS(sayfa.deger(r, 2))

// Süreç Takibi'nin görev satırı olmayan hücreleri: hedef bitiş ve formun sabit yazıları dışında kalanlar.
function surecinGerisi(sayfa: Sayfa): { hedefBitis: HamDeger; yeriOlmayan: YeriOlmayanHucre[] } {
  let hedefBitis: HamDeger = null
  const yeriOlmayan: YeriOlmayanHucre[] = []
  for (let r = 1; r <= sayfa.satirSayisi; r++) {
    if (r >= ILK_GOREV_SATIRI && gorevSatiriMi(sayfa, r)) continue
    let etiket = ''
    for (let c = 1; c <= sayfa.sutunSayisi; c++) {
      const v = sayfa.deger(r, c)
      if (BOS(v)) continue
      if (r < ILK_GOREV_SATIRI && sabitYaziMi(v)) { etiket = String(v).replace(/\s+/g, ' ').trim(); continue }
      if (r < ILK_GOREV_SATIRI && etiket === 'Hedef Bitiş Tarihi') { hedefBitis = hesapHucresi(sayfa, r, c); etiket = ''; continue }
      if (!sayfa.formulMu(r, c)) yeriOlmayan.push({ baslik: etiket || `${r}. satır`, deger: v })
    }
  }
  return { hedefBitis, yeriOlmayan }
}

// F4-04b: "Süre Referansı" sayfası (süre önerileri) proje bilgisi değildir; atlanır, not üretmez.
const atlananSayfaMi = (s: Sayfa): boolean => s.ad.trim().replace(/\s+/g, ' ').toLocaleLowerCase('tr-TR') === 'süre referansı'

// Timeline dosyasının iki sayfasını bulur: görev tablosu "Süreç Adı" başlığını taşıyan sayfadır,
// öteki sayfa ürün bilgisidir. Sayfa adına bakılmaz.
export function okuTimeline(butunSayfalar: Sayfa[]): HamTimeline {
  const sayfalar = butunSayfalar.filter((s) => !atlananSayfaMi(s))
  const surecSayfasi = sayfalar.find((s) => String(s.deger(4, 2) ?? '').trim() === 'Süreç Adı')
  const urunSayfasi = sayfalar.find((s) => s !== surecSayfasi)
  if (!surecSayfasi || !urunSayfasi) throw new Error('Timeline düzeni tanınmadı')
  const geri = surecinGerisi(surecSayfasi)
  // İki sayfanın dışındaki sayfalar tanınmaz; dolu hücreleri kaybolmasın diye notlara gider.
  for (const s of sayfalar) {
    if (s === surecSayfasi || s === urunSayfasi) continue
    for (let r = 1; r <= s.satirSayisi; r++) for (let c = 1; c <= s.sutunSayisi; c++) if (!BOS(s.deger(r, c))) geri.yeriOlmayan.push({ baslik: `${s.ad} · ${r}. satır`, deger: s.deger(r, c) })
  }
  return { ...urunBilgisiniBol(urunSayfasi), formBasligi: urunSayfasi.deger(1, 1), gorevler: okuSurecTakibi(surecSayfasi), ...geri }
}

// Form başlığındaki ürün adı ("<ad> – ÜRÜN / PROJE BİLGİ FORMU"); yer tutucuysa null.
export function formBasligindanAd(v: HamDeger): string | null {
  if (typeof v !== 'string') return null
  const ad = v.replace(/\s*[–-]\s*ÜRÜN \/ PROJE BİLGİ FORMU\s*$/u, '').trim()
  return ad === '' || /^\[.*\]$/.test(ad) || ad === 'ÜRÜN / PROJE BİLGİ FORMU' ? null : ad
}
