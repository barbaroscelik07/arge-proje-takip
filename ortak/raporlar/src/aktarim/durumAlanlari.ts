import type { HamDeger } from './sayfa.js'
import type { HamDurumProje } from './durum.js'
import type { AktarimEtkinMadde, AktarimLot, AktarimMiktar, AktarimFormulasyon, AktarimUyarisi } from './model.js'
import { metinOku, tarihOku, sayiOku } from './yardimci.js'
import { birimYaz } from '../../../veri/src/index.js'

// Etiketler ve karşı taraftaki etiketler (sağ sütun). Değer, etiketten sonraki ilk dolu ve etiket olmayan hücredir.
const ETIKETLER = [
  'Etken Adı', 'Etken Formu (Tuz / Hidrat / Polimorf)', 'Referans Ürünler', 'Referans Ürünlerin Durumu',
  'Üretim Yöntemi', 'GRLS Menşeileri', 'BCS', 'Format Bilgileri', 'Etken Sipariş Durumu', 'PSD Hedefi', 'Patent Bilgileri'
] as const

function etiketDegeri(ustAlanlar: HamDeger[][], etiket: string): string | null {
  for (const satir of ustAlanlar) {
    const idx = satir.findIndex((v) => typeof v === 'string' && v.trim() === etiket)
    if (idx < 0) continue
    for (let c = idx + 1; c < satir.length; c++) {
      const v = satir[c]
      // Birleşik hücrelerde değer her hücrede tekrar eder; aynı etiket ya da boş hücre atlanır.
      if (v === null || (typeof v === 'string' && v.trim() === etiket)) continue
      if (typeof v === 'string' && (ETIKETLER as readonly string[]).includes(v.trim())) return null
      return metinOku(v)
    }
  }
  return null
}

// PSD hedefi: "D10 … D50 … D90" etiketli ya da yalnızca üç sayı olarak yazılmış metin. Ayrışmazsa null
// (metin durumNotlari'nda notlara gider).
function psdHedefi(metin: string | null): AktarimEtkinMadde['hedefPsd'] {
  if (metin === null) return null
  const etiketli = (etiket: string) => {
    const m = metin.match(new RegExp(`${etiket}\\D*?(\\d+(?:[.,]\\d+)?)`, 'i'))
    return m ? Number(m[1]!.replace(',', '.')) : null
  }
  const d10 = etiketli('D10'), d50 = etiketli('D50'), d90 = etiketli('D90')
  if (d10 !== null && d50 !== null && d90 !== null) return { d10, d50, d90 }
  const sayilar = metin.match(/\d+(?:[.,]\d+)?/g)?.map((s) => Number(s.replace(',', '.'))) ?? []
  if (sayilar.length === 3) return { d10: sayilar[0]!, d50: sayilar[1]!, d90: sayilar[2]! }
  return null
}

export function etkinMaddeOku(p: HamDurumProje): AktarimEtkinMadde {
  return {
    api: etiketDegeri(p.ustAlanlar, 'Etken Adı'),
    formu: etiketDegeri(p.ustAlanlar, 'Etken Formu (Tuz / Hidrat / Polimorf)'),
    bcs: etiketDegeri(p.ustAlanlar, 'BCS'),
    hedefPsd: psdHedefi(etiketDegeri(p.ustAlanlar, 'PSD Hedefi'))
  }
}

// Miktar hücresi: "2 kg" → {deger: 2, birim: 'kg'}; birim yazılmamışsa birim null (çağıran uyarır).
// Sayı ya da sayı metni değilse null.
export function miktarOku(v: HamDeger): AktarimMiktar | null {
  if (typeof v === 'number') return Number.isFinite(v) ? { deger: v, birim: null } : null
  if (typeof v !== 'string') return null
  const m = v.trim().match(/^(\d+(?:[.,]\d+)?)\s*([^\d\s].*)?$/)
  if (!m) return null
  return { deger: Number(m[1]!.replace(',', '.')), birim: m[2] ? birimYaz(m[2].trim()) : null }
}

// "Lot No / Geliş Bilgisi" hücresi: içindeki tarih Geliş tarihi, kalanı Lot olur.
// Tarih ayrılamazsa (tarih gibi görünüp okunamayan) metnin tamamı Lot'a yazılır ve uyarılır.
const TARIH_DESENI = /(\d{1,2})[./-](\d{1,2})[./-](\d{4}|\d{2})/
export function lotVeGelisOku(v: HamDeger): { lot: string | null; gelisTarihi: string | null; ayrilamadi: boolean } {
  if (v instanceof Date) return { lot: null, gelisTarihi: tarihOku(v), ayrilamadi: false }
  const metin = metinOku(v)
  if (metin === null) return { lot: null, gelisTarihi: null, ayrilamadi: false }
  const m = metin.match(TARIH_DESENI)
  if (!m) return { lot: metin, gelisTarihi: null, ayrilamadi: false }
  const gun = Number(m[1]), ay = Number(m[2]), yil = Number(m[3]!.length === 2 ? `20${m[3]}` : m[3])
  const tarih = new Date(yil, ay - 1, gun)
  if (tarih.getDate() !== gun || tarih.getMonth() !== ay - 1) return { lot: metin, gelisTarihi: null, ayrilamadi: true }
  const lot = metin.replace(m[0], '').replace(/geliş( tarihi)?\s*:?/i, '').replace(/^[\s\-/,;|:]+|[\s\-/,;|:]+$/g, '')
  return { lot: lot === '' ? null : lot, gelisTarihi: tarihOku(tarih), ayrilamadi: false }
}

export interface LotSonucu {
  lotlar: AktarimLot[]
  uyarilar: AktarimUyarisi[]
}

// Lot tablosu: A #, B Etken, C Üretici, D Lot No / Geliş Bilgisi, E Gelen Miktar, F D10, G D50, H D90, I SKT, J Not.
export function lotlariOku(p: HamDurumProje): LotSonucu {
  const sonuc: LotSonucu = { lotlar: [], uyarilar: [] }
  for (const satir of p.lotlar) {
    const uretici = metinOku(satir[2] ?? null)
    const { lot, gelisTarihi, ayrilamadi } = lotVeGelisOku(satir[3] ?? null)
    const ham = satir[4] ?? null
    const miktar = miktarOku(ham)
    if (ayrilamadi) {
      sonuc.uyarilar.push({ kod: 'lot-tarih-ayrilamadi', metin: `Lot ve geliş tarihi ayrılamadı, metin lot olarak yazıldı: ${lot ?? ''}`, kaynak: p.sayfaAdi })
    }
    if (miktar !== null && miktar.birim === null) {
      sonuc.uyarilar.push({ kod: 'lot-birim-yok', metin: `Miktarda birim yok: ${lot ?? '(lot yok)'}`, kaynak: p.sayfaAdi })
    } else if (miktar === null && metinOku(ham) !== null) {
      sonuc.uyarilar.push({ kod: 'lot-miktar-okunamadi', metin: `Lot miktarı okunamadı: ${lot ?? '(lot yok)'}`, kaynak: p.sayfaAdi })
    }
    sonuc.lotlar.push({
      uretici,
      lot,
      miktar,
      gelisTarihi,
      skt: tarihOku(satir[8] ?? null),
      d10: sayiOku(satir[5] ?? null),
      d50: sayiOku(satir[6] ?? null),
      d90: sayiOku(satir[7] ?? null),
      kaliteDegerlendirmesi: metinOku(satir[9] ?? null)
    })
  }
  return sonuc
}

// Aynı üretici ve lot no iki dosyada da varsa tek satır olur; boş alanlar ötekinden dolar.
export function lotlariBirlestir(a: AktarimLot[], b: AktarimLot[]): AktarimLot[] {
  const cikti: AktarimLot[] = a.map((x) => ({ ...x }))
  for (const y of b) {
    const hedef = y.lot === null ? undefined : cikti.find((x) => x.lot === y.lot && x.uretici === y.uretici)
    if (!hedef) { cikti.push({ ...y }); continue }
    for (const alan of ['miktar', 'gelisTarihi', 'skt', 'd10', 'd50', 'd90', 'kaliteDegerlendirmesi'] as const) {
      if (hedef[alan] === null && y[alan] !== null) (hedef as unknown as Record<string, unknown>)[alan] = y[alan]
    }
  }
  return cikti
}

export function formulasyonOku(p: HamDurumProje): AktarimFormulasyon {
  return {
    uretimYontemi: etiketDegeri(p.ustAlanlar, 'Üretim Yöntemi'),
    uretimFormati: etiketDegeri(p.ustAlanlar, 'Format Bilgileri'),
    projeDurumu: metinOku(p.projeDurumu)
  }
}

// Etken sipariş durumu ve patent notu programda notlara yazılır; bu fonksiyon metinleri döndürür.
export function durumNotlari(p: HamDurumProje): Array<{ baslik: string; metin: string; kaynak: string }> {
  const notlar: Array<{ baslik: string; metin: string; kaynak: string }> = []
  const psd = etiketDegeri(p.ustAlanlar, 'PSD Hedefi')
  if (psd !== null && psdHedefi(psd) === null) notlar.push({ baslik: 'PSD Hedefi', metin: psd, kaynak: p.sayfaAdi })
  for (const [baslik, etiket] of [
    ['Etken Sipariş Durumu', 'Etken Sipariş Durumu'],
    ['Patent Bilgileri', 'Patent Bilgileri'],
    ['Referans Ürünlerin Durumu', 'Referans Ürünlerin Durumu'],
    ['GRLS Menşeileri', 'GRLS Menşeileri']
  ] as const) {
    const v = etiketDegeri(p.ustAlanlar, etiket)
    if (v !== null) notlar.push({ baslik, metin: v, kaynak: p.sayfaAdi })
  }
  return notlar
}

