import type { CSSProperties, ReactNode } from 'react'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export type OzetNoktasi = 'baslamadi' | 'suruyor' | 'beklemede' | 'tamamlandi' | 'pasif'

const NOKTALAR: Readonly<Record<OzetNoktasi, CSSProperties>> = {
  baslamadi: { border: `2px solid ${RENKLER.soluk}` }, // içi boş (KARARLAR.md, BT-023)
  suruyor: { background: RENKLER.suruyorNokta },
  beklemede: { background: RENKLER.sariNokta }, // yanındaki sayı laciverttir (G3)
  tamamlandi: { background: RENKLER.tamamNokta },
  pasif: { background: RENKLER.pasifNokta }
}

export interface DurumOzetKartiOzellikleri {
  ad: string
  // Sayıyı program verir; burada hesap yapılmaz (E6).
  sayi: number
  // Durumun rengi. "Toplam proje" kartında verilmez.
  nokta?: OzetNoktasi
}

export function DurumOzetKarti({ ad, sayi, nokta }: DurumOzetKartiOzellikleri) {
  return (
    <div
      style={{
        background: RENKLER.beyaz,
        border: `1px solid ${RENKLER.cizgi}`,
        borderRadius: 14,
        padding: '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 6
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>
        {nokta && <span style={{ width: 8, height: 8, boxSizing: 'border-box', borderRadius: 4, ...NOKTALAR[nokta] }} />}
        {ad}
      </span>
      <span style={{ fontSize: YAZI_BOYUTU.buyukSayi, fontWeight: YAZI_KALINLIGI.kalin, color: nokta ? RENKLER.lacivert : RENKLER.grafit }}>
        {sayi}
      </span>
    </div>
  )
}

// Kartların yan yana dizildiği alan; pencere daralınca alt satıra geçerler.
export function DurumOzeti({ children }: { children: ReactNode }) {
  return (
    <section
      aria-label="Durum özeti"
      style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}
    >
      {children}
    </section>
  )
}
