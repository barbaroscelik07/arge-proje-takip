import type { RaporIstegi, RaporTuru } from './kopru'

// F4-12: Rapor dosyalarının adı (TASARIM.md "Raporlar › Ortak kurallar" 4). Hem pencerede gösterilir (ekran) hem dosya yazılırken
// kullanılır (ana süreç).
const RAPORLAR: Readonly<Record<RaporTuru, { ad: string; uzanti: string }>> = {
  proje: { ad: 'Proje Raporu', uzanti: '.xlsx' },
  milestone: { ad: 'Milestone Raporu', uzanti: '.xlsx' },
  durum: { ad: 'Durum Raporu', uzanti: '.pdf' }
}
// Dosyanın tam yolu Windows'ta ve Excel'de sınırlıdır; çok uzun ürün adı dosya adında kısalır.
const EN_UZUN_AD = 100

// Windows'un dosya adında kabul etmediği karakterler "-" olur.
const dosyayaUygun = (ad: string): string => ad.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '-').trim().slice(0, EN_UZUN_AD).trim()

export function raporAdi(rapor: RaporTuru, neyin: string, gun: string): { ad: string; uzanti: string } {
  return { ad: `${RAPORLAR[rapor].ad} - ${dosyayaUygun(neyin)} - ${gun}`, uzanti: RAPORLAR[rapor].uzanti }
}

// Durum Raporu tek dosyadır: tek projede projenin adı, birden çok projede sayısı yazar.
export function durumRaporuKapsami(adlar: readonly string[], icerik: RaporIstegi['icerik']): string {
  if (adlar.length === 1) return adlar[0]
  return `${icerik === 'ozet' ? 'Genel özet - ' : ''}${adlar.length} proje`
}
