import type { HamDeger } from './sayfa.js'
import type { HamBolum } from './timeline.js'
import type { AktarimLot, AktarimSiparis, AktarimSorusu, AktarimUyarisi } from './model.js'
import { metinOku, tarihOku, bolumBul, tabloBasligi, tabloVeriSatirlari, hucre } from './yardimci.js'

// Tedarik kategorisi addan önerilir (TASARIM "Excel alanlarının yeri"). Anlaşılmazsa null.
export function kategoriOner(ad: string): string | null {
  const a = ad.toLocaleLowerCase('tr-TR')
  if (/impürite|impurity/.test(a)) return 'İmpürite'
  if (/\bws\b|\bcrs\b|\brs\b|standart/.test(a)) return 'Referans standart'
  if (/c18|kolon|column|\bµm\b/.test(a) || /\d\s*mm/.test(a)) return 'Kolon'
  return null
}

// Sipariş durumu: geliş tarihi varsa Temin edildi; yalnızca sipariş tarihi varsa Sipariş edildi; ikisi de yoksa boş.
export function siparisDurumu(siparisTarihi: string | null, gelisTarihi: string | null): AktarimSiparis['durum'] {
  if (gelisTarihi !== null) return 'Temin edildi'
  if (siparisTarihi !== null) return 'Sipariş edildi'
  return null
}

// Ad anahtarı: büyük/küçük harf ve Türkçe harf farkı, boşluk farkı sayılmaz.
export function adAnahtari(ad: string): string {
  return ad.toLocaleLowerCase('tr-TR').replace(/\s+/g, ' ').trim()
}

const ETIKET_BATCH = 'Batch:'
const ETIKET_SKT = 'SKT.:'

function etiketSonrasi(satir: HamDeger[], etiket: string): HamDeger {
  const idx = satir.findIndex((v) => typeof v === 'string' && v.trim() === etiket)
  return idx < 0 ? null : (satir[idx + 1] ?? null)
}

function batchSatiri(satir: HamDeger[]): boolean {
  return satir.some((v) => typeof v === 'string' && (v.trim() === ETIKET_BATCH || v.trim() === ETIKET_SKT))
}

export interface MalzemeSonucu {
  // Her kopya (ya da ek bölüm) için ayrı liste; birleştirme ayrı yapılır.
  listeler: AktarimSiparis[][]
  // Her listenin tablosunda miktar ya da tarih sütunu varsa true (kopya seçimi için).
  miktarTarihSutunlu: boolean[]
  lotlar: AktarimLot[]
  uyarilar: AktarimUyarisi[]
}

// Malzeme listeleri: "SİPARİŞLERİ" içeren bölümler (kopyalar) ve Batch / SKT satırları taşıyan bölümler.
// Üretici satırı (yalnızca ad) altında Batch satırı varsa başlıktır; yoksa malzemedir.
export function malzemeOku(bolumler: HamBolum[]): MalzemeSonucu {
  const sonuc: MalzemeSonucu = { listeler: [], miktarTarihSutunlu: [], lotlar: [], uyarilar: [] }
  const lotAnahtarlari = new Set<string>()

  for (const bolum of bolumler) {
    const kopyaMi = bolum.baslik.includes('SİPARİŞLERİ')
    const batchVar = bolum.satirlar.some(batchSatiri)
    if (!kopyaMi && !batchVar) continue

    const baslik = tabloBasligi(bolum, ['Malzeme / Madde Adı', 'Sipariş Tarihi', 'Geliş Tarihi'])
    const veriSatirlari = baslik ? tabloVeriSatirlari(bolum, baslik) : bolum.satirlar
    // Bölüm başlığı (üretici adı) bu bölümün batch satırlarının üreticisidir; kopyalarda üretici yoktur.
    let uretici: string | null = kopyaMi ? null : bolum.baslik

    const liste: AktarimSiparis[] = []
    for (let i = 0; i < veriSatirlari.length; i++) {
      const satir = veriSatirlari[i]!
      if (baslik && satir.some((v) => v === 'Malzeme / Madde Adı')) continue

      if (batchSatiri(satir)) {
        const u = metinOku(satir[0] ?? null) ?? uretici
        const lot = metinOku(etiketSonrasi(satir, ETIKET_BATCH))
        const skt = tarihOku(etiketSonrasi(satir, ETIKET_SKT))
        const anahtar = `${u ?? ''}|${lot ?? ''}`
        if (!lotAnahtarlari.has(anahtar)) {
          lotAnahtarlari.add(anahtar)
          sonuc.lotlar.push({
            uretici: u, lot, miktar: null, gelisTarihi: null, skt,
            d10: null, d50: null, d90: null, kaliteDegerlendirmesi: null
          })
        }
        if (u !== null) uretici = u
        continue
      }

      const a = metinOku(satir[0] ?? null)
      const b = metinOku(satir[1] ?? null)
      const sonrasiDolu = satir.slice(2).some((v) => v !== null)
      const siraSonrasiBatch = veriSatirlari[i + 1] !== undefined && batchSatiri(veriSatirlari[i + 1]!)
      // Yalnızca ad içeren satır: altında batch varsa üretici başlığı, yoksa malzeme.
      if (a !== null && b === null && !sonrasiDolu && siraSonrasiBatch) {
        uretici = a
        continue
      }
      const ad = b ?? a
      if (ad === null) continue
      const siparisTarihi = tarihOku(satir[2] ?? null)
      const gelisTarihi = tarihOku(satir[3] ?? null)
      liste.push({
        kategori: kategoriOner(ad),
        ad,
        miktar: null,
        siparisTarihi,
        gelisTarihi,
        durum: siparisDurumu(siparisTarihi, gelisTarihi)
      })
    }
    if (liste.length > 0) {
      sonuc.listeler.push(liste)
      sonuc.miktarTarihSutunlu.push(baslik !== null && (baslik.sutunlar.has('Sipariş Tarihi') || baslik.sutunlar.has('Geliş Tarihi') || baslik.sutunlar.has('Miktar')))
    }
  }
  return sonuc
}

// Referans ürün bölümü: Tedarik'te kategorisi "Referans ürün" olan satırlar.
export function referansUrunleriOku(bolumler: HamBolum[]): AktarimSiparis[] {
  const bolum = bolumBul(bolumler, 'REFERANS ÜRÜN BİLGİLERİ')
  if (!bolum) return []
  const baslik = tabloBasligi(bolum, ['Referans Ürün Adı', 'Sipariş Tarihi', 'Geliş Tarihi'])
  if (!baslik) return []
  const sonuc: AktarimSiparis[] = []
  for (const satir of tabloVeriSatirlari(bolum, baslik)) {
    const ad = metinOku(hucre(satir, baslik, 'Referans Ürün Adı'))
    if (ad === null) continue
    const siparisTarihi = tarihOku(hucre(satir, baslik, 'Sipariş Tarihi'))
    const gelisTarihi = tarihOku(hucre(satir, baslik, 'Geliş Tarihi'))
    sonuc.push({ kategori: 'Referans ürün', ad, miktar: null, siparisTarihi, gelisTarihi, durum: siparisDurumu(siparisTarihi, gelisTarihi) })
  }
  return sonuc
}

export interface BirlestirSonucu {
  siparisler: AktarimSiparis[]
  uyarilar: AktarimUyarisi[]
  sorular: AktarimSorusu[]
}

// Kopyaları ad ve sırayla eşler. Boş alanlar ötekinden dolar. Farklı dolu alanlar soru olur; soruda
// önerilen değer, miktar/tarih sütunu olan kopyanın değeridir (TASARIM "Excel alanlarının yeri").
// Aynı kopyada yinelenen ad silinmez, uyarılır.
export function kopyalariBirlestir(listeler: AktarimSiparis[][], miktarTarihSutunlu: boolean[] = [], kaynakAdi = 'Ürün Bilgisi'): BirlestirSonucu {
  const sonuc: BirlestirSonucu = { siparisler: [], uyarilar: [], sorular: [] }
  const secili = Math.max(0, miktarTarihSutunlu.indexOf(true))
  const kayitlar = new Map<string, { kayit: AktarimSiparis; kopya: number }>()

  listeler.forEach((liste, kopya) => {
    const sayac = new Map<string, number>()
    const yinelenen = new Set<string>()
    for (const kalem of liste) {
      const anahtar = adAnahtari(kalem.ad)
      const k = sayac.get(anahtar) ?? 0
      sayac.set(anahtar, k + 1)
      if (k > 0) yinelenen.add(kalem.ad)
      const kimlik = `${anahtar}#${k}`
      const mevcut = kayitlar.get(kimlik)
      if (!mevcut) {
        kayitlar.set(kimlik, { kayit: { ...kalem }, kopya })
        continue
      }
      birlestirAlanlari(mevcut, kalem, kopya, kimlik, secili, kaynakAdi, sonuc)
    }
    for (const ad of yinelenen) {
      sonuc.uyarilar.push({ kod: 'malzeme-yinelenen-ad', metin: `Aynı listede yinelenen malzeme adı: ${ad}`, kaynak: kaynakAdi })
    }
  })

  sonuc.siparisler = [...kayitlar.values()].map((v) => v.kayit)
  return sonuc
}

const BIRLESTIRILEN_ALANLAR = ['kategori', 'siparisTarihi', 'gelisTarihi'] as const
type BirlesenAlan = (typeof BIRLESTIRILEN_ALANLAR)[number]

function birlestirAlanlari(
  mevcut: { kayit: AktarimSiparis; kopya: number },
  kaynak: AktarimSiparis,
  kaynakKopya: number,
  kimlik: string,
  secili: number,
  kaynakAdi: string,
  sonuc: BirlestirSonucu
) {
  const hedef = mevcut.kayit
  for (const alan of BIRLESTIRILEN_ALANLAR as readonly BirlesenAlan[]) {
    const a = hedef[alan]
    const b = kaynak[alan]
    if (a === null && b !== null) { hedef[alan] = b as never; continue }
    if (a !== null && b !== null && a !== b) {
      // Önerilen değer seçili kopyanın değeri; seçili kopya bu iki kopyadan biri değilse ilk kopya.
      const hedefOnerilen = mevcut.kopya === secili || kaynakKopya !== secili
      const onerilen = hedefOnerilen ? a : b
      sonuc.sorular.push({
        kod: `malzeme-kopya-farki:${alan}:${kimlik}`,
        metin: `İki kopyada farklı ${alan} var: ${hedef.ad}`,
        secenekler: [String(a), String(b)],
        onerilen: String(onerilen),
        kaynak: kaynakAdi
      })
      hedef[alan] = onerilen as never
    }
  }
  hedef.durum = siparisDurumu(hedef.siparisTarihi, hedef.gelisTarihi)
}
