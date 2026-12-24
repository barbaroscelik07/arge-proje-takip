import type { HamDeger, Sayfa } from './sayfa.js'

// Timeline dosyasının ham okunuşu. Değerler olduğu gibi döner: boş sayılanlar (0 tarih, #REF!, yer tutucu)
// yorumlanmaz; bu, sonraki adımlarda (F3-06 ... F3-09) yapılır.
export interface HamBolum {
  baslik: string
  // Bölüme ait satırlar; her satır A'dan H'ye kadar ham değerler (sondaki boşluklar kırpılır).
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
}

export interface HamTimeline {
  // "Ürün Bilgisi" sayfasının bölümleri (başlık satırına göre), sırasıyla.
  bolumler: HamBolum[]
  // Süreç Takibi sayfasındaki görev satırları (No sütunu sayı olan satırlar), sırasıyla.
  gorevler: HamGorev[]
}

const BOS = (v: HamDeger) => v === null || (typeof v === 'string' && v.trim() === '')

function satirKirp(sayfa: Sayfa, satir: number): HamDeger[] {
  const cikti: HamDeger[] = []
  for (let c = 1; c <= 8; c++) cikti.push(sayfa.deger(satir, c))
  while (cikti.length > 0 && BOS(cikti[cikti.length - 1]!)) cikti.pop()
  return cikti
}

// Not: A sütunundaki büyük harfli üretici adları da başlık gibi görünür; her biri kendi satırlarını (ör. lot satırları) taşıyan
// küçük bir bölüm olarak gelir. Hangi satırın ne olduğu F3-07'de yorumlanır.
// Bölüm başlığı: A sütununda büyük harfli metin (ör. "GENEL PROJE BİLGİLERİ"). Başlık satırında aynı
// satırın sağında sütun başlıkları da olabilir (ör. patent tablosu); o durumda bu başlıklar bölümün ilk satırı olur.
// Sayfanın 1. satırındaki köşeli parantezli yer tutucu ve tek harfli kısaltmalar (ör. "DMF") başlık sayılmaz.
function bolumBasligi(sayfa: Sayfa, satir: number): string | null {
  const a = sayfa.deger(satir, 1)
  if (typeof a !== 'string') return null
  const metin = a.trim()
  if (metin.startsWith('[') || metin.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü]/g, '').length < 4) return null
  if (metin !== metin.toLocaleUpperCase('tr-TR')) return null
  for (let c = 2; c <= 8; c++) {
    const v = sayfa.deger(satir, c)
    if (typeof v === 'number' || v instanceof Date) return null
  }
  return metin
}

export function okuUrunBilgisi(sayfa: Sayfa): HamBolum[] {
  const bolumler: HamBolum[] = []
  let aktif: HamBolum | null = null
  let sonBaslikSatiri = -10
  for (let r = 2; r <= sayfa.satirSayisi; r++) {
    const baslik = bolumBasligi(sayfa, r)
    // Birleşik hücrede başlık iki satıra yayılır (ör. A11:A12); hemen alttaki aynı başlık yeni bölüm değildir.
    if (baslik !== null && aktif !== null && aktif.baslik === baslik && r - sonBaslikSatiri <= 1) {
      sonBaslikSatiri = r
      continue
    }
    if (baslik !== null) {
      sonBaslikSatiri = r
      aktif = { baslik, satirlar: [] }
      bolumler.push(aktif)
      const ayniSatir = satirKirp(sayfa, r)
      if (ayniSatir.length > 1) aktif.satirlar.push(ayniSatir)
      continue
    }
    const satir = satirKirp(sayfa, r)
    if (aktif !== null && satir.length > 0) aktif.satirlar.push(satir)
  }
  return bolumler
}

// Süreç Takibi satırı: No sütunu sayı olan satırlar; başlık satırı ve boş satırlar atlanır.
export function okuSurecTakibi(sayfa: Sayfa): HamGorev[] {
  const gorevler: HamGorev[] = []
  for (let r = 5; r <= sayfa.satirSayisi; r++) {
    const no = sayfa.deger(r, 1)
    if (typeof no !== 'number') continue
    gorevler.push({
      no,
      ad: sayfa.deger(r, 2),
      sorumlu: sayfa.deger(r, 3),
      planlananBaslangic: sayfa.deger(r, 4),
      planlananSure: sayfa.deger(r, 5),
      planlananBitis: sayfa.deger(r, 6),
      gerceklesenBaslangic: sayfa.deger(r, 7),
      gerceklesenBitis: sayfa.deger(r, 8),
      gerceklesenSure: sayfa.deger(r, 9),
      sapma: sayfa.deger(r, 10),
      yuzde: sayfa.deger(r, 11),
      yuzdeBicimli: (sayfa.bicim(r, 11) ?? '').includes('%'),
      durum: sayfa.deger(r, 12),
      aciklama: sayfa.deger(r, 13)
    })
  }
  return gorevler
}

// Timeline dosyasının iki sayfasını bulur: görev tablosu "Süreç Adı" başlığını taşıyan sayfadır,
// öteki sayfa ürün bilgisidir. Sayfa adına bakılmaz.
export function okuTimeline(sayfalar: Sayfa[]): HamTimeline {
  const surecSayfasi = sayfalar.find((s) => String(s.deger(4, 2) ?? '').trim() === 'Süreç Adı')
  const urunSayfasi = sayfalar.find((s) => s !== surecSayfasi)
  if (!surecSayfasi || !urunSayfasi) throw new Error('Timeline düzeni tanınmadı')
  return {
    bolumler: okuUrunBilgisi(urunSayfasi),
    gorevler: okuSurecTakibi(surecSayfasi)
  }
}
