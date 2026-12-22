import type { CakismaPenceresiOzellikleri } from '@arge/arayuz'
import type { CakismaSorusu } from '../../kopru'

// F2-25: Çakışma sorusunun pencereye verilen yazıları (TASARIM.md "Çakışma sorusunun etiketleri").
// - Alanın değerlerinden birini bu bilgisayar yazdıysa o değer solda "Sizin değeriniz", öteki "Diğer değer" olur
//   (pencerenin kendi etiketleri; alan başına, KARARLAR.md 22.12.2026 12:16). Bilinmiyorsa etiketler tarafsızdır
//   ("Değer 1 / Değer 2") ve her değerin altında kayıt zamanı yazar; esasın değeri soldadır. "Önce / sonra" yok.
// - Birden fazla alan varsa sıra bilgisi ("Alan 2 / 3") verilir.
export const TARAFSIZ_ETIKETLER = ['Değer 1', 'Değer 2'] as const
export const SIRA_ALANI = 'Satır sırası'

// Bir değerin ekrandaki yazısı. Boş değer boş metindir (pencere "(boş)" gösterir). Bileşik değerler (sayı+birim, sipariş
// durumu) tek yazı olarak; listeler satır satır; nesneler "ad: değer" satırları olarak gösterilir.
export function degerYazisi(v: unknown): string {
  if (v === undefined || v === null) return ''
  if (typeof v === 'string') return v
  if (typeof v === 'number') return String(v)
  if (typeof v === 'boolean') return v ? 'Evet' : 'Hayır'
  if (Array.isArray(v)) return v.map(degerYazisi).join('\n')
  if (typeof v === 'object') {
    const x = v as Record<string, unknown>
    const anahtarlar = Object.keys(x).sort().join(',')
    if (anahtarlar === 'birim,sayi') return `${degerYazisi(x.sayi)} ${degerYazisi(x.birim)}`.trim()
    if (anahtarlar === 'elle,metin') return degerYazisi(x.metin)
    return Object.entries(x)
      .map(([k, d]) => `${k}: ${degerYazisi(d).replace(/\n/g, ', ')}`)
      .join('\n')
  }
  return String(v)
}

// Alanın soldaki değeri ("sizin") hangi tarafın değeri.
export const soldakiTaraf = (s: CakismaSorusu, alanNo: number): 'esas' | 'dal' => (s.alanlar[alanNo].sizinTaraf === 'dal' ? 'dal' : 'esas')

export function pencereYazilari(s: CakismaSorusu, alanNo: number): Omit<CakismaPenceresiOzellikleri, 'onSec' | 'onKapat'> {
  const a = s.alanlar[alanNo]
  const sol = soldakiTaraf(s, alanNo)
  const deger = (taraf: 'esas' | 'dal'): string => degerYazisi(taraf === 'esas' ? a.esasDeger : a.dalDeger)
  return {
    alan: `${s.bolum} · ${a.tur === 'sira' ? SIRA_ALANI : a.alan}`,
    sizinDegeriniz: deger(sol),
    digerDeger: deger(sol === 'esas' ? 'dal' : 'esas'),
    ...(a.sizinTaraf === null ? { etiketler: TARAFSIZ_ETIKETLER, kayitZamanlari: [s.zamanlar.esas, s.zamanlar.dal] as const } : {}),
    ...(s.alanlar.length > 1 ? { sira: { no: alanNo + 1, toplam: s.alanlar.length } } : {})
  }
}
