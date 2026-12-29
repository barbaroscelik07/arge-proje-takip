import type { CSSProperties, ReactNode } from 'react'
import { RENKLER, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export type OzetNoktasi = 'baslamadi' | 'suruyor' | 'beklemede' | 'tamamlandi' | 'pasif'

export const NOKTALAR: Readonly<Record<OzetNoktasi, CSSProperties>> = {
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
  // Verilirse kart düğmedir (F6-01), ör. Projeler ekranını o durumla süzülmüş açar.
  onTikla?: () => void
  // Genel Bakış'taki alçak kart; DurumOzeti'nin "sik"ıyla birlikte verilir.
  sik?: boolean
}

export function DurumOzetKarti({ ad, sayi, nokta, onTikla, sik = false }: DurumOzetKartiOzellikleri) {
  const Kart = onTikla ? 'button' : 'div'
  return (
    <Kart
      type={onTikla && 'button'}
      onClick={onTikla}
      style={{
        background: RENKLER.beyaz,
        border: `1px solid ${RENKLER.cizgi}`,
        borderRadius: 14,
        padding: sik ? '14px 16px' : '18px 20px',
        display: 'flex',
        flexDirection: 'column',
        gap: sik ? 4 : 6,
        ...(onTikla ? { font: 'inherit', textAlign: 'left', cursor: 'pointer' } : {})
      }}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: YAZI_BOYUTU.yardimci, color: RENKLER.yaziIkincil }}>
        {nokta && <span style={{ width: 8, height: 8, boxSizing: 'border-box', borderRadius: 4, ...NOKTALAR[nokta] }} />}
        {ad}
      </span>
      <span style={{ fontSize: sik ? YAZI_BOYUTU.sayfaBasligi : YAZI_BOYUTU.buyukSayi, fontWeight: YAZI_KALINLIGI.kalin, color: nokta ? RENKLER.lacivert : RENKLER.grafit }}>
        {sayi}
      </span>
    </Kart>
  )
}

// Kartların yan yana dizildiği alan; pencere daralınca alt satıra geçerler.
export function DurumOzeti({ children, sik = false }: { children: ReactNode; sik?: boolean }) {
  return (
    <section
      aria-label="Durum özeti"
      style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${sik ? 160 : 180}px, 1fr))`, gap: sik ? 12 : 16 }}
    >
      {children}
    </section>
  )
}
