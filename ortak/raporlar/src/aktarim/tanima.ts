import type { Sayfa } from './sayfa.js'

export type DosyaTuru = 'timeline' | 'durum' | 'taninmayan'

// Dosya türü adından değil, düzeninden anlaşılır. Timeline'da Süreç Takibi sayfasının başlık satırı
// "Süreç Adı" ve "Planlanan …" sütunlarını taşır; durum dosyasında "Etken Adı" etiketi ve "#" tablo başlığı vardır.
export function tanimaTuru(sayfalar: Sayfa[]): DosyaTuru {
  for (const s of sayfalar) {
    const b4 = String(s.deger(4, 2) ?? '').trim()
    const d4 = String(s.deger(4, 4) ?? '')
    if (b4 === 'Süreç Adı' && d4.includes('Planlanan')) return 'timeline'
  }
  for (const s of sayfalar) {
    const a2 = String(s.deger(2, 1) ?? '').trim()
    const a9 = String(s.deger(9, 1) ?? '').trim()
    const b9 = String(s.deger(9, 2) ?? '').trim()
    if (a2 === 'Etken Adı' && a9 === '#' && b9 === 'Etken') return 'durum'
  }
  return 'taninmayan'
}

export interface TanimaSonucu {
  tur: DosyaTuru
  // Kutuya bırakılan tür ile dosyanın gerçek türü uyuşmuyorsa true; program dosyayı doğru tarafa alır ve uyarır.
  kutuUyumsuz: boolean
}

export function kutuylaTanima(sayfalar: Sayfa[], kutu: 'timeline' | 'durum'): TanimaSonucu {
  const tur = tanimaTuru(sayfalar)
  return { tur, kutuUyumsuz: tur !== 'taninmayan' && tur !== kutu }
}
