import type { TestSonucu } from '../../kopru'

// F0-07: Sonuçlar tek bir metin olarak yazılır; her test bir satırdır:
// <ad> | Geçti/Kaldı | <süre> ms | <bilgi (varsa)> | <hata metni (varsa)>
export function sonucMetni(sonuclar: TestSonucu[]): string {
  return sonuclar
    .map((s) => {
      const alanlar = [s.ad, s.gecti ? 'Geçti' : 'Kaldı', `${Math.round(s.sureMs)} ms`]
      if (s.bilgi) alanlar.push(s.bilgi)
      if (s.hata) alanlar.push(s.hata)
      return alanlar.join(' | ')
    })
    .join('\n')
}
