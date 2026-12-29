import type { CSSProperties } from 'react'

// F2-05: A4 teması (grafit ve camgöbeği). Değerler tasarım sayfasındaki A4 ekranlarından alınmıştır (G1, G7).
// Bileşenler ve programlar renkleri buradan kullanır; ayrı bir renk listesi tutulmaz (G6).
export const RENKLER = {
  // Ana renkler
  grafit: '#1F2933',
  camgobegi: '#22B8CF',
  beyaz: '#FFFFFF',

  // Yazı
  lacivert: '#0F1B2D', // ana yazı rengi; sarının yanındaki lacivert de budur (G3)
  yaziIkincil: '#5B6576',
  yaziSekme: '#4A5565',
  yaziPasif: '#3F4A5C',
  baglanti: '#0E7490',
  baglantiUzerinde: '#155E75',

  // Zemin ve çizgi
  sayfaZemini: '#F4F5F7',
  acikZemin: '#F8FAFC',
  seciliZemin: '#ECF7F9',
  vurguZemini: '#E6F6F9',
  vurguYazisi: '#134E5E',
  vurguCizgisi: '#BEE7EF',
  ayrintiZemini: '#F8FCFD',
  cizgi: '#E2E7EF',
  satirCizgisi: '#EEF1F5',
  dugmeCizgisi: '#DCE2EC',
  kesikCizgi: '#B8C2D0',
  bekleyenCizgi: '#B6BFCB',
  soluk: '#94A3B8',

  // Kenar menü
  menuSecili: '#334155',
  menuYazisi: '#D6DCE3',
  menuIkincil: '#B4BDC8',
  menuCizgisi: '#3B4654',

  // Durumlar
  suruyorZemin: '#E3ECFB',
  suruyorSeciliZemin: '#DCE7FB',
  suruyorYazi: '#1D4ED8',
  suruyorNokta: '#2563EB',
  tamamZemin: '#E3F4EA',
  tamamYazi: '#166534',
  tamamIsaret: '#15803D',
  tamamNokta: '#16A34A',
  bagliNokta: '#4ADE80',
  yarimZemin: '#E2E8F0', // Yarım kaldı (TASARIM.md "Proje durumları, öncelik ve menü")
  sariZemin: '#FFF1BF',
  sariCizgi: '#E7C24A',
  sariNokta: '#E0A800',
  pasifZemin: '#EEF1F5',
  pasifFaz: '#E5E8EC',
  pasifNokta: '#64748B',
  gecikmeKirmizi: '#B42318',

  // İlerleme çubuğu
  cubukZemin: '#E7EBF2',
  cubukSeciliZemin: '#DDE3ED',
  cubukGenel: '#334155',

  // Zaman Çizelgesi (F6-05); gerçekleşen çubuk "baglanti" rengindedir.
  planlanan: '#BFE7EE'
} as const

export const YAZI_TIPI = "'IBM Plex Sans', system-ui, sans-serif"

// Temel yazı boyutları (px).
export const YAZI_BOYUTU = {
  kucuk: 12,
  etiket: 12.5,
  yardimci: 13,
  tablo: 13.5,
  govde: 14,
  bolumBasligi: 16,
  altBaslik: 18,
  sayfaBasligi: 26,
  buyukSayi: 30
} as const

export const YAZI_KALINLIGI = { normal: 400, orta: 500, yariKalin: 600, kalin: 700 } as const

// Programın en dış öğesine verilir; içindeki bütün bileşenler yazı tipini ve ana rengi buradan alır.
export const TEMEL_STIL: CSSProperties = {
  fontFamily: YAZI_TIPI,
  fontSize: YAZI_BOYUTU.govde,
  color: RENKLER.lacivert,
  background: RENKLER.sayfaZemini
}
