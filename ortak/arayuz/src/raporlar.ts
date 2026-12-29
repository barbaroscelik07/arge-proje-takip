// Üç rapor (TASARIM.md "Raporlar › Ortak kurallar" 2): Raporlar ekranı, "Rapor al" menüsü ve penceresi kullanır.
export type RaporTuru = 'proje' | 'milestone' | 'durum'

export const RAPORLAR: Readonly<Record<RaporTuru, { ad: string; bicim: 'Excel' | 'PDF'; aciklama: string }>> = {
  proje: { ad: 'Proje Raporu', bicim: 'Excel', aciklama: 'Projenin bütün bilgileri, görevleri ve siparişleri; üç sayfa.' },
  milestone: { ad: 'Milestone Raporu', bicim: 'Excel', aciklama: '5 faz ve 16 adım, şirketin MILESTONE şablonunda.' },
  durum: { ad: 'Durum Raporu', bicim: 'PDF', aciklama: 'Projelerin genel özeti ve her proje için bir sayfa.' }
}
