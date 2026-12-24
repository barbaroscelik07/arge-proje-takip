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

// PSD hedefi: "D10 / D50 / D90" metni ya da üç sayı; okunamayan metin notlara gider (null döner).
function psdHedefi(metin: string | null): AktarimEtkinMadde['hedefPsd'] {
  if (metin === null) return null
  const sayilar = metin.match(/\d+(?:[.,]\d+)?/g)?.map((s) => Number(s.replace(',', '.'))) ?? []
  if (sayilar.length !== 3) return null
  return { d10: sayilar[0]!, d50: sayilar[1]!, d90: sayilar[2]! }
}

export function etkinMaddeOku(p: HamDurumProje): AktarimEtkinMadde {
  return {
    api: etiketDegeri(p.ustAlanlar, 'Etken Adı'),
    formu: etiketDegeri(p.ustAlanlar, 'Etken Formu (Tuz / Hidrat / Polimorf)'),
    bcs: etiketDegeri(p.ustAlanlar, 'BCS'),
    hedefPsd: psdHedefi(etiketDegeri(p.ustAlanlar, 'PSD Hedefi'))
  }
}

// Miktar hücresi: "2 kg" → {deger: 2, birim: 'kg'}; sayı ya da birimsiz metin → null (uyarı çağıran tarafta).
export function miktarOku(v: HamDeger): AktarimMiktar | null {
  if (typeof v !== 'string') return null
  const m = v.trim().match(/^(\d+(?:[.,]\d+)?)\s*([^\d\s].*)?$/)
  if (!m || !m[2]) return null
  return { deger: Number(m[1]!.replace(',', '.')), birim: birimYaz(m[2].trim()) }
}

export interface LotSonucu {
  lotlar: AktarimLot[]
  uyarilar: AktarimUyarisi[]
}

// Lot tablosu: A #, B Etken, C Üretici, D Lot No, E Gelen Miktar, F D10, G D50, H D90, I SKT, J Not.
export function lotlariOku(p: HamDurumProje): LotSonucu {
  const sonuc: LotSonucu = { lotlar: [], uyarilar: [] }
  for (const satir of p.lotlar) {
    const uretici = metinOku(satir[2] ?? null)
    const lot = metinOku(satir[3] ?? null)
    const ham = satir[4] ?? null
    const miktar = miktarOku(ham)
    if (metinOku(ham) !== null && miktar === null) {
      sonuc.uyarilar.push({ kod: 'lot-miktar-birimsiz', metin: `Lot miktarı okunamadı: ${lot ?? '(lot yok)'}`, kaynak: p.sayfaAdi })
    }
    const kalite = metinOku(satir[9] ?? null)
    sonuc.lotlar.push({
      uretici,
      lot,
      miktar,
      gelisTarihi: null, // durum tablosunda geliş tarihi sütunu yok
      skt: tarihOku(satir[8] ?? null),
      d10: sayiOku(satir[5] ?? null),
      d50: sayiOku(satir[6] ?? null),
      d90: sayiOku(satir[7] ?? null),
      kaliteDegerlendirmesi: kalite
    })
  }
  return sonuc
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

